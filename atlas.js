// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Картография планет: что командир видел на поверхности и что сам нарисовал на карте.
// Только чтение файлов игры. Высот рельефа игра не сообщает, поэтому местность рисует сам командир.
const fs = require('fs'), path = require('path'), os = require('os');
const state = require('./state.js');
const plants = require('./plants.js');
const bio = require('./bio.js');

const { execFile } = require('child_process');
const AGENT = { 'User-Agent': 'Razvedchik fan tool (noncommercial)' };

// рисунки и отметки командира — в atlas.json, следы и находки по ходу игры — в tracks.json
function store(name) {
  const file = path.join(__dirname, name);
  let data = {}, broken = false, timer = null;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (err) { if (err.code !== 'ENOENT') { broken = true; console.error('Атлас: ' + name + ' повреждён и не будет перезаписан.'); } }
  const write = () => {
    timer = null;
    if (broken) return;
    try { fs.writeFileSync(file + '.tmp', JSON.stringify(data)); fs.renameSync(file + '.tmp', file); } catch (err) { console.error('Атлас:', err.message); }
  };
  return { data, broken: () => broken, save: now => { if (now) { clearTimeout(timer); write(); } else if (!timer) timer = setTimeout(write, 10000); } };
}
const drawings = store('atlas.json'), history = store('tracks.json');

const bodies = new Map();          // 'адрес:тело' -> всё из журналов
const names = new Map();           // название тела -> ключ
let system = { address: '', name: '' };
let lastStatus = null;

const empty = () => ({ points: [], signals: { bio: 0, geo: 0, genuses: [] }, scan: null, mapped: false, landings: 0, last: '' });
function body(address, id, name, sys) {
  if (address == null || id == null) return null;
  const key = String(address) + ':' + id;
  let b = bodies.get(key);
  if (!b) { b = { key, address: String(address), bodyId: id, name: '', system: '', ...empty() }; bodies.set(key, b); }
  if (name) { b.name = name; names.set(name, key); }
  if (sys) b.system = sys;
  else if (!b.system && String(address) === system.address) b.system = system.name;
  return b;
}
const found = (key, name, sys) => history.data[key] || (history.data[key] = { name: name || '', system: sys || '', track: [], points: [] });
const drawn = key => drawings.data[key] || (drawings.data[key] = { points: [], routes: [], terrain: [], hidden: [], note: '' });

const metres = (a, b, radius) => {
  const k = Math.PI / 180 * radius;
  return Math.hypot((a[0] - b[0]) * k, ((a[1] - b[1] + 540) % 360 - 180) * k * Math.cos(a[0] * Math.PI / 180));
};
const radiusOf = b => (b && b.scan && b.scan.radius) || (b && b.radius) || 1e6;

function point(b, kind, e, name, extra) {
  const p = { id: kind[0] + e.timestamp + ' ' + Math.round(e.Latitude * 1000) + ' ' + Math.round(e.Longitude * 1000), kind, lat: e.Latitude, lon: e.Longitude, name, at: e.timestamp, ...extra };
  // одно и то же место не копится: остаётся последняя запись
  const same = b.points.findIndex(x => x.kind === kind && x.name === name && metres([x.lat, x.lon], [p.lat, p.lon], radiusOf(b)) < (kind === 'landing' ? 50 : 15));
  if (kind !== 'photo' && same >= 0) b.points[same] = { ...p, id: b.points[same].id };
  else b.points.push(p);
  return p;
}

// живая запись: образец или собранный материал — там, где командир сейчас
function record(kind, name, e) {
  const s = lastStatus;
  if (!s || s.Latitude == null || !state.here.address || state.here.bodyId == null) return;
  const b = body(state.here.address, state.here.bodyId);
  const t = found(b.key, b.name, b.system);
  if (t.points.length >= 3000) t.points.shift();
  t.points.push({ id: 'f' + Date.now().toString(36) + t.points.length, kind, lat: s.Latitude, lon: s.Longitude, name, at: e.timestamp });
  history.save(kind === 'sample');          // пробу записываем сразу: окно программы могут закрыть в любой момент
}

