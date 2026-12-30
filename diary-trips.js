// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Экспедиции, карточки записей и маршруты для дневника: всё считается по журналам игры.
const log = require('./diary-log.js');
const regions = require('./codex-regions.js');

const DAY = 86400000;
const BREAK = 5 * DAY;                // перерыв, после которого начинается новая экспедиция
const LEAST = 10;                     // короче десяти прыжков — это не экспедиция
const far = pos => Array.isArray(pos) ? Math.hypot(...pos) : 0;
const num = n => Math.round(n).toLocaleString('ru-RU');

// чем заметнее находка, тем раньше она в списке
const RANK = ['землеподобная планета', 'чёрная дыра', 'аммиачный мир', 'нейтронная звезда', 'звезда Вольфа — Райе', 'водный мир', 'белый карлик', 'пригодна для терраформирования'];
const place = what => { const i = Math.min(...what.map(w => { const k = RANK.indexOf(w); return k < 0 ? 99 : k; })); return Number.isFinite(i) ? i : 99; };
const kindOf = what => /звезда|дыра|карлик/.test(what[0] || '') ? 'star' : 'world';

function finds(list) {
  return list.filter(x => x.kind === 'scan' && x.what.length)
    .map(x => ({ t: x.t, system: x.system, name: x.body, what: x.what[0], fresh: x.fresh, rank: place(x.what) - (x.fresh ? 0.5 : 0), kind: kindOf(x.what) }))
    .sort((a, b) => a.rank - b.rank || (a.t < b.t ? -1 : 1));
}

let trips = null, counted = 0;
function list() {
  if (trips && counted === log.size()) return trips;
  counted = log.size();
  const out = [];
  let cur = null;
  for (const v of log.between('', '~')) {
    if (v.kind !== 'visit') continue;
    const t = Date.parse(v.t);
    if (!cur || t - cur.end > BREAK) { cur = { from: v.t, to: v.t, end: t, jumps: 0, ly: 0, far: 0, edge: null, days: new Set() }; out.push(cur); }
    cur.end = t; cur.to = v.t;
    if (v.arrived) { cur.jumps++; cur.ly += v.jump; }
    cur.days.add(v.t.slice(0, 10));
    if (far(v.pos) > cur.far) { cur.far = far(v.pos); cur.edge = v; }
  }
  // последнее событие вылета бывает позже последнего прыжка: граница — начало следующей экспедиции или сутки
  trips = out.map((x, i) => ({ ...x, until: new Date(Math.min(x.end + DAY, out[i + 1] ? Date.parse(out[i + 1].from) - 1000 : Infinity)).toISOString().slice(0, 19) + 'Z' }))
    .filter(x => x.jumps >= LEAST)
    .map(x => ({ id: x.from, from: x.from, to: x.until, last: x.to, jumps: x.jumps, ly: Math.round(x.ly), far: Math.round(x.far), days: x.days.size, name: autoName(x) }));
  return trips;
}

function autoName(x) {
  if (x.far < 800) return 'Полёты у обитаемых миров';
  const name = regions.names()[regions.at(x.edge.pos)];
  return (name ? 'Поход: ' + name : 'Дальний поход') + ', ' + num(x.far) + ' св. лет от Солнца';
}
const of = t => list().find(x => t >= x.from && t <= x.to) || null;

// маршрут сверху: не больше count точек, повороты и концы сохраняются
function thin(points, count) {
  if (points.length <= count) return points;
  const step = (points.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => points[Math.round(i * step)]);
}

