// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Бортинженер: проверяет оснащение по записям игры, а GigaChat разбирает уже проверенные факты.
const { SHIP_DATA } = require('./ship-data.js');
const { describe, BLUEPRINT } = require('./ship-names.js');
const { advise } = require('./ship-advice.js');
const materials = require('./materials.js');
const gigachat = require('./navigator/gigachat.js');

const GOALS = {
  all: 'универсальный корабль', explore: 'дальние перелёты и исследование', trade: 'перевозка грузов',
  mining: 'добыча на астероидах', combat: 'бой', passenger: 'перевозка пассажиров'
};

// основные отсеки в том же порядке, что и в ship-data.js
const CORE = [['Radar', 'Сенсоры'], ['LifeSupport', 'Жизнеобеспечение'], ['PowerDistributor', 'Распределитель энергии'], ['FuelTank', 'Топливный бак'],
  ['PowerPlant', 'Реактор'], ['FrameShiftDrive', 'Прыжковый двигатель'], ['MainEngines', 'Маневровые двигатели']];

// чего не хватает для задачи: [как узнать модуль, название, зачем]
const SCOOP = [/^int_fuelscoop/, 'топливозаборник', 'без него дальний перелёт ограничен запасом бака'];
const SURFACE = [/^int_detailedsurfacescanner/, 'сканер поверхности', 'картографирует планеты и увеличивает доход с данных'];
const SHIELD = [/^int_shieldgenerator/, 'генератор щита', 'бережёт корпус при ударах, посадке и нападении'];
const CARGO = [/cargorack/, 'грузовой стеллаж', 'без него некуда класть груз'];
const NEEDS = {
  all: [SHIELD, SCOOP, SURFACE],
  explore: [SHIELD, SCOOP, SURFACE, [/^int_guardianfsdbooster/, 'усилитель прыжка Стражей', 'заметно увеличивает дальность прыжка'],
    [/^int_buggybay/, 'ангар ТРП', 'для высадки на планеты'], [/^int_repairer/, 'блок авторемонта', 'чинит модули вдали от станций'],
    [/^hpt_heatsinklauncher/, 'сброс тепла', 'спасает от перегрева у звёзд']],
  trade: [CARGO, SHIELD],
  mining: [[/^int_(dronecontrol_prospector|multidronecontrol)/, 'контроллер дронов-разведчиков', 'показывает состав астероида'],
    [/^int_(dronecontrol_collection|multidronecontrol)/, 'контроллер дронов-сборщиков', 'подбирает осколки'],
    [/^int_refinery/, 'переработка', 'без неё руда не попадёт в трюм'],
    [/^hpt_(mininglaser|mining_)/, 'горный инструмент', 'лазер, бластер или заряды для самой добычи'],
    [/^hpt_mrascanner/, 'импульсный анализатор', 'подсвечивает перспективные астероиды'], CARGO, SHIELD],
  combat: [SHIELD, [/^hpt_shieldbooster/, 'усилитель щита', 'повышает прочность щитов'],
    [/^hpt_(heatsinklauncher|chafflauncher)/, 'сброс тепла или ложные цели', 'помогают выжить под огнём'],
    [/^int_(guardian)?hullreinforcement/, 'усиление корпуса', 'добавляет прочности без щита'],
    [/^int_(guardian)?modulereinforcement/, 'защита модулей', 'бережёт двигатели и реактор']],
  passenger: [[/^int_passengercabin/, 'пассажирская каюта', 'без неё пассажиров не взять'], SHIELD, SCOOP]
};