/* ---------- снимки из игры ---------- */
const GAME = ['Frontier Developments', 'Elite Dangerous'];
const folders = { g: process.env.ED_PICTURES || path.join(os.homedir(), 'Pictures', ...GAME) };
// папка «Изображения» бывает перенесена, например в OneDrive, — спрашиваем у Windows
const ask = (script, done) => execFile('powershell', ['-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;' + script],
  { windowsHide: true, timeout: 20000 }, (err, out) => { if (!err && out.trim()) done(out.trim()); });
if (!process.env.ED_PICTURES && process.platform === 'win32') {
  ask('[Environment]::GetFolderPath("MyPictures")', p => { folders.g = path.join(p, ...GAME); scanned.at = 0; });
  // снимки Steam (F12) лежат отдельно
  ask('(Get-ItemProperty HKCU:\\Software\\Valve\\Steam).SteamPath', steam => {
    let users = [];
    try { users = fs.readdirSync(path.join(steam, 'userdata')); } catch {}
    users.forEach((u, i) => { folders['s' + i] = path.join(steam, 'userdata', u, '760', 'remote', '359320', 'screenshots'); });
    scanned.at = 0;
  });
}
const scanned = { at: 0, files: new Map() };          // id -> {file, time}
function pictures(now = Date.now()) {
  if (now - scanned.at < 4000) return scanned.files;
  const files = new Map();
  for (const [src, folder] of Object.entries(folders)) {
    let names = [];
    try { names = fs.readdirSync(folder); } catch { continue; }
    for (const name of names) {
      if (!/\.(bmp|png|jpe?g)$/i.test(name)) continue;
      const file = path.join(folder, name);
      try { files.set(src + '/' + name, { file, time: fs.statSync(file).mtimeMs }); } catch {}
    }
  }
  scanned.at = now; scanned.files = files;
  return files;
}
// номера снимков в игре повторяются после удаления — сверяем ещё и время файла
const sameShot = p => { const f = pictures().get(p.photo); return !!f && Math.abs(f.time - Date.parse(p.at)) < 180000; };

// новый файл, пока командир у поверхности, ложится на карту в это место
const started = Date.now();
let watched = 0;
const taken = new Set();
function watch(b, s) {
  const now = Date.now();
  if (now - watched < 5000) return;
  watched = now;
  for (const [id, f] of pictures(now)) {
    if (f.time < started || now - f.time > 60000 || taken.has(id)) continue;
    taken.add(id);
    const t = found(b.key, b.name, b.system);
    if (t.points.some(p => p.photo === id)) continue;
    t.points.push({ id: 'p' + now.toString(36) + taken.size, kind: 'photo', photo: id, lat: s.Latitude, lon: s.Longitude, name: 'Снимок', at: new Date(f.time).toISOString() });
    history.save();
  }
}

function shots() {
  const used = new Map();
  for (const key of all()) {
    const v = view(key);
    for (const p of v.points) if (p.kind === 'photo' && p.photo) used.set(p.photo, { key, name: v.name });
  }
  return [...pictures()].sort((a, c) => c[1].time - a[1].time).slice(0, 200)
    .map(([id, f]) => ({ id, name: path.basename(f.file), at: new Date(f.time).toISOString(), on: used.get(id) || null }));
}

