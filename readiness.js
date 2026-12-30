// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Готовность корабля к дальнему полёту: табло, износ, посадка. Программа только читает записи игры и ничего не переключает.
const fs = require('fs');
const path = require('path');
const calc = require('./ship-calc.js');
const materials = require('./materials.js');
const { describe } = require('./ship-names.js');

// рецепты синтеза, которые нужны в дальнем полёте (внутренние названия материалов)
const RECIPES = {
  inject1: ['Прыжок +25%', { carbon: 1, vanadium: 1, germanium: 1 }],
  inject2: ['Прыжок +50%', { carbon: 1, vanadium: 1, germanium: 1, cadmium: 1, niobium: 1 }],
  inject3: ['Прыжок +100%', { carbon: 1, germanium: 1, arsenic: 1, niobium: 1, yttrium: 1, polonium: 1 }],
  repair: ['Заряд авторемонта', { nickel: 2, zinc: 2, chromium: 2, vanadium: 3 }],
  heat: ['Сброс тепла', { basicconductors: 2, heatconductionwiring: 2 }],
  drones: ['Дроны, 4 шт.', { iron: 10, nickel: 10 }],
  srvFuel: ['Топливо ТРП', { sulphur: 1, phosphorus: 1 }],
  srvRepair: ['Ремонт ТРП', { iron: 2, nickel: 1 }]
};
function times(id) {
  const have = Object.entries(RECIPES[id][1]).map(([name, n]) => { const c = materials.count(name); return c == null ? null : Math.floor(c / n); });
  return have.includes(null) ? null : Math.min(...have);
}

// ---------- износ ----------
const LOW = 0.8, SOON = 0.9;                       // ниже 80% у модуля возможны сбои
let boosts = 0, health = null, shipId = null, drones = null, warned = '', mk2 = false;
const percent = n => Math.floor(n * 100 + 1e-6);
const drive = modules => modules.find(m => /^int_hyperdrive/i.test(m.Item));
const estimate = () => health == null || mk2 ? health : Math.max(0, health - boosts * 0.01);

function level(value) { return value == null ? '' : value < LOW ? 'low' : value < SOON ? 'soon' : ''; }
function worn(say, live, guess) {
  const now = estimate(), next = level(now);
  // о каждом пороге говорится один раз; после ремонта счёт начинается снова
  if (next && next !== warned && !(warned === 'low' && next === 'soon')) {
    const text = (guess ? 'По подсчёту разгонов прыжковый двигатель изношен примерно до ' : 'Исправность прыжкового двигателя ') + percent(now) + (guess ? ' процентов. ' : percent(now) % 10 === 1 && percent(now) !== 11 ? ' процент. ' : ' процентов. ');
    say(text + (next === 'low' ? 'Возможны сбои при прыжке. Почините его, но не в суперкруизе.' : 'Скоро понадобится ремонт.'), live, 'Wear');
  }
  if (!next || next === 'low' || !warned) warned = next;
}
function handle(e, live, say) {
  switch (e.event) {
    case 'Loadout': {
      if (!e.Ship || /taxi/i.test(e.Ship) || !Array.isArray(e.Modules)) return;
      const d = drive(e.Modules);
      if (e.ShipID !== shipId) warned = '';
      shipId = e.ShipID; boosts = 0; health = d ? d.Health ?? 1 : null; mk2 = !!d && /overchargebooster_mkii/i.test(d.Item);
      worn(say, live, false);
      break;
    }
    case 'JetConeBoost': boosts++; worn(say, live, true); break;
    case 'JetConeDamage': say('Струя звезды повредила корабль. Проверьте модули.', live, 'Wear'); break;
    case 'AfmuRepairs': if (/hyperdrive/i.test(e.Module)) { health = e.Health; boosts = 0; warned = level(health); } break;
    case 'RepairAll': health = 1; boosts = 0; warned = ''; break;
    case 'Repair': if ((e.Items || [e.Item]).some(x => x === 'all' || /hyperdrive/i.test(x))) { health = 1; boosts = 0; warned = ''; } break;
    case 'Cargo': if (e.Vessel === 'Ship' && e.Inventory) drones = (e.Inventory.find(x => String(x.Name).toLowerCase() === 'drones') || { Count: 0 }).Count; break;
  }
}
// полный список груза игра пишет в отдельный файл
let cargoAt = 0;
function cargo(dir) {
  try {
    const file = path.join(dir, 'Cargo.json'), at = fs.statSync(file).mtimeMs;
    if (at === cargoAt) return;
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    cargoAt = at;
    if (d.Vessel === 'Ship') drones = ((d.Inventory || []).find(x => String(x.Name).toLowerCase() === 'drones') || { Count: 0 }).Count;
  } catch {}
}

