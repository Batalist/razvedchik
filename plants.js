// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Отметки растений и геологии: где командир был, когда сканировал их анализатором состава.
// Игра не сообщает, где они находятся, поэтому компас ведёт только к уже замеченным местам.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const bio = require('./bio.js');

const FILE = path.join(__dirname, 'plants.json');
// в файле — отметки кнопкой и удалённые; отметки анализатора каждый раз читаются из журналов
let data = { marks: [], removed: [] };
let broken = false;
try { data = { ...data, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; }
catch (err) { if (err.code !== 'ENOENT') { broken = true; console.error('Растения: plants.json повреждён и не будет перезаписан.'); } }
function save() {
  if (broken) return;
  try { fs.writeFileSync(FILE, JSON.stringify(data, null, 2)); } catch (err) { console.error('Растения:', err.message); }
}

const scanned = new Map();                 // id -> отметка из журнала
const GEO = 'Geo';
const kindOf = m => m.genus === GEO ? 'geo' : 'bio';
const titleOf = m => m.name || (m.genus === GEO ? 'Геология' : (bio.GENERA[m.genus] || ['Растение'])[0]);
const genusIn = name => {
  const m = /Codex_Ent_([A-Za-z]+)/.exec(name || '');
  return m && bio.GENERA[m[1]] ? m[1] : /Tube/.test(name) ? 'Tube' : /Seed|Brain/.test(name) ? 'Brancae' : '';
};
const onBody = (address, bodyId) => [...scanned.values(), ...data.marks]
  .filter(x => x.address === address && x.bodyId === bodyId && !data.removed.includes(x.id));

// расстояние между отметками в метрах; радиус берётся из Status.json, без него — по градусам
const closeTo = (a, b, radius) => {
  const k = Math.PI / 180 * radius;
  return Math.hypot((a.lat - b.lat) * k, ((a.lon - b.lon + 540) % 360 - 180) * k * Math.cos(a.lat * Math.PI / 180));
};

function handle(e, live, radius) {
  if (e.Latitude == null || e.BodyID == null) return;
  if (e.event === 'Touchdown') {
    // рядом с посадкой игра называет ближайший сигнал, но не его точное место
    const m = /SignalType_Geological;:#index=(\d+)/.exec(e.NearestDestination || '');
    if (!m) return;
    const address = String(e.SystemAddress), id = 'signal ' + address + ':' + e.BodyID + ' ' + m[1];
    scanned.set(id, { id, address, bodyId: e.BodyID, genus: GEO, name: 'Геосигнал ' + m[1] + ', место посадки', lat: e.Latitude, lon: e.Longitude, rough: true });
    return;
  }
  if (e.event !== 'CodexEntry' || !/Biology/.test(e.Category || '')) return;
  if (/Geology/.test(e.SubCategory || '')) return geology(e, live, radius);
  const genus = genusIn(e.Name);
  if (!genus) return;
  const address = String(e.SystemAddress), id = e.timestamp + ' ' + genus;
  const mark = { id, address, bodyId: e.BodyID, genus, lat: e.Latitude, lon: e.Longitude };
  const fresh = live && !scanned.has(id) && !onBody(address, e.BodyID).some(x => x.genus === genus && closeTo(x, mark, radius || 1e6) < 20);
  scanned.set(id, mark);
  if (fresh) state.say('Отметил место: ' + bio.GENERA[genus][0].toLowerCase() + '.', live, 'Bio');
}

function geology(e, live, radius) {
  const address = String(e.SystemAddress), id = e.timestamp + ' ' + GEO, name = String(e.Name_Localised || 'Геология').slice(0, 60);
  const mark = { id, address, bodyId: e.BodyID, genus: GEO, name, lat: e.Latitude, lon: e.Longitude };
  if (scanned.has(id) || onBody(address, e.BodyID).some(x => x.name === name && closeTo(x, mark, radius || 1e6) < 20)) return;
  scanned.set(id, mark);
  if (live) near.add(id);
  state.say('Отметил геологию: ' + name.toLowerCase() + '.', live, 'Bio');
}

// кнопка «Отметить здесь»
function add(genus, pos) {
  const c = state.plantContext();
  if (genus !== GEO && !bio.GENERA[genus]) return { error: 'Выберите, что отметить.' };
  if (!c || !pos) return { error: 'Отметить можно только у поверхности планеты, когда игра передаёт координаты.' };
  const mark = { id: Date.now().toString(36), address: c.address, bodyId: c.bodyId, genus, lat: pos.lat, lon: pos.lon };
  if (onBody(c.address, c.bodyId).some(x => x.genus === genus && closeTo(x, mark, pos.radius) < 20)) return { error: 'Это место уже отмечено.' };
  if (data.marks.length >= 1000) data.marks.shift();
  data.marks.push(mark);
  if (genus === GEO) near.add(mark.id);
  if (broken) return { error: 'Файл plants.json повреждён, отметка не сохранится после перезапуска.' };
  save();
}
function remove(id) {
  if (data.marks.some(x => x.id === id)) data.marks = data.marks.filter(x => x.id !== id);
  else if ((scanned.has(id) || /^c-?[\d.]+ /.test(id)) && !data.removed.includes(id)) data.removed.push(id.slice(0, 120));   // c… — место из каталога: скрыть
  save();
}

const metres = m => m < 1000 ? Math.round(m) + ' м' : (m / 1000).toLocaleString('ru-RU', { maximumFractionDigits: m < 100000 ? 1 : 0 }) + ' км';

// для карты планеты
const marksOn = (address, bodyId) => onBody(address, bodyId).map(m => ({ id: m.id, kind: m.genus === GEO ? 'geo' : 'plant', lat: m.lat, lon: m.lon, name: titleOf(m) }));

// геология и места из каталога: у которых командир стоит сейчас и которые уже осмотрел
const near = new Set(), visited = new Set();

// pos: {lat, lon, heading, radius, arrive}; route и turnTo — из компаса; filter: all, bio или geo; catalog — места других игроков
function view(pos, route, turnTo, filter = 'all', catalog = []) {
  const c = state.plantContext();
  if (!c) return { guide: null, list: [], genera: [], all: [] };
  const sample = filter !== 'geo' && c.sample && c.sample.count < 3 ? c.sample : null;
  const from = (a, b) => route(a[0], a[1], b.lat, b.lon, pos.radius);
  const own = onBody(c.address, c.bodyId), radius = pos ? pos.radius : 1e6;
  const others = catalog.filter(m => !data.removed.includes(m.id) && !own.some(x => kindOf(x) === m.kind && x.genus === m.genus && !x.rough && closeTo(x, m, radius) < 100));
  const marks = own.concat(others).map(m => ({ ...m, kind: kindOf(m), name: titleOf(m), done: kindOf(m) === 'bio' && c.done.has(m.genus),
    ...(pos ? from([pos.lat, pos.lon], m) : {}) })).filter(m => filter === 'all' || m.kind === filter);
  if (pos) for (const m of marks) if (m.kind === 'geo' || m.canonn) {
    if (m.distance <= pos.arrive) near.add(m.id);
    else if (near.has(m.id) && m.distance > pos.arrive * 3) { near.delete(m.id); visited.add(m.id); }
  }
  const open = marks.filter(m => !m.done);
  const list = open.slice().sort((a, b) => a.distance - b.distance).slice(0, 40)
    .map(m => ({ id: m.id, kind: m.kind, name: m.name, lat: m.lat, lon: m.lon, canonn: !!m.canonn, rough: !!m.rough, seen: visited.has(m.id), key: c.address + ':' + c.bodyId, distance: pos ? Math.round(m.distance) : null }));
  const out = { guide: null, list, total: open.length, genera: c.genera.concat({ genus: GEO, name: 'Геология' }), all: open };
  if (!pos) return out;

  const points = sample ? sample.points : [];
  // свою уже осмотренную геологию компас сам показывает, только если выбрана «Геология»
  const fits = m => sample ? m.genus === sample.genus && points.every(p => from(p, m).distance >= sample.range)
    : !m.done && !visited.has(m.id) && (m.kind === 'bio' || m.canonn || filter === 'geo');
  const found = marks.filter(fits).sort((a, b) => a.distance - b.distance)[0];
  if (!found && !(sample && points.length)) return out;
  const geo = !sample && found.kind === 'geo';
  const name = sample ? bio.GENERA[sample.genus][0] : found.name;
  const title = name + (sample ? ' · замер ' + sample.count + ' из 3' : found.canonn ? ' · каталог Canonn' : ' · отмечено');
  if (!found) {
    const need = Math.ceil(sample.range - Math.min(...points.map(p => route(pos.lat, pos.lon, p[0], p[1], pos.radius).distance)));
    out.guide = { kind: 'bio', title, turn: null, arrived: need <= 0, big: need > 0 ? metres(need) : 'Пора',
      hint: need > 0 ? 'Отойдите ещё' : 'Можно брать образец', more: 'Дальних отметок этого растения нет',
      line: name + ': ' + (need > 0 ? 'отойдите ещё ' + metres(need) : 'можно брать образец') };
    return out;
  }
  const arrived = found.distance <= pos.arrive;
  const turn = arrived || pos.heading == null ? null : Math.round(turnTo(found.bearing, pos.heading));
  const side = turn == null ? '' : Math.abs(turn) <= 3 ? 'курс верный' : (turn > 0 ? 'вправо ' : 'влево ') + Math.abs(turn) + '°';
  const hint = arrived ? (geo ? 'Геология рядом' : 'Растение рядом') : side ? side[0].toUpperCase() + side.slice(1) : 'Курс ' + Math.round(found.bearing) % 360 + '°';
  out.guide = { kind: found.kind, title, turn, arrived, big: metres(found.distance), hint,
    more: arrived ? 'Осмотритесь: точность около ' + metres(pos.arrive) : found.rough ? 'до места посадки у сигнала' : found.canonn ? 'до находки другого игрока' : geo ? 'до отмеченной геологии' : 'до отмеченного растения',
    line: name + ': ' + metres(found.distance) + (arrived ? ' · рядом' : side ? ' · ' + side : '') };
  return out;
}

module.exports = { handle, add, remove, view, marksOn, genusIn, reset: () => { near.clear(); visited.clear(); } };
