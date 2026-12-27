// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Запас инженерных материалов и доступ к инженерам по записям игры, список того, чего не хватает для доработок.
const { PLANS, MATERIALS } = require('./engineering-data.js');
const { describe } = require('./ship-names.js');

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
      break;
    case 'MaterialCollected': add(e.Name, e.Count); break;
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
    return { name: ru || en, english: en, kind: (KIND[kind] || [''])[0], where: (KIND[kind] || ['', ''])[1], rarity, need: n, have, missing: Math.max(0, n - have) };
  }).sort((a, b) => (b.missing > 0) - (a.missing > 0) || a.kind.localeCompare(b.kind) || b.rarity - a.rarity);
  return { target, known, modules: [...modules.values()], materials };
}

module.exports = { handle, shopping };
