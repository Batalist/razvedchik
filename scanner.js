// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Сканер окрестностей: после прыжка ищет в открытых базах интересные места в заданном радиусе,
// рассказывает о них голосом и отвечает на вопросы. В игре ничего не нажимает.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const galaxy = require('./galaxy.js');
const codex = require('./codex.js');
const sites = require('./sites.js');
const { values: config } = require('./settings.js');
const navigator = require('./navigator/chat.js');
const rank = require('./scan-rank.js');
const own = require('./scan-own.js');
const hunt = require('./codex-hunt.js');
const extra = require('./codex-extra.js');
const regions = require('./codex-regions.js');

// вес каждой категории — в scan-rank.js
const CATS = {
  hunt: ['Нужное для Кодекса'], rule: ['По вашим правилам'], thargoid: ['Таргоиды'], guardian: ['Древние'], elw: ['Землеподобные миры'], exotic: ['Чёрные дыры и нейтронные звёзды'],
  poi: ['Интересные места'], ammonia: ['Аммиачные миры'], bio: ['Богатая жизнь'], terra: ['Терраформируемые миры'], water: ['Водные миры'],
  trader: ['Торговцы материалами'], broker: ['Брокеры технологий']
};
const { dist } = rank;
const round = n => Math.round(n * 10) / 10;
const num = n => Math.round(n).toLocaleString('ru-RU');

const recent = new Map();      // система/радиус -> готовый результат
let result = null, version = 0, busy = false, error = '', doneKey = '', wantedKey = '', failedAt = 0;

// Spansh держат добровольцы: не больше трёх запросов разом, а при отказе «слишком часто» — пауза.
let active = 0, pausedUntil = 0;
const waiting = [];
async function search(kind, pos, radius, filters, size) {
  while (active >= 3) await new Promise(r => waiting.push(r));
  active++;
  try {
    if (Date.now() < pausedUntil) throw new Error('Spansh просил подождать, повторю позже');
    const res = await fetch('https://spansh.co.uk/api/' + kind + '/search', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ExplorerHelper personal tool' },
      body: JSON.stringify({ filters: { distance: { min: '0', max: String(radius) }, ...filters }, sort: [{ distance: { direction: 'asc' } }], size, page: 0,
        reference_coords: { x: pos[0], y: pos[1], z: pos[2] } }), signal: AbortSignal.timeout(40000) });
    if (res.status === 429) pausedUntil = Date.now() + 600000;
    if (!res.ok) throw new Error('Spansh ответил ' + res.status);
    // длинные адреса систем берём строкой, чтобы не терять цифры
    return JSON.parse((await res.text()).replace(/"(id64|system_id64)":\s*(\d+)/g, '"$1":"$2"'));
  } finally {
    active--;
    if (waiting.length) waiting.shift()();
  }
}

/* ---------- системы, о которых в базе ничего нет ----------
   Адрес системы хранит куб, в котором она создана, и номер внутри куба. Номера идут подряд,
   поэтому пропуск в середине — система, которая в игре есть, а в базе нет. */
function boxel(id64) {
  const id = BigInt(id64), mc = Number(id & 7n), bits = 7 - mc;
  let at = 3n;
  const take = n => { const v = Number((id >> at) & ((1n << BigInt(n)) - 1n)); at += BigInt(n); return v; };
  const zb = take(bits), zs = take(7), yb = take(bits), ys = take(6), xb = take(bits), xs = take(7);
  const size = 10 * 2 ** mc, key = String(id & ((1n << at) - 1n));
  const index = Number((id >> at) & ((1n << (55n - at)) - 1n));
  const min = [xs * 1280 + xb * size - 49985, ys * 1280 + yb * size - 40985, zs * 1280 + zb * size - 24105];
  return { key, index, size, min };
}

