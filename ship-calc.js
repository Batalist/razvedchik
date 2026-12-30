// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Расчёты по кораблю: дальность прыжка, вес модулей, энергия и «что будет, если заменить».
const { MODULES } = require('./ship-modules.js');
const { PARTS, FIGHTERS, LUXURY } = require('./ship-parts.js');
const { SHIP_DATA } = require('./ship-data.js');
const { describe } = require('./ship-names.js');

const code = s => String(s || '').toLowerCase().replace(/^\$|_name;$/g, '');
const label = item => { const d = describe({ Item: item }); return d.name + (d.tags.length ? ' · ' + d.tags.join(', ') : ''); };

// таблица сообщества; своя, уже проверенная таблица важнее
const cache = new Map();
function info(item) {
  if (cache.has(item)) return cache.get(item);
  const a = PARTS[item], b = MODULES[item];
  const x = a || b ? { ...a } : null;
  if (b) for (const [from, to] of [['mass', 'm'], ['power', 'p'], ['cost', 'c'], ['optmass', 'opt'], ['maxfuel', 'maxfuel'], ['fuelmul', 'mul'], ['fuelpower', 'pow']]) if (b[from] != null) x[to] = b[from];
  cache.set(item, x);
  return x;
}
const change = (m, name) => { const x = ((m.Engineering || {}).Modifiers || []).find(o => o.Label === name); return x ? x.Value : null; };
const massOf = m => change(m, 'Mass') ?? (info(m.Item) || {}).m ?? null;
const real = m => /^(int|hpt)_|_armour_/.test(m.Item) && !/^int_(planetapproachsuite|codexscanner|stellarbody)/.test(m.Item);
const HARD = /^(Small|Medium|Large|Huge)Hardpoint/;
// сколько берёт модуль: замер игры, иначе расчёт по таблице
const powerOf = (m, draw) => (draw || {})[m.Slot] ?? (/^int_(guardian)?powerplant/.test(m.Item) ? 0 : change(m, 'PowerDraw') ?? (info(m.Item) || {}).p ?? null);

function drive(ship) {
  const m = ship.modules.find(x => /^int_hyperdrive/.test(x.Item)), t = m && info(m.Item);
  if (!t || !t.opt || !t.pow) return null;
  const booster = ship.modules.find(x => /^int_guardianfsdbooster/.test(x.Item) && x.On !== false);
  return { m, opt: change(m, 'FSDOptimalMass') ?? t.opt, maxfuel: change(m, 'MaxFuelPerJump') ?? t.maxfuel, mul: t.mul, pow: t.pow,
    boost: booster ? (info(booster.Item) || {}).jump || 0 : 0, mk2: /overchargebooster_mkii/.test(m.Item) };
}
// дальность одного прыжка: mass — корабль с грузом без топлива, fuel — топливо в основном баке
function jump(d, mass, fuel) {
  const burn = Math.min(fuel, d.maxfuel);
  return burn > 0 ? Math.pow(burn / d.mul, 1 / d.pow) * d.opt / (mass + fuel) + d.boost : 0;
}
function trip(d, mass, fuel) {
  let left = fuel, sum = 0, count = 0;
  while (left > 0.05 && count < 400) { sum += jump(d, mass, left); left -= Math.min(left, d.maxfuel); count++; }
  return { sum, count };
}

