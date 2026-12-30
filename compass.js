// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Компас к точке на планете: курс и расстояние по Status.json. Только чтение файлов игры, управления нет.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const { values: config } = require('./settings.js');
const plants = require('./plants.js');
const atlas = require('./atlas.js');
const search = require('./search.js');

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
function handle(e, live) {
  plants.handle(e, live, last.PlanetRadius);
  const s = data.search;
  if (live && s && !s.paused && e.event === 'CodexEntry' && s.key === e.SystemAddress + ':' + e.BodyID && /Biology/.test(e.Category || '')) { s.finds++; save(); }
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

const aim = () => {
  const [lat, lon] = data.path.points[data.path.i];
  data.target = { name: clean(data.path.name + ' · ' + (data.path.i + 1) + ' из ' + data.path.points.length), lat, lon, body: data.path.body };
  announced = false; track = [];
};

const WHAT = { all: 'биология и геология', bio: 'биология', geo: 'геология' };
const filter = () => WHAT[data.filter] ? data.filter : 'all';
const bodyKey = () => state.here.address && state.here.bodyId != null ? state.here.address + ':' + state.here.bodyId : '';

// цель — следующая точка поиска; если всё осмотрено, поиск закончен
function follow() {
  const s = data.search, points = search.points(s), i = search.next(s);
  data.path = null; track = []; announced = false;
  if (i < 0) {
    s.finished = s.paused = true; data.active = false; data.target = null;
    state.say('Поиск закончен: весь участок осмотрен.', true, 'Compass');
    return;
  }
  s.i = i; s.paused = false;
  data.active = true;
  data.target = { name: 'Поиск: ' + WHAT[filter()] + ' · ' + s.done.length + ' из ' + points.length, lat: points[i][0], lon: points[i][1], body: s.body };
}
// осмотр по ходу движения: с большой высоты не засчитывается
function sweep(st, mode, grain) {
  const s = data.search;
  if (!s || s.paused || !data.active || s.key !== bodyKey() || (st.BodyName && st.BodyName !== s.body) || (mode === 'ship' && st.Altitude > search.CEILING)) return;
  if (!search.look(s, { lat: st.Latitude, lon: st.Longitude }, grain, route)) return;
  const half = search.points(s).length / 2;
  if (!s.half && s.done.length >= half) { s.half = true; state.say('Осмотрена половина участка.', true, 'Compass'); }
  if (s.done.includes(s.i)) follow();
  else data.target.name = 'Поиск: ' + WHAT[filter()] + ' · ' + s.done.length + ' из ' + half * 2;
  save();
}

function view(dir, now = Date.now(), full = false) {
  const s = status(dir), flags = s.Flags || 0;
  const has = !!(flags & (1 << 21)) && s.Latitude != null && s.PlanetRadius > 0;
  const mode = (s.Flags2 || 0) & 1 ? 'foot' : flags & (1 << 26) ? 'srv' : 'ship';
  const out = {
    active: data.active && !!data.target, target: data.target, saved: data.saved, scale: data.scale, opacity: data.opacity,
    sound: data.sound !== false, volume: config.volume,
    ship: ship && (!ship.body || !s.BodyName || ship.body === s.BodyName) ? ship : null,
    has, mode, hidden: (s.GuiFocus || 0) !== 0, body: s.BodyName || '',
    lat: has ? s.Latitude : null, lon: has ? s.Longitude : null, heading: has && s.Heading != null ? s.Heading : null,
    altitude: has ? s.Altitude ?? null : null
  };
  const step = has ? Math.round(s.PlanetRadius * rad(mode === 'ship' ? 0.02 : 0.0005)) : 0;
  if (has) { sweep(s, mode, step); out.active = data.active && !!data.target; out.target = data.target; }
  // отметки растений и геологии: значок на кольце, а без цели по координатам — главное на компасе
  const key = has ? bodyKey() : '';
  out.catalogOn = data.catalog !== false;
  const others = key && out.catalogOn ? atlas.catalog(key) : null;
  const pos = has ? { lat: s.Latitude, lon: s.Longitude, heading: out.heading, radius: s.PlanetRadius, arrive: Math.max(mode === 'ship' ? 200 : 25, step) } : null;
  const found = plants.view(pos, route, turnTo, filter(), others ? others.points : []);
  out.plants = data.plants !== false;
  out.plant = out.plants ? found.guide : null;
  out.marks = found.list;
  out.total = found.total || 0;
  out.filter = filter();
  out.catalog = others && { state: others.state, count: others.points.length, unplaced: others.unplaced };
  const hunt = data.search;
  if (hunt) {
    out.search = { shape: hunt.shape, width: hunt.width, done: hunt.done.length, total: search.points(hunt).length, finds: hunt.finds, paused: !!hunt.paused, finished: !!hunt.finished,
      body: hunt.body, here: hunt.key === key };
    if (full) out.search.chart = search.chart(hunt, pos && hunt.key === key ? pos : null, hunt.key === key ? found.all.slice(0, 200) : [], route);
  }
  if (full && key) {
    const x = atlas.survey(key), c = state.plantContext();
    out.site = { bio: x.signals.bio, geo: x.signals.geo, mapped: x.mapped, done: c ? c.done.size : 0, steps: search.steps(mode, step), known: !!(c && c.known),
      hints: c ? c.genera.filter(g => g.terrain).map(g => [g.name, g.terrain]) : [] };
  }
  out.genera = found.genera;
  out.show = out.active || !!out.plant;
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
  // с этого расстояния слышны сигналы подлёта
  out.zone = Math.max(mode === 'ship' ? 5000 : 1000, out.arrive * 5);
  out.eta = out.arrived ? null : eta(out.distance, now);
  out.descent = mode === 'ship' && out.altitude > 500 && !out.arrived ? Math.round(deg(Math.atan2(out.altitude, r.distance))) : null;
  if (hunt && !hunt.paused && data.active) {
    out.searching = true;
    // точки поиска сменяются сами: без сигналов подлёта и без «Вы у цели»
    out.sound = false; out.descent = null;
    const high = mode === 'ship' && out.altitude > search.CEILING;
    if (high) out.note = 'Снизьтесь до 3 км: выше осмотр не засчитывается';
    out.arrived = false;
    return out;
  }
  if (data.active) {
    if (out.arrived && data.path && data.path.i + 1 < data.path.points.length) {
      data.path.i++;
      state.say('Точка ' + data.path.i + ' пройдена.', true, 'Compass');
      aim();
      save();
    } else if (out.arrived && !announced) { announced = true; state.say(data.path ? 'Маршрут пройден.' : 'Вы у цели.', true, 'Compass'); }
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
  if (['stop', 'path', 'go'].includes(body.action) && data.search) data.search.paused = true;
  if (body.action === 'stop') { data.active = false; data.path = null; }
  else if (body.action === 'search') {
    const s = status(dir), key = bodyKey(), mode = (s.Flags2 || 0) & 1 ? 'foot' : (s.Flags || 0) & (1 << 26) ? 'srv' : 'ship';
    if (!((s.Flags || 0) & (1 << 21)) || s.Latitude == null || !(s.PlanetRadius > 0) || !key) return { error: 'Поиск начинается у поверхности планеты, когда игра передаёт координаты.' };
    const grain = Math.round(s.PlanetRadius * rad(mode === 'ship' ? 0.02 : 0.0005));
    const plan = { shape: body.shape === 'strips' ? 'strips' : 'spiral', width: search.steps(mode, grain)[[0, 1, 2].includes(body.step) ? body.step : 0], turns: body.large === true ? 8 : 5,
      center: [s.Latitude, s.Longitude], heading: s.Heading || 0, radius: s.PlanetRadius, mode, body: clean(s.BodyName), key, done: [], i: -1, finds: 0, paused: false };
    search.recall(plan, atlas.survey(key).track, grain);
    if (search.next(plan) < 0) return { error: 'Здесь вы уже всё осмотрели. Отъезжайте дальше или выберите участок побольше.' };
    data.search = plan;
    follow();
  } else if (['search-resume', 'search-skip'].includes(body.action)) {
    const s = data.search;
    if (!s || s.finished) return { error: 'Поиск ещё не начат.' };
    if (s.key !== bodyKey()) return { error: 'Этот поиск идёт на другой планете: ' + s.body + '.' };
    if (body.action === 'search-skip') { if (!s.done.includes(s.i)) s.done.push(s.i); } else s.i--;
    follow();
  } else if (body.action === 'search-end') {
    if (data.search && !data.search.paused) { data.active = false; data.target = null; }
    data.search = null;
  } else if (body.action === 'filter') {
    data.filter = WHAT[body.filter] ? body.filter : 'all';
    plants.reset();
    if (data.search && !data.search.paused && data.target) data.target.name = 'Поиск: ' + WHAT[filter()] + ' · ' + data.search.done.length + ' из ' + search.points(data.search).length;
  }
  else if (body.action === 'path') {
    const points = (Array.isArray(body.points) ? body.points : []).slice(0, 300).filter(p => Array.isArray(p) && coordinate(p[0], 90) && coordinate(p[1], 180));
    if (points.length < 2) return { error: 'В маршруте нужны хотя бы две точки.' };
    data.path = { name: clean(body.name).slice(0, 40) || 'Маршрут', body: clean(body.body), points, i: 0 };
    data.active = true;
    aim();
  } else if (body.action === 'go' || body.action === 'save') {
    const p = point(body);
    if (!p) return { error: 'Широта — от −90 до 90, долгота — от −180 до 180.' };
    p.body = p.body || clean(status(dir).BodyName);
    if (body.action === 'go') { data.path = null; data.target = p; data.active = true; announced = false; track = []; }
    else {
      if (data.saved.length >= 100) return { error: 'Сохранено уже 100 точек. Удалите ненужные.' };
      data.saved.push({ id: Date.now().toString(36), ...p });
    }
  } else if (body.action === 'mark') {
    const s = status(dir), has = !!((s.Flags || 0) & (1 << 21)) && s.Latitude != null && s.PlanetRadius > 0;
    const failed = plants.add(String(body.genus), has ? { lat: s.Latitude, lon: s.Longitude, radius: s.PlanetRadius } : null);
    return failed || view(dir, Date.now(), true);
  } else if (body.action === 'unmark') { plants.remove(String(body.id)); return view(dir, Date.now(), true); }
  else if (body.action === 'remove') data.saved = data.saved.filter(x => x.id !== body.id);
  else if (body.action === 'look') {
    if (Number.isFinite(body.scale)) data.scale = Math.max(60, Math.min(160, Math.round(body.scale)));
    if (Number.isFinite(body.opacity)) data.opacity = Math.max(30, Math.min(100, Math.round(body.opacity)));
    if (typeof body.sound === 'boolean') data.sound = body.sound;
    if (typeof body.plants === 'boolean') data.plants = body.plants;
    if (typeof body.catalog === 'boolean') data.catalog = body.catalog;
  } else return { error: 'Неизвестное действие.' };
  if (broken) return { error: 'Файл compass.json повреждён, изменения не сохраняются.' };
  save();
  return view(dir, Date.now(), true);
}

module.exports = { handle, view, action, route, turnTo };
