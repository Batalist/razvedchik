// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Данные для карт: весь путь командира из журналов, устройство систем, интересные места и личные метки.
// Чего не хватает по системе, берётся из открытой базы Spansh.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const values = require('./values.js');
const sites = require('./sites.js');

const MARKS = path.join(__dirname, 'marks.json');
let marks = {};
try { marks = JSON.parse(fs.readFileSync(MARKS, 'utf8')); } catch {}

const systems = new Map();   // адрес -> всё, что известно о системе
const jumps = [];            // [адрес, время в секундах, длина прыжка]
const deaths = [];           // [адрес, время]
const byName = new Map();
let last = '', carrier = '', version = 1;

function get(address, name) {
  const id = String(address);
  let s = systems.get(id);
  if (!s) systems.set(id, s = { id, name: '', pos: null, star: '', visits: 0, first: 0, last: 0, count: 0,
    bodies: new Map(), organics: new Map(), codex: new Set(), stations: new Map() });
  if (name && !s.name) { s.name = name; byName.set(name.toLowerCase(), s); }
  return s;
}
// следы Древних и Таргоидов из собственных журналов
const traces = { guardian: new Map(), thargoid: new Map() };   // группа -> адрес -> что замечено
function trace(group, address, what) {
  if (!address) return;
  const id = String(address);
  if (!traces[group].has(id)) traces[group].set(id, new Set());
  if (!traces[group].get(id).has(what)) { traces[group].get(id).add(what); version++; }
}
const body = (s, id) => { if (!s.bodies.has(id)) s.bodies.set(id, { id }); return s.bodies.get(id); };

function fromScan(e) {
  const star = !!e.StarType;
  return {
    name: e.BodyName, kind: star ? 'star' : 'planet', type: star ? e.StarType : e.PlanetClass,
    parents: (e.Parents || []).map(p => Object.values(p)[0]), ls: e.DistanceFromArrivalLS || 0,
    radius: (e.Radius || 0) / 1000, mass: star ? e.StellarMass : e.MassEM, temp: e.SurfaceTemperature || 0,
    gravity: star ? 0 : (e.SurfaceGravity || 0) / 9.80665, pressure: (e.SurfacePressure || 0) / 101325,
    atmosphere: e.Atmosphere || '', volcanism: e.Volcanism || '', landable: !!e.Landable, terraform: !!e.TerraformState,
    period: (e.OrbitalPeriod || 0) / 86400, sma: (e.SemiMajorAxis || 0) / 149597870700, ecc: e.Eccentricity || 0,
    inc: e.OrbitalInclination || 0, argp: e.Periapsis || 0, node: e.AscendingNode || 0, anom: e.MeanAnomaly || 0,
    epoch: Date.parse(e.timestamp) || 0, rotation: (e.RotationPeriod || 0) / 86400, locked: !!e.TidalLock,
    rings: (e.Rings || []).map(r => ({ name: r.Name, type: String(r.RingClass || '').replace('eRingClass_', '') })),
    materials: (e.Materials || []).map(m => [m.Name_Localised || m.Name, m.Percent]),
    discovered: !!e.WasDiscovered, mappedBefore: !!e.WasMapped, footfalled: e.WasFootfalled, source: 'scan'
  };
}