function handle(e, live) {
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump':
      system = { address: String(e.SystemAddress), name: e.StarSystem }; break;
    case 'Scan': {
      if (!e.PlanetClass) break;
      const b = body(e.SystemAddress, e.BodyID, e.BodyName, e.StarSystem);
      b.scan = { cls: e.PlanetClass, atmosphere: e.Atmosphere || '', temperature: Math.round(e.SurfaceTemperature || 0),
        gravity: (e.SurfaceGravity || 0) / 9.80665, radius: e.Radius || 0, pressure: (e.SurfacePressure || 0) / 101325,
        volcanism: e.Volcanism || '', landable: !!e.Landable, terraformable: !!e.TerraformState, ls: Math.round(e.DistanceFromArrivalLS || 0),
        materials: (e.Materials || []).map(m => [m.Name, m.Percent]).sort((a, c) => c[1] - a[1]) };
      break;
    }
    case 'FSSBodySignals': case 'SAASignalsFound': {
      if (/ Ring$/.test(e.BodyName || '')) break;
      const b = body(e.SystemAddress, e.BodyID, e.BodyName);
      for (const s of e.Signals || []) {
        if (/Biological/.test(s.Type)) b.signals.bio = s.Count;
        if (/Geological/.test(s.Type)) b.signals.geo = s.Count;
      }
      if (e.Genuses) b.signals.genuses = e.Genuses.map(g => g.Genus_Localised || g.Genus);
      if (e.event === 'SAASignalsFound') { b.mapped = true; b.last = e.timestamp; }
      break;
    }
    case 'Touchdown': {
      if (e.Latitude == null) break;
      const b = body(e.SystemAddress, e.BodyID, e.Body, e.StarSystem);
      if (!b) break;
      b.landings++; b.last = e.timestamp;
      point(b, 'landing', e, e.PlayerControlled === false ? 'Посадка корабля по вызову' : 'Посадка');
      break;
    }
    case 'Disembark': {
      if (!e.OnPlanet || e.OnStation) break;
      const b = body(e.SystemAddress, e.BodyID, e.Body, e.StarSystem);
      if (b) { b.walked = true; b.last = e.timestamp; }
      break;
    }
    case 'CodexEntry': {
      if (e.Latitude == null || e.BodyID == null) break;
      const b = body(e.SystemAddress, e.BodyID, '', e.System);
      const what = e.SubCategory || '';
      const kind = /Geology/.test(what) ? 'geo' : /Organic/.test(what) ? 'bio' : 'poi';
      point(b, kind, e, e.Name_Localised || e.Name);
      b.last = e.timestamp;
      break;
    }
    case 'ApproachSettlement': {
      if (e.Latitude == null) break;
      const b = body(e.SystemAddress, e.BodyID, e.BodyName);
      if (b) point(b, 'settlement', e, e.Name_Localised || e.Name);
      break;
    }
    case 'Screenshot': {
      const b = e.Latitude != null && bodies.get(names.get(e.Body));
      if (!b) break;
      const id = 'g/' + path.win32.basename(e.Filename || '');
      if (!b.points.some(p => p.photo === id && p.at === e.timestamp)) point(b, 'photo', e, 'Снимок', { photo: id });
      break;
    }
    case 'ScanOrganic':
      if (live) record('sample', (e.Species_Localised || e.Genus_Localised || 'Образец') + (e.ScanType === 'Analyse' ? ' · готов' : ''), e);
      break;
    case 'MaterialCollected':
      if (live && lastStatus && lastStatus.Latitude != null) record('material', e.Name_Localised || e.Name, e);
      break;
  }
}

// следы: по свежему Status.json, пока командир у поверхности
function tick(s, fresh) {
  lastStatus = fresh && s && (s.Flags || 0) & (1 << 21) && s.Latitude != null && s.PlanetRadius > 0 ? s : null;
  if (!lastStatus || !state.here.address || state.here.bodyId == null) return;
  const here = body(state.here.address, state.here.bodyId);
  if ((!s.BodyName || !here.name || s.BodyName === here.name) && ((s.Flags2 || 0) & 1 || (s.Flags || 0) & (1 << 26) || s.Altitude < 3000)) watch(here, s);
  const flags = s.Flags || 0;
  const mode = (s.Flags2 || 0) & 1 ? 'foot' : flags & (1 << 26) ? 'srv'
    : flags & (1 << 24) && !(flags & (1 << 29)) && !(flags & 2) && s.Altitude < 3000 ? 'ship' : '';
  if (!mode) return;
  const b = body(state.here.address, state.here.bodyId);
  if (s.BodyName && b.name && s.BodyName !== b.name) return;
  if (s.BodyName && !b.name) body(b.address, b.bodyId, s.BodyName);
  b.radius = s.PlanetRadius;
  const t = found(b.key, b.name, b.system);
  t.radius = s.PlanetRadius;
  const last = t.track[t.track.length - 1];
  if (last && metres(last, [s.Latitude, s.Longitude], s.PlanetRadius) < (mode === 'ship' ? 300 : 20)) return;
  t.track.push([s.Latitude, s.Longitude, mode]);
  if (t.track.length > 8000) t.track = t.track.filter((x, i) => i % 2 === 0 || i > 6000);
  b.last = new Date().toISOString();
  history.save();
}