// now: { fuel, cargo } — сколько топлива и груза на борту сейчас
function range(ship, now = {}) {
  const d = drive(ship);
  if (!d || !ship.mass) return null;
  const tank = ship.fuelCapacity, full = jump(d, ship.mass, tank), way = trip(d, ship.mass, tank);
  const best = jump(d, ship.mass, Math.min(tank, d.maxfuel));
  const current = now.fuel != null ? jump(d, ship.mass + (now.cargo || 0), now.fuel) : null;
  const base = current ?? full, scoop = ship.modules.some(m => /^int_fuelscoop/.test(m.Item));
  // что даёт каждый съёмный модуль, если его убрать
  const same = new Map();
  for (const m of ship.modules) {
    if (!/^(Slot\d|Military|(Tiny|Small|Medium|Large|Huge)Hardpoint)/.test(m.Slot) || /^int_guardianfsdbooster/.test(m.Item)) continue;
    const mass = massOf(m) || 0, fuel = /^int_fueltank/.test(m.Item) ? (info(m.Item) || {}).fuel || 0 : 0;
    if (!mass && !fuel) continue;
    const name = label(m.Item), o = same.get(name) || { name, count: 0, mass: 0, fuel: 0 };
    o.count++; o.mass += mass; o.fuel += fuel; same.set(name, o);
  }
  const heavy = [...same.values()].map(h => ({ ...h, gain: jump(d, ship.mass - h.mass, tank - h.fuel) - full }));
  return { best, game: ship.jump, full, current, cargoFull: ship.cargoCapacity ? jump(d, ship.mass + ship.cargoCapacity, tank) : null,
    tank: way.sum, jumps: way.count, tankLaden: ship.cargoCapacity ? trip(d, ship.mass + ship.cargoCapacity, tank).sum : null,
    from: current != null ? 'now' : 'full', inject: [1.25, 1.5, 2].map(k => base * k),
    neutron: base * (d.mk2 ? 6 : 4), dwarf: base * (d.mk2 ? 3 : 1.5), mk2: d.mk2, scoop, boost: d.boost,
    exact: !ship.jump || Math.abs(best - ship.jump) / ship.jump < 0.015,
    heavy: heavy.filter(h => h.gain > 0.05).sort((a, b) => b.gain - a.gain).slice(0, 8) };
}

// ---------- аварийная энергия ----------
const LIFE = [[/^int_(mkiiagileboost_)?engine/, 'двигатели'], [/^int_hyperdrive/, 'прыжковый двигатель'], [/^int_(guardian)?powerdistributor/, 'распределитель'], [/^int_lifesupport/, 'жизнеобеспечение'], [/^int_shieldgenerator/, 'щит'], [/^int_sensors/, 'сенсоры']];
function capacity(ship) {
  const p = ship.modules.find(m => m.Slot === 'PowerPlant');
  return p ? change(p, 'PowerCapacity') ?? (info(p.Item) || {}).gen ?? null : null;
}
function energy(ship, draw) {
  const cap = capacity(ship);
  if (!cap) return null;
  let unknown = 0;
  // выключенные двигатели, щит и другое важное для бегства считаются как включённые: иначе расчёт обманет
  const list = ship.modules.filter(m => (m.On !== false || LIFE.some(([re]) => re.test(m.Item))) && (real(m) || /cargobaydoor/.test(m.Item)))
    .map(m => { const p = powerOf(m, draw); if (p == null) unknown++; return { m, p: p || 0, group: m.Priority || 0 }; }).filter(x => x.p > 0);
  const sum = items => items.reduce((a, x) => a + x.p, 0);
  const quiet = list.filter(x => !HARD.test(x.m.Slot));          // убранные орудия энергию не берут
  const vital = LIFE.map(([re, name]) => { const x = quiet.find(o => re.test(o.m.Item)); return x && { ...x, name }; }).filter(Boolean);
  // группа приоритета либо помещается целиком, либо отключается вместе со всеми следующими
  const levels = [['malfunction', 0.4], ['destroyed', 0.5], ['worst', 0.2]].map(([id, part]) => {
    let total = 0, kept = 0;
    for (; kept < 5; kept++) {
      const need = sum(quiet.filter(x => x.group === kept));
      if (total + need > cap * part + 1e-6) break;
      total += need;
    }
    return { id, part, limit: cap * part, on: vital.filter(x => x.group < kept).map(x => x.name), off: vital.filter(x => x.group >= kept).map(x => x.name) };
  });
  // самое нужное для бегства: что поместится в 40%, если собрать его в приоритете 1
  let room = 0;
  const plan = vital.map(x => { const fits = room + x.p <= cap * 0.4; if (fits) room += x.p; return { slot: x.m.Slot, name: x.name, power: x.p, now: x.group + 1, want: fits ? 1 : 2 }; });
  const others = quiet.filter(x => x.group === 0 && !vital.some(v => v.m === x.m)).map(x => ({ name: describe(x.m).name, power: x.p }));
  const lit = x => x.m.On !== false;
  return { cap, armed: sum(list.filter(lit)), quiet: sum(quiet.filter(lit)), assumed: vital.filter(x => !lit(x)).map(x => x.name), levels, plan, planSum: room, others, unknown, measured: !!draw && Object.keys(draw).length > 0 };
}

