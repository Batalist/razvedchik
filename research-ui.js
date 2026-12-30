// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Подраздел «Исследования» вкладки «Дневник»: свои темы, разговор с ИИ, досье, задачи и отчёт.
(() => {
  const diary = document.getElementById('diary'), tabs = document.getElementById('tabs');
  const parts = diary.querySelector('[data-part]').parentElement;
  parts.insertAdjacentHTML('beforeend', '<button data-part="research">Исследования</button>');
  const box = document.createElement('div');
  box.id = 'research'; box.hidden = true;
  diary.append(box);

  // значки — собственные рисунки в одной толщине линии
  const svg = d => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const KINDS = {
    travel: { name: 'Путешествие', color: '#5fb4ff', icon: 'M6 19a2 2 0 1 0 0-.1M18 5a2 2 0 1 0 0-.1M8 19h8a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h8',
      hint: 'Куда летим и что хотим увидеть', ask: ['Посчитай путь и прыжки до цели', 'Что интересного посмотреть по дороге и на месте?', 'Что проверить на корабле перед вылетом?'] },
    mystery: { name: 'Тайна', color: '#c39bff', icon: 'M12 5c5 0 8.5 4.5 9.5 7-1 2.500-4.500 7-9.500 7S3.500 14.500 2.500 12C3.500 9.500 7 5 12 5M12 9a3 3 0 1 0 .1 0',
      hint: 'Какую загадку разгадываем и какие зацепки уже есть', ask: ['Что уже известно об этой тайне?', 'Какие зацепки есть в GalNet?', 'Предложи гипотезы и как проверить их в игре'] },
    question: { name: 'Вопрос', color: '#5fd38d', icon: 'M10.500 4a6.500 6.500 0 1 0 .1 0M15.500 15.500L20 20',
      hint: 'Что именно нужно выяснить', ask: ['Собери всё, что известно по теме', 'Что об этом меняли в последних обновлениях?', 'Какие следующие шаги?'] }
  };

  const style = document.createElement('style');
  style.textContent = `
    #research .seg{display:flex;flex-wrap:wrap;gap:4px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:4px;margin-top:10px}
    #research .seg button{flex:1 0 auto;border:0;background:transparent;color:var(--dim);border-radius:8px;padding:6px 4px;display:flex;justify-content:center;align-items:center;gap:6px;white-space:nowrap;font-size:13px}
    #research .seg button.on{background:color-mix(in srgb,var(--tone,var(--accent)) 18%,var(--card));color:var(--text);font-weight:600}
    #research .hero{background:radial-gradient(130% 120% at 100% 0,#1f3348 0,var(--card) 62%)}
    #research input.in,#research textarea.in{width:100%;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font:inherit;margin-top:8px}
    #research textarea.in{resize:vertical}
    #research .main{background:var(--accent);border-color:var(--accent);color:#1a0f02;font-weight:600}
    #research .main:disabled{opacity:.5;cursor:default}
    #research .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    #research .topic{display:grid;grid-template-columns:40px 1fr;gap:10px;width:100%;text-align:left;margin-top:8px;padding:10px;background:var(--card);border-radius:12px;align-items:center}
    #research .topic:hover{border-color:var(--tone)}
    #research .badge{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:var(--tone);background:color-mix(in srgb,var(--tone) 16%,var(--bg));flex:none}
    #research .badge svg{width:22px;height:22px}
    #research .topic b,#research .title{display:block;overflow-wrap:anywhere}
    #research .head{display:flex;gap:10px;align-items:flex-start;cursor:default;justify-content:flex-start}
    #research .head>div{min-width:0;flex:1}
    #research .title{font-size:16px;font-weight:600;line-height:1.3}
    #research .msg{margin-top:10px;border-radius:12px;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere}
    #research .msg.user{margin-left:28px;background:color-mix(in srgb,var(--accent) 14%,var(--card));border:1px solid color-mix(in srgb,var(--accent) 40%,var(--line))}
    #research .msg.ai{background:var(--card);border:1px solid var(--line)}
    #research .refs{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;white-space:normal}
    #research .refs a,#research .refs button{font-size:12px;line-height:1.35;border:1px solid var(--line);border-radius:12px;padding:2px 9px;text-decoration:none;background:var(--bg);color:var(--accent);max-width:100%}
    #research .refs button{color:var(--text)}
    #research .refs a:hover{border-color:var(--accent)}
    #research .mini{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:8px;white-space:normal}
    #research .mini button,#research .link{background:none;border:0;padding:2px 0;color:var(--dim);font-size:12px}
    #research .mini button:hover,#research .link:hover{color:var(--accent)}
    #research .quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    #research .quick button{font-size:12px;border-radius:14px;background:var(--card);text-align:left}
    #research .composer{position:sticky;bottom:0;background:var(--bg);padding:8px 0;display:flex;gap:6px;align-items:flex-end;z-index:5}
    #research .composer textarea{flex:1;min-width:0;margin:0;max-height:160px}
    #research .composer button{height:42px}
    #research .think{display:flex;align-items:center;gap:8px;color:var(--dim)}
    #research .think i{width:7px;height:7px;border-radius:50%;background:var(--accent);animation:rsPulse 1.2s ease-in-out infinite}
    #research .think i:nth-child(2){animation-delay:.2s}
    #research .think i:nth-child(3){animation-delay:.4s}
    #research .task{display:flex;gap:8px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--line)}
    #research .task input{margin:3px 0 0;accent-color:var(--accent)}
    #research .task span{flex:1;min-width:0;overflow-wrap:anywhere}
    #research .task.done span{color:var(--dim);text-decoration:line-through}
    #research [role=status]:empty{display:none}
    #research .composer{flex-direction:column;align-items:stretch}
    #research .composer .row{display:flex;gap:6px;align-items:flex-end}
    #research .composer .mini{margin-top:0;align-items:center}
    #research .preview{display:flex;gap:8px;align-items:center;font-size:12px;color:var(--dim)}
    #research .preview img{height:54px;max-width:120px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}
    #research .msg img{display:block;max-width:100%;border-radius:8px;margin-top:8px}
    #research .msg details{margin-top:6px;font-size:12px;color:var(--dim)}
    #research.drop{outline:2px dashed var(--accent);outline-offset:4px;border-radius:12px}
    #research [data-views] button{padding:6px 2px;gap:3px}
    #research .pill{display:inline-block;margin-top:4px;margin-right:4px;border-radius:10px;padding:1px 8px;font-size:12px;font-weight:600;color:#1a0f02;background:var(--accent)}
    #research .pill.new{animation:rsGlow 1.8s ease-in-out infinite}
    #research .row-line{padding:10px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}
    #research .row-line a{color:var(--accent);text-decoration:none;font-weight:600}
    #research .clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;color:var(--dim);margin-top:4px}
    #research .banner{display:flex;gap:8px;align-items:center;justify-content:space-between;border-color:var(--accent)}
    #research .switch{display:flex;gap:6px;align-items:center;font-size:13px;margin-top:8px}
    #research .switch input{accent-color:var(--accent);margin:0}
    button.news::before{content:'';display:inline-block;flex:none;width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--accent);margin-right:5px;vertical-align:middle}
    @keyframes rsGlow{0%,100%{opacity:.75}50%{opacity:1}}
    @keyframes rsPulse{0%,100%{opacity:.25}50%{opacity:1}}
    @media (prefers-reduced-motion:reduce){#research .think i,#research .pill.new{animation:none}}
  `;
  document.head.append(style);

  const gameDate = v => { const d = new Date(v); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года'; };
  const q = s => box.querySelector(s);
  let current = localStorage.getItem('researchOpen') || '', view = 'talk', data = null, painted = '', editing = '', timer = 0, kind = 'mystery';
  // приложенный снимок и пометки «новое», которые видно, пока открыта вкладка
  let shot = null, marked = new Set();

  const post = async (body, url = '/research') => {
    try { return await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); }
    catch { return { error: 'Нет связи с программой.' }; }
  };
  const get = async url => { try { return await (await fetch(url)).json(); } catch { return { error: 'Нет связи с программой.' }; } };
  const note = text => { const n = q('[role=status]'); if (n) n.textContent = text || ''; };
  const kindPicker = chosen => '<div class="seg" role="group" aria-label="Вид исследования">' + Object.entries(KINDS).map(([k, v]) =>
    '<button data-kind="' + k + '" style="--tone:' + v.color + '" class="' + (k === chosen ? 'on' : '') + '">' + svg(v.icon) + v.name + '</button>').join('') + '</div>';
  const badge = k => '<span class="badge" style="--tone:' + KINDS[k].color + '">' + svg(KINDS[k].icon) + '</span>';
  const status = '<div role="status" class="dim" style="font-size:13px;margin-top:6px"></div>';
  const noKey = '<section class="card warn">Для ответов ИИ нужен ключ GigaChat. <button onclick="openSettings(\'pilot\',\'gkey\')">Вставить ключ</button></section>';

  // ---------- список исследований ----------
  async function openList() {
    current = ''; data = null; editing = ''; localStorage.removeItem('researchOpen'); clearTimeout(timer);
    shot = null;
    const d = await get('/research');
    if (current) return;
    if (d.items) dots(d.items);
    if (d.error) { box.innerHTML = '<section class="card warn">' + esc(d.error) + '</section>'; return; }
    const form = '<input class="in" data-new-title maxlength="120" placeholder="Название: например, «Тайна Ракслы»" aria-label="Название исследования">' +
      '<textarea class="in" data-new-goal rows="2" maxlength="600" aria-label="Что выяснить" placeholder="' + esc(KINDS[kind].hint) + ' (по желанию)"></textarea>' +
      kindPicker(kind) + '<div class="acts"><button class="main" data-create>Начать исследование</button></div>';
    box.innerHTML = (d.hasKey ? '' : noKey) +
      (d.items.length
        ? '<details class="card hero"><summary style="cursor:pointer;font-weight:600;color:var(--accent)">Новое исследование</summary>' + form + '</details>'
        : '<section class="card hero"><h2>Новое исследование</h2><div class="dim">Дайте теме название и задавайте ИИ задачи. Он ищет сведения в вики, новостях игры и EDSM и помнит весь разговор.</div>' + form + '</section>') +
      status + d.items.map(x => '<button class="topic" data-open="' + esc(x.id) + '" style="--tone:' + KINDS[x.kind].color + '">' + badge(x.kind) + '<span><b>' + esc(x.title) + '</b>' +
        '<span class="dim" style="font-size:12px">' + KINDS[x.kind].name + ' · вопросов ' + x.questions + ' · в досье ' + x.notes + (x.tasks ? ' · задачи ' + x.done + '/' + x.tasks : '') +
        '<br>' + (x.busy ? 'ИИ готовит ответ…' : esc(gameDate(x.updated))) + '</span>' + (x.clue || x.arrived.length ? '<span style="display:block">' + (x.clue ? '<span class="pill new">появилась зацепка</span>' : '') +
        (x.arrived.length ? '<span class="pill">вы прибыли: ' + esc(x.arrived.join(', ')) + '</span>' : '') + '</span>' : '') + '</span></button>').join('');
  }

  // ---------- одно исследование ----------
  async function openItem(id) {
    current = id; shot = null; marked = new Set(); view = 'talk'; painted = ''; editing = ''; localStorage.setItem('researchOpen', id);
    data = null; box.innerHTML = '';
    await refresh();
  }

  async function refresh() {
    clearTimeout(timer);
    const id = current;
    if (!id) return;
    const d = await get('/research?id=' + encodeURIComponent(id));
    if (id !== current) return;
    if (!d.item) { if (d.error === 'Нет связи с программой.') { note(d.error); timer = setTimeout(refresh, 3000); } else openList(); return; }
    const first = !data, waited = data && data.busy;
    data = d;
    if (first) frame(); else paint();
    if (waited && !d.busy && view === 'talk' && !box.hidden) showLast();
    if (d.busy) timer = setTimeout(refresh, 800);
  }

  function frame() {
    box.innerHTML = '<div class="acts"><button class="link" data-back>← Все исследования</button></div><div data-header></div><div class="seg" data-views></div>' +
      (data.hasKey ? '' : noKey) + status + '<div data-pane></div>';
    painted = '';
    header(); paint();
  }

  function header() {
    const x = data.item, k = KINDS[x.kind];
    q('[data-header]').innerHTML = editing === 'header'
      ? '<section class="card"><input class="in" data-title maxlength="120" aria-label="Название" value="' + esc(x.title) + '"><textarea class="in" data-goal rows="3" maxlength="600" aria-label="Что выяснить">' + esc(x.goal) + '</textarea>' +
        kindPicker(kind) + '<div class="acts"><button class="main" data-act="update">Сохранить</button><button data-act="cancel">Отмена</button><button data-act="delete">Удалить исследование</button></div></section>'
      : '<section class="card hero head">' + badge(x.kind) + '<div><span class="title">' + esc(x.title) + '</span><div class="dim" style="font-size:13px;overflow-wrap:anywhere">' + esc(x.goal || k.name) + '</div></div>' +
        '<button class="link" data-act="edit-header">Изменить</button></section>';
  }

  const links = sources => sources.map(s => /^https:\/\//.test(s.url) ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a>' : '').join('');

  function talk() {
    const x = data.item;
    const messages = x.messages.map(m => m.role === 'user'
      ? '<div class="msg user" data-id="' + m.id + '">' + esc(m.text) + (m.thumb ? '<img src="' + esc(m.thumb) + '" alt="Снимок из игры">' : '') +
        (m.seen ? '<details><summary style="cursor:pointer">Что ИИ увидел на снимке</summary>' + esc(m.seen) + '</details>' : '') + '</div>'
      : '<div class="msg ai" data-id="' + m.id + '">' + esc(m.text) +
        (m.sources.length ? '<div class="refs">' + links(m.sources) + '</div>' : '<div class="dim" style="font-size:12px;margin-top:8px">Без источников: проверьте, это может быть неточно.</div>') +
        (m.systems.length ? '<div class="refs">' + m.systems.map(s => '<button data-system="' + esc(s.name) + '" title="Скопировать название для карты галактики">' + esc(s.name) +
          (s.distance != null ? ' · ' + Number(s.distance).toLocaleString('ru-RU') + ' св. лет' : '') + (s.jumps ? ' · прыжков ≈' + s.jumps : '') + ' · копировать</button>').join('') + '</div>' : '') +
        '<div class="mini"><button data-act="pin">В досье</button><button data-act="read">Озвучить</button><button data-act="msg-delete">Удалить с вопросом</button></div></div>').join('');
    const last = x.messages[x.messages.length - 1];
    const clue = x.hits.some(h => h.fresh), here = x.places.filter(p => p.fresh).map(p => p.name);
    const banner = clue || here.length ? '<section class="card banner"><span>' + (clue ? 'Появилась зацепка в GalNet. ' : '') + (here.length ? 'Вы прибыли в ' + esc(here.join(', ')) + '.' : '') + '</span><button data-view="clues">Посмотреть</button></section>' : '';
    return banner + (messages || '<section class="card dim">Задайте первый вопрос или выберите подсказку ниже. Ответы и вопросы останутся в этом исследовании.</section>') +
      (data.busy ? '<div class="msg ai think" role="status"><i></i><i></i><i></i><span>' + esc(data.busy) + '…</span></div>'
        : last && last.role === 'user' ? '<section class="card warn">' + esc(data.failed || 'Ответ не получен.') + '<div class="acts"><button data-act="retry">Повторить</button><button data-act="msg-delete" data-target="' + last.id + '">Удалить вопрос</button></div></section>'
        : '<div class="quick">' + KINDS[x.kind].ask.map(t => '<button data-quick>' + esc(t) + '</button>').join('') + '</div>');
  }

  function dossier() {
    const x = data.item;
    return '<section class="card"><h2>Досье</h2><div class="dim" style="font-size:13px">Проверенные факты и зацепки. ИИ учитывает их в каждом ответе.</div>' +
      '<textarea class="in" data-note-new rows="2" maxlength="2000" aria-label="Новая запись в досье" placeholder="Что вы увидели или узнали в игре"></textarea><div class="acts"><button data-act="note">Добавить в досье</button></div></section>' +
      x.notes.slice().reverse().map(n => '<section class="card" data-id="' + n.id + '">' + (editing === n.id
        ? '<textarea class="in" data-note-text rows="7" maxlength="2000" aria-label="Запись">' + esc(n.text) + '</textarea><div class="acts"><button data-act="note-store">Сохранить</button><button data-act="cancel">Отмена</button></div>'
        : '<div style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(n.text) + '</div>' + (n.sources.length ? '<div class="refs">' + links(n.sources) + '</div>' : '') +
          '<div class="mini"><span class="dim" style="font-size:12px">' + esc(gameDate(n.t)) + '</span><button data-act="note-open">Изменить</button><button data-act="note-delete">Удалить</button></div>') + '</section>').join('');
  }

  function tasks() {
    const x = data.item, done = x.tasks.filter(t => t.done).length;
    return '<section class="card"><h2>Задачи' + (x.tasks.length ? ' · ' + done + ' из ' + x.tasks.length : '') + '</h2>' +
      (x.tasks.length ? '<div style="height:6px;border-radius:3px;background:var(--bg);overflow:hidden;margin-bottom:6px"><div style="height:100%;background:var(--bio);width:' + Math.round(done / x.tasks.length * 100) + '%"></div></div>' : '') +
      x.tasks.map(t => '<div class="task' + (t.done ? ' done' : '') + '" data-id="' + t.id + '"><input type="checkbox" data-act="task-toggle" aria-label="Сделано"' + (t.done ? ' checked' : '') + '><span>' + esc(t.text) + '</span>' +
        '<button class="link" data-act="delegate">Поручить ИИ</button><button class="link" data-act="task-delete" aria-label="Удалить задачу">✕</button></div>').join('') +
      '<input class="in" data-task-new maxlength="300" aria-label="Новая задача" placeholder="Новая задача"><div class="acts"><button data-act="task">Добавить задачу</button></div></section>';
  }

  function summary() {
    return '<section class="card"><h2>Отчёт</h2><div class="dim" style="font-size:13px">ИИ соберёт досье и ответы в отчёт. Проверьте и поправьте его: в дневник он попадёт только по вашей кнопке.</div>' +
      '<textarea class="in" data-report rows="14" maxlength="5500" aria-label="Текст отчёта">' + esc(data.item.report || '') + '</textarea>' +
      '<div class="acts"><button class="main" data-act="report">' + (data.item.report ? 'Составить заново' : 'Составить отчёт') + '</button><button data-act="report-save">Сохранить правки</button>' +
      '<button data-act="to-diary">Записать в дневник</button><button data-act="download">Скачать файл</button></div></section>';
  }

  function clues() {
    const x = data.item, w = x.watch;
    const watch = '<section class="card"><h2>Новости GalNet</h2><div class="dim" style="font-size:13px">Программа проверяет новые статьи каждые полчаса, пока она запущена. Слова — по-английски, через запятую.</div>' +
      '<input class="in" data-terms maxlength="170" aria-label="Слова для поиска в GalNet" placeholder="Например: Raxxla, Dark Wheel" value="' + esc(w.terms.join(', ')) + '">' +
      '<label class="switch"><input type="checkbox" data-act="watch-toggle"' + (w.on ? ' checked' : '') + '>Следить за новыми статьями</label>' +
      '<div class="acts"><button class="main" data-act="watch">Проверить сейчас</button>' + (w.terms.length ? '' : '<button data-act="suggest">Подобрать слова</button>') + '</div>' +
      (w.checked ? '<div class="dim" style="font-size:12px;margin-top:6px">Проверено ' + esc(new Date(w.checked).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })) + '</div>' : '') +
      (x.hits.length ? x.hits.map(h => '<div class="row-line" data-id="' + esc(h.id) + '">' + (h.fresh || marked.has(h.id) ? '<span class="pill">новая</span>' : '') +
        (/^https:\/\//.test(h.url) ? '<a href="' + esc(h.url) + '" target="_blank" rel="noopener noreferrer">' + esc(h.title) + '</a>' : esc(h.title)) +
        ' <span class="dim" style="font-size:12px">' + esc(h.date) + '</span><div class="clamp">' + esc(h.text) + '</div>' +
        '<div class="mini"><button data-act="hit-ask">Разобрать с ИИ</button><button data-act="hit-pin">В досье</button></div></div>').join('')
        : '<div class="dim" style="font-size:13px;margin-top:8px">' + (w.checked ? 'Статей по этим словам пока не найдено.' : 'Проверки ещё не было.') + '</div>') + '</section>';
    const places = '<section class="card"><h2>Системы</h2><div class="dim" style="font-size:13px">Сюда попадают системы из ответов ИИ. Когда вы в них прилетите, появится отметка.</div>' +
      x.places.slice().reverse().map(p => '<div class="row-line">' + (p.fresh || marked.has(p.name) ? '<span class="pill">прибыли</span>' : '') + '<b>' + esc(p.name) + '</b>' +
        '<div class="dim" style="font-size:12px">' + (p.arrived ? '✓ Вы здесь были: ' + esc(gameDate(p.last || p.arrived)) : 'Ещё не посещена после добавления' + (p.before ? ' · бывали раньше' : '')) + '</div>' +
        '<div class="mini"><button data-system="' + esc(p.name) + '">Копировать название</button><button data-act="place-delete" data-target="' + esc(p.name) + '">Убрать</button></div></div>').join('') +
      '<input class="in" data-place-new maxlength="80" aria-label="Название системы" placeholder="Добавить систему вручную"><div class="acts"><button data-act="place">Добавить</button></div></section>';
    return watch + places;
  }

  // открытая вкладка «Зацепки» считается прочитанной
  function show(name) {
    view = name; editing = ''; note('');
    const x = data.item;
    if (name === 'clues' && (x.hits.some(h => h.fresh) || x.places.some(p => p.fresh))) {
      for (const h of x.hits) if (h.fresh) marked.add(h.id);
      for (const p of x.places) if (p.fresh) marked.add(p.name);
      post({ action: 'seen', id: current }).then(() => watchNews());
    }
    header(); paint();
  }

  // ---------- снимки из игры ----------
  function preview() {
    const box2 = q('[data-preview]');
    if (box2) box2.innerHTML = shot ? '<div class="preview"><img src="' + shot.thumb + '" alt="Приложенный снимок"><span>Снимок приложен</span><button class="link" data-act="shot-remove">Убрать</button></div>' : '';
  }
  async function attach(blob) {
    try {
      const bitmap = await createImageBitmap(blob);
      const fit = (side, quality) => {
        const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), c = document.createElement('canvas');
        c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k);
        c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', quality);
      };
      shot = { image: fit(1600, .85), thumb: fit(320, .7) };
      bitmap.close(); note(''); preview();
    } catch { note('Не получилось открыть картинку. Подойдут PNG, JPG и BMP.'); }
  }
  async function lastShot() {
    note('Ищу последний снимок…');
    try {
      const r = await fetch('/research/lastshot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (!r.ok) return note('Снимков игры пока нет. В игре нажмите F10.');
      await attach(await r.blob());
    } catch { note('Нет связи с программой.'); }
  }

  // точки на кнопках, когда есть непрочитанные зацепки или прибытия
  function dots(items) {
    const any = items.some(x => x.clue || x.arrived.length);
    parts.querySelector('[data-part=research]').classList.toggle('news', any);
    const tab = tabs.querySelector('[data-tab=diary]'); if (tab) tab.classList.toggle('news', any);
  }
  async function watchNews() {
    const d = await get('/research');
    if (d.items) dots(d.items);
  }
  watchNews();
  setInterval(() => {
    watchNews();
    const typing = document.activeElement && box.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (current && data && !data.busy && !editing && !typing && !box.hidden) refresh();
  }, 60000);

  function paint() {
    const x = data.item;
    const news = x.hits.some(h => h.fresh) || x.places.some(p => p.fresh);
    q('[data-views]').innerHTML = [['talk', 'Диалог'], ['dossier', 'Досье' + (x.notes.length ? ' ' + x.notes.length : '')], ['tasks', 'Задачи' + (x.tasks.length ? ' ' + x.tasks.length : '')], ['clues', 'Зацепки'], ['report', 'Отчёт']]
      .map(([k, t]) => '<button data-view="' + k + '" class="' + (k === view ? 'on' : '') + (k === 'clues' && news ? ' news' : '') + '">' + t + '</button>').join('');
    const pane = q('[data-pane]');
    if (view === 'talk') {
      // поле вопроса не перерисовывается, чтобы набранный текст не пропадал
      if (painted !== 'talk') {
        pane.innerHTML = '<div data-log></div><div class="composer"><div data-preview></div><div class="row"><textarea class="in" data-question rows="1" maxlength="2000" aria-label="Вопрос или задача для ИИ" placeholder="Вопрос или задача для ИИ"></textarea><button class="main" data-act="ask">Спросить</button></div>' +
          '<div class="mini"><button data-act="attach" title="Файл, Ctrl+V или перетаскивание">Приложить снимок</button><button data-act="lastshot" title="Снимок делается в игре клавишей F10">Последний снимок игры (F10)</button><input type="file" data-file accept="image/png,image/jpeg,image/bmp" hidden></div></div>';
        preview();
      }
      const log = q('[data-log]'), next = talk();
      if (log.dataset.html !== next) { log.innerHTML = next; log.dataset.html = next; }
      q('[data-act=ask]').disabled = !!data.busy;
    } else {
      // список перерисовывается, только когда изменился, чтобы не стирать набранное
      const next = { dossier, tasks, clues, report: summary }[view]();
      if (painted !== view || pane.dataset.html !== next) { pane.innerHTML = next; pane.dataset.html = next; }
    }
    painted = view;
  }

  // показать начало последней реплики, а не уехать в самый низ
  const showLast = () => { const all = box.querySelectorAll('.msg'); if (all.length) all[all.length - 1].scrollIntoView({ block: 'center' }); };

  async function send(body, done) {
    const id = current, r = await post({ id, ...body });
    if (id !== current) return r;
    if (r.error) note(r.error);
    else { if (done) done(); note(''); await refresh(); }
    return r;
  }

  async function ask(text) {
    view = 'talk'; paint();
    const field = q('[data-question]');
    let r;
    if (text == null && shot) {
      const id = current;
      note('Отправляю снимок…');
      r = await post({ id, text: field.value, image: shot.image, thumb: shot.thumb }, '/research/shot');
      if (id !== current) return;
      if (r.error) return note(r.error);
      shot = null; field.value = ''; preview(); note(''); await refresh();
    } else r = await send({ action: 'ask', text: text ?? field.value }, () => { if (text == null) field.value = ''; });
    if (r.ok) showLast();
  }

  box.addEventListener('click', async e => {
    const t = e.target.closest('button, input[type=checkbox]');
    if (!t) return;
    const d = t.dataset, holder = t.closest('[data-id]'), item = d.target || (holder && holder.dataset.id);
    if (d.kind) {
      kind = d.kind;
      for (const b of t.parentElement.children) b.classList.toggle('on', b === t);
      const goal = q('[data-new-goal]'); if (goal) goal.placeholder = KINDS[kind].hint + ' (по желанию)';
      return;
    }
    if (d.open) return openItem(d.open);
    if ('back' in d) return openList();
    if ('create' in d) {
      const r = await post({ action: 'create', title: q('[data-new-title]').value, goal: q('[data-new-goal]').value, kind });
      if (r.error) note(r.error); else openItem(r.id);
      return;
    }
    if (d.view) return show(d.view);
    if ('quick' in d) { const field = q('[data-question]'); field.value = t.textContent; field.focus(); return; }
    if (d.system) {
      try { await navigator.clipboard.writeText(d.system); note('Скопировано: ' + d.system + '. Вставьте в поиск на карте галактики.'); }
      catch { note('Не удалось скопировать: ' + d.system); }
      return;
    }
    const x = data && data.item;
    if (!x) return;
    const message = x.messages.find(m => m.id === item);
    switch (d.act) {
      case 'edit-header': editing = 'header'; kind = x.kind; header(); break;
      case 'cancel': editing = ''; header(); paint(); break;
      case 'update': await send({ action: 'update', title: q('[data-title]').value, goal: q('[data-goal]').value, kind }, () => { editing = ''; }); if (!editing) header(); break;
      case 'delete':
        if (confirm('Удалить исследование «' + x.title + '» вместе с разговором и досье? Вернуть его будет нельзя.')) { await post({ action: 'delete', id: current }); openList(); }
        break;
      case 'ask': ask(); break;
      case 'attach': q('[data-file]').click(); break;
      case 'lastshot': lastShot(); break;
      case 'shot-remove': shot = null; preview(); break;
      case 'watch': case 'watch-toggle': {
        const terms = q('[data-terms]').value, on = q('[data-act=watch-toggle]').checked;
        note('Проверяю GalNet…');
        send({ action: 'watch', terms, on });
        break;
      }
      case 'suggest': note('ИИ подбирает слова…'); send({ action: 'suggest' }).then(r => r.ok && data && !data.item.watch.terms.length && note('Подходящих слов не нашлось. Введите их вручную.')); break;
      case 'hit-ask': { const h = x.hits.find(v => v.id === item); if (data.busy) note('ИИ ещё отвечает на прошлый вопрос.'); else ask('Разбери статью GalNet «' + h.title + '» (' + h.date + '): что она даёт для этого исследования и что делать дальше?\n\n' + h.text); break; }
      case 'hit-pin': { const h = x.hits.find(v => v.id === item); send({ action: 'note', text: 'GalNet, ' + h.date + ': ' + h.title + '\n' + h.text + '\n' + h.url }, () => { t.textContent = 'Добавлено в досье'; }); break; }
      case 'place': send({ action: 'place', text: q('[data-place-new]').value }); break;
      case 'place-delete': send({ action: 'place-delete', item }); break;
      case 'retry': ask(''); break;
      case 'delegate': ask('Выполни задачу: ' + x.tasks.find(v => v.id === item).text); break;
      case 'pin': send({ action: 'note', item, text: message.text }, () => { t.textContent = 'Добавлено в досье'; }); break;
      case 'read': if (window.reader) window.reader.read([message.text]); break;
      case 'msg-delete': if (confirm('Удалить вопрос и ответ на него из этого исследования?')) send({ action: 'msg-delete', item }); break;
      case 'note': { const field = q('[data-note-new]'); send({ action: 'note', text: field.value }); break; }
      case 'note-open': editing = item; paint(); break;
      case 'note-store': send({ action: 'note-edit', item, text: q('[data-note-text]').value }, () => { editing = ''; }); break;
      case 'note-delete': if (confirm('Удалить запись из досье?')) send({ action: 'note-delete', item }); break;
      case 'task': send({ action: 'task', text: q('[data-task-new]').value }); break;
      case 'task-toggle': send({ action: 'task-toggle', item }); break;
      case 'task-delete': if (confirm('Удалить задачу?')) send({ action: 'task-delete', item }); break;
      case 'report': {
        if (x.report && !confirm('Заменить нынешний отчёт новым?')) return;
        t.disabled = true; note('ИИ составляет отчёт…');
        const id = current, r = await post({ action: 'report', id });
        if (id !== current) return;
        t.disabled = false;
        if (r.error) note(r.error); else { await refresh(); note('Отчёт готов. Проверьте его.'); }
        break;
      }
      case 'report-save': send({ action: 'report-save', text: q('[data-report]').value }).then(r => r.ok && note('Правки сохранены.')); break;
      case 'to-diary': {
        const text = q('[data-report]').value.trim();
        if (!text) return note('Отчёт пуст.');
        try {
          const r = await (await fetch('/diary/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Исследование: ' + x.title, text }) })).json();
          note(r.error || 'Записано в дневник. Запись можно изменить в подразделе «Записи».');
        } catch { note('Нет связи с программой.'); }
        break;
      }
      case 'download': {
        const part = (title, lines) => lines.length ? '\n\n## ' + title + '\n\n' + lines.join('\n') : '';
        const text = '# ' + x.title + '\n\n' + (x.goal || '') + part('Отчёт', q('[data-report]').value.trim() ? [q('[data-report]').value.trim()] : []) +
          part('Досье', x.notes.map(n => '- ' + n.text)) + part('Статьи GalNet', x.hits.map(h => '- [' + h.title + '](' + h.url + '), ' + h.date)) +
          part('Системы', x.places.map(p => '- ' + p.name + (p.arrived ? ' — посещена' : ''))) + part('Задачи', x.tasks.map(v => '- [' + (v.done ? 'x' : ' ') + '] ' + v.text)) +
          part('Диалог', x.messages.map(m => (m.role === 'user' ? '**Вопрос:** ' : '**Ответ ИИ:** ') + m.text + (m.sources && m.sources.length ? '\n' + m.sources.map(s => '- [' + s.title + '](' + s.url + ')').join('\n') : '') + '\n'));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
        a.download = x.title.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) + '.md';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        break;
      }
    }
  });
  box.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (e.target.matches('[data-question]')) { e.preventDefault(); if (!data.busy) ask(); }
    if (e.target.matches('[data-task-new]')) { e.preventDefault(); send({ action: 'task', text: e.target.value }); }
    if (e.target.matches('[data-new-title]')) { e.preventDefault(); q('[data-create]').click(); }
    if (e.target.matches('[data-terms]')) { e.preventDefault(); q('[data-act=watch]').click(); }
    if (e.target.matches('[data-place-new]')) { e.preventDefault(); q('[data-act=place]').click(); }
  });
  box.addEventListener('change', e => { if (e.target.matches('[data-file]') && e.target.files[0]) { attach(e.target.files[0]); e.target.value = ''; } });
  // вставка из буфера и перетаскивание картинки, пока открыт диалог
  const talking = () => !box.hidden && box.offsetParent && current && data && view === 'talk';
  document.addEventListener('paste', e => {
    const file = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
    if (file && talking()) { e.preventDefault(); attach(file); }
  });
  box.addEventListener('dragover', e => { if (talking() && e.dataTransfer.types.includes('Files')) { e.preventDefault(); box.classList.add('drop'); } });
  box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('drop'); });
  box.addEventListener('drop', e => {
    box.classList.remove('drop');
    if (!talking() || !e.dataTransfer.files[0]) return;
    e.preventDefault(); attach(e.dataTransfer.files[0]);
  });

  const start = () => { box.hidden = false; if (current) { if (data) refresh(); else openItem(current); } else openList(); };
  parts.addEventListener('click', e => {
    const name = e.target.dataset.part;
    if (!name) return;
    if (name === 'research') start(); else box.hidden = true;
  });
  tabs.addEventListener('click', e => { if (e.target.dataset.tab === 'diary' && !box.hidden) start(); });
  if (localStorage.getItem('diaryPart') === 'research') parts.querySelector('[data-part=research]').click();
})();
