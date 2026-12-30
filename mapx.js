// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Дополнения обзорной карты: куда вернуться, непроданные данные, регионы, план экспедиции и история системы.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const bio = require('./bio.js');
const values = require('./values.js');
const galaxy = require('./galaxy.js');
const regions = require('./codex-regions.js');
const codex = require('./codex.js');

const PLAN = path.join(__dirname, 'expedition.json');
const DIARY = path.join(__dirname, 'diary.json');

const visits = new Map();     // название системы -> времена прибытия
const photos = new Map();     // название системы -> снимки из игры
const bodies = new Map();     // адрес/тело -> что с данными и жизнью
const docks = new Map();      // станции, где можно сдать данные
const prices = new Map();     // цены видов по прошлым продажам
let organic = [];             // собранные и ещё не сданные образцы
let docked = null;

const body = key => { if (!bodies.has(key)) bodies.set(key, { scan: '', map: '', genera: [], done: new Set() }); return bodies.get(key); };
const latin = s => String(s || '').split(' ').pop();
const sell = names => {
  const sold = new Set(names.filter(Boolean).map(n => String(n).toLowerCase()));
  const list = galaxy.all();
  for (const [key, b] of bodies) {
    const s = list.get(key.split('/')[0]);
    if (!s || !sold.has(s.name.toLowerCase())) continue;
    if (b.scan === 'new') b.scan = 'sold';
    if (b.map === 'new') b.map = 'sold';
  }
};

function handle(e) {
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump': {
      const list = visits.get(e.StarSystem) || [];
      const at = Date.parse(e.timestamp);
      if (!list.length || at - list[list.length - 1] > 600000) { list.push(at); visits.set(e.StarSystem, list); }
      break;
    }
    case 'Screenshot': {
      if (!e.System || !e.Filename) break;
      const list = photos.get(e.System) || [];
      list.push({ id: 'g/' + path.win32.basename(e.Filename), at: e.timestamp, body: e.Body || '' });
      photos.set(e.System, list.slice(-60));
      break;
    }
    case 'Scan': if (e.StarType || e.PlanetClass) { const b = body(e.SystemAddress + '/' + e.BodyID); b.scan = b.scan || 'new'; b.footfalled = e.WasFootfalled; } break;
    case 'SAAScanComplete': { const b = body(e.SystemAddress + '/' + e.BodyID); b.map = b.map || 'new'; break; }
    case 'SAASignalsFound': if (e.Genuses) body(e.SystemAddress + '/' + e.BodyID).genera = e.Genuses.map(g => [bio.genusOf(g.Genus), g.Genus_Localised || '']); break;
    case 'ScanOrganic': {
      if (e.ScanType !== 'Analyse') break;
      const b = body(e.SystemAddress + '/' + e.Body), genus = bio.genusOf(e.Genus);
      b.done.add(genus || e.Species);
      const known = bio.list.find(x => x.genus === genus && x.name === latin(e.Species_Localised));
      organic.push({ species: e.Species, name: e.Species_Localised || e.Species, address: String(e.SystemAddress),
        value: prices.get(e.Species) || (known && known.value) || 0, bonus: b.footfalled === false });
      break;
    }
    case 'SellOrganicData':
      for (const x of e.BioData || []) {
        if (x.Value) prices.set(x.Species, x.Value);
        const i = organic.findIndex(o => o.species === x.Species);
        if (i >= 0) organic.splice(i, 1);
      }
      if (docked) docked.soldBio = true;
      break;
    case 'SellExplorationData': sell([...(e.Systems || []), ...(e.Discovered || [])]); if (docked) docked.soldCarto = true; break;
    case 'MultiSellExplorationData': sell((e.Discovered || []).map(x => x.SystemName)); if (docked) docked.soldCarto = true; break;
    case 'Docked': {
      docked = null;
      if (e.StationType === 'FleetCarrier' || !e.StationName) break;
      const services = e.StationServices || [], old = docks.get(e.MarketID) || {};
      docks.set(e.MarketID, docked = { ...old, name: String(e.StationName_Localised || e.StationName), system: e.StarSystem, address: String(e.SystemAddress),
        ls: Math.round(e.DistFromStarLS || 0), carto: services.includes('exploration'), bio: services.includes('vistagenomics') });
      break;
    }
    case 'Undocked': docked = null; break;
    case 'Died':                       // несданные данные пропадают
      organic = [];
      for (const b of bodies.values()) { if (b.scan === 'new') b.scan = ''; if (b.map === 'new') b.map = ''; }
      break;
  }
}

