// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Сохранённые сборки, склад модулей и ангар кораблей по записям журнала игры.
const fs = require('fs');
const path = require('path');
const { info, code, label, real } = require('./ship-calc.js');
const { describe, BLUEPRINT } = require('./ship-names.js');

const FILE = path.join(__dirname, 'builds.json');
function load() {
  let text;
  try { text = fs.readFileSync(FILE, 'utf8'); } catch (err) { if (err.code === 'ENOENT') return { version: 1, builds: [] }; throw err; }
  const d = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (!d || !Array.isArray(d.builds)) throw new Error('Файл builds.json повреждён.');
  return d;
}
function write(data) { fs.writeFileSync(FILE + '.part', JSON.stringify(data, null, 1)); fs.renameSync(FILE + '.part', FILE); }

// ---------- события игры ----------
const seen = new Map();                            // корабль -> встречавшиеся сборки, новые в конце
let bank = { time: null, list: [] }, hangar = { time: null, list: [] };
const stations = new Map(), places = new Map();    // MarketID -> станция, система -> координаты
const here = { system: '', market: null };
const shipKey = s => s.id + ':' + s.type;
const blue = name => String(name || '').replace(/^Decorative_.*/, '');
function slim(m) {
  const g = m.Engineering || {}, bp = blue(g.BlueprintName);
  return { slot: m.Slot, item: code(m.Item), on: m.On !== false, priority: (m.Priority || 0) + 1, eng: bp, level: bp ? g.Level || 0 : 0, effect: g.ExperimentalEffect_Localised || '' };
}
const slims = modules => modules.map(m => ({ ...m, Item: code(m.Item) })).filter(real).map(slim);
const keyOf = list => list.map(m => m.slot + '=' + m.item + '/' + m.eng + m.level).sort().join('|');

function loadout(e) {
  if (!e.Ship || /taxi/i.test(e.Ship) || !Array.isArray(e.Modules)) return;
  const s = { id: e.ShipID, type: e.Ship.toLowerCase(), name: (e.ShipName || '').trim() }, modules = slims(e.Modules), sign = keyOf(modules);
  const k = shipKey(s), list = seen.get(k) || [], i = list.findIndex(b => b.sign === sign), first = i >= 0 ? list.splice(i, 1)[0].first : e.timestamp;
  list.push({ id: k + '@' + first, sign, first, time: e.timestamp, ship: s, modules, jump: e.MaxJumpRange || 0, cargo: e.CargoCapacity || 0, fuel: (e.FuelCapacity || {}).Main || 0, raw: e });
  if (list.length > 13) list.shift();
  seen.set(k, list);
}
function put(name, x, e) {
  bank.list.push({ slot: null, id: code(name), system: here.system, market: e.MarketID || here.market, eng: x.EngineerModifications || '', level: x.Level || 0, transit: false, cost: 0, time: 0 });
}
function take(name, x, e) {
  const id = code(name), market = e.MarketID || here.market;
  const rate = o => (o.market === market ? 4 : 0) + (blue(o.eng) === blue(x.EngineerModifications) ? 2 : 0) + (o.level === (x.Level || 0) ? 1 : 0);
  const best = bank.list.filter(o => o.id === id).sort((a, b) => rate(b) - rate(a))[0];
  if (best) bank.list.splice(bank.list.indexOf(best), 1);
}
// пока модуль или корабль везут, он «в пути»; потом лежит на новой станции
const arrive = e => ({ system: here.system, station: '', market: e.MarketID || here.market, transit: true, ready: Date.parse(e.timestamp) + (e.TransferTime || 0) * 1000, cost: 0, time: 0 });
const moving = x => !!x.transit && !(x.ready && x.ready < Date.now());
const shipOf = (s, e) => ({ id: s.ShipID, type: String(s.ShipType).toLowerCase(), name: (s.Name || '').trim(), system: s.StarSystem || e.StarSystem || here.system, station: s.StarSystem ? '' : e.StationName || '',
  market: s.ShipMarketID || (s.StarSystem ? null : e.MarketID), cost: s.TransferPrice || 0, time: s.TransferTime || 0, value: s.Value || 0, transit: !!s.InTransit });

