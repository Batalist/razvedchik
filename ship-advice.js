// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Советы по энергии и оснащению для Panther Clipper Mk II.
// Характеристики и цены модулей — из таблиц сообщества EDCD coriolis-data.

// прыжковые двигатели SCO 7 класса по рейтингам E..A: оптимальная масса, коэффициент топлива, топливо на прыжок, расход МВт
const SCO7 = { 1: [1800, 0.008, 8.5, 0.6], 2: [2700, 0.012, 12.8, 0.75], 3: [2700, 0.012, 12.8, 0.75], 4: [2700, 0.012, 12.8, 0.75], 5: [3000, 0.013, 13.1, 0.9] };
const FSD_POWER = 2.75;
const BOOSTER = { 1: 4, 2: 6, 3: 7.75, 4: 9.25, 5: 10.5 };
const SCOOP_4E = 147, SCOOP_6A = 878;             // кг топлива в секунду

const num = (n, digits = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
const mcr = n => n >= 1e6 ? num(n / 1e6) + ' млн кр.' : num(n / 1e3, 0) + ' тыс. кр.';
// модули, которые должны пережить разрушение реактора (приоритеты 1 и 2)
const VITAL = /^int_(engine|hyperdrive|(guardian)?powerdistributor|shieldgenerator|lifesupport|sensors|guardianfsdbooster|shieldcellbank|guardianshieldreinforcement)|^hpt_(plasmapointdefence|heatsinklauncher|chafflauncher|electroniccountermeasure|shieldbooster)/;

function advise(ship, power) {
  if (!ship || ship.type !== 'panthermkii') return null;
  const find = re => ship.modules.filter(m => re.test(m.Item));
  const slot = name => ship.modules.find(m => m.Slot === name);
  const items = [], change = { power: 0, vital: 0, mass: 0, cost: 0 };
  const apply = (watts, vital, mass, cost) => { change.power += watts; if (vital) change.vital += watts; change.mass += mass; change.cost += cost; };

  const drive = slot('FrameShiftDrive');
  const found = drive && /^int_hyperdrive_overcharge_size7_class(\d)$/.exec(drive.Item);
  const booster = find(/^int_guardianfsdbooster_size\d/)[0];
  const boost = booster ? BOOSTER[booster.Item.slice(-1)] || 0 : 0;
  const jump = (rating, mass) => { const [opt, mul, fuel] = SCO7[rating]; return Math.pow(fuel / mul, 1 / FSD_POWER) * opt / (mass + fuel) + boost; };
  let upgradeDrive = false;
  if (found && found[1] !== '5' && !drive.Engineering) {
    upgradeDrive = true;
    apply(SCO7[5][3] - SCO7[found[1]][3], true, 0, 61546935);
    items.push({ title: 'Прыжковый двигатель: поставить 7A SCO', tag: 'главное',
      why: 'Самый большой выигрыш из всех замен: сейчас стоит младший рейтинг того же размера.',
      rows: [['Пустой трюм', num(jump(found[1], ship.mass)) + ' → ' + num(jump(5, ship.mass)) + ' св. лет'],
        ['С полным трюмом', num(jump(found[1], ship.mass + ship.cargoCapacity)) + ' → ' + num(jump(5, ship.mass + ship.cargoCapacity)) + ' св. лет'],
        ['Энергия', '+' + num(SCO7[5][3] - SCO7[found[1]][3], 2) + ' МВт'], ['Цена', 'около ' + mcr(61546935)]] });
  }

  const defence = find(/^hpt_plasmapointdefence/).length, boosters = find(/^hpt_shieldbooster/).length;
  if (defence >= 4 && !boosters) {
    apply(2 * (1.2 - 0.2), true, 2 * (3.5 - 0.5), 2 * 281000);
    items.push({ title: 'Вспомогательные гнёзда: два усилителя щита 0A', tag: 'защита',
      why: 'Противоракетных установок ' + defence + ' — это много, а усилителей щита нет. Замените две из них, остальных хватит.',
      rows: [['Прочность щита', 'примерно +40%'], ['Энергия', '+2 МВт'], ['Цена', 'около ' + mcr(2 * 281000)]] });
  }

  const support = slot('LifeSupport'), radar = slot('Radar');
  const lighter = [];
  if (support && /size5_class5$/.test(support.Item)) { apply(0.64 - 0.85, true, -12, 79444); lighter.push('жизнеобеспечение'); }
  if (radar && /size5_class5$/.test(radar.Item)) { apply(0.37 - 1.23, true, -12, 79444); lighter.push('сенсоры'); }
  if (lighter.length) items.push({ title: 'Облегчить: ' + lighter.join(' и ') + ' рейтинга D', tag: 'энергия',
    why: 'Рейтинг D легче и экономнее, чем A.' + (lighter.includes('сенсоры') ? ' Минус: цели будут видны на меньшем расстоянии.' : '') +
      (lighter.includes('жизнеобеспечение') ? ' И меньше запас кислорода при разбитом кокпите.' : ''),
    rows: [['Масса', '−' + num(12 * lighter.length, 0) + ' т'], ['Энергия', '−' + num((lighter.includes('сенсоры') ? 0.86 : 0) + (lighter.includes('жизнеобеспечение') ? 0.21 : 0), 2) + ' МВт'],
      ['Цена', 'около ' + mcr(79444 * lighter.length)]] });

  // то, что не входит в общий расчёт: это выбор под задачу, а не улучшение «без потерь»
  const scoop = find(/^int_fuelscoop_size4_class1$/)[0];
  if (scoop) {
    const full = rate => num(ship.fuelCapacity * 1000 / rate / 60) + ' мин';
    items.push({ title: 'Для дальних перелётов: топливозаборник 6A', tag: 'по желанию',
      why: 'Нынешний 4E набирает топливо очень медленно. Ставить вместо стеллажа 6 класса, а стеллаж 4 класса переставить на место 4E: трюм уменьшится на 48 т.',
      rows: [['Полный бак', full(SCOOP_4E) + ' → ' + full(SCOOP_6A)], ['Энергия', '+0,58 МВт'], ['Цена', 'около ' + mcr(28763610)]] });
  }
  if (find(/^hpt_advancedtorppylon_fixed/).length) items.push({ title: 'Торпеды заменить на турели', tag: 'по желанию',
    why: 'Panther поворачивается медленно, а торпедные пилоны неподвижные и запас торпед очень мал. Малые турели стреляют сами и подходят для обороны.', rows: [] });
  if (find(/_(fixed|gimbal|turret)_(small|medium|large|huge)/).some(m => m.Priority === 0))
    items.push({ title: 'Орудия убрать из первого приоритета', tag: 'бесплатно',
      why: 'Иначе при разрушенном реакторе и выпущенных орудиях отключатся и двигатели. Что куда переставить, показано на схеме в режиме «Энергия».', rows: [] });
  if (!ship.modules.some(m => m.Engineering)) items.push({ title: 'Инженерная доработка', tag: 'позже',
    why: 'Ни один модуль ещё не доработан. Начните с прыжкового двигателя (дальность), затем щит и двигатели.', rows: [] });

  let summary = null;
  const draw = (power || {}).draw, cap = (power || {}).capacity;
  if (draw && cap && (upgradeDrive || change.mass || change.power)) {
    const on = ship.modules.filter(m => m.On !== false && draw[m.Slot] > 0);
    const total = list => list.reduce((a, m) => a + draw[m.Slot], 0);
    const all = total(on), vital = total(on.filter(m => VITAL.test(m.Item)));
    const rows = [['Расход, орудия выпущены', num(all, 2) + ' → ' + num(all + change.power, 2) + ' из ' + num(cap) + ' МВт'],
      ['Приоритеты 1 и 2', num(vital, 2) + ' → ' + num(vital + change.vital, 2) + ' МВт'], ['Половина мощности реактора', num(cap / 2, 2) + ' МВт']];
    if (found && !drive.Engineering) rows.push(['Прыжок с пустым трюмом', num(jump(found[1], ship.mass)) + ' → ' + num(jump(upgradeDrive ? 5 : found[1], ship.mass + change.mass)) + ' св. лет']);
    rows.push(['Цена замен', 'около ' + mcr(change.cost)]);
    summary = { rows, fits: all + change.power <= cap, safe: vital + change.vital <= cap / 2 };
  }
  return { items, summary };
}

module.exports = { advise };