function handle(e) {
  const time = Math.round((Date.parse(e.timestamp) || 0) / 1000);
  if (e.event === 'FSSBodySignals' || e.event === 'SAASignalsFound') for (const x of e.Signals || []) {
    if (/Guardian/.test(x.Type)) trace('guardian', e.SystemAddress, 'сигналы на ' + e.BodyName);
    if (/Thargoid/.test(x.Type)) trace('thargoid', e.SystemAddress, 'сигналы на ' + e.BodyName);
  }
  if (e.event === 'CodexEntry' && /Guardian|Ancient|Thargoid/i.test(e.Name)) trace(/Thargoid/i.test(e.Name) ? 'thargoid' : 'guardian', e.SystemAddress, e.Name_Localised || e.Name);
  if (e.event === 'ApproachSettlement' && /^\$Ancient/i.test(e.Name)) trace('guardian', e.SystemAddress, 'руины или постройка на ' + e.BodyName);
  if (e.ThargoidWar) trace('thargoid', e.SystemAddress, 'шла война с Таргоидами');
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump': {
      const s = get(e.SystemAddress, e.StarSystem);
      s.pos = e.StarPos || s.pos;
      if (e.event === 'CarrierJump') carrier = s.id;
      if (s.id !== last) {
        last = s.id; s.visits++; s.first = s.first || time; s.last = time;
        jumps.push([s.id, time, e.JumpDist || 0]); version++;
      }
      break;
    }
    case 'StartJump': if (e.StarClass) get(e.SystemAddress, e.StarSystem).star = e.StarClass; break;
    case 'FSSDiscoveryScan': get(e.SystemAddress, e.SystemName).count = e.BodyCount; break;
    case 'Scan': {
      if (!e.StarType && !e.PlanetClass) break;
      const s = get(e.SystemAddress, e.StarSystem), b = body(s, e.BodyID);
      Object.assign(b, fromScan(e));
      if (e.StarType && !e.DistanceFromArrivalLS) s.star = e.StarType;
      version++;
      break;
    }
    case 'FSSBodySignals': case 'SAASignalsFound': {
      const b = body(get(e.SystemAddress), e.BodyID);
      b.name = b.name || e.BodyName;
      b.own = true;
      for (const x of e.Signals || []) {
        if (/Biological/.test(x.Type)) b.bio = x.Count;
        if (/Geological/.test(x.Type)) b.geo = x.Count;
      }
      if (e.Genuses) b.genuses = e.Genuses.map(g => g.Genus_Localised || '').filter(Boolean);
      version++;
      break;
    }
    case 'SAAScanComplete': { const b = body(get(e.SystemAddress), e.BodyID); b.name = b.name || e.BodyName; b.mapped = true; version++; break; }
    case 'ScanOrganic':
      if (e.ScanType === 'Analyse') { get(e.SystemAddress).organics.set(e.Body + '/' + e.Species, { body: e.Body, name: e.Species_Localised || e.Species }); version++; }
      break;
    case 'CodexEntry': if (e.SystemAddress) { get(e.SystemAddress, e.System).codex.add(e.Name_Localised || e.Name); version++; } break;
    case 'Docked':
      if (e.SystemAddress && e.StationType !== 'FleetCarrier') get(e.SystemAddress, e.StarSystem).stations.set(e.StationName,
        { name: String(e.StationName_Localised || e.StationName).replace(/^\$EXT_PANEL_ColonisationShip;?\s*/i, 'Корабль колонизации '), type: e.StationType, ls: Math.round(e.DistFromStarLS || 0) });
      break;
    case 'Died': if (last) { deaths.push([last, time]); version++; } break;
  }
}

const worth = b => !b.type ? 0 : b.kind === 'star' ? values.star(b.type, b.mass, !b.discovered) :
  values.planet(b.type, b.mass, b.terraform, { first: !b.discovered, firstMap: !b.mappedBefore, mapped: !!b.mapped, efficient: true });

function summary(s) {
  let elw = 0, bio = 0, geo = 0, value = 0, firsts = 0, best = 0, scanned = 0, landable = 0, earth = 0;
  for (const b of s.bodies.values()) {
    bio += b.bio || 0; geo += b.geo || 0;
    if (!b.type) continue;
    scanned++; const v = worth(b); value += v; best = Math.max(best, v);
    if (b.source === 'scan' && !b.discovered) firsts++;
    if (b.landable) landable++;
    if (/Earthlike|Water world|Ammonia world/.test(b.type)) earth++;
    if (b.type === 'Earthlike body') elw++;
  }
  return { bio, geo, value: Math.round(value), firsts, scanned, landable, earth, elw };
}

const nameOf = id => (systems.get(id) || {}).name || '';
function navRoute(dir) {
  try {
    return (JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || [])
      .map(r => ({ name: r.StarSystem, pos: r.StarPos, star: r.StarClass }));
  } catch { return []; }
}

// каталог плюс то, что встретилось в ваших полётах
function known(group) {
  const all = new Map(sites.get()[group].map(x => [x.id, [x.id, x.name, x.pos[0], x.pos[1], x.pos[2], x.what, x.bodies, [], x.info || []]]));
  for (const [id, what] of traces[group]) {
    const s = systems.get(id);
    if (!all.has(id) && s && s.pos && s.name) all.set(id, [id, s.name, s.pos[0], s.pos[1], s.pos[2], [], [], [], []]);
    if (all.has(id)) all.get(id)[7] = [...what];
  }
  return [...all.values()];
}