// какую инженерную доработку советовать: [как узнать модуль, чертёж, для каких задач]
const BLUEPRINTS = [
  [/^int_hyperdrive/, 'дальний прыжок, дополнительно «управление массой»', 'all explore trade mining passenger'],
  [/^int_engine/, 'форсированные двигатели', 'all trade mining combat passenger'],
  [/^int_shieldgenerator/, 'усиленный щит', 'all trade mining combat passenger'],
  [/^int_powerplant/, 'форсированный реактор', 'combat'],
  [/^int_powerdistributor/, 'быстрая зарядка', 'mining combat'],
  [/^hpt_shieldbooster/, 'тяжёлый усилитель', 'combat'],
  [/_armour_/, 'тяжёлая броня', 'combat'],
  [/^int_hullreinforcement/, 'тяжёлая броня', 'combat'],
  [/^int_(sensors|lifesupport)/, 'облегчённый', 'explore'],
  [/^hpt_(multicannon|cannon|slugshot|plasmaaccelerator|beamlaser|pulselaser)/, 'перегрузка (или дальний бой)', 'combat'],
  [/^hpt_railgun/, 'дальний бой', 'combat'],
  [/^hpt_(basicmissilerack|dumbfiremissilerack|drunkmissilerack)/, 'увеличенный боезапас или скорострельность', 'combat']
];

const VITAL = /^int_(engine|hyperdrive|(guardian)?powerdistributor|shieldgenerator|lifesupport|sensors|guardianfsdbooster)/;
const SIZES = { small: 1, medium: 2, large: 3, huge: 4 };
const HARD = ['', 'малое', 'среднее', 'большое', 'огромное'];

const num = n => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const rating = item => { const c = /_class(\d)/.exec(item); return c ? 'EDCBA'[c[1] - 1] || '' : ''; };
const sizeOf = item => { const s = /_size(\d)/.exec(item); return s ? +s[1] : 0; };
const label = m => { const d = describe(m); return d.name + (d.tags.length ? ' (' + d.tags.join(', ') + ')' : ''); };
// одинаковые названия сворачиваются: «Многоствольная пушка ×2»
function join(list) {
  const count = new Map();
  for (const x of list) count.set(x, (count.get(x) || 0) + 1);
  return [...count].map(([x, n]) => x + (n > 1 ? ' ×' + n : '')).join(', ');
}