const length = (track, radius) => track.reduce((sum, p, i) => {
  if (!i || p[2] !== track[i - 1][2]) return sum;
  const d = metres(track[i - 1], p, radius);
  return d < (p[2] === 'ship' ? 8000 : 1000) ? sum + d : sum;
}, 0);

// все тела, где есть что показать
function all() {
  const keys = new Set([...Object.keys(history.data), ...Object.keys(drawings.data)]);
  for (const b of bodies.values()) if (b.points.length || b.mapped || b.walked) keys.add(b.key);
  return keys;
}
function known(key) {
  const b = bodies.get(key);
  if (b) return b;
  const t = history.data[key] || {};
  const [address, bodyId] = key.split(':');
  return { key, address, bodyId: Number(bodyId), name: t.name, system: t.system, radius: t.radius, ...empty() };
}

function list() {
  const here = state.here.address + ':' + state.here.bodyId;
  if (state.here.bodyId != null) body(state.here.address, state.here.bodyId);
  const keys = all();
  if (lastStatus && bodies.has(here)) keys.add(here);
  return [...keys].map(key => {
    const b = known(key), t = history.data[key], d = drawings.data[key];
    const points = b.points.concat(t ? t.points : []);
    return { key, name: b.name || (t && t.name) || 'Тело ' + b.bodyId, system: b.system || (t && t.system) || '',
      landings: b.landings, walked: !!b.walked, mapped: b.mapped, bio: b.signals.bio, geo: b.signals.geo,
      finds: points.filter(p => p.kind === 'bio' || p.kind === 'geo' || p.kind === 'poi').length,
      km: t ? Math.round(length(t.track, radiusOf(b)) / 100) / 10 : 0,
      drawn: d ? d.points.length + d.routes.length + d.terrain.length + Object.keys(d.notes || {}).length : 0,
      here: key === here && !!lastStatus, last: b.last || '' };
  }).sort((a, c) => c.here - a.here || c.last.localeCompare(a.last));
}

function view(key) {
  if (!all().has(key) && !bodies.has(key)) return null;
  const b = known(key), t = history.data[key] || { track: [], points: [] }, d = drawings.data[key] || { points: [], routes: [], terrain: [], hidden: [], note: '' };
  // отметка растения из того же сканирования не должна закрывать знак биологии; с заметкой командира остаётся
  const manual = plants.marksOn(b.address, b.bodyId).filter(m => (d.notes || {})[m.id] ||
    !b.points.some(p => p.kind === (m.kind === 'geo' ? 'geo' : 'bio') && metres([p.lat, p.lon], [m.lat, m.lon], radiusOf(b)) < 20));
  const seen = new Set();
  const points = d.points.concat(b.points, t.points, manual).filter(p => {
    if (d.hidden.includes(p.id) || (!p.mine && p.photo && d.hidden.includes('p:' + p.photo))) return false;
    if (p.kind !== 'photo') return true;
    const ok = sameShot(p);
    if (ok && seen.has(p.photo)) return false;
    if (ok) seen.add(p.photo);
    return true;
  }).map(p => p.kind === 'photo' && !sameShot(p) ? { ...p, photo: '' } : p);
  const here = key === state.here.address + ':' + state.here.bodyId && lastStatus;
  return { key, name: b.name || t.name || 'Тело ' + b.bodyId, system: b.system || t.system || '',
    scan: b.scan, radius: (b.scan && b.scan.radius) || b.radius || t.radius || 0, signals: b.signals, mapped: b.mapped, landings: b.landings,
    points, track: t.track, km: Math.round(length(t.track, radiusOf(b)) / 100) / 10,
    routes: d.routes, terrain: d.terrain, note: d.note, notes: d.notes || {},
    you: here ? { lat: lastStatus.Latitude, lon: lastStatus.Longitude, heading: lastStatus.Heading ?? null } : null };
}