const away = (a, b) => a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : null;
const shortName = (s, b) => b.name && b.name.startsWith(s.name) ? b.name.slice(s.name.length).trim() || 'главная' : b.name || '';
const price = (b, mapped) => b.kind === 'star' ? values.star(b.type, b.mass, !b.discovered) :
  values.planet(b.type, b.mass, b.terraform, { first: !b.discovered, firstMap: !b.mappedBefore, mapped, efficient: true });
const cheapest = genus => Math.min(...bio.list.filter(x => x.genus === genus).map(x => x.value), Infinity);

// системы, где остались несобранные растения или неотсканированные с поверхности ценные планеты
function todo() {
  const out = [];
  for (const s of galaxy.all().values()) {
    if (!s.pos || !s.name) continue;
    const plants = [], maps = [];
    let value = 0;
    for (const b of s.bodies.values()) {
      const own = bodies.get(s.id + '/' + b.id);
      const done = own ? own.done.size : [...s.organics.values()].filter(o => o.body === b.id).length;
      const left = (b.bio || 0) - done;
      if (left > 0 && b.kind !== 'star') {
        const genera = (own ? own.genera : []).filter(g => !own.done.has(g[0]));
        const low = genera.map(g => cheapest(g[0])).filter(Number.isFinite).sort((x, y) => x - y).slice(0, left);
        const sum = low.reduce((a, x) => a + x, 0) + (left - low.length) * 1000000;
        value += sum;
        plants.push({ body: shortName(s, b), left, genera: genera.map(g => g[1]).filter(Boolean), value: sum, ls: Math.round(b.ls || 0) });
      }
      if (b.kind === 'planet' && b.type && !b.mapped) {
        const full = price(b, true);
        if (full >= 500000) {
          const gain = full - price(b, false);
          value += gain;
          maps.push({ body: shortName(s, b), type: b.type, value: gain, ls: Math.round(b.ls || 0) });
        }
      }
    }
    if (plants.length || maps.length) out.push({ id: s.id, name: s.name, pos: s.pos, value, plants, maps, distance: away(s.pos, state.here.pos) });
  }
  return out;
}

function unsold() {
  const carto = new Map(), list = galaxy.all();
  for (const [key, own] of bodies) {
    if (own.scan !== 'new' && own.map !== 'new') continue;
    const [address, id] = key.split('/'), s = list.get(address), b = s && s.bodies.get(Number(id));
    if (!b || !b.type) continue;
    const value = own.scan === 'new' ? price(b, own.map === 'new' && b.kind === 'planet') : b.kind === 'planet' ? price(b, true) - price(b, false) : 0;
    const row = carto.get(address) || { name: s.name, value: 0, bodies: 0 };
    row.value += value; row.bodies++;
    carto.set(address, row);
  }
  const systems = [...carto.values()].sort((a, b) => b.value - a.value);
  const samples = organic.map(o => ({ name: o.name, system: (list.get(o.address) || {}).name || '', value: o.value * (o.bonus ? 5 : 1) })).sort((a, b) => b.value - a.value);
  const nearest = test => [...docks.values()].filter(test).map(d => ({ name: d.name, system: d.system, ls: d.ls, distance: away((list.get(d.address) || {}).pos, state.here.pos) }))
    .filter(d => d.distance != null).sort((a, b) => a.distance - b.distance || a.ls - b.ls).slice(0, 3);
  const total = x => x.reduce((a, y) => a + y.value, 0);
  return { carto: { value: total(systems), count: systems.length, systems: systems.slice(0, 40), places: nearest(d => d.carto || d.soldCarto) },
    bio: { value: total(samples), items: samples, places: nearest(d => d.bio || d.soldBio) } };
}

