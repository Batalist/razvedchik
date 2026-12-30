// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Подраздел «Командир» вкладки «Дневник»: всё, что игра записала о командире.
(() => {
  const diary = document.getElementById('diary'), tabs = document.getElementById('tabs');
  const records = document.createElement('div'), box = document.createElement('div'), parts = document.createElement('div');
  records.append(...diary.childNodes);
  parts.className = 's3d'; parts.style.margin = '10px 0 0';
  parts.innerHTML = '<button data-part="records">Записи</button><button data-part="commander">Командир</button>';
  const info = document.createElement('div');
  box.id = 'commander';
  box.append(Portrait.box, info);
  diary.append(parts, records, box);

  // названия рангов по русскоязычной вики игры; у всех лестниц после восьмой ступени идёт «Элита»
  const elite = ['Элита', 'Элита I', 'Элита II', 'Элита III', 'Элита IV', 'Элита V'];
  const ladder = s => s.split(',').concat(elite);
  const RANKS = {
    Combat: ['Боевой', ladder('Безвредный,В целом безвредный,Новичок,Специалист,Эксперт,Мастер,Опасный,Смертоносный')],
    Trade: ['Торговый', ladder('Нищий,Полунищий,Мелкий торговец,Агент,Коммерсант,Брокер,Предприниматель,Магнат')],
    Explore: ['Исследователь', ladder('Бесцельный,Почти бесцельный,Разведчик,Изыскатель,Путешественник,Следопыт,Скиталец,Первопроходец')],
    Exobiologist: ['Экзобиолог', ladder('Бесцельный,В основном бесцельный,Компилятор,Сборщик,Каталогизатор,Систематик,Эколог,Генетик')],
    Soldier: ['Наёмник', ladder('Беззащитный,Почти беззащитный,Новичок,Солдат,Стрелок,Воитель,Гладиатор,Меткий стрелок')],
    CQC: ['Арена CQC', ladder('Беспомощный,Практически беспомощный,Новичок,Полупрофессионал,Профессионал,Воин,Герой,Легенда')],
    Federation: ['Флот Федерации', 'Нет звания,Рекрут,Кадет,Гардемарин,Старшина,Главный старшина,Уорент-офицер,Энсин,Лейтенант,Капитан-лейтенант,Начальник гарнизона,Командир корабля,Контр-адмирал,Вице-адмирал,Адмирал'.split(',')],
    Empire: ['Флот Империи', 'Нет звания,Чужак,Крепостной,Мастер,Оруженосец,Рыцарь,Лорд,Барон,Виконт,Граф,Эрл,Маркиз,Герцог,Принц,Король'.split(',')]
  };
  const FACTIONS = { Federation: 'Федерация', Empire: 'Империя', Alliance: 'Альянс', Independent: 'Независимые' };

  // показатели: «подпись|единица»; k — кредиты, h — секунды в часы, t — текст
  const GROUPS = {
    Bank_Account: ['Деньги и имущество', { Current_Wealth: 'Общее состояние|k', Owned_Ship_Count: 'Кораблей', Spent_On_Ships: 'Потрачено на корабли|k', Spent_On_Outfitting: 'На оснащение|k', Spent_On_Repairs: 'На ремонт|k', Spent_On_Fuel: 'На топливо|k', Spent_On_Ammo_Consumables: 'На боеприпасы и расходники|k', Suits_Owned: 'Скафандров', Spent_On_Suits: 'На скафандры|k', Weapons_Owned: 'Ручного оружия', Spent_On_Weapons: 'На ручное оружие|k', Spent_On_Suit_Consumables: 'На расходники скафандра|k', Premium_Stock_Bought: 'Куплено премиальных припасов', Spent_On_Premium_Stock: 'На премиальные припасы|k', MercCoins_Current: 'Жетонов наёмника сейчас', MercCoins_Total_Earned: 'Жетонов заработано', MercCoins_Total_Spent: 'Жетонов потрачено', MercCoins_Spent_On_MercGear: 'Жетонов на снаряжение', MercCoins_Spent_On_Engineering: 'Жетонов на доработки' }],
    Exploration: ['Исследования', { Systems_Visited: 'Посещено систем', Total_Hyperspace_Jumps: 'Гиперпрыжков', Total_Hyperspace_Distance: 'Пройдено в прыжках|св. лет', Greatest_Distance_From_Start: 'Дальше всего от старта|св. лет', Planets_Scanned_To_Level_2: 'Тел изучено, уровень 2', Planets_Scanned_To_Level_3: 'Тел изучено, уровень 3', Efficient_Scans: 'Картографирований с бонусом за точность', Exploration_Profits: 'Доход от картографии|k', Highest_Payout: 'Самая крупная выплата|k', First_Footfalls: 'Первых шагов на планете', Planet_Footfalls: 'Высадок на планеты', Settlements_Visited: 'Посещено поселений', OnFoot_Distance_Travelled: 'Пройдено пешком|м', Shuttle_Journeys: 'Поездок на шаттле', Shuttle_Distance_Travelled: 'Путь на шаттле|св. лет', Spent_On_Shuttles: 'На шаттлы|k', Time_Played: 'Время в игре|h' }],
    Exobiology: ['Экзобиология', { Organic_Genus_Encountered: 'Встречено родов', Organic_Species_Encountered: 'Встречено видов', Organic_Variant_Encountered: 'Встречено расцветок', Organic_Data: 'Сдано данных', Organic_Data_Profits: 'Доход от данных|k', First_Logged: 'Записано впервые', First_Logged_Profits: 'Бонус за первые записи|k', Organic_Systems: 'Систем с находками', Organic_Planets: 'Планет с находками', Organic_Genus: 'Собрано родов', Organic_Species: 'Собрано видов' }],
    Trading: ['Торговля', { Markets_Traded_With: 'Рынков', Resources_Traded: 'Перевезено|т', Market_Profits: 'Прибыль|k', Average_Profit: 'Средняя прибыль сделки|k', Highest_Single_Transaction: 'Лучшая сделка|k', Data_Sold: 'Продано данных', Goods_Sold: 'Продано предметов', Assets_Sold: 'Продано активов' }],
    Mining: ['Добыча', { Quantity_Mined: 'Добыто|т', Mining_Profits: 'Доход|k', Materials_Collected: 'Собрано материалов' }],
    Combat: ['Бои', { Bounties_Claimed: 'Получено наград за головы', Bounty_Hunting_Profit: 'Доход охотника|k', Highest_Single_Reward: 'Самая крупная награда|k', Combat_Bonds: 'Боевых ваучеров', Combat_Bond_Profits: 'Доход по ваучерам|k', Assassinations: 'Заказных целей', Assassination_Profits: 'Доход по заказам|k', Skimmers_Killed: 'Уничтожено дронов-стражей', ConflictZone_Total: 'Зон конфликта', ConflictZone_Total_Wins: 'Побед в зонах конфликта', ConflictZone_High: 'Зон высокой напряжённости', ConflictZone_High_Wins: 'Побед в них', ConflictZone_Medium: 'Зон средней напряжённости', ConflictZone_Medium_Wins: 'Побед в них', ConflictZone_Low: 'Зон низкой напряжённости', ConflictZone_Low_Wins: 'Побед в них', OnFoot_Combat_Bonds: 'Пеших боевых ваучеров', OnFoot_Combat_Bonds_Profits: 'Доход по пешим ваучерам|k', OnFoot_Skimmers_Killed: 'Дронов уничтожено пешком', OnFoot_Scavs_Killed: 'Мародёров побеждено пешком', OnFoot_Vehicles_Destroyed: 'Техники уничтожено пешком', OnFoot_Ships_Destroyed: 'Кораблей уничтожено пешком', Dropships_Booked: 'Заказано десантных кораблей', Dropships_Taken: 'Десантов', Dropships_Cancelled: 'Отменено десантов', Settlement_Defended: 'Защищено поселений', Settlement_Conquered: 'Захвачено поселений' }],
    Crime: ['Нарушения закона', { Fines: 'Штрафов', Total_Fines: 'Сумма штрафов|k', Bounties_Received: 'Объявлено наград за вас', Total_Bounties: 'Сумма этих наград|k', Highest_Bounty: 'Самая крупная|k', Total_Murders: 'Убийств', Citizens_Murdered: 'Из них гражданских', Guards_Murdered: 'Из них охранников', Omnipol_Murdered: 'Из них служащих Омнипола', Data_Stolen: 'Украдено данных', Goods_Stolen: 'Украдено предметов', Sample_Stolen: 'Украдено образцов', Total_Stolen: 'Украдено всего', Profiles_Cloned: 'Скопировано профилей', Malware_Uploaded: 'Загружено вирусов', Production_Sabotage: 'Диверсий на производстве', Production_Theft: 'Краж на производстве', Turrets_Destroyed: 'Уничтожено турелей', Turrets_Overloaded: 'Перегружено турелей', Settlements_State_Shutdown: 'Отключено поселений' }],
    Smuggling: ['Контрабанда', { Black_Markets_Traded_With: 'Чёрных рынков', stolenGoods_Qty: 'Продано краденого', stolenGoods_Profits: 'Доход от краденого|k', stolenGoods_Highest_Single_Transaction: 'Лучшая сделка с краденым|k', illegalGoods_Qty: 'Продано запрещённого', illegalGoods_Profits: 'Доход от запрещённого|k', illegalGoods_Highest_Single_Transaction: 'Лучшая сделка с запрещённым|k' }],
    Passengers: ['Пассажиры', { Passengers_Missions_Accepted: 'Принято заданий', Passengers_Missions_Delivered: 'Доставлено пассажиров', Passengers_Missions_Bulk: 'Обычных', Passengers_Missions_VIP: 'Особо важных', Passengers_Missions_Ejected: 'Высажено досрочно', Passengers_Missions_Disgruntled: 'Недовольных' }],
    Search_And_Rescue: ['Поиск и спасение', { SearchRescue_Count: 'Сдач спасателям', SearchRescue_Traded: 'Сдано предметов', SearchRescue_Profit: 'Доход|k', Salvage_Legal_POI: 'Законно поднято в точках интереса|k', Salvage_Legal_Settlements: 'Законно поднято в поселениях|k', Maglocks_Opened: 'Вскрыто замков', Panels_Opened: 'Вскрыто панелей', Settlements_State_FireOut: 'Потушено поселений', Settlements_State_Reboot: 'Перезапущено поселений' }],
    Crafting: ['Доработки', { Count_Of_Used_Engineers: 'Инженеров использовано', Recipes_Generated: 'Доработок всего', Recipes_Generated_Rank_1: 'Уровня 1', Recipes_Generated_Rank_2: 'Уровня 2', Recipes_Generated_Rank_3: 'Уровня 3', Recipes_Generated_Rank_4: 'Уровня 4', Recipes_Generated_Rank_5: 'Уровня 5', Suits_Upgraded: 'Улучшений скафандров', Weapons_Upgraded: 'Улучшений оружия', Suit_Mods_Applied: 'Модификаций скафандров', Weapon_Mods_Applied: 'Модификаций оружия' }],
    Material_Trader_Stats: ['Обмен материалов', { Trades_Completed: 'Обменов', Materials_Traded: 'Материалов обменяно', Raw_Materials_Traded: 'Сырьевых', Encoded_Materials_Traded: 'Закодированных', Grade_1_Materials_Traded: 'Ранга 1', Grade_2_Materials_Traded: 'Ранга 2', Grade_3_Materials_Traded: 'Ранга 3', Grade_4_Materials_Traded: 'Ранга 4', Grade_5_Materials_Traded: 'Ранга 5' }],
    Crew: ['Экипаж', { NpcCrew_Hired: 'Нанято', NpcCrew_Fired: 'Уволено', NpcCrew_TotalWages: 'Выплачено жалованья|k' }],
    Multicrew: ['Совместные экипажи', { Multicrew_Time_Total: 'Время|h', Multicrew_Gunner_Time_Total: 'Стрелком|h', Multicrew_Fighter_Time_Total: 'В истребителе|h', Multicrew_Credits_Total: 'Заработано|k', Multicrew_Fines_Total: 'Штрафы|k' }],
    TG_ENCOUNTERS: ['Таргоиды', { TG_ENCOUNTER_TOTAL: 'Встреч', TG_ENCOUNTER_WAKES: 'Замечено следов', TG_ENCOUNTER_IMPRINT: 'Отпечатков', TG_ENCOUNTER_TOTAL_LAST_SYSTEM: 'Последняя встреча|t' }],
    CQC: ['Арена CQC', { CQC_Time_Played: 'Время|h', CQC_Kills: 'Побед над пилотами', CQC_WL: 'Доля выигранных матчей' }],
    Squadron: ['Эскадрилья: банк', { Squadron_Bank_Credits_Deposited: 'Внесено кредитов|k', Squadron_Bank_Credits_Withdrawn: 'Снято кредитов|k', Squadron_Bank_Commodities_Deposited_Num: 'Внесено товаров', Squadron_Bank_Commodities_Withdrawn_Num: 'Взято товаров' }]
  };

  const num = (n, digits = 0) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: digits });
  const format = (v, unit) => unit === 't' ? esc(String(v)) : unit === 'h' ? num(v / 3600, v < 36000 ? 1 : 0) + ' ч' : unit === 'k' ? num(v) + ' кр' : num(v, v % 1 ? 1 : 0) + (unit ? ' ' + unit : '');
  const gameDate = v => { const d = new Date(v); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года'; };
  const row = (label, value) => '<div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0"><span class="dim">' + label + '</span><span style="text-align:right;min-width:0;overflow-wrap:anywhere">' + value + '</span></div>';
  const card = (title, body) => '<section class="card"><h2>' + title + '</h2>' + body + '</section>';
  const fold = (id, title, body) => '<details class="card" data-fold="' + id + '"><summary style="cursor:pointer;font-weight:600;color:var(--text)">' + title + '</summary><div style="margin-top:6px">' + body + '</div></details>';
  const meter = (label, value, percent, color) => '<div style="margin:7px 0">' + row(label, value) +
    '<div style="height:6px;border-radius:3px;background:var(--bg);overflow:hidden"><div style="height:100%;width:' + Math.max(0, Math.min(100, percent)) + '%;background:var(' + color + ')"></div></div></div>';
  const NAMES = typeof SHIP_DATA === 'object' ? Object.fromEntries(Object.entries(SHIP_DATA).map(([type, x]) => [type.toLowerCase(), x.name])) : {};
  const shipName = s => NAMES[String(s.type).toLowerCase()] || s.localised || s.type;
  const standing = v => v < -90 ? 'враждебная' : v < -35 ? 'недружественная' : v < 4 ? 'нейтральная' : v < 35 ? 'приветливая' : v < 90 ? 'дружественная' : 'союзная';

  // награды: отдельного списка игра не ведёт, поэтому они собраны из званий, репутации и рекордов
  const TITLES = { Combat: 'боевой', Trade: 'торговля', Explore: 'исследования', Exobiologist: 'экзобиология', Soldier: 'наёмник', CQC: 'арена CQC' };
  function awards(d) {
    const st = d.statistics || {}, badges = [];
    for (const [k, label] of Object.entries(TITLES)) {
      const r = (d.rank || {})[k];
      if (r >= 8) badges.push([RANKS[k][1][Math.min(r, 13)] + ': ' + label, true]);
    }
    for (const [k, label] of Object.entries(FACTIONS)) if (k !== 'Independent' && (d.reputation || {})[k] >= 90) badges.push(['Союзник: ' + label, true]);
    const open = d.engineers.filter(e => e.Progress === 'Unlocked').length;
    const steps = (st.Exploration || {}).First_Footfalls, logged = (st.Exobiology || {}).First_Logged;
    if (open) badges.push(['Открыто инженеров: ' + open]);
    if (steps) badges.push(['Первых шагов: ' + num(steps)]);
    if (d.first && d.first.systems) badges.push(['Открыто впервые систем: ' + num(d.first.systems)]);
    if (logged) badges.push(['Записано впервые образцов: ' + num(logged)]);
    for (const g of d.awards.goals) if (g.band || g.top) badges.push([g.top ? 'Общественная цель: в числе первых' : 'Общественная цель: лучшие ' + g.band + '%']);
    if (!badges.length) return '';
    return card('Награды и достижения', '<div style="display:flex;flex-wrap:wrap;gap:6px">' + badges.map(([text, gold]) =>
      '<span class="pill" style="white-space:normal' + (gold ? ';color:var(--accent);border-color:var(--accent);font-weight:600' : '') + '">' + esc(text) + '</span>').join('') + '</div>');
  }

  function recordPlace(system, label) {
    if (!system) return '';
    return '<div style="display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:2px 0 8px"><span class="dim" style="flex:1 1 200px;min-width:0;font-size:13px;text-align:left;overflow-wrap:anywhere">Система: ' + esc(system) +
      '</span><button data-system="' + esc(system) + '" aria-label="' + esc('Показать на карте: ' + label.toLowerCase()) + '" style="min-height:32px">Показать на карте</button></div>';
  }

  function history(d) {
    const a = d.awards, st = d.statistics || {}, out = [];
    const head = text => '<div style="font-weight:600;margin:10px 0 2px">' + text + '</div>';
    if (a.promotions.length) out.push(head('Повышения') + a.promotions.map(p => {
      const ladder = RANKS[p.ladder];
      return ladder ? row(gameDate(p.at), esc(ladder[0] + ': ' + (ladder[1][p.rank] || p.rank))) : '';
    }).join(''));
    if (a.goals.length) out.push(head('Общественные цели') + a.goals.map(g => '<div style="margin:2px 0">' + esc(g.title || 'Без названия') + '</div>' +
      (g.contribution ? row('Ваш вклад', num(g.contribution)) : '') + (g.reward ? row('Награда', num(g.reward) + ' кр') : '')).join(''));
    const records = [['Самая дорогая сделка', (st.Trading || {}).Highest_Single_Transaction, 'k', 'trade'], ['Крупнейшая выплата картографов', (st.Exploration || {}).Highest_Payout, 'k', 'payout'],
      ['Крупнейшая награда за голову', (st.Combat || {}).Highest_Single_Reward, 'k', 'bounty'], ['Дальше всего от старта', (st.Exploration || {}).Greatest_Distance_From_Start, 'св. лет', 'distance']].filter(x => x[1]);
    if (records.length) out.push(head('Личные рекорды') + records.map(([label, v, unit, key]) => row(label, format(v, unit)) + recordPlace((d.records || {})[key], label)).join('') +
      (records.some(x => !(d.records || {})[x[3]]) ? '<div class="dim" style="font-size:12px;margin-top:4px;text-align:left">Где нет кнопки, в сохранившихся журналах нет места этого рекорда.</div>' : ''));
    if (a.codex.entries) out.push(head('Кодекс') + row('Разных записей', num(a.codex.entries)) + row('Областей галактики', num(a.codex.regions)) + (a.codex.vouchers ? row('Выплаты за записи', num(a.codex.vouchers) + ' кр') : ''));
    if (d.first && (d.first.systems || d.first.bodies)) out.push(head('Первооткрытия по журналам') + row('Систем', num(d.first.systems)) + row('Звёзд и планет', num(d.first.bodies)));
    return out.length ? fold('history', 'История и рекорды', out.join('')) : '';
  }

  // метки с планет: пять на виду, остальные по щелчку
  function places(list) {
    if (!list.length) return '';
    const kinds = typeof AtlasMap === 'object' ? AtlasMap.NAMES : {};
    const item = m => {
      const at = m.lat.toFixed(4) + ', ' + m.lon.toFixed(4), title = m.name || kinds[m.kind] || 'Метка';
      return '<div style="display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:6px 0;border-top:1px solid var(--line)"><div style="flex:1 1 220px;min-width:0;overflow-wrap:anywhere"><b>' + esc(title) + '</b>' +
        '<div class="dim" style="font-size:13px;text-align:left">' + esc(m.body) + ' · <span style="white-space:nowrap">' + at + '</span></div>' +
        (m.note ? '<div style="font-size:13px;white-space:pre-wrap;text-align:left">' + esc(m.note) + '</div>' : '') + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px"><button data-planet="' + esc(m.key) + '" data-mark="' + esc(m.id) + '" aria-label="' + esc('Показать на карте: ' + title) + '" style="min-height:32px">Показать на карте</button>' +
        '<button data-coords="' + at + '" aria-label="' + esc('Копировать координаты: ' + title) + '" style="min-height:32px">Копировать координаты</button></div></div>';
    };
    return card('Метки на планетах', list.slice(0, 5).map(item).join('') +
      (list.length > 5 ? '<details data-fold="places"><summary style="cursor:pointer;padding:6px 0;color:var(--dim)">Ещё ' + (list.length - 5) + '</summary>' + list.slice(5).map(item).join('') + '</details>' : ''));
  }
  async function copy(button) {
    const text = button.dataset.coords;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
    }
    button.textContent = 'Скопировано';
    setTimeout(() => { button.textContent = 'Копировать координаты'; }, 1500);
  }

  // строки статистики, у которых есть место на планете
  const PLACED = { Planet_Footfalls: ['landing', 'Последняя посадка'], Settlements_Visited: ['settlement', 'Последнее поселение'], Organic_Planets: ['bio', 'Последняя находка'] };
  function placed(key, latest) {
    const [kind, label] = PLACED[key] || [], m = latest[kind];
    if (!m) return '';
    return '<div style="display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:2px 0 8px"><span class="dim" style="flex:1 1 200px;min-width:0;font-size:13px;text-align:left;overflow-wrap:anywhere">' +
      label + ': ' + esc((m.name && kind !== 'landing' ? m.name + ' · ' : '') + m.body) + '</span><button data-planet="' + esc(m.key) + '" data-mark="' + esc(m.id) + '" aria-label="' + esc('Показать на карте: ' + label.toLowerCase()) + '" style="min-height:32px">Показать на карте</button></div>';
  }

  // сверху только основное, остальное раскрывается по щелчку
  function html(d, list, latest) {
    if (!d.name) return card('Командир', '<div class="dim">В журналах игры пока нет сведений о командире. Войдите в игру один раз.</div>');
    const s = d.session, sh = d.ship, out = [];
    const mode = { Solo: 'Одиночная игра', Open: 'Открытая игра', Group: 'Закрытая группа' }[s.mode] || s.mode;
    const button = (act, text) => '<button data-face="' + act + '" style="font-size:12px;padding:2px 8px">' + text + '</button>';
    const face = d.portrait
      ? '<div style="display:flex;flex-direction:column;gap:6px;width:120px"><img src="/portrait?v=' + d.portrait + '" alt="Портрет командира" width="120" height="160" style="border-radius:8px;border:1px solid var(--accent);object-fit:cover">' +
        button('add', 'Заменить') + button('remove', 'Убрать') + '</div>'
      : '';
    out.push(card('Командир ' + esc(d.name), '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">' + face + '<div style="flex:1;min-width:220px">' +
      (s.credits != null ? row('Кредиты на входе в игру', num(s.credits) + ' кр') : '') +
      (s.loan ? row('Долг', num(s.loan) + ' кр') : '') +
      (sh.type ? row('Корабль', esc(shipName(sh) + (sh.name && sh.name.trim() ? ' «' + sh.name.trim() + '»' : ''))) : '') +
      (d.place.system ? row('Где сейчас', esc(d.place.system + (d.place.station ? ', ' + d.place.station : ''))) : '') +
      row('Эскадрилья', d.squadron ? esc(d.squadron.name) + (d.squadron.rank != null ? ' · ступень ' + num(d.squadron.rank) : '') : 'нет записей в журналах') +
      row('Держава', d.power ? esc(d.power.name) + (d.power.rank != null ? ' · ранг ' + num(d.power.rank) : '') : 'нет записей в журналах') +
      (d.power && d.power.merits != null ? row('Заслуги перед державой', num(d.power.merits)) : '') +
      (d.power && d.power.pledged ? row('На службе державе', format(d.power.pledged, 'h')) : '') +
      (d.portrait ? '' : '<div style="margin-top:6px">' + button('add', 'Добавить портрет') + '</div>') + '</div></div>'));
    out.push(places(list));
    if (d.rank) out.push(card('Ранги', '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));column-gap:18px">' + Object.entries(RANKS).map(([k, [label, names]]) => {
      const r = d.rank[k];
      if (r == null) return '';
      const top = r >= names.length - 1, p = top ? 100 : (d.progress || {})[k] || 0;
      return meter(label, '<b>' + (names[r] || 'ранг ' + r) + '</b>' + (top ? '' : ' · ' + p + '%'), p, '--accent');
    }).join('') + '</div>'));
    out.push(awards(d), history(d));
    out.push(fold('game', 'Корабль и игра',
      (sh.ident ? row('Бортовой номер', esc(sh.ident)) : '') +
      (sh.jump ? row('Дальность прыжка', num(sh.jump, 1) + ' св. лет') : '') +
      (sh.cargo != null ? row('Грузовой отсек', num(sh.cargo) + ' т') : '') +
      (sh.value ? row('Корпус и модули', num(sh.value) + ' кр') : '') +
      (mode ? row('Режим', esc(mode)) : '') +
      (s.version ? row('Версия игры', esc((s.odyssey ? 'Odyssey ' : '') + s.version)) : '') +
      (s.at ? row('Последний вход', gameDate(s.at)) : '')));
    if (d.reputation) out.push(fold('reputation', 'Репутация у сверхдержав', Object.entries(FACTIONS).filter(([k]) => d.reputation[k] != null).map(([k, label]) => {
      const v = d.reputation[k];
      return meter(label, standing(v) + ' · ' + num(v) + '%', v, v < 0 ? '--accent' : '--bio');
    }).join('')));
    if (d.carrier) out.push(fold('carrier', 'Корабль-носитель', row(esc(d.carrier.Name || ''), esc(d.carrier.Callsign || '')) + row('Топливо', num(d.carrier.FuelLevel || 0) + ' т') +
      row('Счёт носителя', num((d.carrier.Finance || {}).CarrierBalance || 0) + ' кр')));
    if (d.fleet) out.push(fold('fleet', 'Остальной флот: ' + d.fleet.ships.length, d.fleet.ships.map(x =>
      row(esc(shipName(x) + (x.name && x.name.trim() ? ' «' + x.name.trim() + '»' : '')), esc(x.system || 'в перевозке'))).join('') +
      '<div class="dim" style="font-size:12px;margin-top:6px">Всего ' + num(d.fleet.ships.reduce((a, x) => a + x.value, 0)) + ' кр. По данным верфи на ' + gameDate(d.fleet.at) + '.</div>'));
    if (d.engineers.length) {
      const done = d.engineers.filter(e => e.Progress === 'Unlocked').sort((a, b) => (b.Rank || 0) - (a.Rank || 0));
      const state = { Invited: 'приглашение', Known: 'известен', Barred: 'доступ закрыт' };
      out.push(fold('engineers', 'Инженеры: открыто ' + done.length + ' из ' + d.engineers.length,
        done.concat(d.engineers.filter(e => e.Progress !== 'Unlocked')).map(e => row(esc(e.Engineer),
          e.Progress === 'Unlocked' ? 'уровень ' + (e.Rank || 1) + (e.RankProgress ? ' · ' + e.RankProgress + '%' : '') : state[e.Progress] || esc(e.Progress || ''))).join('')));
    }
    if (d.materials) out.push(fold('materials', 'Запас материалов', Object.entries({ Raw: 'Сырьевые', Manufactured: 'Промышленные', Encoded: 'Закодированные' })
      .map(([k, label]) => row(label, num(d.materials[k].count) + ' шт., видов: ' + d.materials[k].kinds)).join('')));
    if (d.statistics) {
      const groups = Object.entries(GROUPS).map(([group, [title, fields]]) => {
        const values = d.statistics[group] || {};
        const rows = Object.entries(fields).filter(([k]) => values[k]).map(([k, text]) => {
          const [label, unit] = text.split('|');
          return row(label, format(values[k], unit)) + placed(k, latest);
        }).join('');
        return rows ? fold(group, title, rows) : '';
      }).join('');
      out.push(fold('statistics', 'Статистика за всё время', groups + '<div class="dim" style="font-size:12px;margin-top:6px">Игра обновляет эти цифры при входе.</div>'));
    }
    out.push('<p class="dim" style="font-size:12px">Данные берутся из журналов на этом компьютере и никуда не отправляются.</p>');
    return out.join('');
  }

  let shown = '';
  async function load() {
    if (diary.hidden || box.hidden) return;
    let next;
    try {
      const [d, list, latest] = await Promise.all([fetch('/commander').then(r => r.json()), fetch('/atlas/marks').then(r => r.json()).catch(() => []), fetch('/atlas/latest').then(r => r.json()).catch(() => ({}))]);
      next = html(d, list, latest);
    }
    catch { if (!shown) info.innerHTML = card('Командир', '<div class="dim">Нет связи с программой.</div>'); return; }
    if (next === shown) return;
    // раскрытые списки остаются раскрытыми после обновления
    const open = new Set([...info.querySelectorAll('details[open]')].map(x => x.dataset.fold));
    info.innerHTML = shown = next;
    for (const x of info.querySelectorAll('details')) x.open = open.has(x.dataset.fold);
  }

  info.addEventListener('click', e => {
    if (e.target.dataset.coords) copy(e.target);
    if (e.target.dataset.mark) window.showOnMap(e.target.dataset.planet, e.target.dataset.mark);
    if (e.target.dataset.system) window.showSystem(e.target.dataset.system);
    const act = e.target.dataset.face;
    if (act === 'add') Portrait.open(load);
    if (act === 'remove') Portrait.remove(load);
  });

  function part(name) {
    records.hidden = name !== 'records'; box.hidden = name !== 'commander';
    for (const b of parts.children) b.classList.toggle('on', b.dataset.part === name);
    localStorage.setItem('diaryPart', name);
    load();
  }
  parts.addEventListener('click', e => { if (e.target.dataset.part) part(e.target.dataset.part); });
  tabs.addEventListener('click', e => { if (e.target.dataset.tab === 'diary') load(); });
  setInterval(load, 10000);
  const saved = localStorage.getItem('diaryPart');
  part(saved === 'commander' || saved === 'research' ? saved : 'records');
})();