/* ---------- открытые базы: по запросу страницы, с памятью на сеанс ---------- */
const cache = new Map();
async function json(url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 3600000) return hit.data;
  const res = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(30000) });
  if (!res.ok && res.status !== 404) throw new Error('HTTP ' + res.status);
  const data = res.ok ? await res.json() : null;          // 404 — системы нет в базе, это не сбой
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  cache.set(url, { at: Date.now(), data });
  return data;
}
// места других игроков из каталога Canonn; у части записей планета не указана, их ставить некуда
const LATIN = { Aleoida: 'Aleoids', Bacterium: 'Bacterial', Cactoida: 'Cactoid', Clypeus: 'Clypeus', Concha: 'Conchas', Electricae: 'Electricae', Fonticulua: 'Fonticulus',
  Frutexa: 'Shrubs', Fumerola: 'Fumerolas', Fungoida: 'Fungoids', Osseus: 'Osseus', Recepta: 'Recepta', Stratum: 'Stratum', Tubus: 'Tubus', Tussock: 'Tussocks' };
const GEOLOGY = [[/Fumarole/, 'Фумарола'], [/Geyser/, 'Гейзер'], [/Lava Spout/, 'Лавовый источник'], [/Gas Vent/, 'Газовый выход']];
const MATTER = [['Sulphur Dioxide', 'диоксид серы'], ['Carbon Dioxide', 'углекислый газ'], ['Silicate Vapour', 'силикатный пар'], ['Silicate Magma', 'силикатная магма'],
  ['Iron Magma', 'железная магма'], ['Water', 'вода'], ['Ammonia', 'аммиак'], ['Methane', 'метан'], ['Nitrogen', 'азот']];
const genusOf = name => /Brain Tree/.test(name) ? 'Brancae' : /Tuber/.test(name) ? 'Tube' : LATIN[name.split(' ')[0]] || '';
function russian(name, kind) {
  if (kind === 'geo') {
    const what = GEOLOGY.find(x => x[0].test(name)), of = MATTER.find(x => name.startsWith(x[0]));
    return what ? what[1] + (of ? ' (' + of[1] + (/ Ice /.test(name) ? ', лёд' : '') + ')' : '') : name;
  }
  const genus = kind === 'bio' && genusOf(name);
  return genus ? bio.GENERA[genus][0] + (LATIN[name.split(' ')[0]] ? ' ' + name.split(' - ')[0].split(' ').slice(1).join(' ') : '') : name;
}
async function canonn(b) {
  const d = await json('https://us-central1-canonn-api-236217.cloudfunctions.net/query/getSystemPoi?odyssey=Y&system=' + encodeURIComponent(b.system));
  const short = b.name.startsWith(b.system) ? b.name.slice(b.system.length).trim() : b.name;
  const all = ((d && d.codex) || []).filter(c => c.latitude != null && c.longitude != null);
  const points = all.filter(c => c.body && String(c.body) === short).map(c => {
    const name = String(c.english_name || ''), kind = c.hud_category === 'Geology' ? 'geo' : c.hud_category === 'Biology' ? 'bio' : 'poi';
    return { id: 'c' + c.latitude + ' ' + c.longitude + ' ' + name, kind, genus: kind === 'geo' ? 'Geo' : genusOf(name), lat: Number(c.latitude), lon: Number(c.longitude), name: russian(name, kind), canonn: true };
  }).filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon)).slice(0, 500);
  return { points, unplaced: all.filter(c => !c.body && /Geology|Biology/.test(c.hud_category)).length };
}
// для компаса: ответ сразу, загрузка в фоне; после сбоя новая попытка через пять минут
const shelf = new Map();
function catalog(key) {
  let x = shelf.get(key);
  if (x && (x.state !== 'failed' || Date.now() - x.at < 300000)) return x;
  const b = known(key);
  if (!b.system || !b.name) return { state: 'wait', points: [], unplaced: 0 };
  x = { state: 'loading', at: Date.now(), points: [], unplaced: 0 };
  if (shelf.size > 30) shelf.delete(shelf.keys().next().value);
  shelf.set(key, x);
  canonn(b).then(r => Object.assign(x, r, { state: 'ready', points: r.points.filter(p => p.kind !== 'poi') }))
    .catch(err => { x.state = 'failed'; x.at = Date.now(); console.error('Canonn:', err.message); });
  return x;
}
// что известно о планете для поиска: число сигналов и пройденные места
const survey = key => ({ signals: known(key).signals, mapped: known(key).mapped, track: (history.data[key] || {}).track || [] });