function analyse(ship, power, goal) {
  const data = SHIP_DATA[ship.type];
  const checks = [], add = (tag, title, text) => checks.push({ tag, title, text });
  const slots = new Map(ship.modules.map(m => [m.Slot, m]));
  const has = re => ship.modules.some(m => re.test(m.Item));

  const damaged = ship.modules.filter(m => m.Health < 0.995);
  if (ship.hull < 0.995 || damaged.length) add('срочно', 'Отремонтировать корабль',
    [ship.hull < 0.995 && 'корпус ' + Math.round(ship.hull * 100) + '%', ...damaged.map(m => describe(m).name + ' ' + Math.round(m.Health * 100) + '%')].filter(Boolean).join(', ') + '.');
  const off = ship.modules.filter(m => m.On === false && m.Item !== 'modularcargobaydoor');
  if (off.length) add('проверить', 'Выключенные модули', join(off.map(m => describe(m).name)) + '. Убедитесь, что они выключены намеренно.');

  const draw = (power || {}).draw || {}, cap = (power || {}).capacity;
  const used = ship.modules.filter(m => m.On !== false && draw[m.Slot] > 0);
  if (cap && used.length) {
    const all = used.reduce((a, m) => a + draw[m.Slot], 0), vital = used.filter(m => VITAL.test(m.Item)).reduce((a, m) => a + draw[m.Slot], 0);
    if (all > cap) add('срочно', 'Не хватает мощности реактора', 'Включённые модули берут ' + num(all) + ' МВт, реактор даёт ' + num(cap) + ' МВт.');
    else if (vital > cap / 2) add('важно', 'Мало запаса на случай разрушения реактора', 'Жизненно важные модули берут ' + num(vital) + ' МВт, а половина мощности — ' + num(cap / 2) + ' МВт.');
    else if (vital > cap * 0.4) add('проверить', 'Мало запаса на случай сбоя реактора', 'При сбое повреждённого реактора остаётся около 40% мощности: ' + num(cap * 0.4) + ' МВт, а жизненно важные модули берут ' + num(vital) + ' МВт. Расчёт по группам есть в подразделе «Готовность».');
    else add('в порядке', 'Энергии хватает', 'Расход ' + num(all) + ' из ' + num(cap) + ' МВт.');
  }

  const missing = (NEEDS[goal] || NEEDS.all).filter(([re]) => !has(re));
  for (const [, name, why] of missing) add('важно', 'Нет: ' + name, why[0].toUpperCase() + why.slice(1) + '.');

  if (data) {
    CORE.forEach(([slot, title], i) => {
      const m = slots.get(slot), max = data.core[i];
      if (!m || slot === 'FuelTank') return;
      const size = sizeOf(m.Item), grade = rating(m.Item);
      // для дальних перелётов уменьшенный или лёгкий модуль — разумный выбор
      const light = goal === 'explore' && slot !== 'FrameShiftDrive' && slot !== 'MainEngines';
      if (size && size < max && !light) add(slot === 'FrameShiftDrive' ? 'важно' : 'можно лучше', title + ': класс меньше отсека',
        'Стоит ' + size + grade + ', в этот отсек входит ' + max + 'A.');
      if (slot === 'FrameShiftDrive') {
        if (!/overcharge/.test(m.Item)) add('важно', 'Прыжковый двигатель без SCO', 'Заменить на прыжковый двигатель SCO ' + max + 'A: ускоренный разгон в суперкруизе и, как правило, более дальний прыжок.');
        else if (grade && grade !== 'A') add('важно', 'Прыжковый двигатель не рейтинга A', 'Стоит ' + size + grade + ', заменить на ' + size + 'A: это самый дальний прыжок.');
      } else if (goal === 'explore' && (slot === 'LifeSupport' || slot === 'Radar')) {
        if (grade && grade !== 'D') add('можно лучше', title + ': есть вариант легче', 'Стоит ' + size + grade + ', заменить на ' + size + 'D: он самый лёгкий, дальность прыжка вырастет.');
      } else if (goal === 'combat' && grade && grade !== 'A') add('можно лучше', title + ': рейтинг ниже A', 'Стоит ' + size + grade + ', для боя заменить на ' + size + 'A.');
      else if (grade === 'E' && !light) add('можно лучше', title + ': штатный рейтинг E', 'Стоит простейший ' + size + 'E, заменить на ' + size + 'A или ' + size + 'D.');
    });

    const scoop = ship.modules.find(m => /^int_fuelscoop/.test(m.Item));
    if (scoop && goal === 'explore' && rating(scoop.Item) !== 'A') add('можно лучше', 'Топливозаборник не рейтинга A', 'Стоит ' + sizeOf(scoop.Item) + rating(scoop.Item) + ', заменить на ' + sizeOf(scoop.Item) + 'A: топливо набирается быстрее.');

    if (goal === 'combat') {
      const small = data.hard.filter(h => { const m = slots.get(h.id), s = m && /_(small|medium|large|huge)/.exec(m.Item); return s && SIZES[s[1]] < h.size; });
      if (small.length) add('можно лучше', 'Орудия меньше гнезда', join(small.map(h => label(slots.get(h.id)) + ' в гнезде «' + HARD[h.size] + '»')) + '.');
    }
    const guns = data.hard.filter(h => !slots.has(h.id));
    if (guns.length && goal === 'combat') add('можно лучше', 'Свободные орудийные гнёзда: ' + guns.length, join(guns.map(h => HARD[h.size])) + '.');
    const utility = data.utility - ship.modules.filter(m => /^TinyHardpoint/.test(m.Slot)).length;
    if (utility > 0) add('свободно', 'Свободные вспомогательные гнёзда: ' + utility, 'Сюда ставят усилители щита, сброс тепла, сканеры и защиту.');
    const free = data.optional.filter(o => o.only !== 'planetaryApproachSuite' && !slots.has(o.id));
    if (free.length) add('свободно', 'Пустые отсеки: ' + free.length,
      'Классы: ' + free.map(o => o.size + (o.only === 'military' ? ' (военный)' : o.only === 'cargo' ? ' (грузовой)' : '')).join(', ') + '.');
  }

  const todo = [], raise = [];
  for (const m of ship.modules) {
    if (/guardian/.test(m.Item)) continue;
    const found = BLUEPRINTS.find(([re, , goals]) => re.test(m.Item) && goals.split(' ').includes(goal));
    if (!found) continue;
    if (!m.Engineering) todo.push(describe(m).name + ' — ' + found[1]);
    else if (m.Engineering.Level < 5) raise.push(describe(m).name + ' (' + (BLUEPRINT[m.Engineering.BlueprintName] || m.Engineering.BlueprintName) + ', уровень ' + m.Engineering.Level + ')');
  }
  if (todo.length) add('доработка', 'Ещё не доработано', join(todo) + '.');
  if (raise.length) add('доработка', 'Доработку можно поднять до 5 уровня', join(raise) + '.');
  if (!todo.length && !raise.length && ship.modules.some(m => m.Engineering)) add('в порядке', 'Ключевые модули доработаны', 'Для этой задачи добавить нечего.');
  return checks;
}

