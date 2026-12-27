// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Конкретные замены для любого корабля с расчётом прыжка, энергии и цены.
const { SHIP_DATA } = require('./ship-data.js');
const { MODULES } = require('./ship-modules.js');

const num = (n, digits = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
const signed = (n, digits = 2) => (n >= 0 ? '+' : '−') + num(Math.abs(n), digits);
const mcr = n => n >= 1e6 ? num(n / 1e6) + ' млн кр.' : num(n / 1e3, 0) + ' тыс. кр.';
const RATING = 'EDCBA';
const letter = item => { const c = /_class(\d)/.exec(item); return c ? RATING[c[1] - 1] || '' : ''; };
const sizeOf = item => { const s = /_size(\d)/.exec(item); return s ? +s[1] : 0; };
// модули, которые должны пережить разрушение реактора (приоритеты 1 и 2)
const VITAL = /^int_(engine|hyperdrive|(guardian)?powerdistributor|shieldgenerator|lifesupport|sensors|guardianfsdbooster|shieldcellbank|guardianshieldreinforcement)|^hpt_(plasmapointdefence|heatsinklauncher|chafflauncher|electroniccountermeasure|shieldbooster)/;

// дальность одного прыжка с полным баком на прыжок, без груза (масса — пустой корабль плюс это топливо)
const range = (drive, mass, boost) => Math.pow(drive.maxfuel / drive.fuelmul, 1 / drive.fuelpower) * drive.optmass / (mass + drive.maxfuel) + boost;

function advise(ship, power, goal = 'all') {
  const data = ship && SHIP_DATA[ship.type];
  if (!data || !ship.modules.length) return null;
  const find = re => ship.modules.filter(m => re.test(m.Item));
  const slots = new Map(ship.modules.map(m => [m.Slot, m]));
  // модуль для поиска в продаже: код из игры, название в базе станций и подпись для командира
  const part = (id, name, label, qty = 1) => ({ id, name, class: sizeOf(id), rating: letter(id), label: label + ' ' + sizeOf(id) + letter(id), qty, target: ship.modules.filter(m => m.Item === id).length + qty });
  const items = [], change = { power: 0, vital: 0, mass: 0, cost: 0 };
  const apply = (watts, vital, mass, cost) => { change.power += watts; if (vital) change.vital += watts; change.mass += mass; change.cost += cost; };
  // свободные отсеки без ограничений, крупные первыми; занятый советом второй раз не предлагается
  const free = data.optional.filter(o => !o.only && !slots.has(o.id)).map(o => o.size).sort((a, b) => b - a);
  const take = size => free.splice(free.indexOf(size), 1);
  const long = ['all', 'explore', 'passenger'].includes(goal);

  const drive = slots.get('FrameShiftDrive'), now = drive && MODULES[drive.Item];
  const booster = find(/^int_guardianfsdbooster_size\d/)[0];
  const boost = booster ? (MODULES[booster.Item] || {}).jumpboost || 0 : 0;
  let best = now, gain = boost;             // gain — прибавка усилителя после замен
  const wantedItem = 'int_hyperdrive_overcharge_size' + data.core[5] + '_class5', wanted = MODULES[wantedItem];
  if (now && wanted && !drive.Engineering && drive.Item !== wantedItem && !drive.Item.startsWith(wantedItem)) {
    best = wanted;
    apply(wanted.power - now.power, true, wanted.mass - now.mass, wanted.cost);
    items.push({ title: 'Прыжковый двигатель: поставить ' + data.core[5] + 'A SCO', tag: 'главное', buy: [part(wantedItem, 'Frame Shift Drive (SCO)', 'Прыжковый двигатель SCO')],
      why: 'Сейчас стоит ' + sizeOf(drive.Item) + letter(drive.Item) + (/overcharge/.test(drive.Item) ? '' : ' без SCO') + ': это самый заметный выигрыш в дальности.',
      rows: [['Пустой трюм', num(range(now, ship.mass, boost)) + ' → ' + num(range(wanted, ship.mass + wanted.mass - now.mass, boost)) + ' св. лет'],
        ...(ship.cargoCapacity ? [['С полным трюмом', num(range(now, ship.mass + ship.cargoCapacity, boost)) + ' → ' + num(range(wanted, ship.mass + wanted.mass - now.mass + ship.cargoCapacity, boost)) + ' св. лет']] : []),
        ['Энергия', signed(wanted.power - now.power) + ' МВт'], ['Цена', 'около ' + mcr(wanted.cost)]] });
  }

  if (now && !booster && goal !== 'combat' && goal !== 'mining') {
    const size = free.find(s => s >= 1);
    const item = size && 'int_guardianfsdbooster_size' + Math.min(5, size), add = item && MODULES[item];
    if (add) {
      take(size);
      gain = add.jumpboost;
      apply(add.power, true, add.mass, add.cost);
      items.push({ title: 'Усилитель прыжка Стражей ' + Math.min(5, size) + 'H в свободный отсек', tag: 'дальность', broker: 'Guardian',
        unlock: { id: item, name: '', class: Math.min(5, size), rating: 'H', label: 'Усилитель прыжка Стражей ' + Math.min(5, size) + 'H', qty: 1, target: 1 },
        why: 'Открывается у технического посредника за материалы Стражей.',
        rows: [['Дальность прыжка', '+' + num(add.jumpboost) + ' св. лет'], ['Энергия', signed(add.power) + ' МВт'], ['Цена', 'около ' + mcr(add.cost)]] });
    }
  }

  if (goal !== 'explore' && find(/^int_shieldgenerator/).length) {
    const add = MODULES.hpt_shieldbooster_size0_class5;
    const boosters = find(/^hpt_shieldbooster/).length, defence = find(/^hpt_plasmapointdefence/).length;
    const empty = data.utility - find(/./).filter(m => /^TinyHardpoint/.test(m.Slot)).length;
    const swap = empty < 1 && !boosters && defence >= 4;
    const count = swap ? 2 : Math.min(empty, 2 - boosters);
    if (add && count > 0) {
      const old = swap ? MODULES.hpt_plasmapointdefence_turret_tiny || { power: 0.2, mass: 0.5 } : { power: 0, mass: 0 };
      apply(count * (add.power - old.power), true, count * (add.mass - old.mass), count * add.cost);
      items.push({ title: 'Усилители щита 0A: ' + count + (swap ? ' вместо противоракетных установок' : ' в свободные вспомогательные гнёзда'), tag: 'защита', buy: [part('hpt_shieldbooster_size0_class5', 'Shield Booster', 'Усилитель щита', count)],
        why: swap ? 'Противоракетных установок ' + defence + ' — это много, а усилителей щита нет.' : 'Самый простой способ заметно укрепить щит.',
        rows: [['Прочность щита', 'примерно +' + count * 20 + '%'], ['Энергия', signed(count * (add.power - old.power)) + ' МВт'], ['Цена', 'около ' + mcr(count * add.cost)]] });
    }
  }

  if (goal !== 'combat') {
    const lighter = [], wantedLight = [], total = { mass: 0, power: 0, cost: 0 };
    for (const [slot, prefix, title] of [['LifeSupport', 'int_lifesupport', 'жизнеобеспечение'], ['Radar', 'int_sensors', 'сенсоры']]) {
      const m = slots.get(slot), old = m && MODULES[m.Item];
      const add = m && MODULES[prefix + '_size' + sizeOf(m.Item) + '_class2'];
      if (!old || !add || m.Engineering || add.mass >= old.mass) continue;
      lighter.push(title);
      wantedLight.push(part(prefix + '_size' + sizeOf(m.Item) + '_class2', slot === 'Radar' ? 'Sensors' : 'Life Support', slot === 'Radar' ? 'Сенсоры' : 'Жизнеобеспечение'));
      total.mass += add.mass - old.mass; total.power += add.power - old.power; total.cost += add.cost;
      apply(add.power - old.power, true, add.mass - old.mass, add.cost);
    }
    if (lighter.length) items.push({ title: 'Облегчить: ' + lighter.join(' и ') + ' рейтинга D', tag: 'масса', buy: wantedLight,
      why: 'Рейтинг D самый лёгкий.' + (lighter.includes('сенсоры') ? ' Минус: цели видны на меньшем расстоянии.' : '') +
        (lighter.includes('жизнеобеспечение') ? ' Меньше запас кислорода при разбитом кокпите.' : ''),
      rows: [['Масса', signed(total.mass, 1) + ' т'], ['Энергия', signed(total.power) + ' МВт'], ['Цена', 'около ' + mcr(total.cost)]] });
  }

  // то, что не входит в общий расчёт: это выбор под задачу
  if (long && ship.fuelCapacity) {
    const scoop = find(/^int_fuelscoop/)[0], old = scoop && MODULES[scoop.Item];
    const size = Math.max(scoop ? sizeOf(scoop.Item) : 0, free[0] || 0);
    const add = size && MODULES['int_fuelscoop_size' + size + '_class5'];
    if (add && (!old || add.rate > old.rate * 1.2)) {
      const full = rate => num(ship.fuelCapacity * 1000 / rate / 60) + ' мин';
      items.push({ title: 'Топливозаборник ' + size + 'A', tag: 'по желанию', buy: [part('int_fuelscoop_size' + size + '_class5', 'Fuel Scoop', 'Топливозаборник')],
        why: scoop ? 'Нынешний набирает топливо заметно медленнее.' + (size > sizeOf(scoop.Item) ? ' Есть свободный отсек крупнее.' : '') : 'Без заборника дальний перелёт ограничен запасом бака.',
        rows: [['Полный бак', (old ? full(old.rate) + ' → ' : '') + full(add.rate)], ['Энергия', signed(add.power - (old ? old.power : 0)) + ' МВт'], ['Цена', 'около ' + mcr(add.cost)]] });
    }
  }
  if (ship.type === 'panthermkii' && goal !== 'combat' && find(/^hpt_advancedtorppylon_fixed/).length) items.push({ title: 'Торпеды заменить на турели', tag: 'по желанию', buy: [{ id: 'hpt_multicannon_turret_small', name: 'Multi-Cannon', class: 1, rating: 'G', label: 'Малая турельная многоствольная пушка', qty: find(/^hpt_advancedtorppylon_fixed/).length,
      target: ship.modules.filter(m => m.Item === 'hpt_multicannon_turret_small').length + find(/^hpt_advancedtorppylon_fixed/).length }],
    why: 'Panther поворачивается медленно, а торпедные пилоны неподвижные и запас торпед мал. Малые турели стреляют сами.', rows: [] });
  if (find(/^hpt_.*_(fixed|gimbal|turret)_(small|medium|large|huge)/).some(m => m.Priority === 0))
    items.push({ title: 'Орудия убрать из первого приоритета', tag: 'бесплатно',
      why: 'Иначе при разрушенном реакторе и выпущенных орудиях отключатся и двигатели.', rows: [] });

  let summary = null;
  const draw = (power || {}).draw || {}, cap = (power || {}).capacity;
  if (change.cost) {
    const rows = [];
    const on = ship.modules.filter(m => m.On !== false && draw[m.Slot] > 0);
    const total = list => list.reduce((a, m) => a + draw[m.Slot], 0);
    const all = total(on), vital = total(on.filter(m => VITAL.test(m.Item)));
    if (cap && on.length) rows.push(['Расход, орудия выпущены', num(all, 2) + ' → ' + num(all + change.power, 2) + ' из ' + num(cap) + ' МВт'],
      ['Приоритеты 1 и 2', num(vital, 2) + ' → ' + num(vital + change.vital, 2) + ' МВт'], ['Половина мощности реактора', num(cap / 2, 2) + ' МВт']);
    if (now && !drive.Engineering) rows.push(['Прыжок с пустым трюмом', num(range(now, ship.mass, boost)) + ' → ' + num(range(best, ship.mass + change.mass, gain)) + ' св. лет']);
    rows.push(['Цена замен', 'около ' + mcr(change.cost)]);
    summary = { rows, known: !!(cap && on.length), fits: !cap || all + change.power <= cap, safe: !cap || vital + change.vital <= cap / 2 };
  }
  return { items, summary };
}

module.exports = { advise };