async function external(key) {
  const b = known(key), out = { spansh: null, canonn: [], failed: [] };
  try {
    const d = await json('https://spansh.co.uk/api/dump/' + encodeURIComponent(b.address));
    const x = ((d && d.system && d.system.bodies) || []).find(x => x.bodyId === b.bodyId);
    if (x) out.spansh = { cls: x.subType || '', atmosphere: x.atmosphereType || '', temperature: Math.round(x.surfaceTemperature || 0), gravity: x.gravity || 0,
      radius: (x.radius || 0) * 1000, pressure: x.surfacePressure || 0, volcanism: x.volcanismType || '', ls: Math.round(x.distanceToArrival || 0),
      materials: Object.entries(x.materials || {}).sort((a, c) => c[1] - a[1]), solid: x.solidComposition || null,
      bio: (x.signals && x.signals.signals && x.signals.signals['$SAA_SignalType_Biological;']) || 0,
      geo: (x.signals && x.signals.signals && x.signals.signals['$SAA_SignalType_Geological;']) || 0,
      day: x.rotationalPeriod || 0, updated: (x.updateTime || '').slice(0, 10) };
    if (!b.system && d.system.name) b.system = d.system.name;
  } catch (err) { out.failed.push('Spansh'); console.error('Spansh:', err.message); }
  if (b.system && b.name) {
    try {
      out.canonn = (await canonn(b)).points;
    } catch (err) { out.failed.push('Canonn'); console.error('Canonn:', err.message); }
  }
  return out;
}

/* ---------- правки командира ---------- */
const SYMBOLS = ['cp', 'op', 'rally', 'lz', 'base', 'obj', 'res', 'danger', 'unknown'];
const TERRAIN = ['mount', 'hills', 'ridge', 'crater', 'canyon', 'plain'];
const clean = (v, n = 60) => String(v || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const number = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const pair = p => Array.isArray(p) && number(p[0], -90, 90) && number(p[1], -180, 180);
const newId = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);

