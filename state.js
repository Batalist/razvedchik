// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Всё, что известно из журналов: системы, тела, непроданные данные, замеры, безопасность.
const values = require('./values.js');
const bio = require('./bio.js');
const srv = require('./srv.js');

const systems = new Map();        // SystemAddress -> { name, count, bodies: Map }
const carto = new Map();          // 'адрес/тело' -> { system, value }
const organic = [];               // непроданные образцы
const prices = new Map();         // вид (латынь) -> цена, по которой его реально купили
const said = [];                  // { seq, text }
let seq = 0;

const here = { address: '', system: '', bodyId: null, fuelCap: 0, fuel: null, hull: 1, next: null, status: null, statusFresh: false };
let srvLow = false;               // о пустеющем баке ТРП уже сказано
let sample = null;                // { address, bodyId, genus, species, points: [[lat, lon]], radius, ready }
let settings = { minPlanet: 500000, minBio: 7000000 };

// игра не пишет в журнал, где взят образец: место запоминается здесь и переживает перезапуск
const PLACES = require('path').join(__dirname, 'samples.json');
let places = {}, placesBroken = false;
try { places = JSON.parse(require('fs').readFileSync(PLACES, 'utf8')); }
catch (err) { if (err.code !== 'ENOENT') { placesBroken = true; console.error('Образцы: samples.json повреждён и не будет перезаписан.'); } }
function keepPlace(id, place) {
  places[id] = place;
  const old = Object.keys(places);
  for (const key of old.slice(0, Math.max(0, old.length - 500))) delete places[key];
  if (placesBroken) return;
  const fs = require('fs');
  try { fs.writeFileSync(PLACES + '.tmp', JSON.stringify(places)); fs.renameSync(PLACES + '.tmp', PLACES); } catch (err) { console.error('Образцы:', err.message); }
}

// kind — раздел озвучки, который можно выключить в настройках
let spoke = 0;
const speak = text => { spoke = Date.now(); said.push({ seq: ++seq, text }); if (said.length > 50) said.shift(); };
let held = null;                  // фразы, которые ждут рассказа об интересном месте
const say = (text, live, kind) => {
  if (!live || !text || settings['say' + kind] === false) return;
  if (held && kind !== 'Danger' && kind !== 'Hull') held.queue.push(text);   // опасность не ждёт
  else speak(text);
};
// первой прозвучит фраза из story, всё сказанное за это время — следом; если она не готова за ms, говорится spare
function first(story, spare, ms = 8000) {
  if (settings.sayPlace === false) return;
  if (held) held.done();
  const wait = held = { queue: [] };
  wait.done = text => {
    if (held !== wait) return;
    held = null;
    clearTimeout(timer);
    speak(text || spare);
    wait.queue.forEach(speak);
  };
  const timer = setTimeout(wait.done, ms);
  story.then(wait.done, () => wait.done());
}
const latin = s => String(s || '').trim().split(/\s+/).pop();
const plural = (n, one, few, many) => !Number.isInteger(n) ? few : n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
const money = n => {
  const m = n >= 1e6, x = m ? Math.round(n / 1e5) / 10 : Math.round(n / 1000);
  return x.toLocaleString('ru-RU') + ' ' + (m ? plural(x, 'миллион', 'миллиона', 'миллионов') : plural(x, 'тысяча', 'тысячи', 'тысяч'));
};

function system(address, name) {
  const id = String(address);
  if (!systems.has(id)) systems.set(id, { name: name || '', count: 0, bodies: new Map(), all: false });
  const s = systems.get(id);
  if (name) s.name = name;
  return s;
}
function body(address, id, name, sys) {
  const s = system(address, sys);
  if (!s.bodies.has(id)) s.bodies.set(id, { id, name: name || '', bio: 0, genuses: [], done: new Set() });
  const b = s.bodies.get(id);
  if (name) b.name = name;
  return b;
}
const short = (s, b) => b.name.startsWith(s.name) ? b.name.slice(s.name.length).trim() || 'главная' : b.name;

function worth(b, mapped) {
  if (b.star) return values.star(b.star, b.mass, !b.discovered);
  if (!b.cls) return 0;
  return values.planet(b.cls, b.mass, b.terraformable,
    { first: !b.discovered, firstMap: !b.mappedBefore, mapped, efficient: b.efficient !== false });
}

