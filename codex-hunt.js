// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Охота за записями Кодекса: сводка по регионам, коллекции, маршрут к недостающему и места своих находок.
// Маршрут строится по базе Spansh: туда уходят координаты текущей системы и названия находок.
const state = require('./state.js');
const codex = require('./codex.js');
const regions = require('./codex-regions.js');
const colour = require('./codex-colour.js');
const mapx = require('./mapx.js');
const atlas = require('./atlas.js');

// названия семейств для голоса штурмана
const RU = { Aleoida: 'Алеоиды', Bacterium: 'Бактерии', Cactoida: 'Кактусоиды', Clypeus: 'Клипеусы', Concha: 'Моллюски', Electricae: 'Электрицея',
  Fonticulua: 'Фонтикулы', Frutexa: 'Кустарники', Fumerola: 'Дымники', Fungoida: 'Фунгоиды', Osseus: 'Оссии', Recepta: 'Рецептоиды',
  Stratum: 'Стратумы', Tubus: 'Тубусы', Tussock: 'Дерновины' };

const plain = s => String(s || '').replace(/[’‘]/g, "'");
const named = e => e.variants.filter(v => v.name);
const surface = e => colour.SURFACE.has(e.en);
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
const common = e => sum(e.variants, v => v.count);

/* ---------- сводка по регионам ---------- */
let summary = { version: 0 };
function progress() {
  const { version } = codex.stamp(), here = codex.region();
  if (summary.version !== version || summary.here !== here) {
    const all = codex.entries();
    summary = { version, here, regions: table(all), collections: collections(all, here) };
  }
  return summary;
}

function table(all) {
  const bio = all.filter(e => e.group === 'bio'), geo = all.filter(surface);
  return regions.names().map((name, no) => {
    if (!no || !name) return null;
    const life = bio.filter(e => e.can.includes(no));
    const missing = life.filter(e => !e.regions.includes(no));
    const tints = life.flatMap(named).filter(v => v.can.includes(no) || v.regions.includes(no));
    return { no, name, total: all.filter(e => e.regions.includes(no)).length,
      bio: [life.length - missing.length, life.length], colours: [tints.filter(v => v.regions.includes(no)).length, tints.length],
      geo: [geo.filter(e => e.regions.includes(no)).length, geo.length],
      // проще найти то, что обычно именно здесь: находки в галактике делим на число регионов вида
      easy: missing.map(e => ({ e, n: common(e) * colour.share(e, no) / Math.max(1, e.can.length) })).sort((a, b) => b.n - a.n).map(x => x.e).slice(0, 3).map(e => ({ id: e.id, title: e.ru || e.en, family: e.family, value: e.value })) };
  }).filter(Boolean);
}

/* ---------- коллекции ---------- */
const LEVELS = [['бронза', 0.25], ['серебро', 0.6], ['золото', 1]];
const RARE = ['O', 'B', 'W', 'D', 'N', 'Ae'];
function rank(done, total) {
  const steps = LEVELS.map(([name, part]) => [name, Math.max(1, Math.ceil(total * part))]);
  const level = steps.filter(s => done >= s[1]).length;
  return { level, next: level < 3 ? { name: steps[level][0], left: steps[level][1] - done } : null };
}

function collections(all, no) {
  const out = [], life = all.filter(e => e.group === 'bio');
  const add = (kind, id, title, icon, list, got, hint) => {
    if (!list.length) return;
    const done = list.filter(got).length;
    out.push({ kind, id, title, icon, hint, done, total: list.length, ...rank(done, list.length) });
  };
  const place = regions.names()[no];
  if (place) {
    const local = life.filter(e => e.can.includes(no));
    add('region', 'life' + no, 'Жизнь региона', 'bio', local, e => e.regions.includes(no), 'Все виды, которые встречали в этом регионе.');
    add('region', 'tint' + no, 'Краски региона', 'Tussock', local.flatMap(named).filter(v => v.can.includes(no) || v.regions.includes(no)), v => v.regions.includes(no), 'Все расцветки, известные в этом регионе.');
    add('region', 'geo' + no, 'Геология региона', 'geo', all.filter(surface), e => e.regions.includes(no), 'Фумаролы, гейзеры, выходы газа и лавы. Не каждый тип обязан быть в каждом регионе.');
  }
  const families = [...new Set(life.map(e => e.family))].map(f => life.filter(e => e.family === f));
  add('all', 'herbarium', 'Гербарий', 'bio', families, f => f.some(e => e.found), 'Хотя бы один вид из каждого семейства.');
  add('all', 'regions', 'Дальние края', 'poi', regions.names().map((n, i) => n && i).filter(Boolean), n => all.some(e => e.regions.includes(n)), 'Хотя бы одна запись в каждом регионе галактики.');
  add('all', 'volcano', 'Дыхание планет', 'geo', all.filter(surface), e => !!e.found, 'Все типы фумарол, гейзеров, выходов газа и лавы.');
  const tints = life.flatMap(named), palette = [...new Set(tints.map(v => v.name))];
  add('all', 'rainbow', 'Палитра', 'Tussock', palette, n => tints.some(v => v.name === n && v.found), 'Каждый цвет хотя бы на одном растении.');
  add('all', 'stars', 'Под редкими звёздами', 'sun', RARE, code => tints.some(v => v.by === 'star' && v.code === code && v.found), 'Расцветки у звёзд O, B, Вольфа — Райе, белых карликов, нейтронных и Хербига.');
  const alien = all.filter(e => e.group === 'civ');
  add('all', 'civ', 'Следы чужих', 'civ', alien, e => !!e.found, 'Записи о стражах и таргоидах.');
  for (const list of families) {
    const own = list.flatMap(named), family = list[0].family;
    if (own.length > 3) add('family', 'family' + family, family, family, own, v => v.found, 'Все расцветки семейства в галактике.');
  }
  return out;
}