function action(a) {
  const key = String(a.key || '');
  if (!/^\d+:\d+$/.test(key) || (!all().has(key) && !bodies.has(key))) return { error: 'Планета не найдена.' };
  if (drawings.broken()) return { error: 'Файл atlas.json повреждён, изменения не сохраняются.' };
  const d = drawn(key);
  if (a.action === 'point') {
    if (!pair([a.lat, a.lon]) || !SYMBOLS.includes(a.symbol)) return { error: 'Не получилось поставить знак.' };
    if (d.points.length >= 500) return { error: 'На этой планете уже 500 знаков.' };
    d.points.push({ id: newId(), kind: a.symbol, lat: a.lat, lon: a.lon, name: clean(a.name), mine: true });
  } else if (a.action === 'photo') {
    const f = pictures().get(String(a.photo));
    if (!f || !pair([a.lat, a.lon])) return { error: 'Снимок не найден.' };
    // снимок стоит только в одном месте: на другой планете прежняя отметка убирается
    for (const [other, o] of Object.entries(drawings.data)) if (other !== key) o.points = o.points.filter(p => p.photo !== a.photo);
    const old = d.points.find(p => p.photo === a.photo);
    const before = view(key).points.find(p => p.photo === a.photo);      // заметка переезжает вместе со снимком
    d.points = d.points.filter(p => p.photo !== a.photo);
    if (d.points.length >= 500) return { error: 'На этой планете уже 500 знаков.' };
    d.hidden = d.hidden.filter(x => x !== 'p:' + a.photo);
    d.points.push({ id: newId(), kind: 'photo', photo: String(a.photo), at: new Date(f.time).toISOString(), lat: a.lat, lon: a.lon, name: clean(a.name) || (old && old.name) || '', mine: true });
    const note = before && d.notes && d.notes[before.id];
    if (note) { d.notes[d.points[d.points.length - 1].id] = note; delete d.notes[before.id]; }
  } else if (a.action === 'mark-note') {
    const id = clean(a.id, 160), text = String(a.text || '').slice(0, 1000);
    if (!id) return { error: 'Метка не найдена.' };
    d.notes = d.notes || {};
    if (!text.trim()) delete d.notes[id];
    else if (!d.notes[id] && Object.keys(d.notes).length >= 500) return { error: 'Заметок уже 500.' };
    else d.notes[id] = text;
  } else if (a.action === 'rename') {
    const p = d.points.find(x => x.id === a.id);
    if (p) p.name = clean(a.name);
  } else if (a.action === 'remove') {
    const gone = view(key).points.find(x => x.id === a.id);
    if (gone && gone.photo && !d.hidden.includes('p:' + gone.photo)) d.hidden.push('p:' + gone.photo);
    const n = d.points.length + d.routes.length + d.terrain.length;
    d.points = d.points.filter(x => x.id !== a.id);
    d.routes = d.routes.filter(x => x.id !== a.id);
    d.terrain = d.terrain.filter(x => x.id !== a.id);
    // отметки из журналов не стираются из игры, а только прячутся на карте
    if (n === d.points.length + d.routes.length + d.terrain.length && !d.hidden.includes(a.id)) d.hidden.push(clean(a.id, 120));
  } else if (a.action === 'route') {
    const points = (Array.isArray(a.points) ? a.points : []).filter(pair).slice(0, 300);
    if (points.length < 2) return { error: 'Для маршрута нужны хотя бы две точки.' };
    if (d.routes.length >= 50) return { error: 'Маршрутов уже 50. Удалите ненужные.' };
    d.routes.push({ id: newId(), name: clean(a.name) || 'Маршрут ' + (d.routes.length + 1), points });
  } else if (a.action === 'terrain') {
    const points = (Array.isArray(a.points) ? a.points : []).filter(pair).slice(0, 100);
    if (!TERRAIN.includes(a.type) || !points.length || !number(a.size, 10, 200000) || !number(a.height, 1, 20000)) return { error: 'Проверьте размер и высоту.' };
    if ((a.type === 'ridge' || a.type === 'canyon') && points.length < 2) return { error: 'Отметьте хотя бы две точки.' };
    if (d.terrain.length >= 200) return { error: 'Объектов местности уже 200.' };
    d.terrain.push({ id: newId(), type: a.type, points, size: a.size, height: a.height, name: clean(a.name) });
  } else if (a.action === 'note') d.note = String(a.text || '').slice(0, 4000);
  else return { error: 'Неизвестное действие.' };
  drawings.save(true);
  return view(key);
}

// отдаются только файлы из папок снимков
function photo(id) {
  const f = pictures().get(id);
  if (!f) return null;
  const file = f.file;
  try { return { data: fs.readFileSync(file), type: /\.png$/i.test(file) ? 'image/png' : /\.jpe?g$/i.test(file) ? 'image/jpeg' : 'image/bmp' }; }
  catch { return null; }
}

// метки для «Командира»: сначала свои знаки и метки с заметками, затем свежие находки
function marks() {
  const out = [];
  for (const { key, name } of list()) {
    const v = view(key);
    if (!v) continue;
    for (const p of v.points) {
      const note = v.notes[p.id] || '';
      if (!note && !p.mine && !['bio', 'geo', 'plant', 'sample'].includes(p.kind)) continue;
      out.push({ key, id: p.id, body: name, kind: p.kind, name: p.name || '', note, own: !!(note || p.mine), lat: p.lat, lon: p.lon, at: p.at || '' });
    }
  }
  return out.sort((a, b) => b.own - a.own || String(b.at).localeCompare(String(a.at))).slice(0, 30);
}

// последнее место каждого вида — для строк статистики «Командира»
function latest() {
  const kinds = { landing: 'landing', settlement: 'settlement', bio: 'bio', sample: 'bio', plant: 'bio' }, out = {};
  for (const { key } of list()) {
    const v = view(key);
    if (!v) continue;
    for (const p of v.points) {
      const k = kinds[p.kind], at = String(p.at || '');
      if (k && (!out[k] || at > out[k].at)) out[k] = { key, id: p.id, body: v.name, name: p.name || '', at };
    }
  }
  return out;
}

process.on('exit', () => history.save(true));

module.exports = { catalog, survey, handle, tick, list, marks, latest, view, external, action, shots, photo };