// Куб целиком спрашиваем у базы по имени («Synuefe EH-L c24-*»): всё, чего в ответе нет, ей неизвестно.
// Ответы хранятся на диске неделю; после прыжка спрашиваем не больше шести новых кубов.
const CUBES = path.join(__dirname, 'cubes.json'), WEEK = 7 * 86400000, NEW_CUBES = 6;
let cubes = new Map();
try { cubes = new Map(JSON.parse(fs.readFileSync(CUBES, 'utf8')).filter(x => Date.now() - x[1].at < WEEK)); } catch {}
async function unknownSystems(list, pos, radius) {
  const boxes = new Map();
  for (const s of list) {
    let b; try { b = boxel(s.id64); } catch { continue; }
    // имя вида «Synuefe HO-W b48-3» подтверждает, что номер прочитан верно
    const m = /^(.* [A-Z]{2}-[A-Z] [a-h](?:\d+-)?)(\d+)$/.exec(s.name);
    if (m && Number(m[2]) === b.index && b.size <= 80) boxes.set(b.key, { ...b, prefix: m[1] });
  }
  const middle = b => dist(pos, b.min.map(v => v + b.size / 2));
  const nearest = [...boxes.values()].filter(b => middle(b) <= radius + b.size).sort((a, b) => middle(a) - middle(b)).slice(0, 36);
  const fresh = b => cubes.has(b.key) && Date.now() - cubes.get(b.key).at < WEEK;
  const ask = nearest.filter(b => !fresh(b)).slice(0, NEW_CUBES);
  await Promise.all(ask.map(async box => {
    const j = await search('systems', pos, 1000, { name: { value: box.prefix + '*' } }, 500).catch(err => (console.error(err.message), {}));
    if (!j.results || j.count > j.results.length) return;
    const seen = [];
    for (const s of j.results) { const b = boxel(s.id64); if (b.key === box.key) seen.push(b.index); }
    cubes.set(box.key, { at: Date.now(), seen });
  }));
  if (ask.length) fs.writeFile(CUBES, JSON.stringify([...cubes].slice(-3000)), () => {});

  const out = [];
  for (const box of nearest) {
    if (!fresh(box)) continue;
    const seen = cubes.get(box.key).seen, have = new Set(seen);
    for (let n = 0, top = Math.max(-1, ...seen); n < top; n++) {
      if (have.has(n) || galaxy.visitedName(box.prefix + n)) continue;
      // точное место неизвестно: ставим внутри куба
      const p = box.min.map((v, k) => v + box.size * (0.2 + 0.6 * (((n + 1) * (k * 37 + 17)) % 101) / 101));
      if (dist(pos, p) <= radius) out.push({ name: box.prefix + n, pos: p, d: Math.round(dist(pos, p)), size: box.size });
    }
  }
  return out.sort((a, b) => a.d - b.d).slice(0, 200);
}