// штурман поздравляет, когда при нём взята новая ступень
let base = null, seen = '';
function watch(now) {
  const key = codex.stamp().version + '|' + codex.region();
  if (key === seen) return;
  seen = key;
  const list = progress().collections, old = base || new Map(list.map(c => [c.id, c])), up = [];
  for (const c of list) {
    const was = old.get(c.id);
    // большой скачок — это загрузка базы, а не находка
    if (was && c.level > was.level && c.done > was.done && c.done - was.done <= 3) up.push(c);
    old.set(c.id, c);
  }
  base = old;
  const best = up.sort((a, b) => b.level - a.level)[0];
  if (best) state.say('Коллекция «' + (best.kind === 'family' ? (RU[best.id.slice(6)] || best.id.slice(6)) + ': все расцветки' : best.title) + '»: ' + ['', 'бронза', 'серебро', 'золото'][best.level] + '.', true, 'Codex');
}

/* ---------- маршрут охоты ---------- */
const MODES = { goals: 'мои цели', species: 'новые виды региона', colours: 'новые расцветки региона', geo: 'новая геология региона' };
const STOPS = 10, ROUNDS = 5;

// что ищем: номер записи Кодекса → что она закроет
function targets(mode, goals) {
  const no = codex.region(), out = new Map(), all = codex.entries();
  const add = (e, v, key) => out.set(v.id, { key, id: e.id, title: e.ru || e.en, en: e.en, family: e.family, colour: v.name, value: e.value });
  for (const e of all) {
    if (mode === 'goals') { if (goals.includes(e.id)) e.variants.forEach(v => add(e, v, e.id)); }
    else if (mode === 'species') { if (e.group === 'bio' && e.can.includes(no) && !e.regions.includes(no)) e.variants.forEach(v => add(e, v, e.id)); }
    else if (mode === 'geo') { if (surface(e) && !e.regions.includes(no)) e.variants.forEach(v => add(e, v, e.id)); }
    // растущее на поверхности; вид уже есть, не хватает цвета
    else if (e.group === 'bio' && e.regions.includes(no)) for (const v of named(e)) if (v.by && v.can.includes(no) && !v.regions.includes(no)) add(e, v, String(v.id));
  }
  return out;
}

async function ask(filters, pos) {
  const res = await fetch('https://spansh.co.uk/api/bodies/search', { method: 'POST', signal: AbortSignal.timeout(45000),
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'ExplorerHelper personal tool' },
    body: JSON.stringify({ filters, sort: [{ distance: { direction: 'asc' } }], size: 100, page: 0, reference_coords: { x: pos[0], y: pos[1], z: pos[2] } }) });
  if (!res.ok) throw new Error('ответ ' + res.status);
  return (await res.json()).results || [];
}

const away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let running = null, last = null;
function route(mode, goals) {
  if (!MODES[mode]) return Promise.resolve({ error: 'Такого маршрута нет.' });
  if (!state.here.pos) return Promise.resolve({ error: 'Пока неизвестно, где вы. Запустите игру или сделайте прыжок.' });
  const key = mode + '|' + codex.stamp().version + '|' + state.here.pos + '|' + (mode === 'goals' ? goals.join() : '');
  if (last && last.key === key && Date.now() - last.at < 1800000) return Promise.resolve(last.data);
  if (running) return running.key === key ? running.job : Promise.resolve({ error: 'Предыдущий маршрут ещё строится, подождите немного.' });
  const job = build(mode, goals).then(data => { if (!data.error) last = { key, at: Date.now(), data }; return data; })
    .catch(err => { console.error('Маршрут охоты:', err.message); return { error: 'Spansh сейчас не отвечает, попробуйте позже.' }; })
    .finally(() => { running = null; });
  running = { key, job };
  return job;
}