// рекомендации, из которых ИИ выбирает порядок; сами действия и классы модулей берутся только из проверки
const actions = checks => checks.filter(c => c.tag !== 'в порядке' && c.tag !== 'доработка');

// что уходит в GigaChat: модель, задача, модули и итог проверки; имя корабля и командира не отправляются
function prompt(ship, power, goal, question) {
  const data = SHIP_DATA[ship.type] || {}, checks = analyse(ship, power, goal);
  const facts = [
    'Корабль: ' + (data.name || ship.type) + '. Задача командира: ' + GOALS[goal] + '.',
    'Дальность прыжка ' + num(ship.jump || 0) + ' св. лет, грузовой отсек ' + (ship.cargoCapacity || 0) + ' т, бак ' + num(ship.fuelCapacity || 0) + ' т.',
    'Установлено: ' + join(ship.modules.filter(m => /^(int_|hpt_|modular)|_armour_/.test(m.Item))
      .map(m => label(m) + (m.Engineering ? ' [доработка: ' + (BLUEPRINT[m.Engineering.BlueprintName] || m.Engineering.BlueprintName) + ' ' + m.Engineering.Level + ']' : ''))) + '.',
    'Рекомендации программы:',
    ...actions(checks).map((c, i) => (i + 1) + '. [' + c.tag + '] ' + c.title + ': ' + c.text),
    ...checks.filter(c => c.tag === 'в порядке' || c.tag === 'доработка').map(c => '- ' + c.title + ': ' + c.text)
  ];
  if (question) facts.push('Вопрос командира: ' + question);
  return [
    { role: 'system', content: 'Ты бортинженер корабля в игре Elite Dangerous Odyssey. Тебе присланы факты и пронумерованные рекомендации программы. ' +
      'Верни только JSON без пояснений: {"оценка": "одна фраза: готов ли корабль к задаче сейчас и что этому больше всего мешает", "порядок": [номера не более пяти самых важных для этой задачи рекомендаций, начиная с главной], ' +
      '"ответ": "ответ на вопрос командира в одну-три фразы или пустая строка, если вопроса нет"}. ' +
      'Пиши по-русски. Не придумывай модули, действия, цифры и свойства, которых нет в фактах. «Управление массой» — не модуль, а эффект инженерной доработки.' },
    { role: 'user', content: facts.join('\n') }
  ];
}

