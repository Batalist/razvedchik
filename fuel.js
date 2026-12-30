// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Где заправиться: звезда в этой системе, по проложенному в игре маршруту или ближайшая по базе EDSM.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const { values: config } = require('./settings.js');

let found = null, busy = false, askedFor = '', alerts = [], told = '';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'прыжок' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'прыжка' : 'прыжков';

const cache = new Map();
async function fromEdsm(pos, radius) {
  const res = await fetch('https://www.edsm.net/api-v1/sphere-systems?x=' + pos[0] + '&y=' + pos[1] + '&z=' + pos[2] +
    '&radius=' + radius + '&showPrimaryStar=1&showCoordinates=1', { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error('ответ ' + res.status);
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

// запасной источник: 200 ближайших систем из Spansh
async function fromSpansh(pos) {
  const res = await fetch('https://spansh.co.uk/api/systems/search', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filters: {}, sort: [{ distance: { direction: 'asc' } }], size: 200, page: 0,
      reference_coords: { x: pos[0], y: pos[1], z: pos[2] } }), signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error('ответ ' + res.status);
  return ((await res.json()).results || []).map(r => {
    const main = (r.bodies || []).find(b => b.is_main_star);
    return { name: r.name, coords: { x: r.x, y: r.y, z: r.z },
      primaryStar: main && { type: main.subtype, isScoopable: /^[OBAFGKM] \(/.test(main.subtype || '') } };
  });
}

async function nearby(pos, radius) {
  const key = pos.join() + '/' + radius;
  if (cache.has(key)) return cache.get(key);
  let answer;
  try { answer = { source: 'EDSM', list: await fromEdsm(pos, radius) }; }
  catch { answer = { source: 'Spansh', list: await fromSpansh(pos) }; }
  if (cache.size > 20) cache.clear();
  cache.set(key, answer);
  return answer;
}

// кратчайшие по числу прыжков пути от текущей системы
function routes(origin, systems, jump) {
  const reached = new Map(), left = new Set(systems);
  let front = [{ coords: origin, path: [] }];
  while (front.length && left.size) {
    const next = [];
    for (const s of left) {
      let best = null, d = jump;
      for (const f of front) { const x = dist(f.coords, s.coords); if (x <= d) { d = x; best = f; } }
      if (best) next.push({ s, coords: s.coords, path: [...best.path, s.name] });
    }
    for (const n of next) { left.delete(n.s); reached.set(n.s.name, n.path); }
    front = next;
  }
  return reached;
}

// ближайшая заправочная звезда на маршруте, проложенном в игре
function plotted(dir, system) {
  try {
    const route = JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || [];
    const i = route.findIndex(r => r.StarSystem === system);
    if (i < 0) return null;
    for (let k = i + 1; k < route.length; k++)
      if (state.scoopable(route[k].StarClass)) return { name: route[k].StarSystem, star: route[k].StarClass, jumps: k - i };
  } catch {}
  return null;
}

async function search(dir, voice) {
  const h = state.here;
  if (busy) return;
  if (!h.pos) { found = { from: h.system, error: 'Пока неизвестно, где корабль: запустите игру.', options: [] }; return; }
  busy = true;
  const from = h.system, pos = h.pos, jump = (h.jump || 15) * 0.95;     // запас на груз
  const result = { from, jump: Math.round(jump * 10) / 10, local: state.localStar(), plotted: plotted(dir, from), options: [], error: '' };
  try {
    const origin = { x: pos[0], y: pos[1], z: pos[2] };
    let radius = Math.min(100, Math.max(20, Math.ceil(jump * 1.5))), all = [], good = [];
    for (;;) {
      const { source, list: answer } = await nearby(pos, radius);
      result.source = source;
      const own = answer.find(s => s.name === from);
      if (!result.local && own && own.primaryStar && own.primaryStar.isScoopable) result.local = { name: 'главная', star: own.primaryStar.type, ls: 0 };
      all = answer.filter(s => s.name !== from && s.coords);
      good = all.filter(s => s.primaryStar && s.primaryStar.isScoopable);
      if (good.length || radius >= 100 || source === 'Spansh') break;
      radius = 100;
    }
    const paths = routes(origin, all, jump);
    result.options = good.map(s => ({ name: s.name, star: s.primaryStar.type, distance: Math.round(dist(origin, s.coords) * 10) / 10,
      path: paths.get(s.name) || null }))
      .sort((a, b) => (a.path ? a.path.length : 999) - (b.path ? b.path.length : 999) || a.distance - b.distance).slice(0, 4);
    if (!good.length) result.error = 'В базе ' + result.source + ' рядом нет звёзд для заправки. Проверьте карту галактики.';
    else if (!result.options[0].path) result.error = 'По известным системам до звезды не допрыгнуть. Проверьте карту галактики или зовите Fuel Rats.';
  } catch (err) {
    result.error = 'Базы EDSM и Spansh сейчас недоступны (' + err.message + '). Нажмите кнопку ещё раз чуть позже.';
  }
  found = result;
  busy = false;
  if (voice) {
    const best = result.options[0];
    state.say(result.local ? 'Заправочная звезда есть в этой системе.' :
      best && best.path ? 'Ближайшая заправка: ' + best.name + ', ' + best.path.length + ' ' + plural(best.path.length) + '. Название в окне разведчика.' :
      result.error, true, 'Fuel');
  }
}

// далеко ли до заправки: по маршруту из игры и по результату поиска
function check(dir) {
  const out = [], system = state.here.system;
  try {
    const route = JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || [];
    const i = route.findIndex(r => r.StarSystem === system);
    if (i >= 0) {
      const rest = route.slice(i + 1), k = rest.findIndex(r => state.scoopable(r.StarClass));
      const jumps = k < 0 ? rest.length : k + 1;
      if (jumps > config.farJumps) out.push({ key: 'route ' + (k < 0 ? route[route.length - 1].StarSystem : rest[k].StarSystem),
        text: (k < 0 ? 'До конца маршрута, ' + jumps + ' ' + plural(jumps) + ', заправочных звёзд нет.' :
          'По маршруту следующая заправка только через ' + jumps + ' ' + plural(jumps) + '.') +
          (state.scoopable(route[i].StarClass) ? ' Заправьтесь здесь.' : ' Проверьте запас топлива.') });
    }
  } catch {}                                                 // маршрута нет или игра его переписывает
  const r = view(), best = r && r.options && r.options[0];
  if (best && !r.local && !r.searching) {
    if (!best.path) out.push({ key: 'far ' + best.name, text: 'До заправки не допрыгнуть по известным системам.' });
    else if (best.path.length > config.farJumps) out.push({ key: 'far ' + best.name,
      text: 'До ближайшей заправки ' + best.path.length + ' ' + plural(best.path.length) + '.' });
  }
  return out;
}

// сам ищет заправку, когда топлива мало, и сообщает о прибытии
function watch(dir) {
  const h = state.here;
  if (state.away()) return;                                // в ТРП и пешком о заправке корабля не напоминаем
  alerts = check(dir);
  // голосом один раз на каждую ситуацию, а не после каждого прыжка
  const key = alerts.map(a => a.key).join('|');
  if (key && key !== told) state.say('Внимание. ' + alerts.map(a => a.text).join(' '), true, 'Fuel');
  told = key;
  if (found && found.options[0] && h.system === found.options[0].name && found.from !== h.system) {
    state.say('Прибыли к заправочной звезде.', true, 'Fuel');
    found = null;
  }
  const low = h.fuel != null && h.fuelCap && h.fuel / h.fuelCap < config.autoFuel / 100;
  if (!low) { askedFor = ''; return; }
  if (h.system && h.pos && askedFor !== h.system && !busy) { askedFor = h.system; search(dir, true); }
}

function view() {
  if (!found) return busy ? { searching: true } : null;
  const system = state.here.system;
  // по пути к цели показываем оставшиеся прыжки
  const options = found.options.map(o => {
    if (system === found.from) return o;
    const i = o.path ? o.path.indexOf(system) : -1;
    return i >= 0 ? { ...o, path: o.path.slice(i + 1), distance: null } : null;
  }).filter(Boolean);
  if (system !== found.from && !options.length) return busy ? { searching: true } : null;
  return { ...found, searching: busy, local: system === found.from ? found.local : state.localStar(),
    plotted: system === found.from ? found.plotted : null, options };
}

const warnings = () => state.away() ? [] : alerts.map(a => a.text);

module.exports = { search, watch, view, routes, warnings };