// ---------- посадка ----------
const IN_SHIP = 0x01000000, SHIELDS = 8, LANDED = 2, DOCKED = 1, CRUISE = 0x10, AVERAGE = 0x20000000;
const num = (n, d = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });
// чем опасна посадка именно этому кораблю: добавляется к предупреждению о гравитации
function landing(ship, status) {
  if (!ship) return [];
  const out = [], shield = ship.modules.some(m => /^int_(guardian)?shieldgenerator/.test(m.Item)), up = status && status.Flags & IN_SHIP ? !!(status.Flags & SHIELDS) : null;
  if (!shield) out.push('Щита нет, удар придётся по корпусу.');
  else if (up === false) out.push('Щит снят, сначала дождитесь его.');
  if (ship.hull < 0.7) out.push('Корпус ' + percent(ship.hull) + ' процентов.');
  const t = ship.modules.find(m => m.Slot === 'MainEngines');
  if (t && t.On === false) out.push('Маневровые двигатели выключены.');
  else if (t && t.Health < LOW) out.push('Маневровые двигатели изношены.');
  if (/^explorer_nx_armour_/.test((ship.modules.find(m => m.Slot === 'Armour') || {}).Item || '') && !ship.modules.some(m => /_default$/.test(m.Item))) out.push('Броня Mk II планирует быстрее обычной, тормозите раньше.');
  return out;
}
// быстрое снижение у самой поверхности: высоту игра обновляет раз в секунду
let last = null, told = 0;
function tick(status, fresh, gravity, say, now = Date.now()) {
  const f = (status || {}).Flags || 0, alt = (status || {}).Altitude;
  if (!fresh || !(f & IN_SHIP) || f & (LANDED | DOCKED | CRUISE) || f & AVERAGE || alt == null || !(gravity > 1.3)) { last = null; return 0; }
  if (last && last.alt === alt) { if (now - last.at > 3000) last = null; return 0; }
  const before = last;
  last = { alt, at: now };
  if (!before || now - before.at < 400 || now - before.at > 3000) return 0;
  const down = (before.alt - alt) / ((now - before.at) / 1000);
  // до поверхности меньше десяти секунд
  if (alt < 1500 && alt > 15 && down > Math.max(15, alt / 10) && now - told > 20000) { told = now; say('Сбросьте вертикальную скорость.', true, 'Danger'); }
  return down;
}