function prediction(s, b) {
  const known = b.cls ? b : { ...b, ...b.ext };            // свой скан важнее данных из базы
  if (!b.bio || (!known.cls && !b.genuses.length)) return null;   // роды из картографирования есть и без скана
  const main = [...s.bodies.values()].filter(x => x.star).sort((a, c) => a.ls - c.ls)[0];
  const p = bio.predict(known, { classes: [...s.bodies.values()].map(x => x.cls || ''), mainStar: main && main.star }, b.bio, b.genuses);
  // первым занёсшему платят впятеро; признак — на тело ещё не ступали
  p.bonus = b.footfalled === false;
  return p;
}

// сколько добавил каждый новый скан, карта или образец: для итогов вылета; повторный скан не считается
const added = [], best = new Map();
function remember(address, b, sys, at) {
  const value = worth(b, !!b.mapped), key = address + '/' + b.id, was = best.get(key) || 0;
  if (value) carto.set(key, { system: sys, value });
  if (value > was) { best.set(key, value); added.push({ at, value: value - was, life: false }); }
}
function gains(from) {
  const out = { carto: 0, life: 0 };
  for (const x of added) if (x.at >= from) out[x.life ? 'life' : 'carto'] += x.value;
  return out;
}
let unsold = null;                // точный подсчёт несданного ведёт mapx.js

// стоит ли задерживаться: что ценного ещё не сделано в системе
function targets(address) {
  const s = systems.get(address);
  if (!s) return [];
  const out = [];
  for (const b of s.bodies.values()) {
    const map = b.cls && !b.mapped ? worth(b, true) : 0;
    const p = prediction(s, b);
    const rich = map >= settings.minPlanet;
    const alive = p && p.max * (p.bonus ? 5 : 1) >= settings.minBio && b.done.size < b.bio;
    if (rich || alive) out.push({ b, map, p, rich, alive, score: (rich ? map : 0) + (alive ? p.max * (p.bonus ? 5 : 1) : 0) });
  }
  return out.sort((a, c) => c.score - a.score);
}

let totals = { address: '', at: 0 };
function verdict(address) {
  const s = systems.get(address);
  if (!s) return '';
  const list = targets(address);
  if (!list.length) return s.all ? 'Все тела системы найдены. Дорогих планет и ценной жизни здесь нет, можно лететь дальше.' : '';
  return 'Стоит задержаться. ' + list.slice(0, 3).map(t => 'Тело ' + short(s, t.b) + (t.b.ls != null ? ', ' + Math.round(t.b.ls) + ' световых секунд' : '') + ': ' +
    [t.rich && 'картография до ' + money(t.map), t.alive && 'жизнь до ' + money(t.p.max * (t.p.bonus ? 5 : 1))].filter(Boolean).join(', ')).join('. ') + '.';
}

const scoopable = c => /^[KGBFOAM](_|$)/.test(c);
const distance = (a, b, radius) => {
  const rad = x => x * Math.PI / 180;
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(h)));
};
const bearing = (a, b) => {
  const rad = x => x * Math.PI / 180;
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]));
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]));
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
};
const position = () => {
  const s = here.status;
  return here.statusFresh && s && s.Latitude != null && s.PlanetRadius ? [s.Latitude, s.Longitude] : null;
};
// образцы считаются только на той планете, где начаты
const near = () => sample && sample.address === here.address && sample.bodyId === here.bodyId ? position() : null;