function handle(e) {
  if (e.StarPos && e.StarSystem) places.set(e.StarSystem, e.StarPos);
  if (e.MarketID && e.StationName) stations.set(e.MarketID, e.StationName);
  switch (e.event) {
    case 'Location': case 'FSDJump': case 'CarrierJump': here.system = e.StarSystem; here.market = e.Docked ? e.MarketID : null; break;
    case 'Docked': here.system = e.StarSystem; here.market = e.MarketID; break;
    case 'Undocked': here.market = null; break;
    case 'Loadout': loadout(e); break;
    case 'StoredModules':
      bank = { time: e.timestamp, list: (e.Items || []).map(x => ({ slot: x.StorageSlot, id: code(x.Name), system: x.StarSystem || '', market: x.MarketID, eng: x.EngineerModifications || '', level: x.Level || 0,
        transit: !!x.InTransit, cost: x.TransferCost || 0, time: x.TransferTime || 0 })) };
      break;
    case 'ModuleStore': put(e.StoredItem, e, e); break;
    case 'ModuleRetrieve': take(e.RetrievedItem, e, e); if (e.SwapOutItem) put(e.SwapOutItem, {}, e); break;
    case 'ModuleBuy': if (e.StoredItem) put(e.StoredItem, {}, e); break;
    case 'ModuleBuyAndStore': put(e.BuyItem, {}, e); break;
    case 'MassModuleStore': for (const x of e.Items || []) put(x.Name, x, e); break;
    case 'ModuleSellRemote': { const i = bank.list.findIndex(x => x.slot === e.StorageSlot); if (i >= 0) bank.list.splice(i, 1); break; }
    case 'FetchRemoteModule': { const x = bank.list.find(o => o.slot === e.StorageSlot); if (x) Object.assign(x, arrive(e)); break; }
    case 'StoredShips': hangar = { time: e.timestamp, list: [...(e.ShipsHere || []), ...(e.ShipsRemote || [])].map(s => shipOf(s, e)) }; break;
    case 'ShipyardSwap': case 'ShipyardBuy':
      if (e.event === 'ShipyardSwap') hangar.list = hangar.list.filter(s => s.id !== e.ShipID);
      if (e.StoreShipID != null && !hangar.list.some(s => s.id === e.StoreShipID)) hangar.list.push(shipOf({ ShipID: e.StoreShipID, ShipType: e.StoreOldShip }, { MarketID: e.MarketID || here.market }));
      break;
    case 'ShipyardTransfer': { const s = hangar.list.find(x => x.id === e.ShipID); if (s) Object.assign(s, arrive(e)); break; }
    case 'ShipyardSell': case 'SellShipOnRebuy': hangar.list = hangar.list.filter(s => s.id !== (e.SellShipID ?? e.SellShipId)); break;
  }
}

// ---------- склад ----------
const far = (system, pos) => { const p = places.get(system); return p && pos ? Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]) : null; };
const engName = (bp, level) => { const b = blue(bp); return b ? (BLUEPRINT[b] || b.replace(/_/g, ' ')) + (level ? ' ' + level : '') : ''; };
const placed = (x, pos) => ({ name: label(x.id), kind: describe({ Item: x.id }).name, eng: engName(x.eng, x.level), level: blue(x.eng) ? x.level : 0, system: x.system, station: stations.get(x.market) || '',
  here: !!x.market && x.market === here.market, far: far(x.system, pos), transit: moving(x), cost: x.cost, time: x.time, size: (info(x.id) || {}).s ?? null });
const family = id => id.replace(/_class\d/, '');
const grade = id => +(/_class(\d)/.exec(id) || [0, 0])[1];
// тот же вид и размер, что стоит на корабле, рейтинг не ниже, а доработка выше
const useful = (x, current) => !!current && !!blue(x.eng) && current.modules.some(m => family(m.Item) === family(x.id) && grade(m.Item) <= grade(x.id) && slim(m).level < x.level);
function storage(pos, current) {
  const name = new Map([...seen].map(([k, list]) => [k, list[list.length - 1].ship.name]));
  return { time: bank.time, here: here.system, modules: bank.list.map(x => ({ ...placed(x, pos), fit: useful(x, current) })),
    shipsTime: hangar.time, ships: hangar.list.map(s => ({ ...s, name: s.name || name.get(shipKey(s)) || '', station: s.station || stations.get(s.market) || '', transit: moving(s), far: far(s.system, pos), here: !!s.market && s.market === here.market })) };
}
// где лежит модуль: для раздела «Замена»
function stored() {
  const out = {};
  for (const x of bank.list) (out[x.id] = out[x.id] || []).push({ station: stations.get(x.market) || '', system: x.system, eng: engName(x.eng, x.level) });
  return out;
}

// ---------- сборки ----------
const TRAITS = [[/cargorack/, 'стеллажи'], [/^int_passengercabin/, 'каюты'], [/^int_fuelscoop/, 'топливозаборник'], [/^int_detailedsurfacescanner/, 'сканер поверхности'], [/buggybay/, 'ангар ТРП'], [/^int_repairer/, 'авторемонт'],
  [/^int_fighterbay/, 'истребитель'], [/^int_shieldgenerator/, 'щит'], [/^int_refinery/, 'переработка'], [/^int_shieldcellbank/, 'щитовые ячейки'], [/^int_guardianfsdbooster/, 'усилитель прыжка']];
function about(list) {
  const words = TRAITS.filter(([re]) => list.some(m => re.test(m.item))).map(x => x[1]), guns = list.filter(m => /^(Small|Medium|Large|Huge)Hardpoint/.test(m.slot)).length;
  if (guns) words.push('орудий: ' + guns);
  return words.join(', ');
}

