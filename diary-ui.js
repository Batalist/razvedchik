// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Дневник»: лента экспедиций, редактор, заметки на ходу. В дневник попадает только одобренное командиром.
(() => {
  const V = window.DiaryView, { num, many, gameDate } = V;
  const tabs = document.getElementById('tabs');
  const button = document.createElement('button');
  button.dataset.tab = 'diary'; button.textContent = 'Дневник';
  tabs.insertBefore(button, tabs.querySelector('[data-tab=settings]'));

  const css = document.createElement('style');
  css.textContent = `
  body:has(#diary:not([hidden]) > div:not([hidden]) > #dr) main { max-width:1040px; }
  #dr { --dv-star:#8fc7ff; --dv-world:#ffe08a; }
  #dr [hidden] { display:none !important; }
  #dr .dr-cols { display:grid; gap:0 14px; grid-template-columns:minmax(0,1fr); }
  @media (min-width:900px) { #dr .dr-cols.two { grid-template-columns:minmax(0,1fr) 290px; } }
  #dr .dr-cols > div { min-width:0; }
  #dr input:not([type=checkbox]):not([type=file]), #dr textarea, #dr select { background:var(--bg); color:var(--text); border:1px solid var(--line); border-radius:8px; padding:8px 10px; font:inherit; min-width:0; }
  #dr input::placeholder { color:var(--dim); opacity:1; }
  #dr :is(input,textarea,select,button,summary):focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
  #dr button { min-height:34px; }
  #dr button:disabled { opacity:.5; cursor:default; }
  #dr .main { background:var(--accent); border-color:var(--accent); color:#14100a; font-weight:600; }
  #dr .quiet { background:none; border-color:transparent; color:var(--dim); padding:5px 8px; }
  #dr .quiet:hover { color:var(--text); border-color:var(--line); }
  #dr .icon { min-width:36px; padding:5px 8px; }
  #dr .line { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
  #dr .grow { flex:1 1 180px; }
  #dr .small { font-size:13px; }
  #dr .fav.on svg { fill:var(--accent); stroke:var(--accent); }
  #dr .mic.on { color:var(--bad); border-color:var(--bad); }
  #dr h2.big { font-size:20px; line-height:1.25; color:var(--text); text-transform:none; letter-spacing:0; margin:0; overflow-wrap:anywhere; text-wrap:balance; }
  #dr .nums { display:flex; flex-wrap:wrap; gap:6px 20px; margin:10px 0; }
  #dr .nums b { display:block; font-size:18px; line-height:1.2; font-variant-numeric:tabular-nums; }
  #dr .nums span { color:var(--dim); font-size:12px; }
  #dr svg[role=img] { display:block; width:100%; height:auto; background:var(--bg); border-radius:8px; }
  #dr .dv-map { margin:10px 0; }
  #dr .dv-map figcaption { display:flex; flex-wrap:wrap; gap:2px 14px; font-size:12px; color:var(--dim); margin-top:6px; }
  #dr .dv-map i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:5px; }
  #dr .dv-scale { margin-left:auto; }
  #dr .entry { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 12px; }
  #dr .entry .pic { grid-column:2; grid-row:1 / span 6; width:168px; }
  #dr .entry .pic img { width:100%; height:112px; object-fit:cover; border-radius:8px; display:block; }
  #dr .entry > :not(.pic) { grid-column:1; }
  #dr .open { background:none; border:0; padding:0; min-height:0; text-align:left; font-size:16px; font-weight:600; line-height:1.3; overflow-wrap:anywhere; }
  #dr .open:hover { color:var(--accent); }
  #dr .snip { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; color:var(--dim); font-size:13px; overflow-wrap:anywhere; }
  @media (max-width:520px) { #dr .entry .pic { grid-column:1; grid-row:auto; width:100%; } #dr .entry .pic svg { max-height:150px; } #dr .entry { grid-template-columns:minmax(0,1fr); } }
  #dr .top { display:flex; gap:8px; align-items:flex-start; }
  #dr .top .open { flex:1; min-width:0; }
  #dr .top .icon { margin:-6px -8px -4px 0; }
  #dr .reading { display:grid; gap:0 24px; grid-template-columns:minmax(0,1fr); }
  @media (min-width:900px) { #dr .reading.two { grid-template-columns:minmax(0,1fr) 340px; } #dr .reading.two > aside { order:2; position:sticky; top:12px; align-self:start; } }
  #dr .text > h3:first-child { margin-top:0; }
  #dr .trip { display:flex; flex-wrap:wrap; gap:0 12px; align-items:baseline; margin:20px 2px 0; }
  #dr .trip h3 { font-size:15px; margin:0; overflow-wrap:anywhere; }
  #dr .text { font-size:15px; line-height:1.6; max-width:72ch; }
  #dr .text h3 { font-size:15px; margin:18px 0 4px; color:var(--accent); }
  #dr .text p { margin:0 0 10px; overflow-wrap:anywhere; }
  #dr .text ul { margin:0 0 10px; padding-left:20px; }
  #dr .dv-time { list-style:none; margin:0 0 10px; padding:0; }
  #dr .dv-time li { display:flex; gap:10px; padding:3px 0; border-top:1px solid var(--line); }
  #dr .dv-time li:first-child { border-top:0; }
  #dr .dv-time time { color:var(--dim); font-size:13px; white-space:nowrap; flex:none; padding-top:2px; font-variant-numeric:tabular-nums; }
  #dr .dv-time span { min-width:0; overflow-wrap:anywhere; }
  #dr .dv-sys { all:unset; cursor:pointer; text-decoration:underline; text-decoration-color:var(--line); text-underline-offset:3px; }
  #dr .dv-sys:hover, #dr .dv-sys:focus-visible { color:var(--accent); text-decoration-color:var(--accent); }
  #dr .dv-way { margin-bottom:10px; }
  #dr .dv-way summary { color:var(--text); overflow-wrap:anywhere; }
  #dr .dv-way small { color:var(--dim); margin-left:8px; white-space:nowrap; }
  #dr .dv-way p { margin-top:6px; font-size:14px; }
  #dr textarea { width:100%; resize:vertical; line-height:1.5; display:block; }
  #dr .strip { display:grid; grid-template-columns:repeat(auto-fill,minmax(140px,1fr)); gap:8px; margin-top:8px; }
  #dr .strip label, #dr .strip button { margin:0; position:relative; padding:0; border:2px solid var(--line); border-radius:8px; overflow:hidden; cursor:pointer; background:var(--bg); display:block; min-height:0; }
  #dr .strip label:has(:checked) { border-color:var(--accent); }
  #dr .strip input { position:absolute; top:8px; left:8px; width:18px; height:18px; accent-color:var(--accent); }
  #dr .strip img { display:block; width:100%; height:90px; object-fit:cover; }
  #dr .strip span { display:block; padding:4px 8px; font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:left; }
  #dr .cal { display:grid; grid-template-columns:repeat(7,1fr); gap:3px; margin-top:8px; text-align:center; font-size:12px; }
  #dr .cal small { color:var(--dim); }
  #dr .cal button { padding:0; min-height:32px; border-color:transparent; border-radius:6px; position:relative; font-size:12px; }
  #dr .cal button:hover:enabled { border-color:var(--accent); }
  #dr .cal button:disabled { background:none; opacity:.45; }
  #dr .cal .has::after { content:''; position:absolute; left:50%; bottom:3px; width:12px; height:2px; margin-left:-6px; border-radius:1px; background:currentColor; }
  #dr .cal .sel { border-color:var(--text); }
  #dr .noteRow { padding:8px 0; border-top:1px solid var(--line); overflow-wrap:anywhere; }
  #dr .noteRow:first-of-type { border-top:0; }
  #dr .noteRow button { min-height:28px; font-size:12px; }
  #dr details.card > summary { color:var(--text); font-weight:600; }
  #dr [data-say]:empty { margin:0 !important; }
  #dr .howto { margin:8px 0 0; padding-left:20px; }
  #dr .howto li { margin-bottom:12px; }
  #dr .howto li > .line { margin-top:6px; }
  #dr .menu { position:relative; }
  #dr .menu > summary { list-style:none; border:1px solid var(--line); border-radius:6px; padding:5px 10px; color:var(--text); min-height:34px; background:var(--bg); }
  #dr .menu > summary::-webkit-details-marker { display:none; }
  #dr .menu > div { position:absolute; right:0; z-index:5; margin-top:4px; background:var(--card); border:1px solid var(--line); border-radius:8px; padding:6px; display:grid; gap:4px; min-width:200px; box-shadow:0 8px 24px rgba(0,0,0,.45); }
  #dr .menu > div button { text-align:left; }
  #drShow { width:min(96vw,1200px); }
  #drShow img { margin:0 0 8px; }`;
  document.head.append(css);

  const ic = d => '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '"/></svg>';
  const STAR = ic('M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z'), MIC = ic('M8 1.5a2 2 0 0 1 2 2v4a2 2 0 0 1-4 0v-4a2 2 0 0 1 2-2zM3.8 7.5a4.2 4.2 0 0 0 8.4 0M8 11.7v2.8'), BACK = ic('M10 3L5 8l5 5');
  const PERIODS = { day: 'За сегодня', session: 'За последний вылет', week: 'За семь дней', since: 'После последней записи', all: 'За всё время' };

  const box = document.createElement('div');
  box.id = 'diary'; box.hidden = true;
  box.innerHTML = '<div id="dr"><section class="card" data-quick><div class="line"><input class="grow" data-note maxlength="600" placeholder="Быстрая заметка: место и время добавятся сами" aria-label="Быстрая заметка">' +
    '<button class="icon mic" data-do="mic" aria-label="Надиктовать заметку" title="Надиктовать заметку">' + MIC + '</button><button data-do="note">Сохранить заметку</button></div></section>' +
    '<div data-say role="status" class="small" style="margin:8px 2px 0"></div>' +
    '<div data-home><div class="dr-cols two"><div><div data-hero></div><div data-tools></div><div data-feed></div><div data-old></div></div><div data-side></div></div></div><div data-page hidden></div>' +
    '<dialog id="drShow"><img alt=""><div class="line"><span class="grow dim" data-cap></span><button data-do="shut">Закрыть</button></div></dialog></div>';
  document.querySelector('main').insertBefore(box, document.querySelector('main > p:last-of-type'));

  const root = box.firstChild, q = name => root.querySelector('[data-' + name + ']');
  const home = q('home'), page = q('page'), sayLine = q('say'), quick = q('note'), show = root.querySelector('#drShow');
  let data = null, shown = '', hero = null, period = 'day', first = true, month = '', pending = null;
  let mode = 'home', reading = '', ed = null, turn = 0, rename = '', editNote = '', scroll = 0;
  const filter = { text: '', since: '', until: '', fav: false, tag: '' };

  const tell = text => { sayLine.textContent = text || ''; };
  const post = async (url, body) => {
    try { return await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); }
    catch { return { error: 'Нет связи с программой.' }; }
  };
  const get = async url => { try { return await (await fetch(url)).json(); } catch { return { error: 'Нет связи с программой.' }; } };
  const flash = (b, text) => { const old = b.innerHTML; b.textContent = text; setTimeout(() => { b.innerHTML = old; }, 1600); };
  const image = id => '/diary/image?id=' + encodeURIComponent(id), shot = id => '/atlas/photo?id=' + encodeURIComponent(id);
  const isoDay = v => new Date(v).toISOString().slice(0, 10);
  const gameDay = v => { const d = isoDay(v); return (+d.slice(0, 4) + 1286) + d.slice(4); };
  const nums = c => { const n = V.numbers(c); return n.length ? '<div class="nums">' + n.map(v => '<div><b>' + v[0] + '</b><span>' + v[1] + '</span></div>').join('') + '</div>' : ''; };
  const best = c => c && c.best.length ? '<div class="small">Лучшая находка: ' + esc(c.best[0].name) + ', ' + esc(c.best[0].what) + (c.best[0].fresh ? ' <span class="bio">первооткрытие</span>' : '') + '</div>' : '';
  const changed = x => x.inara && x.edited && x.edited > x.inara.at;
  const safe = x => x.inara && /^https:\/\/(www\.)?inara\.cz\//.test(x.inara.url) ? x.inara.url : '';

  /* ---------- незаконченный черновик живёт в браузере ---------- */
  const kept = () => { try { return JSON.parse(localStorage.getItem('diaryDraft')); } catch { return null; } };
  let timer = 0;
  function keep() {
    if (!ed) return;
    ed.dirty = true;
    clearTimeout(timer);
    timer = setTimeout(keepNow, 500);
  }
  function keepNow() {
    clearTimeout(timer);
    if (!ed || !ed.dirty) return;
    const { files, ...rest } = ed;
    try { localStorage.setItem('diaryDraft', JSON.stringify({ ...rest, picked: [...ed.picked], at: Date.now() })); const n = page.querySelector('[data-auto]'); if (n) n.textContent = 'Черновик сохранён в браузере'; } catch {}
  }
  addEventListener('pagehide', keepNow);
  const forget = () => { clearTimeout(timer); localStorage.removeItem('diaryDraft'); };

  /* ---------- поиск ---------- */
  // поиск по всем словам запроса; «ё» и «е» не различаются
  const plain = s => String(s).toLowerCase().replace(/ё/g, 'е');
  const words = () => plain(filter.text).split(/\s+/).filter(Boolean);
  // обычный год (2026) тоже понимается, обратный порядок дат не мешает
  function range() {
    const [a, b] = [filter.since, filter.until].map(v => { const y = +v.slice(0, 4); return y < 1000 ? '' : (y < 2500 ? y + 1286 : y) + v.slice(4); });
    return a && b && a > b ? [b, a] : [a, b];
  }
  const filtering = () => words().length > 0 || range().some(Boolean) || filter.fav || !!filter.tag;
  function found() {
    const w = words(), [a, b] = range();
    return data.entries.filter(x => {
      const day = gameDay(x.created), all = plain([x.title, gameDate(x.created), (x.tags || []).join(' '), x.text].join('\n'));
      return (!a || day >= a) && (!b || day <= b) && (!filter.fav || x.fav) && (!filter.tag || (x.tags || []).includes(filter.tag)) && w.every(v => all.includes(v));
    });
  }

  /* ---------- главная страница ---------- */
  function paintHero() {
    const k = kept(), h = hero;
    q('hero').innerHTML = (k ? '<section class="card" style="border-color:var(--accent)"><div class="line"><span class="grow">Незаконченный черновик: <b>' + esc(k.title || 'без названия') + '</b></span><button class="main" data-do="resume">Продолжить</button><button class="quiet" data-do="forget">Удалить черновик</button></div></section>' : '') +
      '<section class="card"><div class="line" style="justify-content:space-between"><h2 style="margin:0">Новая запись</h2><select data-period aria-label="За какое время">' + Object.entries(PERIODS).map(([v, t]) => '<option value="' + v + '"' + (v === period ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
      (!h ? '<p class="dim">Читаю журнал полётов…</p>' : h.error ? '<p>' + esc(h.error) + '</p>'
        : '<h2 class="big" style="margin-top:10px">' + V.heading(h.title) + '</h2>' + nums(h.card) + V.map(h.card, true) + best(h.card) + (h.shots.length ? '<div class="small dim">' + 'Снимков из игры за это время: ' + h.shots.length + '</div>' : '') +
          '<div class="line" style="margin-top:12px"><button class="main" data-do="compose">Составить запись</button><span class="dim small grow">Откроется черновик. В дневник он попадёт, только когда вы его одобрите.</span></div>') + '</section>';
  }
  function paintTools() {
    const tags = [...new Set(data.entries.flatMap(x => x.tags || []))].sort();
    if (filter.tag && !tags.includes(filter.tag)) filter.tag = '';
    q('tools').innerHTML = !data.entries.length ? '' : '<section class="card"><div class="line"><input class="grow" type="search" data-f="text" placeholder="Поиск по записям" aria-label="Поиск по записям" value="' + esc(filter.text) + '">' +
      '<button class="icon fav' + (filter.fav ? ' on' : '') + '" data-do="onlyFav" aria-pressed="' + filter.fav + '" title="Только избранные" aria-label="Только избранные">' + STAR + '</button>' +
      (tags.length ? '<select data-f="tag" aria-label="Метка"><option value="">Все метки</option>' + tags.map(t => '<option' + (t === filter.tag ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' : '') +
      '<details class="menu"><summary>Сохранить в файл</summary><div><button data-out="page">Страница с картинками</button><button data-out="txt">Текст</button><button data-out="md">Markdown</button></div></details></div>' +
      '<details style="margin-top:8px"' + (filter.since || filter.until ? ' open' : '') + '><summary class="dim small">Искать по датам</summary><div class="line" style="margin-top:6px">' + [['since', 'с'], ['until', 'по']].map(([k, t]) => '<label class="line grow" style="margin:0;flex-wrap:nowrap">' + t + '<input class="grow" type="date" data-f="' + k + '" aria-label="Записи ' + t + '" style="color-scheme:dark" value="' + filter[k] + '"></label>').join('') + '</div></details>' +
      '<div class="line small" data-found role="status" style="margin-top:6px"></div></section>';
  }
  function row(x) {
    const text = V.plain(x), w = words(), at = w.length ? plain(text).indexOf(w[0]) : -1;
    const pic = x.photos && x.photos[0] ? '<img src="' + image(x.photos[0].id) + '" alt="' + esc(x.photos[0].place || 'Снимок из игры') + '" loading="lazy">' : x.card ? V.map(x.card) : '';
    const body = V.parse(x.text).find(b => b.type === 'text' && b.lines.join(' ').length > 60 && !/^(Прыжков|Систем из каталога)/.test(b.lines[0]));
    return '<section class="card entry" data-id="' + esc(x.id) + '"><div class="top"><button class="open" data-do="read">' + V.heading(x.title) + '</button><button class="icon fav quiet' + (x.fav ? ' on' : '') + '" data-do="fav" aria-pressed="' + !!x.fav + '" title="Избранное" aria-label="Избранное">' + STAR + '</button></div>' + (pic ? '<div class="pic">' + pic + '</div>' : '') +
      '<div class="dim small">' + gameDate(x.created) + (safe(x) ? ' · <a href="' + esc(safe(x)) + '" target="_blank" rel="noopener">на Inara</a>' + (changed(x) ? ', изменена после публикации' : '') : '') + '</div>' +
      (x.card ? '<div class="small">' + V.numbers(x.card).slice(0, 4).map(v => v[0] + ' ' + v[1]).join(' · ') + '</div>' + best(x.card) : '') +
      (at > 0 ? '<div class="snip">…' + esc(text.slice(Math.max(0, at - 40), at + 200)) + '</div>' : body ? '<div class="snip">' + esc(body.lines.join(' ').replace(/\*\*/g, '')) + '</div>' : '') +
      ((x.tags || []).length || (x.photos || []).length > 1 ? '<div class="line" style="margin-top:4px">' : '<div>') + (x.tags || []).map(t => '<button class="pill" data-tag="' + esc(t) + '" style="min-height:26px">' + esc(t) + '</button>').join('') +
      (x.photos && x.photos.length > 1 ? '<span class="dim small">' + x.photos.length + ' ' + many(x.photos.length, 'снимок', 'снимка', 'снимков') + '</span>' : '') + '</div></section>';
  }
  function paintFeed() {
    const list = found(), on = filtering(), f = q('found');
    if (f) f.innerHTML = on ? '<span class="grow">Найдено: ' + list.length + ' из ' + data.entries.length + '</span><button class="quiet" data-do="clear">Сбросить поиск</button>' : '';
    const groups = new Map();
    for (const x of list) { if (!groups.has(x.trip)) groups.set(x.trip, []); groups.get(x.trip).push(x); }
    q('feed').innerHTML = !data.entries.length ? '<section class="card dim">В дневнике пока нет записей. Составьте первую из карточки «Новая запись».</section>' : !list.length ? '<section class="card dim">Под поиск не подходит ни одна запись.</section>'
      : [...groups].map(([id, items]) => {
        const t = data.trips.find(v => v.id === id);
        const head = !t ? (groups.size > 1 ? '<div class="trip"><h3>Вне экспедиций</h3></div>' : '') : rename === id
          ? '<div class="line" data-trip="' + esc(id) + '" style="margin-top:20px"><input class="grow" data-name maxlength="80" aria-label="Название экспедиции" value="' + esc(t.name) + '"><button data-do="nameOk">Сохранить</button><button class="quiet" data-do="nameNo">Отмена</button></div>'
          : '<div class="trip" data-trip="' + esc(id) + '"><h3>' + esc(t.name) + '</h3><span class="dim small">' + totals(t) + '</span><button class="quiet small" data-do="rename">Переименовать</button></div>';
        return head + items.map(row).join('');
      }).join('');
  }
  const totals = t => t.days + ' ' + many(t.days, 'день', 'дня', 'дней') + ' · ' + num(t.jumps) + ' ' + many(t.jumps, 'прыжок', 'прыжка', 'прыжков') + ' · ' + num(t.ly) + ' св. лет';
  function paintOld() {
    const used = new Set(data.entries.map(x => x.trip)), list = data.trips.filter(t => !used.has(t.id));
    q('old').innerHTML = !list.length ? '' : '<details class="card"><summary>Прошлые экспедиции без записей: ' + list.length + '</summary><p class="dim small">Собраны из старых журналов игры. Из любой можно составить черновик.</p>' + list.map(t =>
      '<div class="noteRow line" data-trip="' + esc(t.id) + '"><div class="grow"><b>' + esc(t.name) + '</b><div class="dim small">' + gameDate(t.from) + ' — ' + gameDate(t.last) + '<br>' + totals(t) + '</div></div><button data-do="old">Составить черновик</button></div>').join('') + '</details>';
  }
  function calendar() {
    const days = Object.keys(data.calendar).sort(), top = isoDay(Date.now()).slice(0, 7), low = (days[0] || top).slice(0, 7);
    if (!month || month > top) month = (days[days.length - 1] || top).slice(0, 7);
    const y = +month.slice(0, 4), m = +month.slice(5) - 1, shift = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const entries = new Set(data.entries.map(x => isoDay(x.created)));
    const cells = Array.from({ length: count }, (_, i) => {
      const d = month + '-' + String(i + 1).padStart(2, '0'), [j, f] = data.calendar[d] || [0, 0], has = entries.has(d), heat = Math.min(1, Math.sqrt(j + f) / 12);
      const label = gameDate(d) + ': ' + (j || f ? num(j) + ' ' + many(j, 'прыжок', 'прыжка', 'прыжков') + ', находок ' + num(f) : 'полётов нет') + (has ? ', есть запись' : '');
      return '<button data-day="' + d + '"' + (has || j || f ? '' : ' disabled') + ' class="' + (has ? 'has' : '') + (filter.since === gameDay(d) && filter.until === gameDay(d) ? ' sel' : '') + '" title="' + label + '" aria-label="' + label + '"' + (j || f ? ' style="background:color-mix(in srgb,var(--accent) ' + Math.round(12 + heat * 55) + '%,var(--bg))"' : '') + '>' + (i + 1) + '</button>';
    }).join('');
    const name = new Date(Date.UTC(y, m, 1)).toLocaleDateString('ru-RU', { month: 'long', timeZone: 'UTC' });
    return '<section class="card"><div class="line" style="flex-wrap:nowrap"><button class="icon quiet" data-do="prev" aria-label="Прошлый месяц"' + (month <= low ? ' disabled' : '') + '>' + BACK + '</button><b class="grow" style="text-align:center;flex-basis:0">' + name[0].toUpperCase() + name.slice(1) + ' ' + (y + 1286) + '</b><button class="icon quiet" data-do="next" aria-label="Следующий месяц"' + (month >= top ? ' disabled' : '') + ' style="transform:scaleX(-1)">' + BACK + '</button></div>' +
      '<div class="cal">' + ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => '<small>' + d + '</small>').join('') + (shift ? '<span style="grid-column:span ' + shift + '"></span>' : '') + cells + '</div><div class="dim small" style="margin-top:8px">Чем ярче день, тем больше полётов и находок. Чёрточка — есть запись. Щёлкните день, чтобы открыть записи или составить черновик.</div></section>';
  }
  const place = n => [n.body || n.system, n.lat != null ? n.lat.toFixed(2) + ', ' + n.lon.toFixed(2) : ''].filter(Boolean).join(' · ');
  const noteHtml = n => '<div class="noteRow" data-nid="' + esc(n.id) + '">' + (editNote === n.id ? '<textarea data-edit-note rows="3" maxlength="600" aria-label="Текст заметки">' + esc(n.text) + '</textarea><div class="line" style="margin-top:6px"><button data-do="noteOk">Сохранить</button><button class="quiet" data-do="noteNo">Отмена</button></div>'
    : '<div>' + esc(n.text) + '</div><div class="dim small">' + gameDate(n.t) + (place(n) ? '<br>' + esc(place(n)) : '') + '</div><div class="line" style="gap:0;margin-left:-8px"><button class="quiet" data-do="noteEdit">Изменить</button><button class="quiet" data-do="noteDrop">Удалить</button></div>') + '</div>';
  function paintSide() {
    const m = data.memory, h = data.here, n = data.notes;
    q('side').innerHTML = (h && h.notes.length ? '<section class="card" style="border-color:var(--bio)"><h2>Вы здесь уже были</h2>' + h.notes.map(v => '<div class="noteRow">' + esc(v.text) + '<div class="dim small">' + gameDate(v.t) + (v.body ? ', ' + esc(v.body) : '') + '</div></div>').join('') + '</section>' : '') + calendar() +
      (m ? '<section class="card"><h2>' + esc(m.label) + '</h2><b>' + esc(m.card.first) + (m.card.last !== m.card.first ? ' → ' + esc(m.card.last) : '') + '</b><div class="small dim">' + gameDate(m.day) + '</div><div class="small" style="margin:6px 0">' + V.numbers(m.card).slice(0, 3).map(v => v[0] + ' ' + v[1]).join(' · ') + '</div>' + V.map(m.card) + '<button data-do="memory" style="margin-top:8px">Вспомнить этот день</button></section>' : '') +
      '<section class="card"><h2>Заметки' + (n.length ? ': ' + n.length : '') + '</h2>' + (n.length ? n.slice(0, 4).map(noteHtml).join('') + (n.length > 4 ? '<details' + (n.slice(4).some(v => v.id === editNote) ? ' open' : '') + '><summary class="dim small">Ещё ' + (n.length - 4) + '</summary>' + n.slice(4).map(noteHtml).join('') + '</details>' : '')
        : '<div class="dim small">Запишите мысль в строке сверху или скажите штурману: «запиши, красивый закат». Заметка попадёт в черновик записи за это время.</div>') + '</section>' +
      (data.trash.length ? '<details class="card"><summary>Корзина: ' + data.trash.length + '</summary>' + data.trash.map(x => '<div class="noteRow" data-id="' + esc(x.id) + '"><b>' + esc(x.title || 'Без названия') + '</b><div class="line" style="margin-top:4px"><button data-do="restore">Вернуть</button><button class="quiet" data-do="purge">Удалить навсегда</button></div></div>').join('') + '</details>' : '');
  }
  function paintHome() { paintHero(); paintTools(); paintFeed(); paintOld(); paintSide(); }

  function go(name) {
    if (mode === 'home' && name !== 'home') scroll = scrollY;
    mode = name;
    home.hidden = name !== 'home'; page.hidden = name === 'home';
    q('quick').hidden = name !== 'home';
    if (name === 'home') { page.innerHTML = ''; paintHome(); scrollTo(0, scroll); }
    else scrollTo(0, 0);
  }

  async function load() {
    const d = await get('/diary');
    if (d.error) { tell(d.error); return; }
    const next = JSON.stringify(d), same = next === shown;
    shown = next; data = d;
    if (mode === 'home' && !same) { paintHome(); }
    if (pending) { const p = pending; pending = null; await compose(p); }
    if (mode === 'home') loadHero();
  }
  let heroTurn = 0;
  async function loadHero() {
    const mine = ++heroTurn, d = await get('/diary/draft?period=' + period);
    if (mine !== heroTurn) return;
    // сегодня ещё не летали: полезнее показать последний вылет
    if (first && period === 'day' && d.card && !d.card.jumps) { first = false; period = 'session'; return loadHero(); }
    first = false; hero = d;
    if (mode === 'home') paintHero();
  }

  /* ---------- чтение записи ---------- */
  function openEntry(id) {
    const x = data.entries.find(v => v.id === id);
    if (!x) return go('home');
    reading = id;
    const url = safe(x);
    page.dataset.id = id;
    page.innerHTML = '<div class="line"><button class="quiet" data-do="home">' + BACK + ' К ленте</button></div><section class="card"><h2 class="big">' + V.heading(x.title) + '</h2><div class="dim small" style="margin-top:4px">' + gameDate(x.created) + (x.edited ? ', изменена ' + gameDate(x.edited) : '') +
      (url ? '<br><a href="' + esc(url) + '" target="_blank" rel="noopener">Опубликована на Inara</a> ' + gameDate(x.inara.at) + (changed(x) ? '. <span style="color:var(--accent)">Изменена после публикации</span>' : '') : '') + '</div>' +
      '<div class="line" style="margin-top:10px"><button data-do="edit">Изменить</button><button data-do="speak">Озвучить</button><button data-do="toInara">Перенести в Inara</button><details class="menu"><summary>Поделиться</summary><div style="left:0;right:auto"><button data-do="discord">Скопировать для Discord</button><button data-do="copy">Скопировать весь текст</button><button data-out="page">Страница с картинками</button><button data-out="txt">Текст в файл</button><button data-out="md">Markdown в файл</button></div></details>' +
      '<button class="icon fav' + (x.fav ? ' on' : '') + '" data-do="fav" aria-pressed="' + !!x.fav + '" title="Избранное" aria-label="Избранное">' + STAR + '</button><button class="quiet" data-do="remove">Удалить</button></div>' +
      ((x.tags || []).length ? '<div class="pills" style="margin-top:10px">' + x.tags.map(t => '<span class="pill">' + esc(t) + '</span>').join('') + '</div>' : '') + '</section><section class="card" data-inara hidden></section>' +
      '<section class="card"><div class="reading' + (x.card || (x.photos || []).length ? ' two' : '') + '"><aside>' + nums(x.card) + (x.card ? V.map(x.card, true) : '') + ((x.photos || []).length ? '<div class="strip" style="margin-bottom:14px">' + x.photos.map(p => '<button data-big="' + esc(p.id) + '" data-place="' + esc(p.place || '') + '"><img src="' + image(p.id) + '" alt="' + esc(p.place || 'Снимок из игры') + '" loading="lazy">' + (p.place ? '<span>' + esc(p.place) + '</span>' : '') + '</button>').join('') + '</div>' : '') +
      '</aside><div class="text">' + V.html(x.text, x.card) + '</div></div></section>';
    go('read');
  }
  function inaraPanel(x) {
    const p = page.querySelector('[data-inara]'), photos = x.photos || [];
    p.hidden = false;
    p.innerHTML = '<div class="line" style="justify-content:space-between"><h2 style="margin:0">Перенос в Inara</h2><button class="quiet" data-do="inaraShut">Скрыть</button></div><p class="dim small" style="margin:6px 0">Публикуете вы сами: «Разведчик» только готовит текст и открывает сайт.</p><ol class="howto">' +
      '<li>Откройте свой журнал на Inara и создайте запись.<div class="line"><button class="main" data-do="inaraText">Скопировать текст и открыть Inara</button></div><div class="dim small" style="margin-top:4px">Вставьте текст в редактор клавишами Ctrl+V. Заголовки, списки и ссылки на системы переносятся вместе с текстом; проверьте их перед публикацией.</div></li>' +
      '<li>Вставьте название.<div class="line"><button data-do="inaraTitle">Скопировать название</button></div></li>' +
      (photos.length ? '<li>Снимки: сохраните их, загрузите в свою галерею на Inara, откройте картинку там и скопируйте её адрес. Затем вставьте картинку в запись по этому адресу.<div class="line">' + photos.map((v, i) => '<a href="' + image(v.id) + '" download="' + esc((v.place || 'Снимок').replace(/[\\/:*?"<>|]/g, ' ') + ' ' + (i + 1)) + '.jpg">Снимок ' + (i + 1) + '</a>').join('') + '<a href="https://inara.cz/elite/gallery/" target="_blank" rel="noopener">Открыть галерею Inara</a></div></li>' : '') +
      '<li>После публикации вставьте сюда ссылку на запись. Так в ленте будет видно, что она опубликована.<div class="line"><input class="grow" data-link type="url" placeholder="https://inara.cz/elite/…" aria-label="Ссылка на запись в Inara" value="' + esc(safe(x)) + '"><button data-do="inaraLink">' + (x.inara ? 'Отметить обновлённой' : 'Сохранить ссылку') + '</button></div></li></ol>';
    p.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- редактор ---------- */
  const TAIL = /\n*(?:НОВОСТИ GALNET|КОММЕНТАРИЙ ШТУРМАНА)\n[\s\S]*$/;
  const COMMENT = /\n*КОММЕНТАРИЙ ШТУРМАНА\n[\s\S]*$/;
  const STYLES = { dry: 'Сухой отчёт', log: 'Бортовой журнал', story: 'Рассказ штурмана' };
  const free = () => { const k = kept(); return !k || confirm('Незаконченный черновик «' + (k.title || 'без названия') + '» пропадёт. Начать новый?'); };

  async function compose({ period: p, from = '', to = '' }) {
    if (!free()) return;
    tell('Составляю черновик…');
    const d = await get('/diary/draft?period=' + p + '&from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to));
    if (d.error) return tell(d.error);
    forget(); tell('');
    ed = { id: '', period: p, from: d.from, to: d.to, title: d.title, text: d.text, tags: [], photos: [], shots: d.shots, picked: new Set(), files: [], style: 'dry', texts: {}, dirty: false };
    paintEditor(); go('edit');
    extras(false);
  }
  async function editEntry(x) {
    if (!free()) return;
    forget();
    const mine = ed = { id: x.id, period: 'range', from: x.from, to: x.to, title: x.title, text: x.text, tags: x.tags || [], photos: x.photos || [], shots: [], picked: new Set(), files: [], style: 'dry', texts: {}, dirty: false };
    paintEditor(); go('edit');
    if (!x.from) return;
    const d = await get('/diary/draft?period=range&from=' + encodeURIComponent(x.from) + '&to=' + encodeURIComponent(x.to));
    if (ed !== mine || !d.shots) return;
    ed.shots = d.shots.filter(s => !ed.photos.some(p => p.at === s.at));
    paintShots();
  }
  function resume() {
    const k = kept();
    if (!k) return;
    ed = { ...k, picked: new Set(k.picked), files: [], dirty: true };
    if (ed.id && !data.entries.some(x => x.id === ed.id)) ed.id = '';
    paintEditor(); go('edit');
  }
  function paintEditor() {
    const known = [...new Set(data.entries.flatMap(x => x.tags || []))].filter(t => !ed.tags.includes(t)).slice(0, 8);
    page.innerHTML = '<div class="line"><button class="quiet" data-do="home">' + BACK + ' К ленте</button><span class="dim small" data-auto></span></div><section class="card"><h2>' + (ed.id ? 'Правка записи' : 'Черновик записи') + '</h2>' +
      '<input data-e="title" maxlength="120" aria-label="Название записи" placeholder="Название" style="width:100%;font-size:17px;font-weight:600" value="' + esc(ed.title) + '">' +
      '<div class="line" style="margin:10px 0 6px" role="group" aria-label="Стиль рассказа">' + Object.entries(STYLES).map(([k, t]) => '<button data-style="' + k + '">' + (k === 'dry' && ed.id ? 'Как записано' : t) + '</button>').join('') + '<button class="quiet" data-do="restyle" hidden>Пересказать заново</button></div>' +
      '<div class="line" style="margin-bottom:6px"><button class="icon" data-do="bold" title="Жирный, Ctrl+B" aria-label="Жирный"><b>Ж</b></button><button data-do="head">Заголовок</button><button data-do="list">Список</button><span class="grow"></span><button data-do="preview" aria-pressed="false">Как будет выглядеть</button></div>' +
      '<textarea data-e="text" rows="18" maxlength="30000" aria-label="Текст записи"></textarea><div class="text" data-look hidden></div>' +
      '<div class="line" style="margin-top:8px"><button data-do="again">' + (ed.id ? 'Комментарий штурмана' : 'Новый комментарий штурмана') + '</button><span class="dim small grow" data-ai role="status"></span></div>' +
      '<label>Метки через запятую<input data-e="tags" style="width:100%;margin-top:4px" value="' + esc(ed.tags.join(', ')) + '"></label>' + (known.length ? '<div class="pills">' + known.map(t => '<button class="pill" data-add="' + esc(t) + '" style="min-height:26px">' + esc(t) + '</button>').join('') + '</div>' : '') + '<div data-shots></div>' +
      '<div class="line" style="margin-top:14px"><button class="main" data-do="save">' + (ed.id ? 'Сохранить изменения' : 'Записать в дневник') + '</button>' + (ed.id ? '' : '<button data-do="reset">Составить заново</button>') + '</div><div data-err role="status" style="margin-top:6px"></div>' +
      '<div class="dim small" style="margin-top:8px">' + (ed.id ? 'Запись изменится, только когда вы нажмёте «Сохранить изменения».' : 'Пока вы не нажмёте «Записать в дневник», запись в дневник не попадёт.') + ' Для комментария и пересказа текст отправляется в GigaChat; пересказ запускается только кнопкой, а комментарий к новому черновику можно выключить в настройках. Время в записи игровое (UTC).</div></section>';
    area().value = ed.text;
    paintStyle(); paintShots();
  }
  const area = () => page.querySelector('[data-e=text]');
  const err = text => { const n = page.querySelector('[data-err]'); if (n) n.textContent = text; };
  function paintStyle() {
    for (const b of page.querySelectorAll('[data-style]')) { b.classList.toggle('on', b.dataset.style === ed.style); b.setAttribute('aria-pressed', b.dataset.style === ed.style); }
    page.querySelector('[data-do=restyle]').hidden = ed.style === 'dry';
  }
  function paintShots() {
    const n = page.querySelector('[data-shots]');
    if (!n) return;
    const cell = (attr, src, label, on) => '<label><input type="checkbox" ' + attr + (on ? ' checked' : '') + ' aria-label="' + esc('Снимок: ' + (label || 'без места')) + '"><img src="' + src + '" alt="" loading="lazy"><span>' + esc(label || 'Снимок') + '</span></label>';
    const cells = ed.photos.map(p => cell('data-has="' + esc(p.id) + '"', image(p.id), p.place, true)).concat(ed.files.map((f, i) => cell('data-file="' + i + '"', f.image, f.place, !f.off)), ed.shots.map(s => cell('data-shot="' + esc(s.id) + '"', shot(s.id), s.place, ed.picked.has(s.id))));
    n.innerHTML = '<div style="margin-top:12px">Снимки' + (ed.shots.length ? '<span class="dim small"> из игры за это время: отметьте, какие приложить</span>' : '') + '</div>' + (cells.length ? '<div class="strip">' + cells.join('') + '</div>' : '<div class="dim small">Снимков из игры за это время нет.</div>') + '<div style="margin-top:8px"><button data-do="pick">Добавить картинку с диска</button><input type="file" accept="image/*" multiple hidden data-files></div>';
  }

  // вставка через команду браузера: так работает Ctrl+Z
  function put(from, to, text, a, b) {
    const t = area();
    t.focus(); t.setSelectionRange(from, to);
    if (!document.execCommand('insertText', false, text)) { t.setRangeText(text, from, to, 'end'); t.dispatchEvent(new Event('input', { bubbles: true })); }
    t.setSelectionRange(from + a, from + b);
  }
  function mark(kind) {
    const t = area(), v = t.value, a = t.selectionStart, b = t.selectionEnd;
    if (kind === 'bold') {
      const s = v.slice(a, b) || 'текст', off = /^\*\*[\s\S]+\*\*$/.test(s), w = off ? s.slice(2, -2) : '**' + s + '**';
      return put(a, b, w, off ? 0 : 2, off ? w.length : w.length - 2);
    }
    const from = v.lastIndexOf('\n', a - 1) + 1, end = v.indexOf('\n', b), to = end < 0 ? v.length : end, sign = kind === 'head' ? '## ' : '- ', lines = v.slice(from, to).split('\n');
    const w = (lines.every(l => l.startsWith(sign)) ? lines.map(l => l.slice(sign.length)) : lines.map(l => sign + l.replace(/^(## |- )/, ''))).join('\n');
    put(from, to, w, 0, w.length);
  }

  // комментарий и новости приходят позже и дописываются, не затирая правки командира
  async function extras(force) {
    const mine = ++turn, draft = ed, line = page.querySelector('[data-ai]'), again = page.querySelector('[data-do=again]');
    again.disabled = true; line.textContent = 'Штурман дописывает запись…';
    const r = await post('/diary/extra', { period: draft.period, from: draft.from, to: draft.to, again: force });
    if (mine !== turn || ed !== draft || mode !== 'edit') return;
    again.disabled = false; line.textContent = r.error || r.note || '';
    const t = area();
    let v = t.value.trimEnd();
    const old = (v.match(COMMENT) || [''])[0].trim();
    v = v.replace(COMMENT, '');
    if (r.news && !draft.id && !v.includes('НОВОСТИ GALNET')) v += '\n\n' + r.news;
    const block = r.comment || old;
    if (block) v += '\n\n' + block;
    const at = [t.selectionStart, t.selectionEnd, t.scrollTop];
    t.value = draft.text = v.slice(0, 30000);
    t.setSelectionRange(at[0], at[1]); t.scrollTop = at[2];
    if (force) keep();
    look();
  }
  // у каждого стиля свой текст: переключение ничего не теряет
  async function restyle(name, fresh) {
    if (name === ed.style && !fresh) return;
    const draft = ed, line = page.querySelector('[data-ai]'), t = area();
    turn++; page.querySelector('[data-do=again]').disabled = false;
    ed.texts[ed.style] = t.value;
    if (name !== 'dry' && (fresh || !ed.texts[name])) {
      const source = ed.texts.dry, tail = (source.match(TAIL) || [''])[0].trim(), buttons = page.querySelectorAll('[data-style],[data-do=restyle],[data-do=save]');
      for (const b of buttons) b.disabled = true;
      t.readOnly = true; line.textContent = 'Штурман пересказывает…';
      const r = await post('/diary/style', { style: name, text: source.replace(TAIL, '') });
      for (const b of buttons) b.disabled = false;
      t.readOnly = false;
      if (ed !== draft || mode !== 'edit') return;
      line.textContent = r.error || 'Проверьте пересказ перед записью: ИИ мог приукрасить или упустить детали. Прежний текст цел, он под кнопкой «' + (ed.id ? 'Как записано' : STYLES.dry) + '».';
      if (r.error) return;
      ed.texts[name] = r.text + (tail ? '\n\n' + tail : '');
    } else line.textContent = '';
    ed.style = name;
    t.value = ed.text = ed.texts[name];
    paintStyle(); look(); keep();
  }
  function look(toggle) {
    const n = page.querySelector('[data-look]'), b = page.querySelector('[data-do=preview]');
    if (!n) return;
    if (toggle) { n.hidden = !n.hidden; area().hidden = !n.hidden; b.classList.toggle('on', !n.hidden); b.setAttribute('aria-pressed', !n.hidden); b.textContent = n.hidden ? 'Как будет выглядеть' : 'Вернуться к правке'; for (const k of ['bold', 'head', 'list']) page.querySelector('[data-do=' + k + ']').disabled = !n.hidden; }
    if (!n.hidden) n.innerHTML = V.html(area().value);
  }

  // снимок уменьшается прямо в браузере и хранится рядом с дневником
  const shrink = src => new Promise((done, fail) => {
    const i = new Image();
    i.onload = () => {
      const k = Math.min(1, 1920 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      done(c.toDataURL('image/jpeg', 0.85));
    };
    i.onerror = () => fail(new Error('Картинка не открылась.'));
    i.src = src;
  });
  async function save(b) {
    b.disabled = true; turn++;
    const draft = ed;
    try {
      ed.title = page.querySelector('[data-e=title]').value; ed.text = area().value;
      if (!ed.text.trim()) throw new Error('Пустую запись сохранять не буду.');
      const queue = ed.files.filter(f => !f.off).map(f => ({ ...f, file: f })).concat(ed.shots.filter(s => ed.picked.has(s.id)).map(s => ({ src: shot(s.id), at: s.at, place: s.place, shot: s })));
      for (const [i, p] of queue.entries()) {
        err('Сохраняю снимок ' + (i + 1) + ' из ' + queue.length + '…');
        const r = await post('/diary/photo', { image: p.image || await shrink(p.src) });
        if (!r.ok) throw new Error(r.error || 'Снимок не сохранился.');
        ed.photos.push({ id: r.id, at: p.at, place: p.place });
        // повторное сохранение после сбоя не приложит снимок дважды
        if (p.shot) { ed.picked.delete(p.shot.id); ed.shots = ed.shots.filter(s => s !== p.shot); } else ed.files = ed.files.filter(f => f !== p.file);
      }
      const r = await post('/diary/save', { ...(ed.id ? { id: ed.id } : { from: ed.from, to: ed.to }), title: ed.title, text: ed.text, tags: ed.tags, photos: ed.photos });
      if (!r.ok) throw new Error(r.error || 'Не сохранилось.');
      if (ed !== draft) return;
      const old = ed.id;
      forget(); ed = null; hero = null;
      data = await get('/diary'); shown = JSON.stringify(data);
      tell(old ? 'Изменения сохранены.' : 'Записано в дневник.');
      openEntry(r.id || old);
    } catch (e) { err(e.message); paintShots(); b.disabled = false; }
  }

  /* ---------- диктовка заметки ---------- */
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let mic = null;
  if (!Recognition) root.querySelector('[data-do=mic]').hidden = true;
  function dictate(b) {
    if (mic) { mic.stop(); return; }
    const before = quick.value.trim(), r = mic = new Recognition();
    let heard = '';
    // пока идёт диктовка, штурман не слушает микрофон
    const busy = () => localStorage.setItem('soloSpeaking', Date.now());
    busy();
    const hold = setInterval(busy, 500), stop = () => { clearInterval(hold); if (mic === r) mic = null; b.classList.remove('on'); };
    r.lang = 'ru-RU'; r.interimResults = true; r.continuous = false;
    r.onresult = e => { heard = [...e.results].map(x => x[0].transcript).join(' '); quick.value = (before + ' ' + heard).trim().slice(0, 600); };
    r.onerror = e => tell(e.error === 'not-allowed' ? 'Браузер не дал доступ к микрофону.' : e.error === 'no-speech' ? 'Ничего не слышно. Попробуйте ещё раз.' : 'Диктовка сейчас не работает.');
    r.onend = () => { stop(); if (heard) tell('Проверьте текст и нажмите «Сохранить заметку».'); quick.focus(); };
    b.classList.add('on'); tell('Говорите…');
    setTimeout(() => { try { r.start(); } catch { stop(); } }, 800);
  }
  async function addNote() {
    if (!quick.value.trim()) { quick.focus(); return; }
    const r = await post('/diary/note', { text: quick.value });
    tell(r.error || 'Заметка сохранена и попадёт в черновик записи за это время.');
    if (r.ok) { quick.value = ''; load(); }
  }

  /* ---------- нажатия ---------- */
  const monthStep = n => { const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + n, 1)); month = d.toISOString().slice(0, 7); paintSide(); };
  const reload = async (r, text) => { tell(r.error || text); await load(); };
  const acts = {
    mic: dictate, note: addNote, home: () => { keepNow(); if (ed && ed.dirty) tell('Черновик остался в браузере, к нему можно вернуться.'); ed = null; turn++; go('home'); loadHero(); }, shut: () => show.close(),
    compose: () => compose({ period }), resume, forget: () => { if (confirm('Удалить незаконченный черновик?')) { forget(); paintHero(); } },
    onlyFav: () => { filter.fav = !filter.fav; paintTools(); paintFeed(); }, clear: () => { Object.assign(filter, { text: '', since: '', until: '', fav: false, tag: '' }); paintTools(); paintFeed(); paintSide(); },
    prev: () => monthStep(-1), next: () => monthStep(1), memory: () => compose({ period: 'range', from: data.memory.from, to: data.memory.to }),
    rename: (b, id, trip) => { rename = trip; paintFeed(); root.querySelector('[data-name]').focus(); }, nameNo: () => { rename = ''; paintFeed(); },
    nameOk: async (b, id, trip) => { const r = await post('/diary/trip', { id: trip, name: root.querySelector('[data-name]').value }); rename = ''; await reload(r, 'Название сохранено.'); paintFeed(); },
    old: (b, id, trip) => { const t = data.trips.find(x => x.id === trip); compose({ period: 'range', from: t.from, to: t.to }); },
    noteEdit: b => { editNote = b.closest('[data-nid]').dataset.nid; paintSide(); root.querySelector('[data-edit-note]').focus(); }, noteNo: () => { editNote = ''; paintSide(); },
    noteOk: async () => { const r = await post('/diary/note', { id: editNote, text: root.querySelector('[data-edit-note]').value }); if (r.error) return tell(r.error); editNote = ''; await reload(r, 'Заметка изменена.'); paintSide(); },
    noteDrop: async b => { if (confirm('Удалить заметку?')) reload(await post('/diary/unnote', { id: b.closest('[data-nid]').dataset.nid }), 'Заметка удалена.'); },
    restore: async (b, id) => reload(await post('/diary/restore', { id }), 'Запись вернулась в дневник.'),
    purge: async (b, id) => { if (confirm('Удалить запись навсегда вместе с её снимками?')) reload(await post('/diary/purge', { id }), 'Запись удалена навсегда.'); },
    read: (b, id) => { tell(''); openEntry(id); },
    fav: async (b, id) => { const x = data.entries.find(v => v.id === id), r = await post('/diary/mark', { id, fav: !x.fav }); if (r.error) return tell(r.error); x.fav = !x.fav; shown = ''; if (mode === 'home') paintFeed(); else { b.classList.toggle('on', x.fav); b.setAttribute('aria-pressed', x.fav); } },
    edit: (b, id, t, x) => editEntry(x), speak: (b, id, t, x) => window.reader && window.reader.read([x.title + '.', V.plain(x)]),
    remove: async (b, id) => { const r = await post('/diary/delete', { id }); if (r.error) return tell(r.error); data = await get('/diary'); shown = JSON.stringify(data); go('home'); tell('Запись перемещена в корзину. Вернуть её можно там же, в дневнике.'); },
    copy: async (b, id, t, x) => flash(b, await V.copy((x.title || 'Без названия') + '\n' + gameDate(x.created) + '\n\n' + V.plain(x)) ? 'Скопировано' : 'Не получилось'),
    discord: async (b, id, t, x) => flash(b, await V.copy(V.discord(x)) ? 'Скопировано' : 'Не получилось'),
    toInara: (b, id, t, x) => inaraPanel(x), inaraShut: () => { page.querySelector('[data-inara]').hidden = true; },
    inaraText: async (b, id, t, x) => { const ok = await V.inara(x); flash(b, ok ? 'Текст скопирован' : 'Не получилось скопировать'); if (ok) window.open('https://inara.cz/elite/logbooks/', '_blank', 'noopener'); },
    inaraTitle: async (b, id, t, x) => flash(b, await V.copy(x.title || 'Без названия') ? 'Скопировано' : 'Не получилось'),
    inaraLink: async (b, id) => { const v = page.querySelector('[data-link]').value.trim(), r = await post('/diary/mark', { id, inara: v }); if (r.error) return tell(r.error); data = await get('/diary'); shown = JSON.stringify(data); openEntry(id); tell(v ? 'Отметка о публикации сохранена.' : 'Отметка о публикации снята.'); },
    bold: () => mark('bold'), head: () => mark('head'), list: () => mark('list'), preview: () => look(true), again: () => extras(true), restyle: () => restyle(ed.style, true), save,
    reset: () => { const { period: p, from, to } = ed; if (ed.dirty && !confirm('Составить черновик заново? Ваши правки в нём пропадут.')) return; forget(); ed = null; compose({ period: p, from, to }); },
    pick: () => page.querySelector('[data-files]').click()
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    for (const m of root.querySelectorAll('.menu[open]')) if (!m.contains(e.target) || (b && m.contains(b))) m.open = false;
    if (!b || b.disabled) return;
    const d = b.dataset, card = b.closest('[data-id]'), id = card ? card.dataset.id : '', trip = b.closest('[data-trip]'), x = data && data.entries.find(v => v.id === id);
    if (d.do) return acts[d.do](b, id, trip && trip.dataset.trip, x);
    if (d.system) return window.showSystem(d.system);
    if (d.style) return restyle(d.style);
    if (d.tag) { filter.tag = d.tag; paintTools(); return paintFeed(); }
    if (d.add) { ed.tags.push(d.add); page.querySelector('[data-e=tags]').value = ed.tags.join(', '); b.remove(); return keep(); }
    if (d.big) { show.querySelector('img').src = image(d.big); show.querySelector('img').alt = d.place || 'Снимок из игры'; show.querySelector('[data-cap]').textContent = d.place; return show.showModal(); }
    if (d.out) {
      const list = mode === 'read' ? [x] : found();
      if (!list.length) return tell('Сохранять нечего.');
      return Promise.resolve(V[d.out](list)).then(() => tell('Файл в папке «Загрузки».'), () => tell('Файл не получился.'));
    }
    if (d.day) {
      if (data.entries.some(v => isoDay(v.created) === d.day)) {
        const g = gameDay(d.day), off = filter.since === g && filter.until === g;
        filter.since = filter.until = off ? '' : g;
        paintTools(); paintFeed(); paintSide();
        if (!off) q('tools').scrollIntoView({ block: 'start' });
      } else compose({ period: 'range', from: d.day + 'T00:00:00Z', to: d.day + 'T23:59:59Z' });
    }
  });
  root.addEventListener('input', e => {
    const f = e.target.dataset.f, k = e.target.dataset.e;
    if (f) { filter[f] = e.target.value; paintFeed(); }
    if (k) { if (k === 'tags') ed.tags = [...new Set(e.target.value.split(',').map(t => t.trim().toLowerCase()).filter(Boolean))].slice(0, 12); else ed[k] = e.target.value; keep(); }
  });
  root.addEventListener('change', async e => {
    const d = e.target.dataset;
    if (e.target.matches('[data-period]')) { period = e.target.value; first = false; hero = null; paintHero(); root.querySelector('[data-period]').focus(); return loadHero(); }
    if (d.shot) { e.target.checked ? ed.picked.add(d.shot) : ed.picked.delete(d.shot); keep(); }
    if (d.has && !e.target.checked) { ed.photos = ed.photos.filter(p => p.id !== d.has); paintShots(); keep(); }
    if (d.file) ed.files[d.file].off = !e.target.checked;
    if (d.files !== undefined) {
      const draft = ed;
      for (const file of [...e.target.files].slice(0, 12)) {
        const url = URL.createObjectURL(file);
        try { const image = await shrink(url); if (ed === draft) ed.files.push({ image, at: '', place: file.name.replace(/\.\w+$/, '').slice(0, 100) }); } catch { err('Картинка «' + file.name + '» не открылась.'); }
        URL.revokeObjectURL(url);
      }
      if (ed === draft) { paintShots(); keep(); }
    }
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === quick) addNote();
    if (e.key === 'Enter' && e.target.matches('[data-name]')) acts.nameOk(null, '', rename);
    if (e.ctrlKey && e.code === 'KeyB' && e.target.matches('[data-e=text]')) { e.preventDefault(); mark('bold'); }
    if (e.key === 'Escape') for (const m of root.querySelectorAll('.menu[open]')) m.open = false;
  });

  // черновик из «Итогов вылета»: только открывается, записывает его командир
  window.diaryDraft = name => {
    if (ed) { keepNow(); ed = null; }
    pending = { period: name };
    mode = 'home'; home.hidden = false; page.hidden = true; q('quick').hidden = false;
    tabs.querySelector('[data-tab=diary]').click();
    const part = box.querySelector('[data-part=records]');
    if (part) part.click();
    scrollTo(0, 0);
  };
  // пока лента открыта, она сама узнаёт о новых полётах и заметках
  setInterval(() => { if (!box.hidden && !document.hidden && root.offsetParent && mode === 'home' && !rename && !editNote && !home.contains(document.activeElement)) load(); }, 60000);

  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'diary';
    box.hidden = !mine;
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'scanner', 'ship', 'settings', 'help']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    load();
  });
})();