function organicScan(e, live) {
  const address = String(e.SystemAddress), s = system(address), b = body(address, e.Body);
  const genus = bio.genusOf(e.Genus), name = latin(e.Species_Localised);
  const known = bio.list.find(x => x.genus === genus && x.name === name);
  const value = prices.get(e.Species) || (known && known.value) || 0;
  if (genus && !b.genuses.includes(genus)) b.genuses.push(genus);
  const range = (bio.GENERA[genus] || [, 0])[1];
  const title = e.Species_Localised || e.Genus_Localised || name;
  if (e.ScanType === 'Analyse') {
    b.done.add(genus);
    const bonus = b.footfalled === false;
    organic.push({ species: e.Species, title, system: s.name, value: value * (bonus ? 5 : 1), bonus });
    added.push({ at: e.timestamp, value: value * (bonus ? 5 : 1), life: true });
    if (sample && sample.genus === genus) sample = null;
    const x = live && here.bodyId === e.Body ? seek() : null, next = x && x.known ? wanted(x)[0] : null;
    say('Образец ' + title + ' готов: ' + money(value * (bonus ? 5 : 1)) + '.' + (b.bio > b.done.size ? ' Осталось видов на планете: ' + (b.bio - b.done.size) + '.' : ' Вся жизнь на планете собрана.') +
      (next ? ' Дальше: ' + next.name.toLowerCase() + '.' : ''), live, 'Bio');
    return;
  }
  const same = sample && sample.address === address && sample.bodyId === e.Body && sample.species === e.Species;
  if (e.ScanType === 'Log' || !same) sample = { address, bodyId: e.Body, genus, species: e.Species, title, range, value, points: [], radius: 0, ready: false };
  const id = e.timestamp + ' ' + address + ':' + e.Body, now = live && position();
  if (now) keepPlace(id, { at: now, radius: here.status.PlanetRadius });
  const place = places[id];
  if (place) { sample.points.push(place.at); sample.radius = place.radius; }
  sample.count = e.ScanType === 'Log' ? 1 : Math.min(3, (sample.count || 1) + 1);
  sample.ready = false;
  say(title + ', замер ' + sample.count + ' из трёх.' + (sample.count < 3 ? ' Отойдите на ' + range + ' метров.' : ''), live, 'Bio');
}

