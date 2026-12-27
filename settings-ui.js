// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Настройки». Всё сохраняется сразу после изменения.
(() => {
  const tabs = document.getElementById('tabs');
  tabs.insertAdjacentHTML('beforeend', '<button data-tab="settings">Настройки</button>');
  const box = document.createElement('div');
  box.id = 'settings';
  box.hidden = true;

  const check = (k, text) => '<label><input type="checkbox" data-s="' + k + '"> ' + text + '</label>';
  const range = (k, text, min, max, step, unit) => '<label class="srow"><span>' + text + '</span><input type="range" data-s="' + k + '" min="' + min + '" max="' + max + '" step="' + step + '"><output data-o="' + k + '" data-unit="' + unit + '"></output></label>';
  const number = (k, text, min, max, step, scale, unit) => '<label>' + text + ' <input type="number" data-s="' + k + '" data-scale="' + scale + '" min="' + min + '" max="' + max + '" step="' + step + '"> ' + unit + '</label>';
  const color = (k, text) => '<label class="srow"><span>' + text + '</span><input type="color" data-s="' + k + '"></label>';
  const card = (title, html) => '<section class="card"><h2>' + title + '</h2>' + html + '</section>';

  box.innerHTML = `<style>
    #settings .srow{display:grid;grid-template-columns:150px 1fr 64px;gap:8px;align-items:center}
    #settings input[type=range]{width:100%;accent-color:var(--accent)}
    #settings input[type=color]{width:64px;height:30px;padding:2px;background:var(--bg);border:1px solid var(--line);border-radius:6px;cursor:pointer}
    #settings output{text-align:right;font-variant-numeric:tabular-nums}
    #settings .sbtn{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    #sstate{min-height:20px;margin-top:8px}
    #settings .looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-top:8px}
    #settings .look{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;background:radial-gradient(circle at 50% 35%,#1b2740,#070b14 75%);border:1px solid var(--line);border-radius:12px;color:#e8eef8;cursor:pointer;text-align:center}
    #settings .look canvas{width:120px;height:120px;pointer-events:none}
    #settings .look b,#settings .look small{pointer-events:none;text-align:center}
    #settings .look[aria-pressed="true"]{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent),0 0 18px rgba(255,154,46,.35)}
    #gkey{flex:1;min-width:200px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit}
    #settings select[data-s]{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit}
    #obsurl{flex:1 1 100%;min-width:0;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit}
    #gmodel{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit;max-width:100%}
  </style>` +
    card('Голос', check('voice', 'Голосовые подсказки') + '<label class="srow"><span>Голос</span><select data-s="speaker"><option value="5">Ксения, вариант 2</option><option value="4">Ксения</option><option value="3">Бая</option><option value="1">Айдар (мужской)</option><option value="2">Евгений (мужской)</option><option value="0">Голос Windows</option></select></label><div id="vstate" class="dim"></div><div class="dim">Пока включены характеры, нейроголос зависит от облика штурмана. «Голос Windows» действует всегда.</div>' + range('volume', 'Громкость', 0, 100, 5, '%') + range('rate', 'Скорость речи', 0.5, 1.5, 0.1, '') +
      '<div class="dim" style="margin-top:8px">Что озвучивать:</div>' + check('sayPlace', 'Интересное место при входе в систему (говорится первым)') + check('sayHello', 'Приветствие при входе в игру') + '<div class="sbtn"><button data-act="hello">Поздороваться сейчас</button></div>' + check('sayNews', 'Новости GalNet, когда долго тихо') + number('newsAfter', 'Начинать после тишины', 1, 30, 1, 1, 'мин') +
      '<div class="dim">Штурман пересказывает свежие новости и комментирует их в своём характере, каждую один раз. Нужен ключ GigaChat.</div>' + check('sayBio', 'Сбор образцов: замеры, дистанция, готовый образец') + check('sayScan', 'Сканирование: что стоит посетить и где жизнь') +
      check('sayFuel', 'Топливо и заправка') + check('sayHull', 'Повреждения корпуса') +
      check('sayDanger', 'Опасность: перегрев, атака, перехват, щит') + check('saySignals', 'Редкие сигналы в системе') + check('sayCodex', 'Кодекс: что нового можно найти и где ваши цели') +
      '<div class="sbtn"><button data-act="test">Проверить голос</button></div><div class="dim">Голос звучит, только пока работает плашка.</div>') +
    card('Плашка поверх игры', check('overlay', 'Показывать плашку') + range('overlaySize', 'Размер текста', 12, 30, 1, ' пт') + range('overlayOpacity', 'Плотность фона', 0, 100, 5, '%') +
      '<div class="sbtn"><button data-act="overlay">Запустить плашку</button><button data-act="place">Вернуть на место</button></div><div class="dim">Переместить плашку мышью можно через значок «Разведчика» рядом с часами.</div>') +
    card('Плашка цели', check('targetPlate', 'Показывать сведения о захваченной цели') + check('sayTarget', 'Озвучивать интересное о цели') +
      color('targetColor', 'Цвет букв') + color('targetPoiColor', 'Интересное место') + color('targetBg', 'Цвет фона') + range('targetOpacity', 'Плотность фона', 0, 100, 5, '%') +
      '<div class="dim">Плашка стоит в правой части экрана. Плотность 0 % — фон полностью прозрачный. Цвета и плотность действуют и в OBS.</div>' +
      '<div class="dim">Корабль в прицеле или выбранная система, планета, станция. Интересное ищет ИИ-штурман в вики и EDSM, нужен ключ GigaChat. Одно и то же озвучивается при первом наведении, следующие три раза нет. Имена пилотов в ИИ не отправляются.</div>') +
    card('Трансляция в OBS', '<div class="dim">Добавьте в OBS источник «Браузер» поверх захвата игры: ширина 520, высота 700, адрес ниже. Фон прозрачный. Текст и плотность фона берутся из настроек плашки.</div>' +
      '<div class="sbtn"><input type="text" id="obsurl" readonly aria-label="Адрес страницы для OBS" value="' + location.origin + '/obs"><button data-act="obscopy">Скопировать адрес</button></div>' +
      '<div class="dim">Голос звучит из плашки: не закрывайте её, в OBS он идёт через «Звук рабочего стола».</div>') +
    card('Советы по планетам', number('minPlanet', 'Советовать картографию от', 0, 1000, 0.1, 1e6, 'млн кр') + number('minBio', 'Советовать биологию от', 0, 1000, 1, 1e6, 'млн кр') +
      '<p class="dim">Суммы — оценка по формулам сообщества, прогноз биологии — вероятные виды, а не гарантия.</p>') +
    card('Сканер и штурман', range('scanRadius', 'Радиус сканера', 0, 200, 5, ' св. лет') + check('sayRadar', 'Рассказывать о находках после прыжка') +
      number('scanEvery', 'Рассказывать не чаще, чем раз в', 0, 60, 1, 1, 'мин') + check('diaryAI', 'Дневник: комментарий штурмана и пересказ новостей добавлять самому (через GigaChat)') + check('jokes', 'Штурман может шутить') + number('jokeEvery', 'Отдельная шутка не чаще, чем раз в', 1, 30, 1, 1, 'мин') + check('avatar', 'Показывать штурмана на экране, когда он слушает или говорит') +
      '<div class="dim">0 св. лет выключает сканер. Фигура поверх игры появляется, пока работает плашка.</div>') +
    card('Облик штурмана', '<div class="dim">У каждого облика свой характер и голос. Выбранный штурман представится и покажет, как он слушает, думает и говорит.</div>' + check('persona', 'Свой характер и голос у каждого облика') + '<div class="looks">' +
      Avatar.STYLES.map((s, i) => '<button type="button" class="look" data-look="' + i + '" aria-pressed="false"><canvas width="240" height="240"></canvas><b>' + s.name + '</b><small class="dim" style="display:block">' + s.trait + '</small></button>').join('') + '</div>') +
    card('ИИ-штурман (GigaChat)', '<div id="gstate" role="status">Загружаю...</div>' +
      '<div class="sbtn"><input type="password" id="gkey" maxlength="600" placeholder="Ключ авторизации (Authorization Key)" aria-label="Ключ GigaChat" autocomplete="off"><button data-act="gsave">Сохранить ключ</button></div>' +
      '<div class="sbtn"><button data-act="gcheck">Проверить связь</button><button data-act="gremove">Удалить ключ</button></div>' +
      '<label>Модель <select id="gmodel"><option value="GigaChat-2">Lite — самый большой лимит</option><option value="GigaChat-2-Pro">Pro — умнее</option><option value="GigaChat-2-Max">Max — самый умный, лимит меньше</option></select></label>' +
      '<div class="dim">Ключ берётся на developers.sber.ru в проекте GigaChat API: «Настройки API» → «Получить ключ». Он хранится только на этом компьютере, в папке navigator. У каждого пользователя должен быть свой ключ.</div>') +
    card('Топливо', range('autoFuel', 'Искать заправку, когда топлива меньше', 0, 80, 5, '%') + number('farJumps', 'Предупреждать, если до заправки больше', 1, 50, 1, 1, 'прыжков') +
      '<div class="dim">0 % отключает автоматический поиск.</div>') +
    card('Карта', check('tips', 'Подсказки при наведении') + range('tipDelay', 'Задержка подсказки', 0, 1000, 20, ' мс') +
      '<div class="sbtn"><button data-act="mapreset">Сбросить вид и слои карты</button></div>') +
    card('Перенос на другой компьютер', '<div class="sbtn"><button data-act="export">Сохранить в файл</button><button data-act="import">Загрузить из файла</button></div>' +
      '<input type="file" id="sfile" accept=".json,application/json" hidden><div class="dim">В файле настройки, отметки на карте и выбранные слои карты. Журналы игры и базы в него не входят.</div>') +
    card('Данные', '<div id="sinfo" class="dim">Загружаю...</div><div class="sbtn"><button data-act="update">Обновить базу кодекса и интересных мест</button></div>') +
    '<div class="sbtn"><button data-act="reset">Вернуть настройки по умолчанию</button></div><div id="sstate" class="dim" role="status"></div>';
  document.getElementById('codex').after(box);

  const $$ = s => box.querySelectorAll(s);
  const note = text => { document.getElementById('sstate').textContent = text; };
  function show(k, v) {
    const o = box.querySelector('[data-o="' + k + '"]');
    if (o) o.textContent = (k === 'rate' ? '×' + Number(v).toLocaleString('ru-RU') : v) + o.dataset.unit;
  }
  function fill(values) {
    window.prefs = values;
    for (const b of $$('[data-look]')) b.setAttribute('aria-pressed', String(Number(b.dataset.look) === values.avatarStyle));
    for (const input of $$('[data-s]')) {
      const k = input.dataset.s;
      if (input.type === 'checkbox') input.checked = values[k];
      else if (input.type === 'color') input.value = values[k];
      else input.value = values[k] / (Number(input.dataset.scale) || 1);
      show(k, values[k]);
    }
  }
  async function post(url, data) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) });
    if (!res.ok) throw new Error(res.status);
    return res.json();
  }
  const gel = id => document.getElementById(id);
  function gshow(i) {
    gel('gstate').textContent = (i.hasKey ? 'Ключ сохранён.' : 'Ключ не задан.') + (i.status ? ' ' + i.status : '');
    if (document.activeElement !== gel('gmodel')) gel('gmodel').value = i.model;
  }
  let gbusy = false, gfail = false;   // сообщение об ошибке ввода держится до следующего действия
  async function gcall(act) {
    const key = gel('gkey').value.trim();
    if (act === 'gsave' && !key) { gel('gstate').textContent = 'Сначала вставьте ключ в поле.'; return; }
    if (act === 'gremove' && !confirm('Удалить ключ GigaChat с этого компьютера?')) return;
    if (act !== 'gremove') gel('gstate').textContent = 'Проверяю связь...';
    gbusy = true; gfail = false;
    try {
      gshow(await post('/gigachat/' + { gsave: 'key', gcheck: 'check', gremove: 'remove' }[act], act === 'gsave' ? { key } : {}));
      if (act === 'gsave') gel('gkey').value = '';
    } catch (err) { gfail = true; gel('gstate').textContent = act === 'gsave' && err.message === '400' ? 'Это не похоже на ключ авторизации. Скопируйте поле Authorization Key целиком.' : 'Не получилось: программа не отвечает.'; }
    gbusy = false;
  }
  async function info() {
    if (!gbusy && !gfail) fetch('/gigachat').then(r => r.json()).then(i => { if (!gbusy && !gfail) gshow(i); }).catch(() => {});
    try {
      const i = await (await fetch('/settings')).json();
      fill(i.values);
      document.getElementById('vstate').textContent = i.voice;
      const codex = await (await fetch('/codex/version')).json();
      document.getElementById('sinfo').innerHTML = 'Журналы игры: ' + esc(i.dir) + '<br>Файлов журнала: ' + (i.journals || 'не найдено') +
        '<br>База кодекса: ' + esc(i.codex || 'ещё не скачана') + (codex.status ? ' · ' + esc(codex.status) : '') +
        '<br>Каталог мест Древних и Таргоидов: ' + (i.sites ? new Date(i.sites).toLocaleDateString('ru-RU') : 'ещё загружается');
    } catch { note('Программа не отвечает.'); }
  }
  box.addEventListener('input', e => { if (e.target.type === 'range') show(e.target.dataset.s, e.target.value); });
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
  async function load(file) {
    let data = null;
    try { data = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch {}
    if (!data || data.app !== 'razvedchik' || !data.settings) return note('Это не файл настроек «Разведчика».');
    if (!confirm('Заменить текущие настройки настройками из файла? Отметки на карте будут добавлены к имеющимся.')) return;
    const res = await post('/settings/import', data);
    for (const k of MAP_KEYS) if (typeof data.map?.[k] === 'string') localStorage.setItem(k, data.map[k]);
    fill(res.values);
    note('Настройки загружены, отметок: ' + res.marks + '. Перезагружаю страницу...');
    setTimeout(() => location.reload(), 1500);
  }
  box.addEventListener('change', async e => {
    if (e.target.id === 'sfile') {
      const file = e.target.files[0];
      e.target.value = '';
      if (file) try { await load(file); } catch { note('Не удалось загрузить файл.'); }
      return;
    }
    if (e.target.id === 'gmodel') { try { gshow(await post('/gigachat/model', { model: e.target.value })); } catch { note('Не удалось сохранить.'); } return; }
    const k = e.target.dataset.s;
    if (!k) return;
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'color' ? e.target.value : Number(e.target.value) * (Number(e.target.dataset.scale) || 1);
    try { fill(await post('/settings', { [k]: value })); note('Сохранено.'); } catch { note('Не удалось сохранить: программа не отвечает.'); }
  });
  box.addEventListener('click', async e => {
    if (e.target.dataset.look !== undefined) {
      try { fill(await post('/settings', { avatarStyle: Number(e.target.dataset.look) })); note('Облик выбран.'); } catch { note('Не удалось сохранить: программа не отвечает.'); }
      return;
    }
    const act = e.target.dataset.act;
    if (!act) return;
    if (['gsave', 'gcheck', 'gremove'].includes(act)) return gcall(act);
    try {
      if (act === 'hello') note((await fetch('/hello', { method: 'POST' })).ok ? 'Штурман готовит приветствие.' : 'Поздороваться получится, когда вы в игре и голос включён.');
      if (act === 'export') await save();
      if (act === 'import') document.getElementById('sfile').click();
      if (act === 'obscopy') { const f = document.getElementById('obsurl'); f.select(); await navigator.clipboard.writeText(f.value).catch(() => document.execCommand('copy')); note('Адрес скопирован.'); }
      if (act === 'test') { await post('/settings/test'); note(window.prefs && !window.prefs.voice ? 'Голос выключен.' : 'Проверочная фраза отправлена в плашку.'); }
      if (act === 'overlay') { fill(await post('/settings', { overlay: true })); await post('/settings/overlay'); note('Плашка запущена.'); }
      if (act === 'place') { fill(await post('/settings', { overlayReset: (window.prefs.overlayReset || 0) + 1 })); note('Плашки вернутся на свои места: основная слева, плашка цели справа.'); }
      if (act === 'update') { await fetch('/codex/update', { method: 'POST' }); note('Обновление запущено.'); setTimeout(info, 500); }
      if (act === 'mapreset') { for (const k of ['mapLayers', 'mapScope', 'mapView']) localStorage.removeItem(k); note('Вид карты сброшен.'); location.hash = ''; setTimeout(() => location.reload(), 600); }
      if (act === 'reset' && confirm('Вернуть все настройки по умолчанию?')) { fill(await post('/settings', { reset: true })); note('Настройки по умолчанию восстановлены.'); }
    } catch { note('Не получилось: программа не отвечает.'); }
  });
  // живые образцы обликов, пока открыты настройки
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let drawn = 0;
  (function animate(now) {
    if (!box.hidden && now - drawn > 33) {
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
    info();
    // ход обновления базы виден без перезагрузки
    timer = setInterval(() => { if (!box.contains(document.activeElement)) info(); }, 3000);
  });
})();