/* ---------- поиск находок ---------- */
const spansh = id => 'https://spansh.co.uk/system/' + id;
const mln = n => (n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн кр';
const sign = (b, name) => ((b.signals || []).find(x => x.name === name) || {}).count;
const KIND = { 'Ammonia world': ['ammonia', 'Аммиачный мир'], 'Earth-like world': ['elw', 'Землеподобный мир'], 'Water world': ['water', 'Водный мир'], 'Black Hole': ['exotic', 'Чёрная дыра'], 'Neutron Star': ['exotic', 'Нейтронная звезда'] };

function collector(pos) {
  const places = new Map(), limits = new Map();
  const add = (id, name, at, cat, text, url, more) => {
    id = String(id);
    let p = places.get(id);
    if (!p) places.set(id, p = { id, name, pos: at, d: round(dist(pos, at)), cats: [], been: galaxy.visited(id) });
    if (!p.cats.some(c => c.k === cat && c.text === text)) p.cats.push({ k: cat, text, url, ...more });
  };
  // describe(тело) → [категория, слова, вес] или пусто, если тело не подходит
  const bodies = async (title, centre, radius, filters, size, describe) => {
    const j = await search('bodies', centre, radius, filters, size), list = j.results || [];
    if (j.count > list.length && list.length) {
      const old = limits.get(title) || { shown: 0, count: 0 };
      limits.set(title, { title, shown: list.length + old.shown, count: j.count + old.count, to: Math.floor(list[list.length - 1].distance) });
    }
    for (const b of list) {
      const found = describe(b);
      if (!found) continue;
      const short = String(b.name).replace(b.system_name, '').trim() || 'главная';
      const ls = b.distance_to_arrival ? ', ' + num(b.distance_to_arrival) + ' св. сек' : '';
      // цена с картографированием, без надбавки первооткрывателя
      const value = Math.round(b.estimated_mapping_value || 0);
      add(b.system_id64, b.system_name, [b.system_x, b.system_y, b.system_z], found[0], found[1] + ': тело ' + short + ls + (value >= 100000 ? ', около ' + mln(value) : ''), spansh(b.system_id64),
        { body: short, ...(value && { value }), ...(found[2] && { w: found[2] }) });
    }
  };
  return { places, limits, add, bodies };
}

const terraWord = b => ['terra', b.subtype === 'Water world' ? 'Терраформируемый водный мир' : 'Терраформируемый мир'];
const lifeWord = b => ['bio', 'Жизнь, сигналов ' + (sign(b, 'Biological') || '5+')];
const LIFE = { signals: [{ comparison: '<=>', count: [5, 999], name: 'Biological' }] }, TERRA = { terraforming_state: { value: ['Terraformable'] } };
const ruleWord = r => b => ['rule', 'Правило «' + r.name + '»' + (r.gMin != null || r.gMax != null ? ', ' + (b.gravity || 0).toFixed(1).replace('.', ',') + ' g' : '') +
  (r.tMin != null || r.tMax != null ? ', ' + num(b.surface_temperature || 0) + ' K' : '')];

// чего не хватает в Кодексе: цели, новые виды, цвета и геология текущего региона
function missing() {
  const no = codex.region(), want = new Map();
  const put = (mode, why, w) => { for (const [id, t] of hunt.targets(mode, extra.goals())) if (!want.has(id)) want.set(id, { ...t, why, w, mode }); };
  put('goals', 'цель', 9);
  if (no) { put('species', 'новый вид', 7); put('colours', 'новый цвет', 5.5); put('geo', 'новая геология', 5); }
  const all = [...want.values()], tints = all.filter(t => t.mode === 'colours'), uniq = (list, k) => [...new Set(list.map(t => t[k]))];
  const queries = [];
  if (all.length > tints.length) queries.push({ landmarks: [{ subtype: uniq(all.filter(t => t.mode !== 'colours'), 'en') }] });
  if (tints.length) queries.push({ landmarks: [{ subtype: uniq(tints, 'en'), variant: uniq(tints, 'colour') }] });
  const describe = b => {
    const same = regions.at([b.system_x, b.system_y, b.system_z]) === no, hits = new Map();
    for (const l of b.landmarks || []) { const t = want.get(l.id); if (t && (t.mode === 'goals' || same)) hits.set(t.title + t.why, t); }
    if (!hits.size) return null;
    const list = [...hits.values()].sort((x, y) => y.w - x.w);
    return ['hunt', 'Для Кодекса: ' + list.slice(0, 3).map(t => t.title + (t.mode === 'colours' ? ' ' + t.colour : '') + ' (' + t.why + ')').join(', ') + (list.length > 3 ? ' и ещё ' + (list.length - 3) : ''), list[0].w];
  };
  return { queries, describe };
}

// местные каталоги: Древние, Таргоиды и интересные места; запросов в сеть не требуют
function catalogues(add, inside, byName) {
  const known = sites.get();
  for (const cat of ['guardian', 'thargoid']) for (const s of known[cat] || []) if (inside(s.pos))
    add(s.id, s.name, s.pos, cat, CATS[cat][0] + ': ' + ((s.what || []).slice(0, 3).join(', ') || 'сигналы на поверхности') + ((s.bodies || []).length ? ' · тела ' + s.bodies.slice(0, 4).join(', ') : ''),
      'https://signals.canonn.tech/?system=' + encodeURIComponent(s.name));
  for (const p of codex.places()) {
    if (!p.coords || !inside(p.coords)) continue;
    const name = p.system || p.name;
    add(byName.get(String(name).toLowerCase()) || 'poi' + p.id, name, p.coords, 'poi', p.name, p.url, { summary: p.summary });
  }
}

async function scan(pos, radius, system) {
  const { places, limits, add, bodies } = collector(pos);
  const stations = async (cat, filters, word) => {
    for (const s of (await search('stations', pos, radius, filters, 8)).results || [])
      add(s.system_id64, s.system_name, [s.system_x, s.system_y, s.system_z], cat, word + ': ' + s.name + (s.distance_to_arrival ? ', ' + num(s.distance_to_arrival) + ' св. сек' : ''), spansh(s.system_id64));
  };
  const background = async () => {
    const list = (await search('systems', pos, radius, {}, 500)).results || [];
    return { list, covered: list.length < 500 ? radius : Math.min(radius, list[list.length - 1].distance) };
  };
  const need = missing(), kind = b => KIND[b.subtype];
  const jobs = [
    ['звёзды и белые пятна', background()],
    ['землеподобные и аммиачные миры', bodies('Землеподобные и аммиачные миры', pos, radius, { subtype: { value: ['Earth-like world', 'Ammonia world'] } }, 100, kind)],
    ['водные миры', bodies('Водные миры', pos, radius, { subtype: { value: ['Water world'] } }, 100, kind)],
    ['терраформируемые миры', bodies('Терраформируемые миры', pos, radius, TERRA, 100, terraWord)],
    ['чёрные дыры и нейтронные звёзды', bodies('Чёрные дыры и нейтронные звёзды', pos, radius, { subtype: { value: ['Black Hole', 'Neutron Star'] } }, 100, kind)],
    ['богатая жизнь', bodies('Богатая жизнь', pos, radius, LIFE, 100, lifeWord)],
    ...need.queries.map(q => ['Кодекс', bodies('Нужное для Кодекса', pos, radius, q, 100, need.describe)]),
    ...own.rules().map(r => ['правило «' + r.name + '»', bodies('Правило «' + r.name + '»', pos, radius, own.filters(r), 50, ruleWord(r))]),
    ['торговцы материалами', stations('trader', { material_trader: { value: ['Raw', 'Encoded', 'Manufactured'] } }, 'Торговец материалами')],
    ['брокеры технологий', stations('broker', { technology_broker: { value: ['Guardian', 'Human'] } }, 'Брокер технологий')]
  ];
  const done = await Promise.allSettled(jobs.map(j => j[1]));
  const failed = jobs.filter((j, i) => done[i].status === 'rejected').map(j => j[0]);
  if (failed.length === done.length) throw done[0].reason;
  const base = done[0].status === 'fulfilled' ? done[0].value : { list: [], covered: 0 };

  const byName = new Map([...places.values()].map(p => [p.name.toLowerCase(), p.id]));
  for (const s of base.list) byName.set(String(s.name).toLowerCase(), String(s.id64));
  catalogues(add, at => dist(pos, at) <= radius, byName);
  const unknown = await unknownSystems(base.list, pos, radius).catch(err => { console.error(err.message); return []; });

  return {
    system, pos, radius, covered: Math.floor(base.covered), at: Date.now(), partial: failed.length > 0, failed: [...new Set(failed)], limits: [...limits.values()],
    systems: base.list.map(s => [s.name, round(s.x), round(s.y), round(s.z)]),
    places: [...places.values()].sort((a, b) => a.d - b.d),
    unknown
  };
}

/* ---------- поиск вдоль маршрута ----------
   Только по кнопке: каждая точка — несколько запросов к базе. Точки через 75 св. лет, шар 45 св. лет
   вокруг каждой закрывает полосу по 25 св. лет в обе стороны от линии. */
const STEP = 75, BALL = 45, ASIDE = 25;
let corridor = null, corridorBusy = null;
function samples(stops, count) {
  const out = [], total = stops.slice(1).reduce((a, s, i) => a + dist(s, stops[i]), 0);
  let next = STEP / 2, gone = 0;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i], len = dist(a, b);
    while (next <= gone + len && out.length < count) { const t = (next - gone) / len; out.push(a.map((v, k) => v + (b[k] - v) * t)); next += STEP; }
    gone += len;
  }
  // короткий остаток в конце пути тоже закрываем
  if (out.length < count && total > out.length * STEP) out.push(stops[stops.length - 1]);
  return { points: out, total, covered: Math.min(total, out.length * STEP) };
}
// часть пути, которую действительно проверили: дальше неё находок не обещаем
function cut(stops, length) {
  const out = [stops[0]];
  let gone = 0;
  for (let i = 1; i < stops.length && gone < length; i++) {
    const len = dist(stops[i - 1], stops[i]), t = len ? Math.min(1, (length - gone) / len) : 1;
    out.push(stops[i - 1].map((v, k) => v + (stops[i][k] - v) * t)); gone += len;
  }
  return out;
}
function along(dir) {
  const h = state.here, list = route(dir), stops = rank.ahead(list, h.pos, h.system);
  if (stops.length < 2) return { error: 'Проложите маршрут на карте галактики в игре.' };
  if (corridorBusy) return {};
  const rules = own.rules(), { points, total, covered } = samples(stops, rules.length > 2 ? 5 : 8), from = h.pos.slice(), system = h.system, path_ = cut(stops, covered);
  const progress = corridorBusy = { done: 0, total: 0 };
  const near = at => rank.aside(at, path_) <= ASIDE;
  (async () => {
    const { places, limits, add, bodies } = collector(from), need = missing(), jobs = [];
    const one = (title, p, filters, size, f) => jobs.push(bodies(title, p, BALL, filters, size, b => near([b.system_x, b.system_y, b.system_z]) ? f(b) : null).finally(() => { progress.done++; }));
    for (const p of points) {
      one('Редкие миры и звёзды', p, { subtype: { value: Object.keys(KIND) } }, 100, b => KIND[b.subtype]);
      one('Терраформируемые миры', p, TERRA, 100, terraWord);
      one('Богатая жизнь', p, LIFE, 50, lifeWord);
      for (const q of need.queries) one('Нужное для Кодекса', p, q, 100, need.describe);
      for (const r of rules) one('Правило «' + r.name + '»', p, own.filters(r), 50, ruleWord(r));
    }
    progress.total = jobs.length;
    const done = await Promise.allSettled(jobs), failed = done.filter(x => x.status === 'rejected').length;
    if (failed === done.length) throw done[0].reason;
    catalogues(add, near, new Map([...places.values()].map(p => [p.name.toLowerCase(), p.id])));
    corridor = { route: true, system, to: list[list.length - 1].name, pos: from, radius: Math.max(50, Math.ceil((Math.max(...path_.map(p => dist(from, p))) + ASIDE) / 25) * 25), at: Date.now(),
      failed: failed ? ['часть запросов (' + failed + ' из ' + done.length + ')'] : [], limits: [...limits.values()],
      total: Math.round(total), covered: Math.round(covered), aside: ASIDE, places: [...places.values()].sort((a, b) => a.d - b.d), systems: [], unknown: [] };
  })().catch(err => { corridor = { route: true, error: 'Не удалось проверить маршрут: ' + err.message, places: [], systems: [], unknown: [], limits: [], failed: [] }; }).finally(() => { corridorBusy = null; version++; });
  return {};
}