async function build(mode, goals) {
  const pos = state.here.pos, no = codex.region(), local = mode !== 'goals', from = state.here.system, range = state.here.jump || 0;
  const want = targets(mode, goals), need = new Map([...want.values()].map(t => [t.key, t]));
  if (!want.size) return { error: mode === 'goals' ? 'Сначала выберите цели: откройте запись и нажмите «В цели».' : 'В этом регионе такого для вас не осталось.' };
  if (local && !no) return { error: 'Пока неизвестно, в каком вы регионе.' };
  const pool = new Map(), left = new Set(need.keys());
  for (let round = 0; round < ROUNDS && left.size; round++) {
    const open = [...want.values()].filter(t => left.has(t.key));
    const mark = { subtype: [...new Set(open.map(t => t.en))] };
    if (mode === 'colours') mark.variant = [...new Set(open.map(t => t.colour))];
    const filters = { landmarks: [mark] };
    if (local) filters.system_region = { value: [plain(regions.names()[no])] };
    const found = await ask(filters, pos), before = left.size;
    for (const b of found) {
      const at = [b.system_x, b.system_y, b.system_z];
      if (!at.every(Number.isFinite) || (local && regions.at(at) !== no)) continue;
      const items = new Map();
      for (const l of b.landmarks || []) if (want.has(l.id)) items.set(want.get(l.id).key + '|' + l.id, want.get(l.id));
      if (!items.size) continue;
      if (!pool.has(b.system_name)) pool.set(b.system_name, { system: b.system_name, pos: at, bodies: new Map() });
      pool.get(b.system_name).bodies.set(b.name, { name: b.name, ls: Math.round(b.distance_to_arrival || 0), items: [...items.values()] });
      for (const t of items.values()) left.delete(t.key);
    }
    if (left.size === before) break;                 // остального в базе рядом нет
  }
  // выгоднее всего системы, где за короткий путь набирается больше нового
  const stops = [], open = new Set(need.keys());
  let at = pos;
  while (stops.length < STOPS && open.size) {
    let best = null;
    for (const s of pool.values()) {
      const fresh = new Set([...s.bodies.values()].flatMap(b => b.items.map(t => t.key)).filter(k => open.has(k)));
      if (!fresh.size) continue;
      const score = fresh.size / (60 + Math.min(away(at, s.pos), away(pos, s.pos)));
      if (!best || score > best.score) best = { s, fresh, score };
    }
    if (!best) break;
    const bodies = [];
    for (const b of [...best.s.bodies.values()].sort((a, c) => c.items.length - a.items.length || a.ls - c.ls)) {
      // в системе берём столько тел, сколько нужно, чтобы собрать всё новое
      const items = b.items.filter(t => open.has(t.key));
      if (!items.length) continue;
      const titles = new Map();
      for (const t of items) { open.delete(t.key); if (!titles.has(t.id)) titles.set(t.id, { id: t.id, title: t.title, family: t.family, value: t.value, colours: [] }); if (t.colour) titles.get(t.id).colours.push(t.colour); }
      bodies.push({ name: b.name.startsWith(best.s.system) ? b.name.slice(best.s.system.length).trim() || b.name : b.name, ls: b.ls, items: [...titles.values()] });
    }
    stops.push({ name: best.s.system, pos: best.s.pos, bodies });
    pool.delete(best.s.system);
    at = best.s.pos;
  }
  at = pos;
  const list = mapx.order(pos, stops).map(s => {
    const distance = Math.round(away(at, s.pos)); at = s.pos;
    return { ...s, distance, jumps: range ? Math.ceil(distance / range) : 0 };
  });
  return { mode, title: MODES[mode], from, stops: list, total: sum(list, s => s.distance), jumps: sum(list, s => s.jumps), covered: need.size - open.size, wanted: need.size,
    left: [...new Set([...open].map(k => need.get(k).title))].slice(0, 12) };
}

/* ---------- места своих находок и снимки ---------- */
const rad = d => d * Math.PI / 180;
const metres = (a, b, radius) => 2 * radius * Math.asin(Math.min(1, Math.sqrt(Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
  Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2)));
function spots(id) {
  const e = codex.entries().find(x => x.id === id);
  if (!e) return { list: [] };
  const here = state.here.address + ':' + state.here.bodyId, out = [];
  const shown = new Map();
  for (const s of codex.spotsOf(e).sort((a, b) => b.at.localeCompare(a.at))) {
    const key = s.address + ':' + s.bodyId, view = shown.has(key) ? shown.get(key) : atlas.view(key);
    shown.set(key, view);
    // тот же куст, записанный дважды, показываем один раз
    if (out.some(o => o.key === key && metres(o, s, (view && view.radius) || 1e6) < 30)) continue;
    const photos = !view ? [] : view.points.filter(p => p.kind === 'photo' && p.photo &&
      (view.radius && metres(p, s, view.radius) < 400 || Math.abs(Date.parse(p.at) - Date.parse(s.at)) < 600000)).map(p => p.photo);
    out.push({ key, system: s.system, body: (view && view.name) || '', lat: s.lat, lon: s.lon, at: s.at, colour: s.colour, photos: [...new Set(photos)].slice(0, 4), here: key === here });
    if (out.length >= 30) break;
  }
  out.sort((a, b) => b.here - a.here || b.photos.length - a.photos.length || b.at.localeCompare(a.at));
  return { list: out.slice(0, 6), more: Math.max(0, out.length - 6) };
}

module.exports = { progress, watch, route, spots, rank, targets, last: () => last && last.data };
