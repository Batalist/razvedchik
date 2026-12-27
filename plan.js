// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// План доработки корабля и модули на хранении по записям игры. План лежит в plan.json на этом компьютере.
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, 'plan.json');

const code = name => String(name || '').toLowerCase().replace(/^\$|_name;$/g, '');

let announce = () => {};
const onNews = say => { announce = say; };
// какие торговцы ещё нужны по плану: считает сервер, здесь запаса материалов нет
let tradesLeft = () => [];
const onTrades = fn => { tradesLeft = fn; };
const KINDS = { Raw: 'сырьё', Manufactured: 'детали', Encoded: 'данные' };

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch (err) { if (err.code === 'ENOENT') return { ships: {} }; throw err; }   // испорченный файл не перезаписываем
}
function store(data) {
  fs.writeFileSync(FILE + '.part', JSON.stringify(data, null, 1));
  fs.renameSync(FILE + '.part', FILE);
}

// ---------- склад модулей ----------
let stored = { time: null, list: [] };
const stationNames = new Map();                   // MarketID -> название, чтобы подписать склад

// ---------- события игры ----------
let shipId = null;
const told = new Map();                           // остановка -> когда напомнили

function handle(e, live) {
  if (e.MarketID && e.StationName) stationNames.set(e.MarketID, e.StationName);
  if (e.event === 'Loadout') { shipId = e.ShipID; return; }
  if (e.event === 'StoredModules') {
    stored = { time: e.timestamp, list: (e.Items || []).map(x => ({ id: code(x.Name), system: x.StarSystem || '', market: x.MarketID,
      transit: !!x.InTransit, level: x.Level || 0 })) };
    return;
  }
  if (e.event === 'ModuleBuy') return bought(e);
  if (e.event === 'MaterialTrade') return traded(e);
  if (live && ['FSDJump', 'CarrierJump', 'Location', 'Docked'].includes(e.event)) remind(e);
}

function bought(e) {
  let data; try { data = load(); } catch { return; }
  const ship = data.ships[e.ShipID];
  if (!ship) return;
  const id = code(e.BuyItem), mark = e.timestamp + ' ' + e.Slot;
  let changed = false;
  for (const item of ship.items) {
    if (e.timestamp < item.added) continue;
    const p = item.parts.find(x => x.id === id && !(x.buys || []).includes(mark) && (x.buys || []).length < x.qty);
    if (p) { (p.buys = p.buys || []).push(mark); changed = true; break; }
  }
  if (changed) store(data);
}

// обмены у торговца после того, как материалы добавлены в план
function traded(e) {
  let data; try { data = load(); } catch { return; }
  const paid = e.Paid || {}, got = e.Received || {};
  const mark = e.timestamp + ' ' + code(paid.Material) + ' ' + code(got.Material);
  let changed = false;
  for (const ship of Object.values(data.ships)) {
    const m = ship.materials;
    if (!m || e.timestamp < m.added || m.done.some(x => x.mark === mark)) continue;
    m.done = [...m.done, { mark, code: code(got.Material), from: paid.Material_Localised || paid.Material, pay: paid.Quantity,
      to: got.Material_Localised || got.Material, get: got.Quantity }].slice(-30);
    changed = true;
  }
  if (changed) store(data);
}

// прилетели туда, где по маршруту есть что купить: штурман напоминает не чаще раза в час
function remind(e) {
  let data; try { data = load(); } catch { return; }
  const ship = data.ships[shipId];
  if (!ship || !ship.route) return;
  const system = String(e.StarSystem || '').toLowerCase(), docked = e.event === 'Docked' || e.Docked;
  const open = new Set(ship.items.flatMap(i => i.parts.filter(p => (p.buys || []).length < p.qty).map(p => p.id)));
  for (const stop of ship.route.stops) {
    if (stop.system.toLowerCase() !== system) continue;
    const here = docked && String(e.StationName || '').toLowerCase() === stop.name.toLowerCase();
    const wanted = stop.buy.filter(b => open.has(b.id)).map(b => b.label);
    const trade = stop.trade && ship.materials ? stop.trade.filter(k => tradesLeft(shipId).includes(k)) : [];
    if (!wanted.length && !stop.broker && !trade.length) continue;
    const key = stop.system + '|' + stop.name + '|' + here;
    if (Date.now() - (told.get(key) || 0) < 3600000) continue;
    told.set(key, Date.now());
    const what = [stop.broker ? 'открыть модуль у технического посредника' : '', wanted.length ? 'купить: ' + wanted.join(', ') : '',
      trade.length ? 'обменять материалы у торговца: ' + trade.map(k => KINDS[k]).join(', ') : ''].filter(Boolean).join('; ');
    announce(here ? 'Это станция из плана. Здесь нужно ' + what + '.' : 'Вы в системе из плана. На станции ' + stop.name + ' нужно ' + what + '.');
  }
}