// ---------- «что будет, если заменить» ----------
const CORE = [['Radar', 'Сенсоры', ['s'], true], ['LifeSupport', 'Жизнеобеспечение', ['ls'], true], ['PowerDistributor', 'Распределитель энергии', ['pd']], ['FuelTank', 'Топливный бак', ['ft']],
  ['PowerPlant', 'Реактор', ['pp']], ['FrameShiftDrive', 'Прыжковый двигатель', ['fsd']], ['MainEngines', 'Маневровые двигатели', ['t']]];
const fixed = slot => slot === 'Armour' || CORE.some(c => c[0] === slot);
const DRONES = 'cc dtl fx hb pc rcpl rpl rsl mlc'.split(' ');
const INNER = [...DRONES, ...'am bsg pci pce pcm pcq cr crl dc ews fh fi fs gfsb ghrp gmrp gsrp hr ft mahr mrp pv psg rf scb sg sua'.split(' ')];
const ONLY = { military: ['hr', 'mrp', 'ghrp', 'gmrp', 'gsrp', 'scb', 'mahr'], cargo: ['cr', 'crl'], limpetController: DRONES, vesselHangar: ['pv', 'fh'], passenger: ['pci', 'pce', 'pcm', 'pcq'] };
const UTIL = 'cs csl ch ec ws hs kw po pwa sb sfn xs ss'.split(' ');

function slots(type) {
  const s = SHIP_DATA[type];
  if (!s) return [];
  const size = ['', 'малое', 'среднее', 'большое', 'огромное'];
  return [...CORE.map(([slot, title, groups, exact], i) => ({ slot, title, size: s.core[i], groups, exact, kind: 'Основные модули' })),
    { slot: 'Armour', title: 'Броня', size: 1, groups: ['bh'], kind: 'Основные модули' },
    ...s.optional.filter(o => o.only !== 'planetaryApproachSuite').map((o, i) => ({ slot: o.id, title: 'Отсек ' + (i + 1) + ', размер ' + o.size + (o.only === 'military' ? ', военный' : o.only ? ', особый' : ''), size: o.size, groups: ONLY[o.only] || INNER, kind: 'Дополнительные отсеки' })),
    ...s.hard.map((h, i) => ({ slot: h.id, title: 'Гнездо ' + (i + 1) + ', ' + size[h.size], size: h.size, weapon: true, kind: 'Орудийные гнёзда' })),
    ...Array.from({ length: s.utility }, (_, i) => ({ slot: 'TinyHardpoint' + (i + 1), title: 'Вспомогательное ' + (i + 1), size: 0, groups: UTIL, kind: 'Вспомогательные гнёзда' }))];
}
function fits(type, slot, item) {
  const x = info(item);
  if (!x || !x.g || x.g === 'mm' || x.g === 'mh' || /_missing_|_human_/.test(item)) return false;
  if (x.ship && x.ship !== type || /overchargebooster_mkii/.test(item) && type !== 'explorer_nx') return false;
  if (x.g === 'bh') return slot.slot === 'Armour' && item.startsWith(type + '_armour_');
  if (x.g === 'fh' && !FIGHTERS.includes(type) || x.g === 'pcq' && !LUXURY.includes(type)) return false;
  if (slot.weapon) return /^hpt_/.test(item) && !UTIL.includes(x.g) && x.s >= 1 && x.s <= slot.size;
  if (!slot.groups.includes(x.g)) return false;
  return slot.size === 0 || (slot.exact ? x.s === slot.size : x.s <= slot.size);
}