// итог для вкладки «Разведка» и плашки; список тел длинный, поэтому считается не чаще раза в три секунды
let brief = { at: 0 };
state.onUnsold(() => {
  if (Date.now() - brief.at > 3000) {
    const u = unsold();
    brief = { at: Date.now(), value: { carto: u.carto.value, systems: u.carto.count, organic: u.bio.value, samples: u.bio.items.length } };
  }
  return brief.value;
});

/* ---------- регионы ---------- */
let outline = null;
// границы: карта регионов прореживается и остаются только стыки разных областей
function borders() {
  const rows = regions.grid();
  if (!rows) return null;
  if (outline) return outline;
  const STEP = 4, N = Math.ceil(rows.length / STEP), cell = 4096 / 83 * STEP;
  const grid = Array.from({ length: N }, (_, z) => {
    const row = rows[z * STEP] || [], line = new Array(N).fill(0);
    let x = 0, i = 0;
    for (const [length, region] of row) { for (const end = x + length; i < N && i * STEP < end; i++) line[i] = region; x += length; }
    return line;
  });
  const lines = [], wx = x => Math.round(x * cell - 49985), wz = z => Math.round(z * cell - 24105);
  for (let x = 1; x < N; x++) for (let z = 0, from = -1; z <= N; z++) {
    const edge = z < N && grid[z][x] !== grid[z][x - 1];
    if (edge && from < 0) from = z;
    if (!edge && from >= 0) { lines.push([wx(x), wz(from), wx(x), wz(z)]); from = -1; }
  }
  for (let z = 1; z < N; z++) for (let x = 0, from = -1; x <= N; x++) {
    const edge = x < N && grid[z][x] !== grid[z - 1][x];
    if (edge && from < 0) from = x;
    if (!edge && from >= 0) { lines.push([wx(from), wz(z), wx(x), wz(z)]); from = -1; }
  }
  const sums = new Map();
  grid.forEach((row, z) => row.forEach((r, x) => { if (!r) return; const a = sums.get(r) || [0, 0, 0]; a[0] += x + 0.5; a[1] += z + 0.5; a[2]++; sums.set(r, a); }));
  const labels = [...sums].map(([no, [x, z, n]]) => [no, wx(x / n), wz(z / n)]);
  return outline = { lines, labels };
}

const missing = (entries, no) => entries.filter(e => e.can.includes(no) && !e.regions.includes(no));
function regionList() {
  const map = borders();
  if (!map) { regions.ensure(); return { ready: false }; }
  const count = new Map(), entries = codex.entries(), names = regions.names();
  for (const s of galaxy.all().values()) { const no = s.pos && s.name ? regions.at(s.pos) : 0; if (no) count.set(no, (count.get(no) || 0) + 1); }
  return { ready: true, ...map, here: regions.at(state.here.pos),
    list: names.map((name, no) => ({ no, name, systems: count.get(no) || 0, found: entries.filter(e => e.regions.includes(no)).length, missing: missing(entries, no).length }))
      .filter(r => r.no && r.name) };
}
const regionMissing = no => missing(codex.entries(), no).map(e => ({ name: e.ru || e.en, family: e.family, group: e.group, value: e.value })).sort((a, b) => b.value - a.value);

/* ---------- план экспедиции ---------- */
function load() {
  try { const d = JSON.parse(fs.readFileSync(PLAN, 'utf8')); return Array.isArray(d.targets) ? d.targets : []; }
  catch (err) { if (err.code === 'ENOENT') return []; throw err; }        // повреждённый файл не перезаписывается
}
const store = targets => fs.writeFileSync(PLAN, JSON.stringify({ targets }, null, 2));

