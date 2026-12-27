// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Русские названия модулей и доработок: общие для окна и бортинженера.
(() => {
  // начало внутреннего названия модуля -> русское название и для чего он нужен
  const MODULES = {
    hpt_beamlaser: ['Лучевой лазер', 'Непрерывный луч. Хорошо снимает щиты, сильно греет и расходует энергию орудий.'],
    hpt_pulselaserburst: ['Очередной лазер', 'Лазер короткими очередями против щитов.'],
    hpt_pulselaser: ['Импульсный лазер', 'Экономный лазер против щитов.'],
    hpt_multicannon: ['Многоствольная пушка', 'Частый огонь снарядами по корпусу, нужны боеприпасы.'],
    hpt_cannon: ['Пушка', 'Тяжёлые снаряды по корпусу и модулям.'],
    hpt_slugshot: ['Осколочная пушка', 'Огромный урон по корпусу в упор.'],
    hpt_plasmaaccelerator: ['Плазменный ускоритель', 'Медленные мощные плазменные заряды.'],
    hpt_railgun: ['Рельсотрон', 'Точный выстрел, пробивает броню и модули.'],
    hpt_basicmissilerack: ['Самонаводящиеся ракеты', 'Ракеты ищут захваченную цель. Боеприпасы ограничены.'],
    hpt_dumbfiremissilerack: ['Неуправляемые ракеты', 'Летят прямо, бьют по корпусу и модулям.'],
    hpt_drunkmissilerack: ['Ракеты «Пак-хаунд»', 'Залп самонаводящихся ракет по захваченной цели.'],
    hpt_advancedtorppylon: ['Торпедный пилон', 'Самонаводящиеся торпеды против крупных кораблей. Запас очень мал.'],
    hpt_minelauncher: ['Миноукладчик', 'Выставляет мины за кораблём.'],
    hpt_mininglaser: ['Горный лазер', 'Откалывает руду от астероидов.'],
    hpt_mining_abrblstr: ['Абразивный бластер', 'Сбивает залежи с поверхности астероидов.'],
    hpt_mining_seismchrgwarhd: ['Сейсмические заряды', 'Раскалывают астероиды с ядром.'],
    hpt_mining_subsurfdispmisle: ['Подповерхностные ракеты', 'Достают залежи из глубины астероидов.'],
    hpt_plasmapointdefence: ['Противоракетная оборона', 'Сама сбивает ракеты, торпеды и мины.'],
    hpt_heatsinklauncher: ['Сброс тепла', 'Выбрасывает радиатор и быстро охлаждает корабль.'],
    hpt_chafflauncher: ['Ложные цели', 'Мешают наведению вражеских орудий.'],
    hpt_electroniccountermeasure: ['Радиоэлектронная защита', 'Сбивает самонаведение ракет.'],
    hpt_shieldbooster: ['Усилитель щита', 'Повышает прочность щитов.'],
    hpt_crimescanner: ['Сканер ордеров', 'Ищет награды за цель в других юрисдикциях.'],
    hpt_cargoscanner: ['Сканер груза', 'Показывает, что везёт цель.'],
    hpt_cloudscanner: ['Сканер следов прыжка', 'Показывает, куда прыгнул корабль.'],
    hpt_mrascanner: ['Импульсный анализатор', 'Подсвечивает перспективные астероиды.'],
    hpt_xenoscanner: ['Ксеносканер', 'Опознаёт таргоидов.'],
    int_powerplant: ['Реактор', 'Даёт энергию всему кораблю.'],
    int_guardianpowerplant: ['Гибридный реактор Стражей', 'Реактор на технологиях Стражей: больше энергии при том же размере.'],
    int_engine: ['Маневровые двигатели', 'Скорость и манёвренность.'],
    int_hyperdrive_overcharge: ['Прыжковый двигатель (SCO)', 'Межзвёздные прыжки и ускоренный разгон в суперкруизе.'],
    int_hyperdrive: ['Прыжковый двигатель', 'Межзвёздные прыжки. Чем выше класс, тем дальше прыжок.'],
    int_lifesupport: ['Жизнеобеспечение', 'Воздух при разбитом кокпите и радиус меток целей.'],
    int_powerdistributor: ['Распределитель энергии', 'Питает двигатели, орудия и системы.'],
    int_guardianpowerdistributor: ['Распределитель Стражей', 'Распределитель энергии на технологиях Стражей.'],
    int_sensors: ['Сенсоры', 'Дальность обнаружения и захвата целей.'],
    int_fueltank: ['Топливный бак', 'Запас топлива для прыжков.'],
    int_fuelscoop: ['Топливозаборник', 'Набирает топливо у звёзд классов K, G, B, F, O, A, M.'],
    int_cargorack: ['Грузовой стеллаж', 'Место для груза.'],
    int_largecargorack: ['Грузовой стеллаж Mk II', 'Увеличенное место для груза.'],
    int_corrosionproofcargorack: ['Коррозионностойкий стеллаж', 'Для едких грузов.'],
    int_shieldgenerator: ['Генератор щита', 'Защищает корпус энергетическим щитом.'],
    int_shieldcellbank: ['Банк щитовых ячеек', 'Быстро восстанавливает щит.'],
    int_guardianfsdbooster: ['Усилитель прыжка Стражей', 'Добавляет дальность прыжка.'],
    int_dockingcomputer_advanced: ['Улучшенный стыковочный компьютер', 'Сам садится на площадку и взлетает.'],
    int_dockingcomputer_standard: ['Стыковочный компьютер', 'Сам садится на площадку.'],
    int_supercruiseassist: ['Помощник суперкруиза', 'Сам ведёт корабль к цели в суперкруизе.'],
    int_planetapproachsuite: ['Оборудование для посадки', 'Позволяет садиться на планеты.'],
    int_detailedsurfacescanner: ['Сканер поверхности', 'Картографирует планеты зондами.'],
    int_buggybay: ['Ангар ТРП', 'Возит планетоход.'],
    int_fighterbay: ['Ангар истребителя', 'Возит истребители.'],
    int_passengercabin: ['Пассажирская каюта', 'Место для пассажиров.'],
    int_refinery: ['Переработка', 'Превращает добытые осколки в груз.'],
    int_fsdinterdictor: ['Перехватчик', 'Выдёргивает корабли из суперкруиза.'],
    int_repairer: ['Блок авторемонта', 'Чинит модули в полёте.'],
    int_hullreinforcement: ['Усиление корпуса', 'Добавляет прочности корпусу.'],
    int_guardianhullreinforcement: ['Усиление корпуса Стражей', 'Добавляет прочности корпусу.'],
    int_modulereinforcement: ['Защита модулей', 'Принимает на себя часть урона по модулям.'],
    int_guardianmodulereinforcement: ['Защита модулей Стражей', 'Принимает на себя часть урона по модулям.'],
    int_guardianshieldreinforcement: ['Усиление щита Стражей', 'Добавляет прочности щиту.'],
    int_dronecontrol_collection: ['Контроллер дронов-сборщиков', 'Подбирает грузы из космоса.'],
    int_dronecontrol_prospector: ['Контроллер дронов-разведчиков', 'Показывает состав астероида.'],
    int_dronecontrol_fueltransfer: ['Контроллер топливных дронов', 'Передаёт топливо другому кораблю.'],
    int_dronecontrol_repair: ['Контроллер ремонтных дронов', 'Чинит корпус.'],
    int_multidronecontrol: ['Универсальный контроллер дронов', 'Несколько видов дронов в одном модуле.'],
    modularcargobaydoor: ['Грузовой люк', 'Выпускает и принимает груз.']
  };
  const KEYS = Object.keys(MODULES).sort((a, b) => b.length - a.length);
  const ARMOUR = { grade1: 'лёгкий сплав', grade2: 'усиленный сплав', grade3: 'военный композит', mirrored: 'зеркальная', reactive: 'реактивная' };
  const SIZE = { tiny: 'вспомогательный', small: 'малый', medium: 'средний', large: 'большой', huge: 'огромный' };
  const MOUNT = { fixed: 'неподвижный', gimbal: 'на подвесе', turret: 'турель' };
  const BLUEPRINT = { FSD_LongRange: 'дальний прыжок', FSD_FastBoot: 'быстрый запуск', FSD_Shielded: 'защищённый', Engine_Dirty: 'форсированные', Engine_Tuned: 'холодные',
    PowerPlant_Boosted: 'форсированный реактор', PowerPlant_Armoured: 'бронированный реактор', PowerDistributor_HighFrequency: 'быстрая зарядка', ShieldGenerator_Reinforced: 'усиленный щит',
    ShieldGenerator_Thermic: 'тепловой щит', ShieldGenerator_Kinetic: 'кинетический щит', Armour_HeavyDuty: 'тяжёлая броня', Weapon_Overcharged: 'перегрузка', Weapon_LongRange: 'дальний бой',
    Weapon_Efficient: 'экономное', ShieldBooster_HeavyDuty: 'тяжёлый усилитель', Sensor_Sensor_LongRange: 'дальние сенсоры', Misc_LightWeight: 'облегчённый' };

  function describe(m) {
    const key = KEYS.find(k => m.Item.startsWith(k));
    const armour = /_armour_(\w+)$/.exec(m.Item);
    const [name, about] = armour ? ['Броня: ' + (ARMOUR[armour[1]] || armour[1]), 'Обшивка корпуса.'] : MODULES[key] || [m.Item.replace(/^(int|hpt)_/, '').replace(/_/g, ' '), ''];
    const tags = [];
    const weapon = /_(fixed|gimbal|turret)_(tiny|small|medium|large|huge)/.exec(m.Item);
    if (weapon && weapon[2] !== 'tiny') tags.push(SIZE[weapon[2]], MOUNT[weapon[1]]);
    const size = /_size(\d)(?:_class(\d))?/.exec(m.Item);
    if (size) tags.push('класс ' + size[1] + (size[2] ? 'EDCBA'[size[2] - 1] || '' : ''));
    return { name, about, tags };
  }

  const api = { describe, BLUEPRINT };
  if (typeof module === 'object') module.exports = api; else window.ShipNames = api;
})();