const LONG = '*long';                             // приписка к модулю: прыжковый двигатель с доработкой 5 уровня
const plain = item => item.endsWith(LONG) ? item.slice(0, -LONG.length) : item;
const named = item => label(plain(item)) + (item.endsWith(LONG) ? ' · с доработкой на дальность 5' : '');
function make(slot, item, old) {
  const id = plain(item), t = info(id) || {};
  const m = { Slot: slot, Item: id, On: true, Priority: old ? old.Priority : 1, Health: 1, made: true };
  if (item !== id) m.Engineering = { BlueprintName: 'FSD_LongRange', Level: 5, Modifiers: [{ Label: 'FSDOptimalMass', Value: t.opt * 1.55 }, { Label: 'Mass', Value: t.m * 1.3 }] };
  return m;
}
// корабль с другими модулями: set — { гнездо: модуль или '' }
function swapped(ship, set) {
  let mass = ship.mass, fuel = ship.fuelCapacity, cargo = ship.cargoCapacity, cost = 0, unknown = false;
  const modules = ship.modules.slice();
  for (const [slot, item] of Object.entries(set)) {
    const i = modules.findIndex(m => m.Slot === slot), old = i >= 0 ? modules[i] : null, next = item ? make(slot, item, old) : null;
    for (const [m, k] of [[old, -1], [next, 1]]) {
      if (!m) continue;
      const w = massOf(m), t = info(m.Item) || {};
      if (w == null) unknown = true;
      mass += k * (w || 0); fuel += k * (t.fuel || 0); cargo += k * (t.cargo || 0);
    }
    if (next) cost += (info(next.Item) || {}).c || 0;
    if (i >= 0) modules.splice(i, 1);
    if (next) modules.push(next);
  }
  return { ...ship, jump: 0, mass, fuelCapacity: fuel, cargoCapacity: cargo, modules, cost, unknown };
}
function summary(ship, draw) {
  const d = drive(ship), cap = capacity(ship);
  let armed = 0, quiet = 0, blind = 0;
  for (const m of ship.modules) {
    if (m.On === false || !real(m) && !/cargobaydoor/.test(m.Item)) continue;
    const p = powerOf(m, m.made ? null : draw);
    if (p == null) { blind++; continue; }
    armed += p; if (!HARD.test(m.Slot)) quiet += p;
  }
  // у недоработанных двигателей есть предел массы, выше которого корабль не полетит
  const t = ship.modules.find(m => m.Slot === 'MainEngines'), limit = t && !t.Engineering ? (info(t.Item) || {}).max : null;
  return { full: d ? jump(d, ship.mass, ship.fuelCapacity) : 0, best: d ? jump(d, ship.mass, Math.min(ship.fuelCapacity, d.maxfuel)) : 0,
    laden: d ? jump(d, ship.mass + ship.cargoCapacity, ship.fuelCapacity) : 0, mass: ship.mass, fuel: ship.fuelCapacity, cargo: ship.cargoCapacity,
    armed, quiet, cap, blind, cost: ship.cost || 0, unknown: !!ship.unknown, heavy: !!(limit && ship.mass + ship.fuelCapacity + ship.cargoCapacity > limit) };
}
function clean(ship, set) {
  const all = new Map(slots(ship.type).map(s => [s.slot, s])), out = {};
  for (const [slot, raw] of Object.entries(set || {}).slice(0, 40)) {
    const s = all.get(slot), item = String(raw || '');
    if (s && (item ? fits(ship.type, s, plain(item)) && (item === plain(item) || slot === 'FrameShiftDrive') : !fixed(slot))) out[slot] = item;
  }
  return out;
}
function swap(ship, draw, set, slot) {
  const use = clean(ship, set), all = slots(ship.type), now = new Map(ship.modules.map(m => [m.Slot.toLowerCase(), m]));
  const target = all.find(s => s.slot === slot);
  let options = [];
  if (target) {
    let ids = Object.keys(PARTS).filter(id => fits(ship.type, target, id));
    if (slot === 'FrameShiftDrive') ids = ids.flatMap(id => [id, id + LONG]);
    if (!fixed(slot)) ids.unshift('');
    options = ids.map(item => {
      const r = summary(swapped(ship, { ...use, [slot]: item }), draw), t = item ? info(plain(item)) : {};
      return { item, group: item ? describe({ Item: plain(item) }).name : 'Пусто', name: item ? named(item) : 'пусто: снять модуль', size: t.s || 0, full: r.full, mass: r.mass, power: r.armed, cost: t.c || 0, cargo: r.cargo, fuel: r.fuel,
        over: !!(r.cap && r.armed > r.cap), heavy: r.heavy };
    }).sort((a, b) => a.group.localeCompare(b.group, 'ru') || b.size - a.size || (b.item > a.item ? 1 : -1));
  }
  return { base: summary(ship, draw), result: summary(swapped(ship, use), draw), set: use, slot: target ? slot : null, options,
    slots: all.map(s => { const m = now.get(s.slot.toLowerCase()), n = use[s.slot];
      return { slot: s.slot, title: s.title, kind: s.kind, item: m ? m.Item : '', name: m ? label(m.Item) : 'пусто', eng: m && m.Engineering ? m.Engineering.Level : 0, next: n == null ? null : n ? named(n) : 'пусто' }; }) };
}

module.exports = { info, code, label, real, change, drive, jump, range, energy, swap, slots, massOf, powerOf };