function handle(e, live) {
  srv.handle(e);
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump':
      here.address = String(e.SystemAddress); here.system = e.StarSystem; here.bodyId = e.BodyID ?? null; here.next = null; here.pos = e.StarPos || here.pos;
      system(e.SystemAddress, e.StarSystem);
      // прошлые сигналы этой системы устарели; свежие игра может записать чуть раньше самого прибытия
      { const s = system(e.SystemAddress), old = new Date(Date.parse(e.timestamp) - 120000).toISOString();
        for (const [k, v] of s.signals || []) if (v.at < old) s.signals.delete(k); }
      break;
    case 'Loadout': here.fuelCap = (e.FuelCapacity || {}).Main || here.fuelCap; here.hull = e.HullHealth ?? here.hull; here.jump = e.MaxJumpRange || here.jump; break;
    case 'FSSDiscoveryScan': system(e.SystemAddress, e.SystemName).count = e.BodyCount; break;
    case 'Scan': {
      if (!e.StarType && !e.PlanetClass) break;
      const b = body(e.SystemAddress, e.BodyID, e.BodyName, e.StarSystem);
      Object.assign(b, {
        star: e.StarType || '', cls: e.PlanetClass || '', mass: e.StarType ? e.StellarMass : e.MassEM, ls: e.DistanceFromArrivalLS || 0,
        terraformable: !!e.TerraformState, atmosphere: e.AtmosphereType && e.AtmosphereType !== 'None' && e.Atmosphere ? e.AtmosphereType : '',
        volcanism: e.Volcanism || '', rings: (e.Rings || []).some(r => /Ring$/i.test(r.Name)), gravity: (e.SurfaceGravity || 0) / 9.80665, temperature: e.SurfaceTemperature || 0,
        landable: !!e.Landable, materials: (e.Materials || []).map(m => [m.Name, m.Percent]), discovered: !!e.WasDiscovered, mappedBefore: !!e.WasMapped, footfalled: e.WasFootfalled,
        parents: e.Parents || []
      });
      remember(String(e.SystemAddress), b, e.StarSystem, e.timestamp);
      break;
    }
    case 'FSSBodySignals': case 'SAASignalsFound': {
      const b = body(e.SystemAddress, e.BodyID, e.BodyName);
      const found = (e.Signals || []).find(x => /Biological/.test(x.Type));
      if (found) b.bio = found.Count;
      const rocks = (e.Signals || []).find(x => /Geological/.test(x.Type));
      if (rocks) b.geo = rocks.Count;
      if (e.Genuses) b.genuses = [...new Set(e.Genuses.map(g => bio.genusOf(g.Genus)).filter(Boolean))];
      if (live && e.event === 'SAASignalsFound' && found) {
        const p = prediction(system(e.SystemAddress), b);
        if (p) say('Жизнь на планете: ' + p.genera.map(g => g.name).join(', ') + '. До ' + money(p.max * (p.bonus ? 5 : 1)) + '.', live, 'Scan');
      }
      break;
    }
    case 'SAAScanComplete': {
      const b = body(e.SystemAddress, e.BodyID, e.BodyName);
      b.mapped = true; b.efficient = e.ProbesUsed <= e.EfficiencyTarget;
      remember(String(e.SystemAddress), b, system(e.SystemAddress).name, e.timestamp);
      break;
    }
    case 'FSSAllBodiesFound':
      system(e.SystemAddress, e.SystemName).all = true;
      // игра часто пишет это событие три раза подряд: итог говорится один раз
      if (totals.address === String(e.SystemAddress) && Date.parse(e.timestamp) - totals.at < 60000) break;
      totals = { address: String(e.SystemAddress), at: Date.parse(e.timestamp) };
      say(verdict(String(e.SystemAddress)), live, 'Scan');
      break;
    case 'ApproachBody': case 'Touchdown': case 'Disembark': {
      if (e.BodyID == null || !e.SystemAddress) break;
      here.bodyId = e.BodyID;
      const s = system(e.SystemAddress), b = s.bodies.get(e.BodyID);
      if (e.event !== 'ApproachBody' || !b) break;
      const p = prediction(s, b);
      const parts = [];
      if (b.gravity > 1) parts.push('Осторожно, гравитация ' + b.gravity.toFixed(1).replace('.', ',') + ' g, снижайтесь медленно.', ...(live ? landingNotes() : []));
      if (p && p.genera.length) parts.push((p.known ? 'Здесь растут: ' : 'Возможна жизнь: ') + p.genera.slice(0, 4).map(g => g.name).join(', ') + '.');
      const first = wanted(seek())[0];
      if (first && first.terrain) parts.push((first.started ? 'Закончите начатое: ' : 'Сначала ищите ') + first.name.toLowerCase() + ': ' + first.terrain.split(/[:;]/)[0] + '.');
      say(parts.join(' '), live, 'Scan');
      break;
    }
    case 'LeaveBody': here.bodyId = null; break;
    case 'ScanOrganic': organicScan(e, live); break;
    case 'SellExplorationData': case 'MultiSellExplorationData': {
      const sold = new Set(e.Systems || (e.Discovered || []).map(d => d.SystemName));
      for (const [k, v] of carto) if (sold.has(v.system)) carto.delete(k);
      break;
    }
    case 'SellOrganicData':
      for (const d of e.BioData || []) {
        prices.set(d.Species, d.Value);
        const i = organic.findIndex(o => o.species === d.Species);
        if (i >= 0) organic.splice(i, 1);
      }
      break;
    case 'Died': carto.clear(); organic.length = 0; sample = null; break;
    case 'FSDTarget':
      here.next = { name: e.Name, star: e.StarClass };
      if (live && e.StarClass && !scoopable(e.StarClass) && here.fuelCap && here.fuel / here.fuelCap < 0.5)
        say('Внимание: у следующей звезды не заправиться, а топлива меньше половины.', live, 'Fuel');
      break;
    case 'HullDamage':
      if (e.PlayerPilot && !e.Fighter) {
        const was = here.hull; here.hull = e.Health;
        if ((was >= 0.7 && e.Health < 0.7) || (was >= 0.4 && e.Health < 0.4)) say('Корпус ' + Math.round(e.Health * 100) + ' процентов.', live, 'Hull');
      }
      break;
    case 'RepairAll': case 'Repair': here.hull = 1; break;
    case 'HeatWarning': danger('heat', 'Внимание, перегрев.', 20000, live); break;
    case 'UnderAttack': if (e.Target !== 'Fighter') danger('attack', 'Нас атакуют.', 60000, live); break;
    case 'ShieldState': danger('shield' + e.ShieldsUp, e.ShieldsUp ? 'Щит восстановлен.' : 'Щит отключён.', 5000, live); break;
    case 'FSSSignalDiscovered': signal(e, live); break;
  }
}