// вся галактическая карта одним ответом
function galaxy(dir, places) {
  const list = [...systems.values()].filter(s => s.pos && s.name);
  const index = new Map(list.map((s, i) => [s.id, i]));
  return {
    version, jump: state.here.jump || 0, here: index.get(state.here.address) ?? -1, carrier: index.get(carrier) ?? -1,
    systems: list.map(s => {
      const x = summary(s);
      return [s.id, s.name, s.pos[0], s.pos[1], s.pos[2], s.star, s.visits, s.first, s.last, x.scanned, s.count, x.bio, x.geo,
        x.value, x.firsts, s.organics.size, s.codex.size, s.stations.size, x.earth, x.elw,
        [...s.bodies.values()].filter(b => b.type === 'Earthlike body').map(b => [String(b.name || '').replace(s.name, '').trim() || 'главная', Math.round(b.ls || 0), b.gravity || 0, Math.round(b.temp || 0)])];
    }),
    path: jumps.filter(j => index.has(j[0])).sort((a, b) => a[1] - b[1]).map(j => [index.get(j[0]), j[1], Math.round(j[2] * 10) / 10]),
    deaths: deaths.filter(d => index.has(d[0])).map(d => [index.get(d[0]), d[1]]),
    marks, route: navRoute(dir), guardian: known('guardian'), thargoid: known('thargoid'), sitesUpdated: sites.get().updated,
    places: places.map(p => [p.name, p.type, p.coords[0], p.coords[1], p.coords[2], p.system, p.summary, p.url])
  };
}

/* ---------- устройство одной системы ---------- */
const CLASS = { 'High metal content world': 'High metal content body', 'Metal-rich body': 'Metal rich body', 'Rocky Ice world': 'Rocky ice body', 'Earth-like world': 'Earthlike body' };
const STAR = t => { const m = /^([OBAFGKMLTY]) \(/.exec(t || ''); if (m) return m[1]; if (/White Dwarf \((\w+)\)/.test(t)) return RegExp.$1; if (/Neutron/.test(t)) return 'N'; if (/Black Hole/.test(t)) return 'H'; if (/T Tauri/.test(t)) return 'TTS'; return String(t || '').split(' ')[0]; };

function fromSpansh(x) {
  const star = x.type === 'Star', sig = x.signals || {};
  const count = re => Object.entries(sig.signals || {}).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0);
  return {
    name: x.name, kind: star ? 'star' : 'planet', type: star ? STAR(x.subType) : CLASS[x.subType] || x.subType,
    parents: (x.parents || []).map(p => Object.values(p)[0]), ls: x.distanceToArrival || 0,
    radius: x.radius || (x.solarRadius || 0) * 695700, mass: star ? x.solarMasses : x.earthMasses, temp: x.surfaceTemperature || 0,
    gravity: star ? 0 : x.gravity || 0, pressure: x.surfacePressure || 0,
    atmosphere: /^no /i.test(x.atmosphereType || '') ? '' : x.atmosphereType || '', volcanism: /^no /i.test(x.volcanismType || '') ? '' : x.volcanismType || '',
    landable: !!x.isLandable, terraform: /Terraform|Candidate/i.test(x.terraformingState || '') && !/Not /i.test(x.terraformingState),
    period: x.orbitalPeriod || 0, sma: x.semiMajorAxis || 0, ecc: x.orbitalEccentricity || 0, inc: x.orbitalInclination || 0,
    argp: x.argOfPeriapsis || 0, node: x.ascendingNode || 0, anom: x.meanAnomaly || 0, epoch: Date.parse(x.updateTime) || 0,
    rotation: x.rotationalPeriod || 0, locked: !!x.rotationalPeriodTidallyLocked,
    rings: (x.rings || x.belts || []).map(r => ({ name: r.name, type: r.type || '' })),
    materials: Object.entries(x.materials || {}), bio: count(/Biological/), geo: count(/Geological/), source: 'base'
  };
}

const RU = { Independent: 'Независимая', Federation: 'Федерация', Empire: 'Империя', Alliance: 'Альянс',
  Corporate: 'Корпорация', Democracy: 'Демократия', Dictatorship: 'Диктатура', Patronage: 'Патронаж', Feudal: 'Феодализм', Anarchy: 'Анархия', Confederacy: 'Конфедерация', Cooperative: 'Кооператив', Communism: 'Коммунизм', Theocracy: 'Теократия', 'Prison colony': 'Тюремная колония', None: 'нет',
  Refinery: 'Переработка', Extraction: 'Добыча', Industrial: 'Промышленность', Agriculture: 'Сельское хозяйство', 'High Tech': 'Высокие технологии', Military: 'Военная', Tourism: 'Туризм', Service: 'Услуги', Terraforming: 'Терраформирование', Colony: 'Колония', 'Private Enterprise': 'Частное предприятие', Rescue: 'Спасательная служба', Damaged: 'Повреждена', Repair: 'Ремонт', Prison: 'Тюрьма',
  Low: 'низкая', Medium: 'средняя', High: 'высокая' };
const ru = v => RU[v] || v || '';

const cache = new Map();   // адрес -> { at, system }
async function remote(id) {
  const old = cache.get(id);
  if (old && Date.now() - old.at < (old.system ? 3600000 : 120000)) return old.system;
  let system = null;
  try {
    const res = await fetch('https://spansh.co.uk/api/dump/' + id, { signal: AbortSignal.timeout(20000) });
    if (res.ok) system = (await res.json()).system || null;
    else if (res.status === 404) system = {};
  } catch (err) { console.error('Spansh:', err.message); }
  if (cache.size > 30) cache.clear();
  cache.set(id, { at: Date.now(), system });
  return system;
}