// из ответа ИИ берутся порядок и две короткие реплики, остальное собирает программа
function compose(reply, checks, question, facts) {
  let r = {};
  try { r = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1)) || {}; } catch {}
  const list = actions(checks);
  const chosen = [...new Set((Array.isArray(r['порядок']) ? r['порядок'] : []).map(n => list[n - 1]).filter(Boolean))];
  // выбранное ИИ идёт первым, остальные замечания добирают список до пяти: сначала важные
  for (const c of [...list.filter(c => c.tag === 'важно'), ...list.filter(c => c.tag !== 'важно')]) if (!chosen.includes(c)) chosen.push(c);
  for (const c of list) if (c.tag === 'срочно' && !chosen.includes(c)) chosen.unshift(c);
  chosen.sort((a, b) => (b.tag === 'срочно') - (a.tag === 'срочно'));
  // реплика с классами модулей, которых нет в данных, не показывается
  const say = x => { const s = typeof x === 'string' ? clean(x).slice(0, 500) : ''; return s && !invented(s, facts).length ? s : ''; };
  const assessment = say(r['оценка']), answer = question ? say(r['ответ']) : '';
  const todo = checks.filter(c => c.tag === 'доработка');
  return [
    assessment && 'Оценка: ' + assessment,
    answer && 'Ответ на вопрос: ' + answer,
    chosen.length ? 'Что сделать сначала:\n' + chosen.slice(0, 5).map((c, i) => (i + 1) + '. ' + c.title + '. ' + c.text).join('\n') : 'Замечаний по оснащению для этой задачи нет.',
    todo.length && todo.map(c => c.title + ': ' + c.text).join('\n')
  ].filter(Boolean).join('\n\n');
}

let busy = false;
const clean = text => text.replace(/\*\*|__|^#+\s*/gm, '').replace(/^\s*\*\s+/gm, '- ').trim();
// ИИ иногда путает классы модулей: все обозначения вида «5D» в ответе должны быть в присланных фактах (русские А, В, С, Е — те же буквы)
const marks = text => (text.replace(/[АВСЕ]/g, c => ({ 'А': 'A', 'В': 'B', 'С': 'C', 'Е': 'E' }[c])).match(/(?<![\d.,A-Za-z])[1-8][A-E](?![A-Za-zА-Яа-я\d])/g) || []);
function invented(text, facts) {
  const known = new Set(marks(facts));
  return [...new Set(marks(text).filter(x => !known.has(x)))];
}

async function ask(ship, power, goal, question) {
  const write = gigachat.writer();
  if (!write) return { error: 'Для разбора нужен ключ GigaChat: вставьте его в настройках. Проверка по данным игры работает и без него.' };
  if (busy) return { error: 'Бортинженер ещё отвечает на прошлый запрос.' };
  busy = true;
  try {
    const messages = prompt(ship, power, goal, question);
    const reply = await write(messages);
    return { text: compose(reply, analyse(ship, power, goal), question, messages[1].content) };
  } catch (e) {
    console.error('Бортинженер:', e.message);
    return { error: e.code === 401 || e.code === 400 ? 'Ключ GigaChat не подошёл. Проверьте его в настройках.' : e.code === 402 ? 'Лимит GigaChat закончился.'
      : e.code === 429 ? 'GigaChat занят, попробуйте чуть позже.' : 'Нет связи с GigaChat.' };
  } finally { busy = false; }
}

// название чертежа в записях игры для каждой рекомендуемой доработки, в порядке BLUEPRINTS
const PLAN_NAMES = ['FSD_LongRange', 'Engine_Dirty', 'ShieldGenerator_Reinforced', 'PowerPlant_Boosted', 'PowerDistributor_HighFrequency', 'ShieldBooster_HeavyDuty',
  'Armour_HeavyDuty', 'HullReinforcement_HeavyDuty', '', 'Weapon_Overcharged', 'Weapon_LongRange', 'Weapon_HighCapacity'];

// всё, что видно в подразделе без обращения к ИИ: проверка, замены и материалы для доработок
function report(ship, power, goal, target) {
  const plan = m => {
    if (/guardian/.test(m.Item)) return null;
    const i = BLUEPRINTS.findIndex(([re, , goals]) => re.test(m.Item) && goals.split(' ').includes(goal));
    if (i < 0) return null;
    const name = PLAN_NAMES[i] || (/^int_sensors/.test(m.Item) ? 'Sensor_LightWeight' : 'LifeSupport_LightWeight');
    return [name, BLUEPRINTS[i][1]];
  };
  return { checks: analyse(ship, power, goal), advice: advise(ship, power, goal), shopping: materials.shopping(ship, plan, target) };
}

module.exports = { report, GOALS, analyse, ask, prompt, compose, invented };