// ---------- табло ----------
const ENGINE = 'Чините не в суперкруизе и не в прыжке: на время ремонта двигатель отключается, и корабль выбросит в обычный космос. После ремонта проверьте, что модуль снова включён.';
function lamps(ship, power, now) {
  const list = [], add = (id, name, state, text, tip = '') => list.push({ id, name, state, text, tip });
  const find = re => ship.modules.find(m => re.test(m.Item)), all = re => ship.modules.filter(m => re.test(m.Item)), mine = now.current;
  const grade = h => h < LOW ? 'bad' : h < SOON ? 'warn' : 'ok';

  const d = find(/^int_hyperdrive/);
  if (!d) add('fsd', 'Прыжковый двигатель', 'bad', 'не установлен');
  else {
    const own = mine && shipId === ship.id, guess = own && boosts ? estimate() : null, h = guess ?? d.Health, count = own && boosts ? ', разгонов с последней проверки: ' + boosts : '';
    add('fsd', 'Прыжковый двигатель', d.On === false ? 'bad' : grade(h), (d.On === false ? 'выключен, ' : '') + (guess != null && !mk2 ? 'примерно ' : '') + percent(h) + '%' + count,
      h < SOON ? 'Ниже 80% возможны сбои при прыжке. ' + ENGINE : count ? (mk2 ? 'Износ от разгона у Mk II программа не знает: точная цифра придёт с новой записью игры.' : 'Оценка: около 1% за разгон, по наблюдениям игроков. Точная цифра придёт с новой записью игры.') : '');
  }
  const p = find(/^int_(guardian)?powerplant/);
  if (p) add('plant', 'Реактор', grade(p.Health), percent(p.Health) + '%', p.Health < SOON ? 'Авторемонт реактор не чинит: только станция или носитель с ремонтом. Ниже 80% возможны сбои, и мощность падает до 40%.' : '');
  const t = find(/^int_(mkiiagileboost_)?engine/);
  if (t) add('engine', 'Маневровые двигатели', t.On === false ? 'bad' : grade(t.Health), (t.On === false ? 'выключены, ' : '') + percent(t.Health) + '%', t.On === false ? 'Включите их на правой панели до взлёта.' : t.Health < SOON ? ENGINE : '');
  add('hull', 'Корпус', ship.hull < 0.5 ? 'bad' : ship.hull < 0.8 ? 'warn' : 'ok', Math.round(ship.hull * 100) + '%', ship.hull < 0.8 ? 'Авторемонт корпус не чинит. Поможет станция или ремонтные дроны.' : '');
  const s = find(/^int_shieldgenerator/);
  add('shield', 'Щит', !s ? 'warn' : s.On === false ? 'bad' : now.shield === false ? 'warn' : grade(s.Health), !s ? 'не установлен' : s.On === false ? 'выключен' : now.shield === false ? 'снят' : 'исправность ' + percent(s.Health) + '%', !s ? 'Жёсткая посадка сразу повредит корпус.' : '');

  const scoop = find(/^int_fuelscoop/), part = now.fuel != null && ship.fuelCapacity ? now.fuel / ship.fuelCapacity : null;
  add('fuel', 'Топливо', !scoop ? 'bad' : scoop.On === false ? 'warn' : part == null || part >= 0.5 ? 'ok' : part >= 0.25 ? 'warn' : 'bad', (part == null ? '' : num(now.fuel) + ' из ' + num(ship.fuelCapacity) + ' т, ') + (!scoop ? 'топливозаборника нет' : scoop.On === false ? 'заборник выключен' : 'заборник есть'),
    !scoop ? 'Без топливозаборника в дальнем полёте негде заправиться.' : scoop.On === false ? 'Включите его перед заправкой у звезды.' : '');
  const fix = all(/^int_repairer/), refill = mine ? times('repair') : null;
  add('afmu', 'Авторемонт', !fix.length ? 'bad' : refill === 0 ? 'warn' : 'ok', !fix.length ? 'не установлен' : fix.length + ' шт.' + (fix.every(m => m.On === false) ? ', выключен' : '') + (refill != null ? ', зарядов из материалов: ' + refill : ''),
    !fix.length ? 'Без него прыжковый двигатель в глубоком космосе не починить.' : (fix.every(m => m.On === false) ? 'Включите его перед ремонтом. ' : '') + 'Чинит все модули, кроме реактора. Корпус тоже не чинит. Его остаток игра в журнал не пишет: посмотрите на правой панели.');
  const heat = all(/^hpt_heatsinklauncher/), shots = heat.reduce((a, m) => a + (m.AmmoInClip || 0) + (m.AmmoInHopper || 0), 0), more = mine ? times('heat') : null;
  add('heat', 'Сброс тепла', !heat.length ? 'warn' : shots === 0 && !more ? 'warn' : 'ok', !heat.length ? 'не установлен' : 'зарядов: ' + shots + (more ? ', из материалов ещё: ' + more : ''), !heat.length ? 'Спасает, если корабль упал слишком близко к звезде.' : 'Число зарядов — по последней записи об оснащении.');

  if (mine) {
    const inj = ['inject1', 'inject2', 'inject3'].map(times);
    if (!inj.includes(null)) add('inject', 'Усиление прыжка', Math.max(...inj) === 0 ? 'warn' : 'ok', 'на +25%: ' + inj[0] + ', +50%: ' + inj[1] + ', +100%: ' + inj[2], Math.max(...inj) === 0 ? 'Материалов нет ни на одно усиление. Они выручают в редких звёздах на краю галактики.' : 'Рецепты делят одни материалы, поэтому сделать все сразу может не выйти.');
  }
  const bay = find(/buggybay/);
  if (bay) {
    const f = mine ? times('srvFuel') : null, r = mine ? times('srvRepair') : null;
    add('srv', 'ТРП', f === 0 || r === 0 ? 'warn' : 'ok', 'ангар есть' + (f != null ? ', заправок: ' + f : '') + (r != null ? ', ремонтов: ' + r : ''), f === 0 || r === 0 ? 'Соберите материалы у камней на планете.' : '');
  }
  if (all(/dronecontrol/).length && mine && drones != null) add('drones', 'Дроны', drones ? 'ok' : 'warn', drones + ' шт.' + (times('drones') ? ', из материалов ещё: ' + times('drones') * 4 : ''), drones ? '' : 'Контроллер дронов без них не работает.');
  const off = ship.modules.filter(m => m.On === false && calc.real(m) && !/^int_(repairer|engine|hyperdrive|shieldgenerator|fuelscoop|mkiiagile)/.test(m.Item));
  if (off.length) add('off', 'Выключенные модули', 'warn', [...new Set(off.map(m => describe(m).name))].join(', '), 'Если это сделано намеренно, ничего менять не нужно.');
  const e = calc.energy(ship, (power || {}).draw);
  if (e) {
    const lost = e.levels[0].off.includes('двигатели');
    if (e.armed > e.cap) add('power', 'Энергия', 'bad', 'нужно ' + num(e.armed) + ' из ' + num(e.cap) + ' МВт', 'С выпущенными орудиями часть модулей отключится.');
    else add('power', 'Энергия', lost ? 'warn' : 'ok', lost ? 'при сбое реактора отключатся двигатели' : num(e.armed) + ' из ' + num(e.cap) + ' МВт', lost ? 'Ниже есть расчёт и советуемые приоритеты.' : '');
  }
  return { lamps: list, energy: e };
}

// here — сведения state.js; planet — планета рядом, если она есть
function view(d, here, planet) {
  if (!d.ship) return { ship: null };
  if (d.catalog || !d.ship.modules.length) return { ship: null, catalog: true };
  const s = here.statusFresh && here.status && here.status.Flags & IN_SHIP ? here.status : null, mine = d.current !== false;
  const { lamps: list, energy } = lamps(d.ship, d.power, { current: mine, fuel: mine ? d.fuel : null, shield: mine && s ? !!(s.Flags & SHIELDS) : null });
  return { ship: { id: d.ship.id, type: d.ship.type, name: d.ship.name, time: d.ship.time }, current: mine, lamps: list, energy, range: calc.range(d.ship, mine ? { fuel: d.fuel, cargo: d.cargo } : {}),
    landing: { planet: mine ? planet : null, notes: landing(d.ship, mine ? s : null), ablative: /^explorer_nx_armour_(?!.*_default)/.test((d.ship.modules.find(m => m.Slot === 'Armour') || {}).Item || '') } };
}

module.exports = { handle, cargo, tick, landing, view };