async function system(id) {
  let s = systems.get(String(id)) || (String(id) === state.here.address ? get(id, state.here.system) : null);
  if (!s) {
    // систему из каталога можно посмотреть, даже если вы там не были
    const x = [...sites.get().guardian, ...sites.get().thargoid].find(x => x.id === String(id));
    if (x) s = { id: x.id, name: x.name, pos: x.pos, count: 0, bodies: new Map(), organics: new Map(), codex: new Set(), stations: new Map() };
  }
  if (!s || !/^\d+$/.test(s.id)) return null;
  const base = await remote(s.id);
  const out = new Map(), stations = new Map();
  const dock = (x, bodyId) => {
    if (!x.name || x.type === 'Drake-Class Carrier') return;
    stations.set(x.name, { name: x.name, type: x.type || 'Поселение', body: bodyId, ls: Math.round(x.distanceToArrival || 0),
      economy: ru(x.primaryEconomy), pads: x.landingPads ? (x.landingPads.large ? 'L' : x.landingPads.medium ? 'M' : 'S') : '' });
  };
  for (const x of (base && base.bodies) || []) {
    if (x.type === 'Barycentre' || x.bodyId == null) continue;
    out.set(x.bodyId, { id: x.bodyId, ...fromSpansh(x) });
    for (const st of x.stations || []) dock(st, x.bodyId);
  }
  for (const st of (base && base.stations) || []) dock(st, null);
  for (const st of s.stations.values()) stations.set(st.name, { ...(stations.get(st.name) || st), visited: true });
  // свои данные важнее данных из базы
  for (const b of s.bodies.values()) {
    const old = out.get(b.id) || { id: b.id };
    const mine = Object.fromEntries(Object.entries(b).filter(([, v]) => v !== undefined));
    out.set(b.id, { ...old, ...mine });
  }
  const bodies = [...out.values()].filter(b => b.type).map(b => ({ ...b,
    name: b.name && b.name.startsWith(s.name) ? b.name.slice(s.name.length).trim() || 'главная' : b.name,
    organics: [...s.organics.values()].filter(o => o.body === b.id).map(o => o.name),
    value: Math.round(worth({ ...b, mapped: false, discovered: b.source === 'scan' ? b.discovered : true, mappedBefore: b.source === 'scan' ? b.mappedBefore : true })),
    mapValue: b.kind === 'planet' ? Math.round(worth({ ...b, mapped: true, discovered: b.source === 'scan' ? b.discovered : true, mappedBefore: b.source === 'scan' ? b.mappedBefore : true })) : 0 }));
  const info = base || {};
  return { address: s.id, name: s.name, pos: s.pos, count: s.count || info.bodyCount || 0, bodies, stations: [...stations.values()],
    base: base === null ? 'error' : info.bodies ? 'ok' : 'none', codex: [...s.codex],
    about: { population: info.population || 0, allegiance: ru(info.allegiance), government: ru(info.government), economy: ru(info.primaryEconomy),
      security: ru(info.security), power: info.controllingPower || '', faction: (info.controllingFaction || {}).name || '' } };
}

function mark(name, note) {
  const s = byName.get(String(name).toLowerCase());
  if (!s) return marks;
  if (note === null) delete marks[s.name]; else marks[s.name] = String(note).slice(0, 500);
  fs.writeFileSync(MARKS, JSON.stringify(marks, null, 2));
  version++;
  return marks;
}

// отметки из файла настроек добавляются к имеющимся, ничего не удаляя
function importMarks(data) {
  let added = 0;
  for (const [name, note] of Object.entries(data || {})) {
    if (typeof note !== 'string' || name === '__proto__' || name.length > 100) continue;
    marks[name] = note.slice(0, 500);
    added++;
  }
  if (added) { fs.writeFileSync(MARKS, JSON.stringify(marks, null, 2)); version++; }
  return added;
}
const allMarks = () => marks;

const stamp = dir => {
  let route = 0;
  try { route = fs.statSync(path.join(dir, 'NavRoute.json')).mtimeMs; } catch {}
  return { version: version + ':' + Math.round(route) + ':' + state.here.address + ':' + sites.get().updated, here: state.here.address, body: state.here.bodyId };
};

const visited = id => systems.has(String(id));
const everything = () => systems;
const visitedName = name => byName.has(String(name).toLowerCase());
module.exports = { all: everything, fromSpansh, handle, galaxy, system, mark, stamp, nameOf, importMarks, allMarks, visited, visitedName };
