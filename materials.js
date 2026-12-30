// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Запас инженерных материалов и доступ к инженерам по записям игры, список того, чего не хватает для доработок.
const { PLANS, MATERIALS } = require('./engineering-data.js');
const { describe } = require('./ship-names.js');
const CATEGORY = require('./materials-table.js');

const names = new Map();          // название материала из игры на языке командира
const named = list => { for (const m of list || []) if (m.Name_Localised) names.set(code(m.Name), m.Name_Localised); };

const stock = new Map();          // внутреннее название материала -> сколько есть
const engineers = new Map();      // имя инженера -> { progress, rank }
let known = false;                // был ли в журналах полный список материалов

const code = name => String(name || '').toLowerCase().replace(/^\$|_name;$/g, '');
const add = (name, n) => { const k = code(name); if (k && Number.isFinite(n)) stock.set(k, Math.max(0, (stock.get(k) || 0) + n)); };

function handle(e) {
  switch (e.event) {
    case 'Materials':
      stock.clear(); known = true;
      for (const m of [...(e.Raw || []), ...(e.Manufactured || []), ...(e.Encoded || [])]) add(m.Name, m.Count);
      named([...(e.Raw || []), ...(e.Manufactured || []), ...(e.Encoded || [])]);
      break;
    case 'MaterialCollected': add(e.Name, e.Count); named([e]); break;
    case 'MaterialDiscarded': add(e.Name, -e.Count); break;
    case 'MaterialTrade':
      add((e.Paid || {}).Material, -(e.Paid || {}).Quantity);
      add((e.Received || {}).Material, (e.Received || {}).Quantity);
      break;
    case 'EngineerCraft': for (const m of e.Ingredients || []) add(m.Name, -m.Count); break;
    case 'Synthesis': case 'TechnologyBroker': for (const m of e.Materials || []) add(m.Name, -m.Count); break;
    case 'EngineerContribution': if (e.Type === 'Materials') add(e.Material, -e.Quantity); break;
    case 'ScientificResearch': add(e.Name, -e.Count); break;
    case 'MissionCompleted': for (const m of e.MaterialsReward || []) add(m.Name, m.Count); break;
    case 'EngineerProgress':
      for (const x of e.Engineers || [e]) {
        if (!x.Engineer) continue;
        const was = engineers.get(x.Engineer) || {};
        engineers.set(x.Engineer, { progress: x.Progress || was.progress || 'Unlocked', rank: x.Rank ?? was.rank ?? 0 });
      }
      break;
  }
}

const KIND = { Raw: ['сырьё', 'на поверхности планет и в астероидах'], Manufactured: ['детали', 'в обломках кораблей и источниках сигналов'],
  Encoded: ['данные', 'сканированием кораблей, следов прыжка и устройств связи'] };
const STATUS = { Unlocked: 'открыт', Invited: 'приглашение получено', Known: 'известен', Barred: 'отказал в доступе' };

// plan(m) — подходящий чертёж [название чертежа, подпись] или null; target — до какого уровня дорабатывать
function shopping(ship, plan, target) {
  const modules = new Map(), need = new Map();
  for (const m of ship.modules) {
    const found = plan(m);
    if (!found || !PLANS[found[0]]) continue;
    const [name, title] = found, done = m.Engineering;
    if (done && done.BlueprintName !== name) continue;          // другой чертёж выбран командиром, не трогаем
    const from = done ? done.Level : 0;
    const grades = Object.keys(PLANS[name]).map(Number).filter(g => g > from && g <= target);
    if (!grades.length) continue;
    // на уровень N берётся N попыток: это оценка с небольшим запасом
    for (const g of grades) for (const [mat, n] of Object.entries(PLANS[name][g].need)) need.set(mat, (need.get(mat) || 0) + n * g);
    const top = Math.max(...grades), key = describe(m).name + '|' + name + '|' + from;
    if (!modules.has(key)) modules.set(key, { name: describe(m).name, title, count: 0, from, to: top,
      engineers: PLANS[name][top].who.map(who => {
        const x = engineers.get(who) || {};
        return { name: who, status: STATUS[x.progress] || 'не открыт', rank: x.progress === 'Unlocked' ? x.rank : 0, able: x.progress === 'Unlocked' && x.rank >= top };
      }).sort((a, b) => b.able - a.able || b.rank - a.rank) });
    modules.get(key).count++;
  }
  const materials = [...need].map(([mat, n]) => {
    const [ru, en, kind, rarity] = MATERIALS[mat] || [mat, mat, '', 1], have = stock.get(mat) || 0;
    return { code: mat, type: kind, name: ru || en, english: en, kind: (KIND[kind] || [''])[0], where: (KIND[kind] || ['', ''])[1], rarity, need: n, have, missing: Math.max(0, n - have) };
  }).sort((a, b) => (b.missing > 0) - (a.missing > 0) || a.kind.localeCompare(b.kind) || b.rarity - a.rarity);
  trade(materials, need);
  return { target, known, modules: [...modules.values()], materials };
}

const gcd = (a, b) => b ? gcd(b, a % b) : a;
// курс торговца: ступень вверх — шесть за один, вниз — один за три, другая категория — ещё в шесть раз дороже
function rate(from, to) {
  const d = to[1] - from[1];
  const give = Math.pow(6, Math.max(0, d)) * (from[0] === to[0] ? 1 : 6), get = Math.pow(3, Math.max(0, -d));
  const k = gcd(give, get);
  return [give / k, get / k];
}
// чем добрать недостающее из излишков: сначала самый выгодный курс; то, что нужно самим доработкам, не отдаётся
function trade(materials, need) {
  const free = new Map();
  for (const [k, have] of stock) if (CATEGORY[k] && have > (need.get(k) || 0)) free.set(k, have - (need.get(k) || 0));
  for (const m of materials.filter(x => x.missing)) {
    const to = CATEGORY[m.code];
    if (!to) continue;
    let left = m.missing;
    const donors = [...free.keys()].filter(k => CATEGORY[k][2] === to[2]).map(k => ({ k, r: rate(CATEGORY[k], to) }))
      .sort((a, b) => a.r[0] / a.r[1] - b.r[0] / b.r[1] || free.get(b.k) - free.get(a.k));
    m.trade = [];
    for (const { k, r: [give, get] } of donors) {
      const times = Math.min(Math.ceil(left / get), Math.floor(free.get(k) / give));
      if (times < 1) continue;
      free.set(k, free.get(k) - times * give);
      m.trade.push({ from: names.get(k) || (MATERIALS[k] || [])[0] || k, pay: times * give, get: times * get });
      left -= times * get;
      if (left <= 0 || m.trade.length === 3) break;
    }
    m.rest = Math.max(0, left);
  }
}

// сколько материала в запасе; null, если полного списка в журналах ещё не было
const count = name => known ? stock.get(name) || 0 : null;

module.exports = { handle, shopping, count };