// порядок облёта: сначала всегда ближайшая цель, потом развороты участков, пока путь укорачивается
function order(start, list) {
  const left = list.slice(), out = [];
  let at = start || (left[0] && left[0].pos);
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (away(at, left[i].pos) < away(at, left[best].pos)) best = i;
    out.push(left[best]); at = left.splice(best, 1)[0].pos;
  }
  const point = i => i < 0 ? start || out[0].pos : out[i].pos;
  for (let again = true, round = 0; again && round < 20; round++) {
    again = false;
    for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) {
      const before = away(point(i - 1), point(i)) + (j + 1 < out.length ? away(point(j), point(j + 1)) : 0);
      const after = away(point(i - 1), point(j)) + (j + 1 < out.length ? away(point(i), point(j + 1)) : 0);
      if (after < before - 0.001) { out.splice(i, j - i + 1, ...out.slice(i, j + 1).reverse()); again = true; }
    }
  }
  return out;
}

function expedition() {
  const all = load().map(t => ({ ...t, done: (visits.get(t.name) || []).some(at => at >= t.added - (t.back ? 0 : 60000)) || (!t.back && t.name === state.here.system) }));
  let at = state.here.pos, total = 0, jumps = 0;
  const range = state.here.jump || 0;
  // система, где командир сейчас и куда хочет вернуться, ставится в конец
  const left = all.filter(t => !t.done), stay = left.filter(t => t.name === state.here.system);
  const route = order(at, left.filter(t => !stay.includes(t))).concat(stay).map(t => {
    const distance = away(at, t.pos) || 0, n = range ? Math.ceil(distance / range) : 0;
    at = t.pos; total += distance; jumps += n;
    return { name: t.name, pos: t.pos, distance, jumps: n };
  });
  return { route, done: all.filter(t => t.done).map(t => t.name), total, jumps, range, from: state.here.pos };
}

function change(data) {
  let targets = load();
  if (data.add) {
    const name = String(data.add.name || '').slice(0, 100), pos = data.add.pos;
    const back = name === state.here.system;           // из этой системы ещё не улетели: цель выполнится при следующем прибытии
    if (back) targets = targets.filter(t => t.name !== name);
    if (name && Array.isArray(pos) && pos.length === 3 && pos.every(Number.isFinite) && !targets.some(t => t.name === name) && targets.length < 100) targets.push({ name, pos, added: Date.now(), ...(back && { back }) });
  } else if (data.remove) targets = targets.filter(t => t.name !== data.remove);
  else if (data.clear === 'done') { const done = new Set(expedition().done); targets = targets.filter(t => !done.has(t.name)); }
  else if (data.clear === 'all') targets = [];
  store(targets);
  return expedition();
}

/* ---------- история системы ---------- */
function history(id) {
  const s = galaxy.all().get(String(id));
  if (!s) return { visits: [], finds: [], codex: [], photos: [], diary: [] };
  const times = visits.get(s.name) || [];
  let entries = [];
  try { entries = JSON.parse(fs.readFileSync(DIARY, 'utf8')).entries || []; } catch {}
  const inside = x => {
    const from = Date.parse(x.from), to = Date.parse(x.to);
    return from && to && to - from <= 8 * 86400000 && times.some(t => t >= from && t <= to);
  };
  return {
    visits: times.slice(-12).reverse(), total: times.length,
    finds: [...s.organics.values()].map(o => ({ name: o.name, body: shortName(s, s.bodies.get(o.body) || {}) })),
    codex: [...s.codex],
    photos: (photos.get(s.name) || []).slice(-12).reverse(),
    diary: entries.filter(x => inside(x) || String(x.title + ' ' + x.text).includes(s.name)).slice(-6).reverse()
      .map(x => ({ title: x.title, text: x.text, date: x.created }))
  };
}

module.exports = { order, handle, todo, unsold, regionList, regionMissing, expedition, change, history };
