// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Корабль командира: паспорт, состояние и оборудование по записям журнала игры.
const fs = require('fs');

// мощность реакторов, МВт (таблицы сообщества EDCD coriolis-data): класс E по размерам и гибридные реакторы Стражей
const PLANT_E = { 2: 6.4, 3: 8, 4: 10.4, 5: 13.6, 6: 16.8, 7: 20, 8: 24 };
const PLANT_GUARDIAN = { 2: 12.7, 3: 15.8, 4: 20.6, 5: 26.9, 6: 33.3, 7: 39.6, 8: 47.5 };

function capacity(plant) {
  if (!plant) return null;
  const engineered = ((plant.Engineering || {}).Modifiers || []).find(m => m.Label === 'PowerCapacity');
  if (engineered) return engineered.Value;
  const g = /^int_guardianpowerplant_size(\d)$/.exec(plant.Item);
  if (g) return PLANT_GUARDIAN[g[1]] || null;
  const p = /^int_powerplant_size(\d)_class(\d)$/.exec(plant.Item);
  return p && PLANT_E[p[1]] ? PLANT_E[p[1]] * (1 + 0.125 * (p[2] - 1)) : null;
}

// расход модулей игра пишет в ModulesInfo.json, когда командир открывает список модулей
function power(file) {
  if (!ship || !file) return null;
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
  const draw = {};
  for (const x of data.Modules || []) {
    const m = ship.modules.find(o => o.Slot === x.Slot);
    if (m && m.Item === String(x.Item).toLowerCase()) draw[x.Slot] = x.Power;      // после замены модуля старая цифра не годится
  }
  return { time: data.timestamp, capacity: capacity(ship.modules.find(m => m.Slot === 'PowerPlant')), draw };
}

let ship = null;                                  // последняя запись Loadout с поправками после неё
const fleet = new Map();                          // все корабли из журналов: номер -> последняя запись Loadout
let fuel = null, cargo = null;                    // по журналу; свежий Status.json точнее
const IN_MAIN_SHIP = 0x01000000;

function repair(item) {
  const all = item === 'all';
  if (all || item === 'hull' || item === 'wear') ship.hull = 1;
  for (const m of ship.modules) if (all || m.Item === String(item).toLowerCase()) m.Health = 1;
}

function handle(e) {
  if (e.event === 'Loadout') {
    if (!e.Ship || /taxi/i.test(e.Ship) || !Array.isArray(e.Modules)) return;
    if (ship && ship.id !== e.ShipID) fuel = cargo = null;
    ship = { id: e.ShipID, type: e.Ship.toLowerCase(), name: e.ShipName || '', ident: e.ShipIdent || '', hull: e.HullHealth ?? 1,
      jump: e.MaxJumpRange || 0, cargoCapacity: e.CargoCapacity || 0, fuelCapacity: (e.FuelCapacity || {}).Main || 0,
      reserve: (e.FuelCapacity || {}).Reserve || 0, mass: e.UnladenMass || 0, hullValue: e.HullValue || 0, modulesValue: e.ModulesValue || 0,
      rebuy: e.Rebuy || 0, time: e.timestamp, modules: e.Modules.map(m => ({ ...m, Item: String(m.Item).toLowerCase() })) };
    Object.defineProperty(ship, 'raw', { value: e });          // исходная запись для выгрузки, в окно не передаётся
    fleet.set(ship.id, ship);
    return;
  }
  if (e.event === 'ShipyardSell' || e.event === 'SellShipOnRebuy' || e.event === 'ShipyardBuy') { fleet.delete(e.SellShipID ?? e.SellShipId); return; }
  if (e.event === 'StoredShips') {
    // корабля нет в списке верфи и после этого на нём не летали — значит, он продан
    const kept = new Set([...(e.ShipsHere || []), ...(e.ShipsRemote || [])].map(s => s.ShipID));
    for (const [id, s] of fleet) if (!kept.has(id) && s !== ship && s.time < e.timestamp) fleet.delete(id);
    return;
  }
  if (e.event === 'Cargo' && e.Vessel === 'Ship') cargo = e.Count;
  if (!ship) return;
  switch (e.event) {
    case 'HullDamage': if (e.PlayerPilot && !e.Fighter) ship.hull = e.Health; break;
    case 'RepairAll': repair('all'); break;
    case 'Repair': for (const item of e.Items || [e.Item]) repair(item); break;
    case 'AfmuRepairs': for (const m of ship.modules) if (m.Item === String(e.Module).toLowerCase().replace(/^\$|_name;$/g, '')) m.Health = e.Health; break;
    case 'FSDJump': case 'CarrierJump': if (e.FuelLevel != null) fuel = e.FuelLevel; break;
    case 'FuelScoop': fuel = e.Total; break;
    case 'RefuelAll': fuel = ship.fuelCapacity; break;
    case 'RefuelPartial': if (fuel != null) fuel = Math.min(ship.fuelCapacity, fuel + e.Amount); break;
    case 'ReservoirReplenished': fuel = e.FuelMain; break;
    case 'SetUserShipName': if (e.ShipID === ship.id) { ship.name = e.UserShipName || ''; ship.ident = e.UserShipId || ''; } break;
  }
}

// here — сведения state.js: свежий Status.json нужен только пока командир в корабле, а не в ТРП
// схему любого корабля игры можно посмотреть, даже если на нём ещё не летали
const CATALOG = Object.keys(require('./ship-data.js').SHIP_DATA);

function view(here, modulesFile, id) {
  const list = [...fleet.values()].sort((a, b) => (b === ship) - (a === ship) || (b.time > a.time ? 1 : -1))
    .map(s => ({ id: s.id, type: s.type, name: s.name, current: s === ship }));
  list.push(...CATALOG.map(type => ({ id: type, type, name: '', current: false, catalog: true })));
  if (CATALOG.includes(id)) return { ship: { id, type: id, name: '', modules: [] }, catalog: true, current: false, fleet: list, power: null, advice: null, live: false, fuel: null, cargo: null };
  if (!ship) return { ship: null, fleet: list };
  const other = id != null && fleet.get(Number(id));
  // про корабль в ангаре известно только то, что было записано, когда на нём летали
  if (other && other !== ship) return { ship: other, current: false, fleet: list, power: null, advice: null, live: false, fuel: null, cargo: null };
  const s = here.statusFresh && here.status && (here.status.Flags & IN_MAIN_SHIP) ? here.status : null;
  const energy = power(modulesFile);
  return { ship, current: true, fleet: list, power: energy, live: !!s, fuel: s && s.Fuel ? s.Fuel.FuelMain : fuel, cargo: s && s.Cargo != null ? s.Cargo : cargo };
}

// SLEF — общий формат обмена сборками: запись Loadout как есть
function slef(id) {
  const s = id == null || id === '' ? ship : fleet.get(Number(id));
  return s && s.raw ? [{ header: { appName: 'Razvedchik', appVersion: '1.3.2' }, data: s.raw }] : null;
}

module.exports = { handle, view, slef };