// предупреждения об опасности: не чаще заданного промежутка, иначе в бою голос не умолкнет
const alerts = new Map();         // вид -> { at, text }
function danger(type, text, pause, live) {
  const last = alerts.get(type);
  if (!live || (last && Date.now() - last.at < pause)) return;
  alerts.set(type, { at: Date.now(), text });
  say(text, live, 'Danger');
}

// сигналы системы из записей FSSSignalDiscovered; носители и обычные станции не нужны
let pending = [];                 // редкие сигналы, о которых ещё не сказано
const RARE_USS = /ValuableSalvage|AnomalousSignal|Trading|MissionTarget/i;
function signal(e, live) {
  const type = e.SignalType || (e.USSType ? 'USS' : e.IsStation ? 'Station' : 'Other');
  if (/Carrier|^Station|^Outpost|NavBeacon/.test(type)) return;
  const name = e.USSType_Localised || e.SignalName_Localised || e.SignalName || '';
  if (!name || name.startsWith('$')) return;
  const s = system(e.SystemAddress);
  if (!s.signals) s.signals = new Map();
  const key = type + '|' + name + '|' + (e.ThreatLevel ?? '');
  const rare = type === 'Titan' || type === 'Megaship' || type === 'Codex' || (type === 'USS' && RARE_USS.test(e.USSType || ''));
  const before = s.signals.get(key);
  s.signals.set(key, { type, name, rare, threat: e.ThreatLevel || 0, at: e.timestamp,
    until: e.TimeRemaining ? Date.parse(e.timestamp) + e.TimeRemaining * 1000 : 0 });
  if (live && rare && !before) pending.push({ address: String(e.SystemAddress), name, at: Date.now() });
}
function signals() {
  const s = systems.get(here.address);
  return s && s.signals ? [...s.signals.values()].filter(x => !x.until || x.until > Date.now()).sort((a, b) => b.rare - a.rare || a.type.localeCompare(b.type)) : [];
}

// в ТРП и пешком советы о топливе корабля и звёздах не нужны
const away = () => !!(here.statusFresh && here.status && (here.status.Flags & 0x04000000 || (here.status.Flags2 || 0) & 1));

// планета, к которой подлетели: для советов о посадке
function planet() {
  const s = systems.get(here.address), b = s && here.bodyId != null && s.bodies.get(here.bodyId);
  return b && b.gravity ? { name: short(s, b), gravity: b.gravity, atmosphere: b.atmosphere || '', landable: !!b.landable } : null;
}
let landingNotes = () => [];

// вызывается по свежему Status.json
function tick(status, fresh) {
  here.status = status; here.statusFresh = fresh;
  if (pending.length && Date.now() - pending[pending.length - 1].at > 1500) {
    const names = [...new Set(pending.filter(x => x.address === here.address).map(x => x.name))];
    pending = [];
    if (names.length) say('Интересный сигнал в системе: ' + names.slice(0, 3).join(', ') + '.', true, 'Signals');
  }
  if (fresh && status && status.Flags & 0x00800000) danger('interdiction', 'Внимание, нас перехватывают.', 30000, true);
  if (status && status.Fuel && status.Flags & 0x01000000) {                  // только в корабле: в вездеходе игра пишет топливо вездехода
    const before = here.fuel;
    here.fuel = status.Fuel.FuelMain;
    const low = here.fuelCap * 0.25;
    if (fresh && here.fuelCap && before != null && before >= low && here.fuel < low) say('Топлива меньше четверти, ищите звезду для заправки.', true, 'Fuel');
  }
  const car = srv.view(status, fresh);
  if (car && car.low && !srvLow) say(srv.advice(car), true, 'Fuel');
  srvLow = !!(car && car.low);
  const pos = near();
  if (sample && sample.count < 3 && sample.points.length && pos) {
    const nearest = Math.min(...sample.points.map(p => distance(p, pos, sample.radius)));
    const ready = nearest >= sample.range;
    if (ready && !sample.ready) say('Дистанция набрана, можно брать следующий образец.', true, 'Bio');
    sample.ready = ready;
  }
}

function radar() {
  if (!sample) return null;
  const pos = near(), head = (here.status || {}).Heading || 0;
  return { title: sample.title, count: sample.count, range: sample.range, ready: sample.ready, value: sample.value,
    points: pos ? sample.points.map(p => ({ d: Math.round(distance(pos, p, sample.radius)), a: Math.round((bearing(pos, p) - head + 360) % 360) })) : [] };
}