const cache = new Map();
function card(from, to, stats, points = 160) {
  const key = from + '|' + to + '|' + points, now = new Date().toISOString();
  const old = cache.get(key);
  if (old && (to < now || old.size === log.size())) return old.value;
  const facts = log.between(from, to), visits = facts.filter(x => x.kind === 'visit' && x.pos);
  const where = new Map(visits.map(v => [v.system, v.pos]));
  const path = [];
  for (const v of visits) if (!path.length || path[path.length - 1][2] !== v.system) path.push([Math.round(v.pos[0] * 10) / 10, Math.round(v.pos[2] * 10) / 10, v.system]);
  const all = finds(facts), marks = [], seen = new Set();
  const mark = (system, label, kind) => { const p = where.get(system); if (p && !seen.has(system + kind) && marks.length < 40) { seen.add(system + kind); marks.push([p[0], p[2], label, kind]); } };
  for (const f of all.slice(0, 24)) mark(f.system, f.name + ': ' + f.what, f.kind);
  for (const s of facts) if (s.kind === 'sample') mark(s.system, s.system + ': ' + s.name, 'bio');
  const s = stats(from, to);
  const value = { jumps: s.jumps, ly: s.distance, fresh: s.bodies, systems: s.systems, mapped: s.mapped, samples: s.samples, landings: s.landings, earned: s.carto + s.organic,
    first: path.length ? path[0][2] : '', last: path.length ? path[path.length - 1][2] : '', best: all.slice(0, 3).map(({ name, what, fresh, system }) => ({ name, what, fresh, system })), path: thin(path, points), marks };
  cache.set(key, { value, size: log.size() });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return value;
}

// осмысленное название черновика: куда летели и что нашли
function title(from, to, gameDate) {
  const facts = log.between(from, to), path = facts.filter(x => x.kind === 'visit').map(x => x.system);
  const best = finds(facts)[0], short = s => s.length > 34 ? s.slice(0, 33) + '…' : s;
  const jumps = facts.filter(x => x.kind === 'visit' && x.arrived).length;
  const find = best && (best.fresh ? 'первооткрытие, ' : '') + best.what;
  if (jumps && path[0] !== path[path.length - 1]) return (short(path[0]) + ' → ' + short(path[path.length - 1]) + (find ? ': ' + find : '')).slice(0, 120);
  if (jumps) return ('Круг из ' + short(path[0]) + (find ? ': ' + find : '')).slice(0, 120);
  const sample = facts.find(x => x.kind === 'sample'), work = facts.find(x => x.kind === 'delivery'), deal = facts.find(x => x.kind === 'trade');
  if (sample) return ('Биология: ' + sample.name + ', ' + sample.system).slice(0, 120);
  if (work) return ('Стройка в системе ' + work.system).slice(0, 120);
  if (deal) return ('Торговля в системе ' + (deal.system || '')).slice(0, 120);
  return 'Запись, ' + gameDate;
}

// сколько летали по дням: для календаря
let days = null, daysAt = 0;
function calendar() {
  if (days && daysAt === log.size()) return days;
  daysAt = log.size();
  days = {};
  for (const x of log.between('', '~')) {
    const d = x.t.slice(0, 10), v = days[d] || (days[d] = [0, 0]);
    if (x.kind === 'visit' && x.arrived) v[0]++;
    if ((x.kind === 'scan' && x.fresh) || x.kind === 'sample') v[1]++;
  }
  return days;
}

// «в этот день»: сначала прошлые годы, потом полгода, три месяца и месяц назад
function memory(stats, now = new Date()) {
  const back = (years, months) => {
    const d = new Date(Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth() - months, now.getUTCDate()));
    return d.getUTCDate() === now.getUTCDate() ? d.toISOString().slice(0, 10) : '';        // 31-го числа в коротком месяце нет
  };
  const played = calendar();
  for (const [label, day] of [['Год назад', back(1, 0)], ['Два года назад', back(2, 0)], ['Три года назад', back(3, 0)], ['Полгода назад', back(0, 6)], ['Три месяца назад', back(0, 3)], ['Месяц назад', back(0, 1)]]) {
    if (!day || !played[day] || !played[day][0]) continue;
    const from = day + 'T00:00:00Z', to = day + 'T23:59:59Z';
    return { label, day, from, to, card: card(from, to, stats, 60) };
  }
  return null;
}

module.exports = { list, of, card, title, calendar, memory };
