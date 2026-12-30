// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Настройки»: подразделы, поиск, состояние программы, образец плашек. Всё сохраняется сразу, любое изменение можно отменить.
(() => {
  const tabs = document.getElementById('tabs');
  tabs.insertAdjacentHTML('beforeend', '<button data-tab="settings">Настройки</button>');
  const box = document.createElement('div');
  box.id = 'settings';
  box.hidden = true;

  const VOICES = { 5: 'Ксения, вариант 2', 4: 'Ксения', 3: 'Бая', 1: 'Айдар (мужской)', 2: 'Евгений (мужской)' };
  // настройка: подраздел, вид, название, пояснение и пределы; «say» — пример фразы
  const DEF = {
    voice: ['voice', 'on', 'Голосовые подсказки', 'Звучат, пока запущена плашка.'],
    volume: ['voice', 'range', 'Громкость', '', 0, 100, 5, ' %'],
    rate: ['voice', 'range', 'Скорость речи', '', 0.5, 1.5, 0.1, ''],
    speaker: ['voice', 'voice', 'Диктор', ''],
    sayDanger: ['voice', 'on', 'Опасность', 'Перегрев, атака, перехват, щит.', 'Внимание, перегрев корабля.'],
    sayHull: ['voice', 'on', 'Повреждения корпуса', '', 'Корпус 70 процентов.'],
    sayFuel: ['voice', 'on', 'Топливо и заправка', '', 'Топлива меньше четверти, ищите звезду для заправки.'],
    sayWear: ['voice', 'on', 'Износ прыжкового двигателя', '', 'Прыжковый двигатель изношен, осталось 80 процентов.'],
    sayPlace: ['voice', 'on', 'Интересное место', 'При входе в систему говорится первым.', 'Командир, в этой системе есть интересное место.'],
    sayScan: ['voice', 'on', 'Сканирование', 'Что стоит посетить и где жизнь.', 'Жизнь на планете: бактерии, кустарник.'],
    sayBio: ['voice', 'on', 'Сбор образцов', 'Замеры, дистанция, готовый образец.', 'Дистанция набрана, можно брать следующий образец.'],
    saySignals: ['voice', 'on', 'Редкие сигналы в системе', '', 'Интересный сигнал в системе.'],
    sayCodex: ['voice', 'on', 'Кодекс', 'Что нового можно найти и где ваши цели.', 'Рядом может быть новая запись для Кодекса.'],
    sayTarget: ['voice', 'on', 'Сведения о цели', 'Интересное о том, что в прицеле. Нужен ключ GigaChat.', 'У этой системы есть своя история.'],
    sayRadar: ['voice', 'on', 'Находки сканера после прыжка', '', 'Командир, рядом есть что посмотреть.'],
    scanEvery: ['voice', 'number', 'О находках не чаще, чем раз в', '', 0, 60, 1, 'мин'],
    sayHello: ['voice', 'on', 'Приветствие при входе в игру', '', 'Здравствуйте, командир. Рад снова вас видеть.'],
    sayNotes: ['voice', 'on', 'Ваша старая заметка', 'При возвращении в ту же систему.', 'Командир, вы уже были здесь и оставили заметку.'],
    sayNews: ['voice', 'on', 'Новости GalNet, когда долго тихо', 'Каждая один раз, с мнением штурмана. Нужен ключ GigaChat.', 'Командир, свежая новость от службы ГалНет.'],
    newsAfter: ['voice', 'number', 'Новости после тишины', '', 1, 30, 1, 'мин'],
    jokes: ['voice', 'on', 'Шутки и мысли о космосе', 'В опасности штурман не шутит.', 'Космос большой, а запасная отвёртка у нас одна.'],
    jokeEvery: ['voice', 'number', 'Шутка или мысль не чаще, чем раз в', '', 1, 30, 1, 'мин'],

    avatarStyle: ['pilot', 'look', 'Облик штурмана', ''],
    persona: ['pilot', 'on', 'Свой характер и голос у каждого облика', 'Выключите, чтобы выбрать диктора самому.'],
    avatar: ['pilot', 'on', 'Показывать штурмана поверх игры', 'Когда он слушает или говорит, пока запущена плашка.'],
    diaryAI: ['pilot', 'on', 'Помогать с дневником', 'Комментарий и пересказ новостей в черновике. Нужен ключ GigaChat.'],

    overlay: ['screen', 'on', 'Показывать основную плашку', 'Подсказки о системе, планетах и топливе.'],
    overlaySize: ['screen', 'range', 'Размер текста', 'Для обеих плашек.', 12, 30, 1, ' пт'],
    overlayOpacity: ['screen', 'range', 'Плотность фона основной плашки', '', 0, 100, 5, ' %'],
    targetPlate: ['screen', 'on', 'Показывать плашку цели', 'Корабль в прицеле, выбранная система, планета или станция. Имена пилотов в ИИ не отправляются.'],
    targetColor: ['screen', 'color', 'Цвет букв цели', ''],
    targetPoiColor: ['screen', 'color', 'Цвет интересного места', ''],
    targetBg: ['screen', 'color', 'Цвет фона цели', ''],
    targetOpacity: ['screen', 'range', 'Плотность фона плашки цели', '0 % — фон прозрачный.', 0, 100, 5, ' %'],

    minPlanet: ['flight', 'money', 'Советовать картографию от', 'Оценка по формулам сообщества.', 0, 1000, 0.1, 'млн кр'],
    minBio: ['flight', 'money', 'Советовать биологию от', 'Прогноз называет вероятные виды, а не гарантирует их.', 0, 1000, 1, 'млн кр'],
    scanRadius: ['flight', 'range', 'Радиус сканера', '0 выключает сканер.', 0, 200, 5, ' св. лет'],
    autoFuel: ['flight', 'range', 'Искать заправку, когда топлива меньше', '0 % отключает автоматический поиск.', 0, 80, 5, ' %'],
    farJumps: ['flight', 'number', 'Предупреждать, если до заправки больше', '', 1, 50, 1, 'прыжков'],
    tips: ['flight', 'on', 'Подсказки на карте при наведении', ''],
    tipDelay: ['flight', 'range', 'Задержка подсказки на карте', '', 0, 1000, 20, ' мс']
  };
  const SECTIONS = { status: 'Состояние', voice: 'Голос', pilot: 'Штурман', screen: 'Плашки и OBS', flight: 'Полёт и карта', data: 'Данные' };
  // наборы: какие подсказки остаются включёнными
  const TALK = Object.keys(DEF).filter(k => /^say/.test(k)).concat('jokes');
  const LEVELS = {
    all: ['Всё', TALK, 'Штурман рассказывает обо всём, шутит и пересказывает новости.'],
    main: ['Главное', ['sayDanger', 'sayHull', 'sayFuel', 'sayWear', 'sayPlace', 'sayScan', 'sayBio', 'saySignals'], 'Опасность, топливо, находки и образцы. Без разговоров, новостей и шуток.'],
    alarm: ['Только важное', ['sayDanger', 'sayHull', 'sayFuel', 'sayWear'], 'Опасность, корпус, топливо и двигатель.'],
    mute: ['Тишина', null, 'Голос выключен, подсказки остаются в плашке.']
  };

  const ic = d => '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '"/></svg>';
  const PLAY = ic('M5 3l8 5-8 5z'), BACK = ic('M3 6h6.5a3.5 3.5 0 0 1 0 7H6M3 6l3-3M3 6l3 3');
  const hint = text => text ? '<small>' + text + '</small>' : '';
  // строка настройки: название слева, управление справа
  function row(k, more = '') {
    const [, type, label, about, a, b, c, d] = DEF[k], id = 'set-' + k;
    const attr = ' id="' + id + '" data-s="' + k + '"';
    const back = '<button type="button" class="back" data-back="' + k + '" hidden>' + BACK + '</button>';
    let control = '';
    if (type === 'on') control = (a ? '<button type="button" class="play" data-play="' + k + '" title="Послушать пример" aria-label="Послушать пример: ' + label + '">' + PLAY + '</button>' : '') + '<input type="checkbox" role="switch"' + attr + '>';
    if (type === 'range') control = '<input type="range"' + attr + ' min="' + a + '" max="' + b + '" step="' + c + '"><output data-o="' + k + '" for="' + id + '"></output>';
    if (type === 'number' || type === 'money') control = '<input type="number"' + attr + ' min="' + a + '" max="' + b + '" step="' + (type === 'money' ? 'any' : c) + '"><span class="unit">' + d + '</span>';
    if (type === 'color') control = '<input type="color"' + attr + '>';
    if (type === 'voice') control = '<select' + attr + '>' + Object.entries(VOICES).sort((x, y) => y[0] - x[0]).map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') + '</select>';
    return '<div class="set ' + type + '" data-row="' + k + '"><label for="' + id + '">' + label + hint(about) + '</label><div class="ctl">' + back + control + '</div>' + more + '</div>';
  }
  const line = (words, html) => '<div class="any" data-words="' + words + '">' + html + '</div>';
  const card = (title, html) => '<section class="card"><h2>' + title + '</h2>' + html + '</section>';
  const foot = part => '<div class="foot"><button type="button" class="quiet" data-act="part" data-part-reset="' + part + '" hidden>Вернуть раздел к исходному виду</button></div>';

  const STEPS = '<ol><li>Откройте <a href="https://developers.sber.ru/studio" target="_blank" rel="noopener">developers.sber.ru</a> и создайте проект GigaChat API.</li><li>В проекте: «Настройки API» → «Получить ключ».</li><li>Скопируйте Authorization Key целиком и вставьте в поле.</li></ol>';
  const parts = {
    status: '<div id="setlist" class="card" aria-live="polite"></div>' +
      card('Что вы изменили', '<div id="schanged"></div>'),
    voice: card('Сколько говорить', line('набор уровень тишина выключить голос меньше разговоров', '<div class="seg" role="group" aria-label="Сколько говорить">' + Object.entries(LEVELS).map(([k, l]) => '<button type="button" data-level="' + k + '" aria-pressed="false">' + l[0] + '</button>').join('') + '</div><p id="slevel" class="dim"></p>')) +
      card('Чем говорить', row('voice') +
        line('диктор нейроголос голос windows', '<div class="set"><span class="name">Голос<small id="vstate"></small></span><div class="ctl"><div class="seg" role="group" aria-label="Голос"><button type="button" data-engine="neuro">Нейроголос</button><button type="button" data-engine="windows">Windows</button></div></div></div>') +
        row('speaker') + row('volume') + row('rate') +
        line('проверить послушать голос', '<div class="line"><button type="button" data-act="listen">' + PLAY + ' Послушать здесь</button><button type="button" data-act="test">Проверить в игре</button><button type="button" data-act="hello">Поздороваться</button></div>')) +
      card('Безопасность', ['sayDanger', 'sayHull', 'sayFuel', 'sayWear'].map(k => row(k)).join('')) +
      card('Исследования', ['sayPlace', 'sayScan', 'sayBio', 'saySignals', 'sayCodex', 'sayTarget', 'sayRadar', 'scanEvery'].map(k => row(k)).join('')) +
      card('Общение', ['sayHello', 'sayNotes', 'sayNews', 'newsAfter', 'jokes', 'jokeEvery'].map(k => row(k)).join('')) + foot('voice'),
    pilot: card('Облик и характер', line('облик характер океан монолит позитрон спираль киберпризрак триада аватар', '<div class="looks" role="group" aria-label="Облик штурмана">' +
        Avatar.STYLES.map((s, i) => '<button type="button" class="look" data-look="' + i + '" aria-pressed="false"><canvas width="240" height="240"></canvas><b>' + s.name + '</b><small>' + s.trait + '</small></button>').join('') + '</div>') + row('persona') + row('avatar')) +
      card('Голосовые вопросы', line('микрофон слушать разведчик распознавание речь', '<div class="set on"><label for="set-wake">Откликаться на слово «Разведчик»<small id="smic">Слушает, пока открыто главное окно.</small></label><div class="ctl"><input type="checkbox" role="switch" id="set-wake"></div></div>')) +
      card('Искусственный интеллект', line('ключ gigachat гигачат модель лимит ии сбер', '<div id="gstate" class="state" role="status">Загружаю...</div>' +
        '<div id="gform"><div class="line"><input type="password" id="gkey" maxlength="600" placeholder="Authorization Key" aria-label="Ключ GigaChat" autocomplete="off"><button type="button" class="main" data-act="gsave">Сохранить ключ</button></div></div>' +
        '<div class="line" id="gtools"><button type="button" data-act="gcheck">Проверить связь</button><button type="button" data-act="gchange">Заменить ключ</button><button type="button" class="quiet" data-act="gremove">Удалить ключ</button></div>' +
        '<div class="set"><label for="gmodel">Модель</label><div class="ctl"><select id="gmodel"><option value="GigaChat-2">Lite: самый большой лимит</option><option value="GigaChat-2-Pro">Pro: умнее</option><option value="GigaChat-2-Max">Max: самая умная, лимит меньше</option></select></div></div>' +
        '<details id="ghow"><summary>Как получить ключ</summary>' + STEPS + '<p class="dim">Ключ хранится только на этом компьютере, в папке navigator. У каждого пользователя должен быть свой.</p></details>') + row('diaryAI')) + foot('pilot'),
    screen: card('Образец', line('образец предпросмотр вид плашки', '<div id="scene" data-sky="space"><div class="p1"><b>Топливо 62 %, до заправки 1 прыжок</b><br>Планета 3 a: картография 1,2 млн кр<br>Жизнь: бактерии, до 7 млн кр</div><div class="p2"><b>★ Туманность у красной звезды</b><br>Интересное место, 12 св. лет</div><div class="p3"><b>Krait Mk II</b><br>Щит 100 %, корпус 87 %</div></div>' +
        '<div class="line"><div class="seg" role="group" aria-label="Фон образца"><button type="button" data-sky="space">Космос</button><button type="button" data-sky="ice">Ледяная планета</button><button type="button" data-sky="sun">У звезды</button></div><small>Размер букв настоящий, данные вымышленные.</small></div>')) +
      card('Основная плашка', row('overlay') + row('overlaySize') + row('overlayOpacity') +
        line('запустить плашку переместить место положение', '<div class="line"><button type="button" data-act="overlay" id="splate">Запустить плашку</button><button type="button" data-act="place">Вернуть плашки на место</button></div><small>Чтобы переместить плашку мышью, нажмите значок «Разведчика» рядом с часами.</small>')) +
      card('Плашка цели', row('targetPlate') + row('targetColor') + row('targetPoiColor') + row('targetBg') + row('targetOpacity') + '<small class="after">Цвета и плотность действуют и в OBS.</small>') +
      card('Компас на планете', line('компас растения звук подлёт', '<div class="set"><span class="name">Метки, растения и звук подлёта<small>Настраиваются там же, где выбирается цель.</small></span><div class="ctl"><button type="button" data-act="compass">Открыть «Планету»</button></div></div>')) +
      card('Трансляция в OBS', line('obs трансляция стрим браузер адрес источник', '<div class="set"><label for="obspart">Что показывать</label><div class="ctl"><select id="obspart"><option value="">Плашки и штурман вместе</option><option value="plate">Только основная плашка</option><option value="target">Только плашка цели</option><option value="pilot">Только штурман</option><option value="compass">Компас на планете</option></select></div></div>' +
        '<div class="set"><label for="obsalign">Прижать к краю</label><div class="ctl"><select id="obsalign"><option value="">Слева</option><option value="center">По центру</option><option value="right">Справа</option></select></div></div>' +
        '<div class="line"><input type="text" id="obsurl" readonly aria-label="Адрес страницы для OBS"><button type="button" class="main" data-act="obscopy">Скопировать адрес</button></div>' +
        '<small id="obshow"></small>')) + foot('screen'),
    flight: card('Советы по планетам', row('minPlanet') + row('minBio')) + card('Топливо', row('autoFuel') + row('farJumps')) + card('Сканер', row('scanRadius')) +
      card('Карта', row('tips') + row('tipDelay') + line('сбросить вид слои карты', '<div class="line"><button type="button" data-act="mapreset">Сбросить вид и слои карты</button></div>')) + foot('flight'),
    data: card('Перенос на другой компьютер', line('перенос экспорт импорт файл сохранить загрузить', '<div class="line"><button type="button" data-act="export">Сохранить в файл</button><button type="button" data-act="import">Загрузить из файла</button></div><input type="file" id="sfile" accept=".json,application/json" hidden><div id="sdiff"></div>' +
        '<small>В файле настройки, отметки на карте и выбранные слои. Ключ GigaChat, дневник и журналы игры в него не входят.</small>')) +
      card('Вернуть как было', line('сброс по умолчанию резервная копия вернуть прежние', '<div class="set"><span class="name">Все настройки по умолчанию<small>Нынешние останутся в запасной копии.</small></span><div class="ctl"><button type="button" data-act="reset">Сбросить</button></div></div>' +
        '<div class="set" id="sbackup" hidden><span class="name">Прежние настройки<small id="sbackupat"></small></span><div class="ctl"><button type="button" data-act="restore">Вернуть</button></div></div>')) +
      card('Справочники и журналы', line('база кодекс журналы папка обновить справочники', '<div id="sinfo"></div><div class="line"><button type="button" data-act="update">Обновить справочники</button></div>'))
  };

  box.innerHTML = `<style>
    body:has(#settings:not([hidden])) main{max-width:980px}
    #settings [hidden]{display:none!important}
    #settings .frame{display:grid;grid-template-columns:minmax(0,1fr);gap:0 20px;margin-top:10px}
    #settings .side{min-width:0}
    #setfind{border-radius:8px;padding:8px 10px}
    #setfind::placeholder{color:var(--dim);opacity:1}
    #snav{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    #snav button{min-height:34px;border-radius:8px}
    #snav button[aria-current]{border-color:var(--accent);color:var(--accent)}
    #settings.finding #snav button[aria-current]{border-color:var(--line);color:var(--text)}
    @media (min-width:820px){
      #settings .frame{grid-template-columns:190px minmax(0,1fr)}
      #settings .side{position:sticky;top:84px;align-self:start}
      #snav{flex-direction:column;gap:2px}
      #snav button{text-align:left;background:none;border-color:transparent;padding:8px 10px;color:var(--dim)}
      #snav button:hover{color:var(--text);background:var(--card)}
      #snav button[aria-current]{background:color-mix(in srgb,var(--accent) 14%,var(--card));border-color:transparent;font-weight:600}
      #settings .body1>section>h3+.card{margin-top:0}
    }
    #settings .body1>section>h3{font-size:17px;margin:16px 0 0}
    #settings .set{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}
    #settings .card>h2+.set,#settings .card>h2+.any>.set:first-child{border-top:0}
    #settings .set.range{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
    #settings .set label,#settings .set .name{display:block;margin:0}
    #settings small{display:block;font-size:13px;color:var(--dim);line-height:1.35}
    #settings .ctl{display:flex;align-items:center;justify-content:flex-end;gap:8px;min-width:0}
    #settings .range .ctl{justify-content:stretch}
    #settings button{min-height:34px}
    #settings .main{background:var(--accent);border-color:var(--accent);color:#14100a;font-weight:600}
    #settings .quiet{background:none;border-color:transparent;color:var(--dim)}
    #settings .quiet:hover{color:var(--text);border-color:var(--line)}
    #settings .play,#settings .back{min-height:30px;padding:3px 7px;background:none;border-color:transparent;color:var(--dim);flex:none}
    #settings .play:hover{color:var(--accent)}
    #settings .back{color:var(--accent)}
    #settings .ctl *,#settings button *{pointer-events:none}
    #settings .ctl>:is(input,select,button),#settings .ctl .seg button{pointer-events:auto}
    #settings input[type=checkbox]{appearance:none;flex:none;width:40px;height:22px;margin:0;border-radius:11px;background:var(--bg);border:1px solid #4d6277;position:relative;cursor:pointer;transition:background-color .15s,border-color .15s}
    #settings input[type=checkbox]::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:50%;background:var(--dim);transition:transform .18s cubic-bezier(.2,.8,.2,1),background-color .15s}
    #settings input[type=checkbox]:checked{background:var(--accent);border-color:var(--accent)}
    #settings input[type=checkbox]:checked::after{transform:translateX(18px);background:#14100a}
    #settings .set.off{color:var(--dim)}
    #settings input[type=range]{flex:1;min-width:0;width:100%;accent-color:var(--accent)}
    #settings input[type=color]{width:56px;height:32px;padding:3px;background:var(--bg);border:1px solid var(--line);border-radius:8px;cursor:pointer}
    #settings input[type=number]{width:84px;padding:6px 8px;border-radius:8px;text-align:right;font:inherit}
    #settings input:invalid{border-color:var(--bad)}
    #settings .unit{color:var(--dim)}
    #settings output{width:78px;flex:none;text-align:right;font-variant-numeric:tabular-nums}
    #settings select,#gkey,#obsurl{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:7px 10px;font:inherit;min-width:0;max-width:100%}
    #gkey,#obsurl{flex:1 1 220px}
    #settings .line{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:9px 0}
    #settings .after{padding-top:8px;border-top:1px solid var(--line)}
    #settings .foot{margin-top:10px}
    #settings .seg{display:inline-flex;flex-wrap:wrap;gap:4px}
    #settings .seg button[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 16%,var(--card));border-color:var(--accent);color:var(--accent);font-weight:600}
    #slevel{margin:8px 0 0}
    #settings .setfact{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:2px 12px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}
    #settings .setfact:first-child{border-top:0}
    #settings .setfact svg{width:22px;height:22px;fill:none;stroke-width:1.6;stroke:var(--bio)}
    #settings .setfact.no svg{stroke:var(--accent)}
    #settings .setfact div{min-width:0;overflow-wrap:anywhere}
    #settings .setdiff{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
    #settings .setdiff:first-child{border-top:0}
    #settings .setdiff s{color:var(--dim)}
    #settings .looks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 10px}
    #settings .look{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;background:radial-gradient(circle at 50% 35%,#1b2740,#070b14 75%);border-radius:12px;color:#e8eef8;text-align:center}
    #settings .look canvas{width:100%;max-width:120px;height:auto;aspect-ratio:1}
    #settings .look[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
    #settings .state{padding:4px 0}
    #settings details ol{margin:8px 0;padding-left:20px}
    #settings details{padding:9px 0}
    #scene{display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:flex-start;min-height:210px;padding:16px;border-radius:8px;overflow:hidden;font-family:"Segoe UI","Segoe UI Symbol",sans-serif;line-height:1.35}
    #scene[data-sky=space]{background:radial-gradient(circle at 78% 120%,#5a3a2a 0 30%,#20140f 38%,transparent 39%),radial-gradient(circle at 25% 20%,#16233a,#05070c 70%)}
    #scene[data-sky=ice]{background:linear-gradient(#9fbdd4 0 42%,#e6eff5 43%,#b9ccd9)}
    #scene[data-sky=sun]{background:radial-gradient(circle at 55% 60%,#fffbe8 0 18%,#ffc65a 34%,#b7501a 62%,#2a0f08)}
    #scene>div{padding:.45em .7em;border-radius:6px;max-width:100%;overflow-wrap:anywhere;transition:opacity .15s}
    #scene .p1{color:#ff9a2e}
    #scene .p3{margin-left:auto}
    #scene .gone{opacity:0}
    #sdiff:not(:empty){margin:6px 0 10px;padding:10px 12px;background:var(--bg);border-radius:8px}
    #stoast{position:sticky;bottom:12px;z-index:9;display:flex;align-items:center;justify-content:space-between;gap:12px;width:fit-content;max-width:100%;margin:14px auto 0;padding:8px 14px;background:#22303f;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.45)}
    #settings .sethit{animation:sethit 1.6s ease-out}
    @keyframes sethit{0%,50%{background:color-mix(in srgb,var(--accent) 22%,transparent)}}
    @media (max-width:560px){
      #settings .set.range{grid-template-columns:minmax(0,1fr)}
      #settings .setfact{grid-template-columns:auto minmax(0,1fr)} #settings .setfact button{grid-column:2;justify-self:start}
      #settings .set:has(select,.seg){grid-template-columns:minmax(0,1fr)} #settings .set:has(select,.seg) .ctl{justify-content:flex-start}
    }
    @media (prefers-reduced-motion:reduce){#settings *,#settings *::after{transition:none!important;animation:none!important}}
  </style><div class="frame"><div class="side"><input type="search" id="setfind" placeholder="Найти настройку" aria-label="Найти настройку"><nav id="snav" aria-label="Подразделы настроек">` +
    Object.entries(SECTIONS).map(([k, t]) => '<button type="button" data-sec="' + k + '">' + t + '</button>').join('') + '</nav></div><div class="body1">' +
    Object.entries(SECTIONS).map(([k, t]) => '<section data-part="' + k + '" aria-label="' + t + '"><h3 hidden>' + t + '</h3>' + parts[k] + '</section>').join('') +
    '<p id="snone" class="card dim" hidden></p><div id="stoast" hidden><span id="sstate" role="status"></span><button type="button" data-act="undo" id="sundo" hidden>Отменить</button></div></div></div>';
  document.getElementById('codex').after(box);

  const $$ = s => box.querySelectorAll(s), gel = id => document.getElementById(id);
  let values = {}, defaults = null, facts = null, gigachat = null, codexInfo = {}, mic = '';

  // сообщение внизу; undo — прежние значения, которые вернёт «Отменить»
  let undo = null, hide = 0;
  function note(text, back) {
    clearTimeout(hide);
    undo = back || null;
    gel('sstate').textContent = text;
    gel('sundo').hidden = !undo;
    gel('stoast').hidden = !text;
    if (text) hide = setTimeout(() => note(''), undo ? 9000 : 5000);
  }
  async function post(url, data) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }
  const LOST = 'Не удалось сохранить. Проверьте, что чёрное окно программы открыто.';
  // сохраняет изменения и запоминает, что было до них
  async function change(data, text = 'Сохранено.') {
    const before = {};
    for (const k of Object.keys(data)) if (data[k] !== values[k]) before[k] = values[k];
    if (!Object.keys(before).length) return fill(values);
    try { fill(await post('/settings', data)); note(text, before); }
    catch { fill(values); note(LOST); }
  }

  const num = (v, digits = 1) => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: digits });
  function text(k, v) {
    const [, type, , , , , , unit] = DEF[k];
    if (type === 'on') return v ? 'включено' : 'выключено';
    if (type === 'look') return Avatar.STYLES[v]?.name || '';
    if (type === 'voice') return v ? VOICES[v] : 'голос Windows';
    if (type === 'color') return v;
    if (type === 'money') return num(v / 1e6, 3) + ' ' + unit;
    return k === 'rate' ? '×' + num(v) : num(v) + (type === 'number' ? ' ' : '') + unit;
  }
  const same = k => !defaults || values[k] === defaults[k];
  const level = () => !values.voice ? 'mute' : Object.keys(LEVELS).find(n => LEVELS[n][1] && TALK.every(k => values[k] === LEVELS[n][1].includes(k)));

  function sample(k, v) {
    const p = { ...values, ...(k ? { [k]: v } : {}) }, scene = gel('scene');
    const rgba = (hex, a) => 'rgba(' + [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',') + ',' + a / 100 + ')';
    const [one, poi, two] = scene.children;
    scene.style.fontSize = p.overlaySize + 'px';
    one.style.background = rgba('#000000', p.overlayOpacity);
    one.classList.toggle('gone', !p.overlay);
    for (const n of [poi, two]) {
      n.style.background = rgba(p.targetBg, p.targetOpacity);
      n.style.color = n === poi ? p.targetPoiColor : p.targetColor;
      n.style.textShadow = p.targetOpacity < 40 ? '0 1px 4px #000' : '';
      n.classList.toggle('gone', !p.targetPlate);
    }
  }

  function fill(next) {
    values = window.prefs = next;
    for (const input of $$('[data-s]')) {
      const k = input.dataset.s, type = DEF[k][1];
      const back = box.querySelector('[data-back="' + k + '"]');
      if (back) { back.hidden = same(k); back.title = defaults ? 'Вернуть исходное: ' + text(k, defaults[k]) : ''; back.setAttribute('aria-label', back.title + ' (' + DEF[k][2] + ')'); }
      if (type === 'on') input.checked = next[k];
      else if (input !== document.activeElement || type === 'range') input.value = type === 'money' ? next[k] / 1e6 : next[k];
      const out = box.querySelector('[data-o="' + k + '"]');
      if (out) out.textContent = text(k, next[k]);
    }
    for (const b of $$('[data-look]')) b.setAttribute('aria-pressed', String(Number(b.dataset.look) === next.avatarStyle));
    const now = level();
    for (const b of $$('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === now));
    gel('slevel').textContent = now ? LEVELS[now][2] : 'Свой набор: включено ' + TALK.filter(k => next[k]).length + ' из ' + TALK.length + '.';
    for (const b of $$('[data-engine]')) b.setAttribute('aria-pressed', String((b.dataset.engine === 'windows') === !next.speaker));
    // зависимые настройки бледнеют, когда то, от чего они зависят, выключено
    const dead = { ...Object.fromEntries(TALK.map(k => [k, !next.voice])), newsAfter: !next.voice || !next.sayNews, jokeEvery: !next.voice || !next.jokes, scanEvery: !next.voice || !next.sayRadar, tipDelay: !next.tips, overlayOpacity: !next.overlay,
      ...Object.fromEntries(['targetColor', 'targetPoiColor', 'targetBg', 'targetOpacity'].map(k => [k, !next.targetPlate])) };
    for (const [k, off] of Object.entries(dead)) box.querySelector('[data-row="' + k + '"]').classList.toggle('off', off);
    if (!search()) box.querySelector('[data-row="speaker"]').hidden = !next.speaker || next.persona;
    for (const b of $$('[data-part-reset]')) b.hidden = keysOf(b.dataset.partReset).every(same);
    sample();
    voiceState();
    status();
  }
  const keysOf = part => Object.keys(DEF).filter(k => DEF[k][0] === part);

  function voiceState() {
    const who = Avatar.STYLES[values.avatarStyle]?.name;
    gel('vstate').textContent = (facts ? facts.voice : '') + (values.speaker && values.persona ? ' Голос задаёт облик штурмана «' + who + '».' : '');
  }

  // состояние программы: что работает, а чему нужна помощь
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/></svg>';
  const BAD = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/></svg>';
  const put = (id, html) => { const n = gel(id); if (n.dataset.html !== html) { n.dataset.html = html; n.innerHTML = html; } };
  function status() {
    if (!facts) return;
    const list = [], add = (good, name, about, act) => list.push('<div class="setfact' + (good ? '' : ' no') + '">' + (good ? OK : BAD) + '<div><b>' + name + '</b><small>' + about + '</small></div>' + (act || '') + '</div>');
    const go = (part, focus, label) => '<button type="button" data-go="' + part + '" data-focus="' + focus + '">' + label + '</button>';
    add(facts.journals > 0, 'Игра', !facts.journals ? 'Журналы не найдены в папке ' + esc(facts.dir) + '. Запустите игру хотя бы один раз.' : facts.game ? 'Идёт игра, вы в системе ' + esc(facts.game) + '.' : 'Сейчас не запущена. Файлов журнала: ' + num(facts.journals) + '.');
    add(facts.plate, 'Плашка', facts.plate ? values.overlay ? 'Запущена и видна поверх игры.' : 'Запущена, но скрыта. Голос работает.' : 'Не запущена, поэтому подсказок и голоса в игре нет.', facts.plate ? go('screen', 'set-overlay', 'Настроить') : '<button type="button" class="main" data-act="overlay">Запустить</button>');
    const broken = /недоступен/.test(facts.voice);
    add(values.voice && !broken, 'Голос', !values.voice ? 'Выключен.' : esc(facts.voice), !values.voice ? '<button type="button" data-act="voiceon">Включить</button>' : broken ? '<button type="button" data-act="helpvoice">Как исправить</button>' : go('voice', 'set-voice', 'Настроить'));
    if (gigachat) {
      const bad = /не подошёл|закончился|занят|Нет связи/.test(gigachat.status);
      add(gigachat.hasKey && !bad, 'ИИ-штурман', !gigachat.hasKey ? 'Ключ GigaChat не задан: штурман отвечает заготовками, новости и пересказы не работают.' : esc(gigachat.status || 'Ключ сохранён.'), gigachat.hasKey ? '<button type="button" data-act="gcheck">Проверить связь</button>' : go('pilot', 'gkey', 'Вставить ключ'));
    }
    const denied = mic === 'denied';
    add(!denied, 'Микрофон', denied ? 'Запрещён в браузере. Нажмите значок слева от адреса и разрешите микрофон.' : mic === 'granted' ? 'Разрешён, штурмана можно спрашивать голосом.' : 'Браузер спросит разрешение, когда вы впервые обратитесь голосом.');
    add(!!facts.codex, 'Справочники', facts.codex ? 'База кодекса: ' + day(facts.codex) + (codexInfo.status ? ' · ' + esc(codexInfo.status) : '') + '.' : 'База кодекса ещё не скачана.', '<button type="button" data-act="update">Обновить</button>');
    put('setlist', list.join(''));

    const changed = Object.keys(DEF).filter(k => !same(k));
    put('schanged', changed.map(k => '<div class="setdiff"><span>' + DEF[k][2] + ': ' + text(k, values[k]) + ' <s aria-label="было">' + text(k, defaults[k]) + '</s></span><button type="button" data-back="' + k + '" aria-label="Вернуть исходное: ' + DEF[k][2] + '">Вернуть</button></div>').join('') || '<span class="dim">Всё как после установки.</span>');
    put('sinfo', '<div>Журналы игры: ' + esc(facts.dir) + '</div><div>Файлов журнала: ' + (facts.journals ? num(facts.journals) : 'не найдено') + '</div><div>База кодекса: ' + (facts.codex ? day(facts.codex) : 'ещё не скачана') + (codexInfo.status ? ' · ' + esc(codexInfo.status) : '') + '</div><div>Каталог мест Древних и Таргоидов: ' + (facts.sites ? day(facts.sites) : 'ещё загружается') + '</div>');
    gel('sbackup').hidden = !facts.backup;
    if (facts.backup) gel('sbackupat').textContent = 'Копия от ' + new Date(facts.backup).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '. Нынешние займут её место.';
    gel('splate').hidden = facts.plate && values.overlay;
  }

  // ключ GigaChat
  let gbusy = false, gfail = false, gopen = false;   // сообщение об ошибке ввода держится до следующего действия
  function gshow(i) {
    gigachat = i;
    gel('gstate').textContent = (i.hasKey ? 'Ключ сохранён.' : 'Ключ не задан. Без него штурман отвечает заготовками.') + (i.status ? ' ' + i.status : '');
    gel('gform').hidden = i.hasKey && !gopen;
    gel('gtools').hidden = !i.hasKey;
    if (document.activeElement !== gel('gmodel')) gel('gmodel').value = i.model;
    status();
  }
  async function gcall(act) {
    const key = gel('gkey').value.trim();
    if (act === 'gchange') { gopen = !gopen; gel('gform').hidden = !gopen; if (gopen) gel('gkey').focus(); return; }
    if (act === 'gsave' && !key) { gel('gstate').textContent = 'Сначала вставьте ключ в поле.'; return; }
    if (act === 'gremove' && !confirm('Удалить ключ GigaChat с этого компьютера?')) return;
    if (act !== 'gremove') { gel('gstate').textContent = 'Проверяю связь...'; if (act === 'gcheck') note('Проверяю связь с GigaChat...'); }
    gbusy = true; gfail = false;
    try {
      const i = await post('/gigachat/' + { gsave: 'key', gcheck: 'check', gremove: 'remove' }[act], act === 'gsave' ? { key } : {});
      if (act === 'gsave') { gel('gkey').value = ''; gopen = false; }
      gshow(i);
      if (act === 'gcheck') note(i.status);
    } catch (err) { gfail = true; gel('gstate').textContent = act === 'gsave' && err.message === '400' ? 'Это не похоже на ключ авторизации. Скопируйте поле Authorization Key целиком.' : 'Не получилось: программа не отвечает.'; }
    gbusy = false;
  }

  async function info() {
    if (!gbusy && !gfail) fetch('/gigachat').then(r => r.json()).then(i => { if (!gbusy && !gfail) gshow(i); }).catch(() => {});
    navigator.permissions?.query({ name: 'microphone' }).then(p => { mic = p.state; }).catch(() => {});
    try {
      const [i, c] = await Promise.all(['/settings', '/codex/version'].map(async u => (await fetch(u)).json()));
      facts = i; defaults = i.defaults; codexInfo = c;
      const wake = gel('wake');
      if (wake) gel('set-wake').checked = wake.checked;
      // пока ползунок или поле в руках, значения не перезаписываются
      if (box.contains(document.activeElement) && document.activeElement.matches('input[data-s]:not([type=checkbox])')) status(); else fill(i.values);
    } catch { note('Программа не отвечает. Проверьте, что чёрное окно открыто.'); }
  }

  // подразделы и поиск
  let part = localStorage.getItem('settingsPart');
  if (!SECTIONS[part]) part = 'status';
  const day = t => esc(isNaN(new Date(t)) ? t : new Date(t).toLocaleDateString('ru-RU'));
  const search = () => gel('setfind').value.trim();
  const plain = s => s.toLowerCase().replaceAll('ё', 'е');
  function show() {
    const words = plain(search()).split(/\s+/).filter(Boolean);
    box.classList.toggle('finding', words.length > 0);
    // от слова берётся начало: «громкости» находит «Громкость», а «ключ» не находит «выключите»
    const hit = t => { const all = plain(t).split(/[^a-zа-я0-9]+/); return words.every(w => all.some(x => x.startsWith(w.length > 5 ? w.slice(0, -2) : w))); };
    let found = 0;
    for (const s of $$('.body1>section')) {
      let any = false;
      for (const c of s.querySelectorAll('.card')) {
        const title = c.querySelector('h2')?.textContent || '';
        let shown = 0;
        for (const r of c.querySelectorAll('[data-row],[data-words]')) {
          r.hidden = words.length > 0 && !hit(r.dataset.row ? title + ' ' + r.querySelector('label').textContent : r.dataset.words + ' ' + title);
          if (!r.hidden) shown++;
        }
        c.hidden = words.length > 0 && !shown;
        any ||= !c.hidden;
        found += words.length ? shown : 0;
      }
      for (const f of s.querySelectorAll('.foot')) f.hidden = words.length > 0;
      s.hidden = words.length ? !any : s.dataset.part !== part;
      s.querySelector('h3').hidden = !words.length;
    }
    gel('snone').hidden = !words.length || found > 0;
    gel('snone').textContent = 'Ничего не нашлось. Попробуйте другое слово, например «топливо» или «цвет».';
    for (const b of $$('[data-sec]')) b.dataset.sec === part && !words.length ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
    if (!words.length && values.speaker !== undefined) box.querySelector('[data-row="speaker"]').hidden = !values.speaker || values.persona;
  }
  function open(name, focus) {
    part = name;
    localStorage.setItem('settingsPart', name);
    gel('setfind').value = '';
    show();
    const n = focus && gel(focus);
    if (!n) return;
    if (focus === 'gkey') { gopen = true; gel('gform').hidden = false; if (!gigachat?.hasKey) gel('ghow').open = true; }
    n.scrollIntoView({ block: 'center' });
    n.focus({ preventScroll: true });
    const r = n.closest('.set,.any');
    r.classList.remove('sethit'); void r.offsetWidth; r.classList.add('sethit');
  }
  // из других вкладок: открыть нужный подраздел и подсветить настройку
  window.openSettings = (name, focus) => { tabs.querySelector('[data-tab="settings"]').click(); open(name, focus); };
  gel('setfind').addEventListener('input', show);
  gel('setfind').addEventListener('keydown', e => { if (e.key === 'Escape') { e.target.value = ''; show(); } });

  // адрес для OBS собирается из выбранных частей
  const OBS = { '': [520, 700], plate: [520, 400], target: [520, 300], pilot: [210, 230], compass: [360, 450] };
  function obs() {
    const p = gel('obspart').value, a = gel('obsalign'), q = new URLSearchParams();
    if (p) q.set('part', p);
    a.disabled = p === 'compass' || p === 'pilot';
    if (a.value && !a.disabled) q.set('align', a.value);
    gel('obsurl').value = location.origin + '/obs' + (String(q) ? '?' + q : '');
    gel('obshow').textContent = 'В OBS добавьте источник «Браузер» поверх захвата игры: ширина ' + OBS[p][0] + ', высота ' + OBS[p][1] + '. Фон прозрачный. Голос звучит из плашки на компьютере, в OBS он идёт через «Звук рабочего стола».';
  }
  obs();

  const MAP_KEYS = ['mapLayers', 'mapScope', 'mapView'];
  async function save() {
    const data = await (await fetch('/settings/export')).json();
    data.map = {};
    for (const k of MAP_KEYS) { const v = localStorage.getItem(k); if (v !== null) data.map[k] = v; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'razvedchik-nastroyki-' + data.saved.slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    note('Файл ' + a.download + ' сохранён в папку загрузок.');
  }
  // перед загрузкой видно, что именно поменяется
  let incoming = null;
  async function preview(file) {
    let data = null;
    try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch {}
    if (!data || data.app !== 'razvedchik' || !data.settings) return note('Это не файл настроек «Разведчика».');
    incoming = data;
    const diff = Object.keys(DEF).filter(k => typeof data.settings[k] === typeof values[k] && data.settings[k] !== values[k]);
    const marks = Array.isArray(data.marks) ? data.marks.length : 0;
    gel('sdiff').innerHTML = '<b>' + (diff.length ? 'Изменится настроек: ' + diff.length : 'Настройки в файле такие же, как сейчас') + '</b>' +
      diff.map(k => '<div>' + DEF[k][2] + ': <span class="dim">' + esc(text(k, values[k])) + '</span> → ' + esc(text(k, data.settings[k])) + '</div>').join('') +
      '<small>Отметок на карте в файле: ' + marks + '. Они добавятся к вашим. Прежние настройки можно будет вернуть.</small>' +
      '<div class="line"><button type="button" class="main" data-act="apply">Загрузить</button><button type="button" data-act="cancel">Отмена</button></div>';
  }
  async function load() {
    const data = incoming, res = await post('/settings/import', data);
    incoming = null; gel('sdiff').textContent = '';
    for (const k of MAP_KEYS) if (typeof data.map?.[k] === 'string') localStorage.setItem(k, data.map[k]);
    fill(res.values);
    note('Настройки загружены, отметок: ' + res.marks + '. Обновляю страницу...');
    setTimeout(() => location.reload(), 1500);
  }

  box.addEventListener('input', e => {
    const k = e.target.dataset.s;
    if (!k) return;
    const type = DEF[k][1];
    if (type === 'range') box.querySelector('[data-o="' + k + '"]').textContent = text(k, Number(e.target.value));
    if (type === 'range' || type === 'color') sample(k, type === 'color' ? e.target.value : Number(e.target.value));
  });
  box.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'sfile') { const file = t.files[0]; t.value = ''; if (file) await preview(file); return; }
    if (t.id === 'obspart' || t.id === 'obsalign') return obs();
    if (t.id === 'set-wake') { const w = gel('wake'); w.checked = t.checked; w.dispatchEvent(new Event('change')); note(t.checked ? 'Штурман слушает.' : 'Штурман больше не слушает постоянно.'); return; }
    if (t.id === 'gmodel') { try { gshow(await post('/gigachat/model', { model: t.value })); note('Модель выбрана.'); } catch { note(LOST); } return; }
    const k = t.dataset.s;
    if (!k) return;
    const type = DEF[k][1];
    if ((type === 'number' || type === 'money') && (t.value === '' || !t.checkValidity())) {
      note('Нужно число от ' + num(t.min) + ' до ' + num(t.max) + '.');
      t.value = type === 'money' ? values[k] / 1e6 : values[k];
      return;
    }
    change({ [k]: type === 'on' ? t.checked : type === 'color' ? t.value : type === 'money' ? Math.round(Number(t.value) * 1e6) : Number(t.value) });
  });
  const say = phrase => {
    window.reader.read([phrase]);
    note(!values.speaker || /недоступен/.test(facts?.voice || '') ? 'Читает голос браузера.' : 'Готовлю голос, пример сейчас прозвучит.');
  };
  box.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t) return;
    const d = t.dataset;
    if (d.sec) { open(d.sec); if (box.getBoundingClientRect().top < 0) scrollTo(0, 0); return; }
    if (d.go) return open(d.go, d.focus);
    if (d.sky) { gel('scene').dataset.sky = d.sky; for (const b of $$('button[data-sky]')) b.setAttribute('aria-pressed', String(b === t)); return; }
    if (d.play) return say(DEF[d.play][4]);
    if (d.back) return change({ [d.back]: defaults[d.back] }, 'Вернул исходное значение.');
    if (d.level) return change(d.level === 'mute' ? { voice: false } : { voice: true, ...Object.fromEntries(TALK.map(k => [k, LEVELS[d.level][1].includes(k)])) }, 'Набор «' + LEVELS[d.level][0] + '» включён.');
    if (d.engine) return change({ speaker: d.engine === 'windows' ? 0 : values.speaker || Number(localStorage.getItem('lastSpeaker')) || defaults.speaker }, d.engine === 'windows' ? 'Говорит голос Windows.' : 'Говорит нейроголос.');
    if (d.look !== undefined) return change({ avatarStyle: Number(d.look) }, 'Облик выбран.');
    const act = d.act;
    if (!act) return;
    if (['gsave', 'gcheck', 'gremove', 'gchange'].includes(act)) return gcall(act);
    try {
      if (act === 'undo' && undo) { fill(await post('/settings', undo)); note('Вернул как было.'); }
      if (act === 'part') { const keys = keysOf(d.partReset); await change(Object.fromEntries(keys.map(k => [k, defaults[k]])), 'Раздел «' + SECTIONS[d.partReset] + '» в исходном виде.'); }
      if (act === 'listen') say('Проверка голоса. Командир, я на связи.');
      if (act === 'voiceon') await change({ voice: true }, 'Голос включён.');
      if (act === 'helpvoice') tabs.querySelector('[data-tab="help"]').click();
      if (act === 'compass') { tabs.querySelector('[data-tab="map"]').click(); document.querySelector('#map [data-part="planet"]')?.click(); }
      if (act === 'hello') note((await fetch('/hello', { method: 'POST' })).ok ? 'Штурман готовит приветствие.' : 'Поздороваться получится, когда вы в игре и голос включён.');
      if (act === 'export') await save();
      if (act === 'import') gel('sfile').click();
      if (act === 'apply') await load();
      if (act === 'cancel') { incoming = null; gel('sdiff').textContent = ''; }
      if (act === 'obscopy') { const f = gel('obsurl'); f.select(); await navigator.clipboard.writeText(f.value).catch(() => document.execCommand('copy')); note('Адрес скопирован.'); }
      if (act === 'test') { await post('/settings/test'); note(!values.voice ? 'Голос выключен.' : facts?.plate ? 'Штурман сейчас скажет это в игре.' : 'Плашка не запущена: запустите её в подразделе «Плашки и OBS».'); }
      if (act === 'overlay') { fill(await post('/settings', { overlay: true })); await post('/settings/overlay'); note('Плашка запускается.'); setTimeout(info, 3500); }
      if (act === 'place') { fill(await post('/settings', { overlayReset: (values.overlayReset || 0) + 1 })); note('Плашки вернутся на свои места: основная слева, плашка цели справа.'); }
      if (act === 'update') { await fetch('/codex/update', { method: 'POST' }); note('Обновление запущено.'); setTimeout(info, 500); }
      if (act === 'mapreset') { for (const k of MAP_KEYS) localStorage.removeItem(k); note('Вид карты сброшен.'); location.hash = ''; setTimeout(() => location.reload(), 600); }
      if (act === 'reset') { const before = { ...values }; delete before.overlayReset; fill(await post('/settings', { reset: true })); note('Все настройки по умолчанию.', before); info(); }
      if (act === 'restore') { fill(await post('/settings/restore')); note('Прежние настройки вернулись.'); info(); }
    } catch { note('Не получилось. Проверьте, что чёрное окно программы открыто.'); }
  });
  // последний выбранный диктор помнится, пока говорит голос Windows
  gel('set-speaker').addEventListener('change', e => localStorage.setItem('lastSpeaker', e.target.value));
  box.querySelector('button[data-sky="space"]').setAttribute('aria-pressed', 'true');

  // живые образцы обликов, пока они на экране
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const looks = box.querySelector('.looks');
  let drawn = 0;
  (function animate(now) {
    if (looks.offsetParent && now - drawn > 33) {
      drawn = now;
      for (const b of $$('[data-look]')) {
        const chosen = b.getAttribute('aria-pressed') === 'true';
        const mode = chosen ? ['listening', 'thinking', 'speaking', 'speaking'][Math.floor(now / 3000) % 4] : 'idle';
        const canvas = b.firstChild;
        Avatar.paint(canvas.getContext('2d'), canvas.width, Number(b.dataset.look), mode, still.matches ? 0.18 : now / 3000);
      }
    }
    requestAnimationFrame(animate);
  })(0);

  let timer = null;
  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'settings';
    box.hidden = !mine;
    clearInterval(timer);
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'scanner']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    note('');
    show();
    info();
    // состояние плашки, голоса и справочников видно без перезагрузки
    timer = setInterval(info, 3000);
  });
})();