// что искать на планете, у которой сейчас находится командир
function seek() {
  const s = systems.get(here.address), b = s && s.bodies.get(here.bodyId);
  if (!b || b.star || !(b.bio || b.landable)) return null;
  const p = prediction(s, b), k = p && p.bonus ? 5 : 1;
  const started = sample && sample.address === here.address && sample.bodyId === b.id ? sample : null;
  const genera = p ? p.genera.map(g => ({ zone: bio.zoneOf(g.genus), started: started && started.genus === g.genus ? started.count : 0, genus: g.genus, name: g.name, range: g.range, terrain: bio.TERRAIN[g.genus] || '',
    done: b.done.has(g.genus), species: g.species.map(x => ({ name: x.name, value: x.value * k })) }))
    : [];
  // порядок: сначала начатый замер, затем вся его местность, потом самая прибыльная из остальных
  const best = g => Math.max(...g.species.map(x => x.value));
  const score = zone => {
    const v = genera.filter(g => g.zone === zone && !g.done).map(best);
    if (zone === 'other') return -1;
    if (genera.some(g => g.zone === zone && g.started)) return Infinity;
    return !v.length ? 0 : p.known ? v.reduce((a, c) => a + c, 0) : Math.max(...v);
  };
  const rank = { flat: score('flat'), hills: score('hills'), other: score('other') };
  genera.sort((a, c) => a.done - c.done || (rank[a.zone] === rank[c.zone] ? 0 : rank[c.zone] > rank[a.zone] ? 1 : -1) ||
    !!c.started - !!a.started || best(c) - best(a));
  const c = b.cls ? b : b.ext;
  const conditions = c ? { source: b.cls ? 'scan' : 'base', cls: c.cls, atmosphere: c.atmosphere, temperature: Math.round(c.temperature),
    gravity: c.gravity, volcanism: !!c.volcanism } : null;
  return { conditions, name: short(s, b), signals: b.bio, done: b.done.size, known: !!(p && p.known), bonus: k > 1, scanned: !!b.cls, genera };
}
// для отметок растений: планета под нами, начатый замер и что на ней растёт
function plantContext() {
  const s = systems.get(here.address), b = s && s.bodies.get(here.bodyId);
  if (here.address == null || here.bodyId == null) return null;
  // планету могли не сканировать: отметки и каталог нужны и на ней
  if (!b) return { address: here.address, bodyId: here.bodyId, done: new Set(), sample: null, genera: [], known: false };
  const x = seek();
  return { address: here.address, bodyId: here.bodyId, done: b.done,
    sample: sample && sample.address === here.address && sample.bodyId === here.bodyId ? sample : null,
    genera: x ? x.genera.filter(g => !g.done).map(g => ({ genus: g.genus, name: g.name, terrain: g.terrain })) : [], known: !!(x && x.known) };
}
// роды, которые ещё стоит искать
const wanted = x => x && x.done < x.signals ? x.genera.filter(g => !g.done) : [];

