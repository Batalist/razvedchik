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

// вес — насколько охотно штурман расскажет о находке
const CATS = {
  thargoid: ['Таргоиды', 9], guardian: ['Древние', 9], elw: ['Землеподобные миры', 8], exotic: ['Чёрные дыры и нейтронные звёзды', 8],
  poi: ['Интересные места', 7], ammonia: ['Аммиачные миры', 6], bio: ['Богатая жизнь', 5], water: ['Водные миры', 3],
  trader: ['Торговцы материалами', 2], broker: ['Брокеры технологий', 2]
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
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

async function scan(pos, radius, system) {
  const places = new Map();
  const add = (id, name, at, cat, text, url, extra) => {
    id = String(id);
    let p = places.get(id);
    if (!p) places.set(id, p = { id, name, pos: at, d: round(dist(pos, at)), cats: [], been: galaxy.visited(id) });
    if (!p.cats.some(c => c.k === cat && c.text === text)) p.cats.push({ k: cat, text, url, ...extra });
  };
  const spansh = id => 'https://spansh.co.uk/system/' + id;
  const bodies = async (cat, filters, size, word) => {
    for (const b of (await search('bodies', pos, radius, filters, size)).results || []) {
      const kind = typeof cat === 'function' ? cat(b) : cat;
      const short = String(b.name).replace(b.system_name, '').trim() || 'главная';
      const ls = b.distance_to_arrival ? ', ' + num(b.distance_to_arrival) + ' св. сек' : '';
      add(b.system_id64, b.system_name, [b.system_x, b.system_y, b.system_z], kind, word(b) + ': тело ' + short + ls, spansh(b.system_id64));
    }
  };
  const stations = async (cat, filters, word) => {
    for (const s of (await search('stations', pos, radius, filters, 8)).results || [])
      add(s.system_id64, s.system_name, [s.system_x, s.system_y, s.system_z], cat, word(s) + ': ' + s.name + (s.distance_to_arrival ? ', ' + num(s.distance_to_arrival) + ' св. сек' : ''), spansh(s.system_id64));
  };
  const background = async () => {
    const list = (await search('systems', pos, radius, {}, 500)).results || [];
    return { list, covered: list.length < 500 ? radius : Math.min(radius, list[list.length - 1].distance) };
  };
  const tasks = [
    background(),
    bodies(b => b.subtype === 'Ammonia world' ? 'ammonia' : 'elw', { subtype: { value: ['Earth-like world', 'Ammonia world'] } }, 40,
      b => b.subtype === 'Ammonia world' ? 'Аммиачный мир' : 'Землеподобный мир'),
    bodies('water', { subtype: { value: ['Water world'] } }, 12, () => 'Водный мир'),
    bodies('exotic', { subtype: { value: ['Black Hole', 'Neutron Star'] } }, 20, b => b.subtype === 'Black Hole' ? 'Чёрная дыра' : 'Нейтронная звезда'),
    bodies('bio', { signals: [{ comparison: '<=>', count: [5, 999], name: 'Biological' }] }, 30, b => 'Жизнь, сигналов ' + (((b.signals || []).find(x => x.name === 'Biological') || {}).count || '5+')),
    stations('trader', { material_trader: { value: ['Raw', 'Encoded', 'Manufactured'] } }, s => 'Торговец материалами'),
    stations('broker', { technology_broker: { value: ['Guardian', 'Human'] } }, s => 'Брокер технологий')
  ];
  const done = await Promise.allSettled(tasks);
  const failed = done.filter(x => x.status === 'rejected');
  if (failed.length === done.length) throw failed[0].reason;
  const base = done[0].status === 'fulfilled' ? done[0].value : { list: [], covered: 0 };

  // локальные каталоги: Древние, Таргоиды и интересные места
  const known = sites.get();
  for (const cat of ['guardian', 'thargoid']) for (const s of known[cat] || []) if (dist(pos, s.pos) <= radius)
    add(s.id, s.name, s.pos, cat, CATS[cat][0] + ': ' + ((s.what || []).slice(0, 3).join(', ') || 'сигналы на поверхности') + ((s.bodies || []).length ? ' · тела ' + s.bodies.slice(0, 4).join(', ') : ''),
      'https://signals.canonn.tech/?system=' + encodeURIComponent(s.name));
  const byName = new Map([...places.values()].map(p => [p.name.toLowerCase(), p.id]));
  for (const s of base.list) byName.set(String(s.name).toLowerCase(), String(s.id64));
  for (const p of codex.places()) {
    if (!p.coords || dist(pos, p.coords) > radius) continue;
    const name = p.system || p.name;
    add(byName.get(String(name).toLowerCase()) || 'poi' + p.id, name, p.coords, 'poi', p.name, p.url, { summary: p.summary });
  }

  const unknown = await unknownSystems(base.list, pos, radius).catch(err => { console.error(err.message); return []; });

  return {
    system, pos, radius, covered: Math.round(base.covered), at: Date.now(), partial: failed.length > 0,
    systems: base.list.map(s => [s.name, round(s.x), round(s.y), round(s.z)]),
    places: [...places.values()].sort((a, b) => a.d - b.d),
    unknown
  };
}

/* ---------- маршрут, проложенный в игре ---------- */
function route(dir) {
  try {
    return (JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || []).map(r => ({ name: r.StarSystem, pos: r.StarPos, star: r.StarClass, fuel: state.scoopable(r.StarClass) }));
  } catch { return []; }
}

/* ---------- запуск после прыжка ---------- */
let lastDir = '', first = true;
navigator.init({ CATS, result: () => result, route: () => route(lastDir) });
function watch(dir, force) {
  lastDir = dir;
  const h = state.here, radius = config.scanRadius;
  if (!radius) { if (result) { result = null; doneKey = ''; version++; } return; }
  if (!h.pos || !h.address) return;
  const key = h.address + '/' + radius;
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
  CATS, watch,
  view: (dir, seen) => ({ v: version, busy, error, here: state.here.pos || null, system: state.here.system, route: route(dir), ...(seen === version ? {} : { data: result }) }),
  ask: navigator.ask, talk: navigator.talk, listen: navigator.listen, speaking: navigator.speaking, note: navigator.note
};