// чем сборка отличается от нынешнего корабля и где взять недостающее
function compare(build, current, pos) {
  if (!current || current.type !== build.ship.type) return null;
  const now = new Map(slims(current.modules).map(m => [m.slot, m])), want = new Map(build.modules.map(m => [m.slot, m]));
  const same = (a, b) => !!a && !!b && a.item === b.item && a.eng === b.eng && a.level === b.level;
  const need = [...want.values()].filter(m => !same(m, now.get(m.slot))), free = [...now.values()].filter(m => !same(m, want.get(m.slot))), pool = bank.list.slice();
  const pick = (list, m, idOf, exact) => {
    const ok = x => idOf(x) === m.item && (exact ? blue(x.eng) === m.eng && x.level >= m.level : exact === false ? !!m.eng && blue(x.eng) === m.eng : true);
    const rate = x => (x.level === m.level ? 100000 : 0) + (x.market && x.market === here.market ? 50000 : 0) - (far(x.system, pos) ?? 40000);
    const found = list.filter(ok).sort((a, b) => rate(b) - rate(a))[0];
    if (found) list.splice(list.indexOf(found), 1);
    return found;
  };
  // подходящее полностью раздаётся первым, затем та же доработка ниже уровнем, затем любой такой же модуль
  const got = new Map();
  for (const exact of [true, false, null]) for (const m of need) {
    if (got.has(m)) continue;
    const mine = pick(free, m, x => x.item, exact), kept = !mine && pick(pool, m, x => x.id, exact);
    if (mine) got.set(m, { how: 'move', from: mine.slot, weak: exact !== true && !!m.eng });
    else if (kept) got.set(m, { how: 'store', place: placed(kept, pos), weak: exact !== true && !!m.eng });
  }
  const tune = [];
  for (const m of want.values()) {
    const n = now.get(m.slot);
    if (same(m, n) && (n.on !== m.on || n.priority !== m.priority)) tune.push({ name: describe({ Item: m.item }).name, on: m.on === n.on ? null : m.on, priority: m.priority === n.priority ? null : m.priority });
  }
  return { ready: !need.length && !free.length && !tune.length, tune, off: free.map(m => ({ name: label(m.item), eng: engName(m.eng, m.level) })),
    rows: need.map(m => ({ slot: m.slot, name: label(m.item), eng: engName(m.eng, m.level), ...(got.get(m) || { how: 'buy', cost: (info(m.item) || {}).c || 0, weak: !!m.eng }) })) };
}
const card = (b, current, pos) => ({ id: b.id, name: b.name || '', ship: b.ship, time: b.time, jump: b.jump, cargo: b.cargo, fuel: b.fuel, about: about(b.modules), count: b.modules.length, diff: compare(b, current, pos) });

function view(current, pos) {
  let data;
  try { data = load(); } catch { return { error: 'Файл builds.json повреждён. Программа его не трогает: исправьте его или переименуйте.', saved: [], seen: [] }; }
  const known = new Map(data.builds.map(b => [shipKey(b.ship) + keyOf(b.modules), b.name]));
  const recent = current ? (seen.get(shipKey(current)) || []).slice().reverse() : [];
  return { ship: current && { id: current.id, type: current.type }, saved: data.builds.map(b => card(b, current, pos)).reverse(),
    seen: recent.map(b => ({ ...card(b, current, pos), saved: known.get(shipKey(b.ship) + b.sign) || null })), storeTime: bank.time };
}
const titled = name => String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
function unique(data, title, type, self) {
  if (!title) throw new Error('Введите название сборки.');
  if (data.builds.some(x => x !== self && x.ship.type === type && x.name.toLowerCase() === title.toLowerCase())) throw new Error('Сборка с таким названием для этого корабля уже есть.');
}
function save(id, name, current) {
  const list = current ? seen.get(shipKey(current)) || [] : [], b = id ? list.find(x => x.id === id) : list[list.length - 1];
  if (!b) throw new Error('Такой сборки в журнале уже нет.');
  const data = load(), title = titled(name);
  unique(data, title, b.ship.type);
  if (data.builds.length >= 200) throw new Error('Сохранено уже 200 сборок. Удалите лишние.');
  const { sign, first, ...rest } = b;
  data.builds.push({ ...rest, id: 'b' + Date.now().toString(36), name: title });
  write(data);
}
function rename(id, name) {
  const data = load(), b = data.builds.find(x => x.id === id), title = titled(name);
  if (!b) throw new Error('Такой сборки уже нет.');
  unique(data, title, b.ship.type, b);
  b.name = title; write(data);
}
function drop(id) {
  const data = load(), left = data.builds.filter(x => x.id !== id);
  if (left.length < data.builds.length) { data.builds = left; write(data); }
}
function slef(id) {
  const b = load().builds.find(x => x.id === id);
  return b && b.raw ? [{ header: { appName: 'Razvedchik', appVersion: '1.5.1' }, data: b.raw }] : null;
}

module.exports = { handle, storage, stored, view, save, rename, drop, slef };