/* ---------- маршрут, проложенный в игре ---------- */
function route(dir) {
  try {
    return (JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || []).map(r => ({ name: r.StarSystem, pos: r.StarPos, star: r.StarClass, fuel: state.scoopable(r.StarClass) }));
  } catch { return []; }
}

/* ---------- запуск после прыжка ---------- */
let lastDir = '', first = true;
// лишние прыжки до находки: с маршрутом — крюк, без него — путь в одну сторону
function detours() {
  const h = state.here, stops = rank.ahead(route(lastDir), h.pos, h.system);
  return { onRoute: stops.length > 1, of: p => rank.detour(p.pos, stops, h.pos, h.jump) };
}
navigator.init({ CATS, result: () => result, route: () => route(lastDir), detours, isHidden: own.isHidden, corridor: () => corridor && !corridor.error ? corridor : null });
function watch(dir, force) {
  lastDir = dir;
  own.watch();
  const h = state.here, radius = config.scanRadius;
  if (!radius) { if (result) { result = null; doneKey = ''; version++; } return; }
  if (!h.pos || !h.address) return;
  const key = h.address + '/' + radius + '/' + own.key();
  if (busy || (!force && (key === doneKey || (key === wantedKey && Date.now() - failedAt < 60000)))) return;
  busy = true; wantedKey = key; error = ''; version++;
  const jumped = !first && !doneKey.startsWith(h.address + '/');
  first = false;
  const old = !force && recent.get(key);
  (old && Date.now() - old.at < 1800000 ? Promise.resolve(old) : scan(h.pos.slice(), radius, h.system)).then(r => {
    if (!r.partial) recent.set(key, r);
    if (recent.size > 30) recent.delete(recent.keys().next().value);
    result = r; doneKey = key; busy = false; version++;
    if (jumped && h.address === key.split('/')[0] && Date.now() - navigator.spokenAt() >= config.scanEvery * 60000) navigator.announce().catch(err => console.error(err.message));
  }, err => { error = 'Не удалось просканировать: ' + err.message; failedAt = Date.now(); busy = false; version++; });
}

module.exports = {
  watch, along, own: own.action,
  view: (dir, seen) => {
    const v = version * 100000 + own.stamp();
    return { v, busy, error, here: state.here.pos || null, system: state.here.system, jump: state.here.jump || 0, along: corridorBusy, route: route(dir), ...(seen === v ? {} : { data: result, corridor, own: own.view(), types: own.types }) };
  },
  ask: navigator.ask, talk: navigator.talk, listen: navigator.listen, speaking: navigator.speaking, note: navigator.note
};
