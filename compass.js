// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Компас к точке на планете: курс и расстояние по Status.json. Только чтение файлов игры, управления нет.
const fs = require('fs'), path = require('path');
const state = require('./state.js');

const FILE = path.join(__dirname, 'compass.json');
let data = { active: false, target: null, saved: [], scale: 100, opacity: 90 };
let broken = false;
try { data = { ...data, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; }
catch (err) { if (err.code !== 'ENOENT') { broken = true; console.error('Компас: compass.json повреждён и не будет перезаписан.'); } }

function save() {
  if (broken) return;
  try { fs.writeFileSync(FILE, JSON.stringify(data, null, 2)); } catch (err) { console.error('Компас:', err.message); }
}

const rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;
// расстояние по поверхности и начальный курс по дуге большого круга
function route(lat1, lon1, lat2, lon2, radius) {
  const f1 = rad(lat1), f2 = rad(lat2), dl = rad(lon2 - lon1);
  const h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
  const bearing = (deg(Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl))) + 360) % 360;
  return { distance: 2 * radius * Math.asin(Math.min(1, Math.sqrt(h))), bearing };
}
const turnTo = (bearing, heading) => ((bearing - heading + 540) % 360) - 180;

// где стоит корабль: по последней посадке, до взлёта
let ship = null;
function handle(e) {
  if (e.event === 'Touchdown' && e.Latitude != null) ship = { lat: e.Latitude, lon: e.Longitude, body: e.Body || '' };
  else if (['Liftoff', 'FSDJump', 'CarrierJump', 'Died'].includes(e.event)) ship = null;
}

let last = {};   // игра переписывает файл: при неудачном чтении берётся прошлое состояние
function status(dir) {
  try { last = JSON.parse(fs.readFileSync(path.join(dir, 'Status.json'), 'utf8')); } catch {}
  return last;
}

let track = [], announced = false;
// скорость сближения по последним изменениям расстояния
function eta(distance, now) {
  const prev = track[track.length - 1];
  if (!prev || prev.d !== distance) track.push({ t: now, d: distance });
  track = track.filter(x => now - x.t < 12000);
  const a = track[0], b = track[track.length - 1];
  if (!a || !b || b.t - a.t < 1500 || now - b.t > 6000) return null;
  const speed = (a.d - b.d) / ((b.t - a.t) / 1000);
  return speed > 1 ? Math.round(distance / speed) : null;
}

function view(dir, now = Date.now()) {
  const s = status(dir), flags = s.Flags || 0;
  const has = !!(flags & (1 << 21)) && s.Latitude != null && s.PlanetRadius > 0;
  const mode = (s.Flags2 || 0) & 1 ? 'foot' : flags & (1 << 26) ? 'srv' : 'ship';
  const out = {
    active: data.active && !!data.target, target: data.target, saved: data.saved, scale: data.scale, opacity: data.opacity,
    ship: ship && (!ship.body || !s.BodyName || ship.body === s.BodyName) ? ship : null,
    has, mode, hidden: (s.GuiFocus || 0) !== 0, body: s.BodyName || '',
    lat: has ? s.Latitude : null, lon: has ? s.Longitude : null, heading: has && s.Heading != null ? s.Heading : null,
    altitude: has ? s.Altitude ?? null : null
  };
  const t = data.target;
  out.otherBody = !!(t && t.body && out.body && t.body !== out.body);
  if (!has || !t || out.otherBody) { track = []; return out; }
  const r = route(s.Latitude, s.Longitude, t.lat, t.lon, s.PlanetRadius);
  // игра обновляет координаты шагами: в полёте 0,02°, в ТРП 0,0005°
  out.step = Math.round(s.PlanetRadius * rad(mode === 'ship' ? 0.02 : 0.0005));
  out.arrive = Math.max(mode === 'ship' ? 200 : 25, out.step);
  out.distance = Math.round(r.distance);
  out.bearing = Math.round(r.bearing) % 360;
  out.turn = out.heading == null ? null : Math.round(turnTo(r.bearing, out.heading));
  out.arrived = r.distance <= out.arrive;
  out.eta = out.arrived ? null : eta(out.distance, now);
  out.descent = mode === 'ship' && out.altitude > 500 && !out.arrived ? Math.round(deg(Math.atan2(out.altitude, r.distance))) : null;
  if (data.active) {
    if (out.arrived && !announced) { announced = true; state.say('Вы у цели.', true, 'Compass'); }
    else if (r.distance > out.arrive * 3) announced = false;
  }
  return out;
}

const coordinate = (v, limit) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit;
const clean = v => String(v || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 60);
function point(p) {
  return p && coordinate(p.lat, 90) && coordinate(p.lon, 180) ? { name: clean(p.name), lat: p.lat, lon: p.lon, body: clean(p.body) } : null;
}

function action(dir, body) {
  if (body.action === 'stop') data.active = false;
  else if (body.action === 'go' || body.action === 'save') {
    const p = point(body);
    if (!p) return { error: 'Широта — от −90 до 90, долгота — от −180 до 180.' };
    p.body = p.body || clean(status(dir).BodyName);
    if (body.action === 'go') { data.target = p; data.active = true; announced = false; track = []; }
    else {
      if (data.saved.length >= 100) return { error: 'Сохранено уже 100 точек. Удалите ненужные.' };
      data.saved.push({ id: Date.now().toString(36), ...p });
    }
  } else if (body.action === 'remove') data.saved = data.saved.filter(x => x.id !== body.id);
  else if (body.action === 'look') {
    if (Number.isFinite(body.scale)) data.scale = Math.max(60, Math.min(160, Math.round(body.scale)));
    if (Number.isFinite(body.opacity)) data.opacity = Math.max(30, Math.min(100, Math.round(body.opacity)));
  } else return { error: 'Неизвестное действие.' };
  if (broken) return { error: 'Файл compass.json повреждён, изменения не сохраняются.' };
  save();
  return view(dir);
}

module.exports = { handle, view, action, route, turnTo };