function view() {
  const s = systems.get(here.address);
  const bodies = s ? [...s.bodies.values()].filter(b => b.star || b.cls || b.bio).map(b => {
    const p = prediction(s, b);
    return { id: b.id, name: short(s, b), star: b.star, cls: b.cls, ls: Math.round(b.ls || 0), terraformable: b.terraformable,
      landable: b.landable, gravity: b.gravity, atmosphere: b.atmosphere, bio: b.bio, done: b.done.size,
      scan: worth(b, false), map: b.cls ? worth(b, true) : 0, mapped: !!b.mapped, first: b.discovered === false,
      firstFoot: b.footfalled === false, materials: b.materials, prediction: p, here: b.id === here.bodyId };
  }) : [];
  const known = bodies.length;
  // чего не сканировали сами, берём из базы и помечаем
  for (const [id, x] of (s && s.base) || []) {
    const mine = bodies.find(b => b.id === id);
    if (mine && (mine.cls || mine.star)) continue;
    const extra = { star: x.star, cls: x.cls, ls: Math.round(x.ls), gravity: x.gravity, atmosphere: x.atmosphere, landable: x.landable, terraformable: x.terraformable, materials: x.materials, base: true };
    if (mine) Object.assign(mine, extra);
    else bodies.push({ id, name: short(s, x), bio: 0, done: 0, scan: 0, map: 0, here: id === here.bodyId, ...extra });
  }
  bodies.sort((a, b) => a.ls - b.ls);
  const fuel = here.fuelCap && here.fuel != null ? Math.round(here.fuel / here.fuelCap * 100) : null;
  const warnings = [], car = srv.view(here.status, here.statusFresh), out = away();
  if (car && car.low) warnings.push(srv.advice(car));
  if (!out && fuel != null && fuel < 30) warnings.push('Топлива ' + fuel + '%: заправьтесь у звезды класса K, G, B, F, O, A или M.');
  if (!out && here.next && here.next.star && !scoopable(here.next.star)) warnings.push('У следующей звезды (' + here.next.name + ', класс ' + here.next.star + ') не заправиться.');
  for (const [type, a] of alerts) if (type !== 'shieldtrue' && Date.now() - a.at < 15000) warnings.push(a.text);
  if (here.hull < 0.7) warnings.push('Корпус повреждён: ' + Math.round(here.hull * 100) + '%.');
  for (const b of bodies) if (b.here && b.gravity > 1) warnings.push('Высокая гравитация на теле ' + b.name + ': ' + b.gravity.toFixed(2) + ' g.');
  const sum = list => list.reduce((a, x) => a + x.value, 0);
  return {
    system: here.system, count: s ? s.count : 0, known, all: !!(s && s.all),
    verdict: verdict(here.address) || (s && s.count ? 'Досканируйте систему: известно не всё.' : 'Сделайте гудок и сканирование FSS.'),
    targets: targets(here.address).map(t => t.b.id), bodies, fuel, srv: car, away: out, hull: Math.round(here.hull * 100), warnings, radar: radar(),
    unsold: unsold ? unsold() : { carto: sum([...carto.values()]), organic: sum(organic), samples: organic.length },
    seek: seek(), signals: signals(), settings
  };
}

// ближайшая к точке входа заправочная звезда текущей системы
const localStar = () => {
  const s = systems.get(here.address);
  const b = s && [...s.bodies.values()].filter(x => x.star && scoopable(x.star)).sort((a, c) => a.ls - c.ls)[0];
  return b ? { name: short(s, b), star: b.star, ls: Math.round(b.ls) } : null;
};

// тела текущей системы, отсканированные самим командиром
const bodiesHere = () => { const s = systems.get(here.address); return { address: here.address, name: s ? s.name : '', bodies: s ? [...s.bodies.values()] : [] }; };

module.exports = {
  bodiesHere, short, worth, prediction, gains, onUnsold: f => { unsold = f; },
  planet, gravity: () => (planet() || {}).gravity || 0, onLanding: f => { landingNotes = f; },
  handle, tick, view, away, plantContext, here, say, first, spokenAt: () => spoke, scoopable, localStar,
  setSettings: s => Object.assign(settings, s),
  since: after => ({ seq, say: after < 0 ? [] : said.filter(x => x.seq > after).map(x => x.text) }),
  lines: () => {
    const v = view();
    const out = ['Разведчик · ' + (v.system || 'жду игру'), v.verdict];
    const want = wanted(v.seek);
    if (want.length && !v.radar) out.push((v.seek.known ? 'Порядок сбора (осталось ' + (v.seek.signals - v.seek.done) + '):' : 'Порядок проверки (прогноз):'),
      ...want.slice(0, 3).map((g, i) => (i + 1) + '. ' + g.name + (g.terrain ? ' — ' + g.terrain.split(/[,:;]/)[0] : '')));
    if (v.radar) out.push(v.radar.title + ' ' + v.radar.count + '/3 · ' + (v.radar.ready ? 'можно брать образец' :
      v.radar.points.length ? 'ближайшая точка ' + Math.min(...v.radar.points.map(p => p.d)) + ' из ' + v.radar.range + ' м' : 'отойдите на ' + v.radar.range + ' м'));
    if (v.unsold.carto + v.unsold.organic) out.push('Не продано: ' + money(v.unsold.carto + v.unsold.organic));
    if (v.srv && !v.srv.low) out.push('Топливо ТРП: ' + srv.amount(v.srv));
    return out.concat(v.warnings);
  },
  systems
};