// ---------- чтение и изменение плана ----------
const keyOf = parts => parts.map(p => p.id + '×' + p.qty).join(',');

// сколько таких модулей стоит на корабле; усилитель Стражей засчитывается любого размера
const fitted = (ship, id) => ship.modules.filter(m => /^int_guardianfsdbooster/.test(id) ? /^int_guardianfsdbooster/.test(m.Item) : m.Item === id).length;

function state(ship, part) {
  const have = fitted(ship, part.id);
  const done = Math.min(part.qty, Math.max(have - (part.target - part.qty), (part.buys || []).length, 0));
  const kept = stored.list.filter(x => x.id === part.id);
  return { done, left: part.qty - done, buy: Math.max(0, part.qty - done - kept.length), kept: kept.length };
}

// где на складе лежат нужные модули
function warehouse(ids) {
  return stored.list.filter(x => ids.includes(x.id)).map(x => ({ id: x.id, system: x.system, station: stationNames.get(x.market) || '', transit: x.transit, level: x.level }));
}

function view(ship) {
  const data = load(), mine = data.ships[ship.id] || { items: [] };
  return {
    stored: stored.time,
    items: mine.items.map(i => ({ key: i.key, title: i.title, broker: !!i.broker,
      parts: i.parts.map(p => ({ id: p.id, label: p.label, qty: p.qty, ...state(ship, p), places: warehouse([p.id]) })) })),
    route: mine.route || null,
    materials: mine.materials || null
  };
}

// модули, которые ещё нужно купить
function pending(ship) {
  const mine = load().ships[ship.id] || { items: [] };
  return { parts: mine.items.flatMap(i => i.parts.map(p => ({ ...p, left: state(ship, p).buy })).filter(p => p.left > 0)),
    broker: (mine.items.find(i => i.broker && i.parts.some(p => state(ship, p).buy > 0)) || {}).broker || null, size: mine.items.length, materials: mine.materials || null };
}

// advice — совет из проверки; on — добавить или убрать
function toggle(ship, advice, on) {
  const data = load(), mine = data.ships[ship.id] = data.ships[ship.id] || { items: [] };
  const parts = advice.buy || (advice.unlock ? [advice.unlock] : []);
  if (!parts.length) return;
  const key = keyOf(parts);
  mine.items = mine.items.filter(i => i.key !== key && !i.parts.some(p => parts.some(q => q.id === p.id)));
  if (on) mine.items.push({ key, title: advice.title, broker: advice.broker || null, added: new Date().toISOString().slice(0, 19) + 'Z',
    parts: parts.map(p => ({ id: p.id, name: p.name, class: p.class, rating: p.rating, label: p.label, qty: p.qty, target: p.target })) });
  delete mine.route;                              // состав изменился, маршрут надо строить заново
  store(data);
}

function remove(ship, key) {
  const data = load(), mine = data.ships[ship.id];
  if (!mine) return;
  mine.items = mine.items.filter(i => i.key !== key);
  delete mine.route;
  store(data);
}

// материалы в плане считаются под задачу и уровень, выбранные в момент добавления
function setMaterials(ship, on, goal, target) {
  const data = load(), mine = data.ships[ship.id] = data.ships[ship.id] || { items: [] };
  if (on) mine.materials = { goal, target, added: new Date().toISOString().slice(0, 19) + 'Z', done: (mine.materials || {}).done || [] };
  else delete mine.materials;
  delete mine.route;
  store(data);
}

function saveRoute(ship, route) {
  const data = load(), mine = data.ships[ship.id];
  if (!mine || !(mine.items.length || mine.materials)) return;
  mine.route = route;
  store(data);
}

module.exports = { handle, onNews, onTrades, setMaterials, view, pending, toggle, remove, saveRoute, warehouse, keyOf };
