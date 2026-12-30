// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// «Картография» в подразделе «Планета»: список посещённых планет, досье и карта с отметками и маршрутами.
(() => {
  const gauge = document.getElementById('cgauge');
  if (!gauge) return;
  const planet = gauge.closest('section').parentElement;
  const compass = document.createElement('div');
  compass.append(...[...planet.childNodes]);
  const tabs = document.createElement('div');
  tabs.className = 's3d'; tabs.style.margin = '10px 0 0';
  tabs.innerHTML = '<button data-sub="compass">Компас</button><button data-sub="atlas">Картография</button>';
  const root = document.createElement('div');
  planet.append(tabs, compass, root);

  root.innerHTML = `<style>
    .s3d button[data-sub].on{border-color:var(--accent);color:var(--accent)}
    #alist{max-height:190px;overflow-y:auto;margin-top:6px}
    #alist button{display:block;width:100%;text-align:left;margin-top:4px;overflow-wrap:anywhere}
    #alist button.on{border-color:var(--accent);color:var(--text);background:#1c2836}
    #alist small,#apick small,.arow small{color:var(--dim);display:block}
    #asheet{display:flex;flex-direction:column;gap:8px}
    #asheet [hidden]{display:none}
    #asheet:fullscreen{background:var(--bg);padding:10px;overflow:auto}
    #asheet:fullscreen #acanvas{height:calc(100vh - 190px)}
    .abar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .abar button,.abar select,.abar input{min-height:32px}
    .abar select,.abar input[type=text],.abar input[type=number],#anote{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit;min-width:0}
    .abar input[type=text]{flex:1 1 130px}
    .abar input[type=number]{width:92px}
    .abar label{font-size:13px;color:var(--dim);display:flex;gap:4px;align-items:center;margin:0}
    #acanvas{display:block;width:100%;height:440px;border:1px solid var(--line);border-radius:8px;touch-action:none;cursor:grab}
    #acanvas.draw{cursor:crosshair}
    #amsg{color:var(--bad);font-size:13px} #apick:empty,#ahint:empty{display:none}
    #awrap{position:relative}
    #apick{position:absolute;z-index:31;width:min(280px,100%);box-sizing:border-box;background:var(--card);border:1px solid var(--accent);border-radius:8px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,.6)}
    #apick small{overflow-wrap:anywhere}
    #apick.under{position:static;width:100%;margin-top:8px;box-shadow:none}
    #apick img{display:block;width:100%;max-height:110px;object-fit:cover;border-radius:6px;margin-top:6px}
    #apick .abar{margin-top:6px}
    .ahead{display:flex;gap:6px;align-items:flex-start}
    .ahead div{flex:1;min-width:0;overflow-wrap:anywhere}
    .acoord{display:flex;gap:6px;align-items:center;margin-top:4px;font-variant-numeric:tabular-nums}
    .acoord span{flex:1;min-width:0}
    #alook{width:auto;flex:0 0 auto}
    #apick textarea{display:block;width:100%;box-sizing:border-box;min-height:54px;margin-top:2px;resize:vertical;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit}
    #apick label{display:block;margin:6px 0 0;font-size:13px;color:var(--dim)}
    #amsg:empty{display:none}
    .arow{display:flex;gap:6px;align-items:center;border-top:1px solid var(--line);padding:6px 0}
    .arow div{flex:1;min-width:0;overflow-wrap:anywhere}
    .alegend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px}
    .alegend span{display:flex;gap:5px;align-items:center}
    #anote{width:100%;min-height:70px;resize:vertical}
    #ashots{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
    #ashots:has(> span){display:block}
    .ashot{border:1px solid var(--line);border-radius:8px;padding:6px;min-width:0}
    .ashot.on{border-color:var(--accent)}
    .ashot img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:4px;background:var(--bg)}
    .ashot small{display:block;color:var(--dim);margin:4px 0;overflow-wrap:anywhere}
    #acancel[hidden],#amore[hidden]{display:none}
  </style>
  <section class="card"><h2>Посещённые планеты</h2><input type="search" id="afind" placeholder="Поиск по названию" autocomplete="off"><div id="alist"></div></section>
  <div id="abody" hidden>
    <section class="card"><h2 id="atitle"></h2>
      <div id="asheet">
        <div class="abar s3d"><button data-mode="flat">Карта 2D</button><button data-mode="relief">Рельеф 3D</button><button data-mode="globe">Шар</button>
          <button id="aplus" aria-label="Приблизить">+</button><button id="aminus" aria-label="Отдалить">−</button><button id="ahome">К отметкам</button><button id="ame">Ко мне</button><button id="afull">Во весь экран</button>
          <select id="alook" aria-label="Цвет поверхности"><option value="type">Цвет по типу планеты</option><option value="paper">Как бумажная карта</option><option value="dark">Тёмная</option></select></div>
        <div class="abar"><select id="atool" aria-label="Что делает щелчок по карте"><option value="look">Смотреть</option><option value="point">Поставить знак</option><option value="route">Проложить маршрут</option><option value="terrain">Нарисовать местность</option><option value="measure">Измерить</option></select>
          <select id="asymbol" aria-label="Знак"></select><select id="aterrain" aria-label="Вид местности"></select>
          <label id="asizebox">размер, м<input type="number" id="asize" min="10" max="200000" step="10" value="800"></label>
          <label id="aheightbox">высота, м<input type="number" id="aheight" min="1" max="20000" step="10" value="200"></label>
          <input type="text" id="aname" maxlength="60" placeholder="Название (по желанию)" autocomplete="off">
          <button id="adone">Готово</button><button id="aundo">Убрать точку</button></div>
        <div class="dim" id="ahint" style="font-size:13px"></div><div class="abar"><button id="acancel" hidden>Отменить постановку снимка</button></div>
        <div id="awrap"><canvas id="acanvas" role="img" aria-label="Карта планеты"></canvas><div id="apick"></div></div>
        <div class="abar" id="alayers"><label><input type="checkbox" data-layer="tracks" checked>следы</label><label><input type="checkbox" data-layer="seen" checked>осмотрено</label>
          <label><input type="checkbox" data-layer="finds" checked>находки</label><label><input type="checkbox" data-layer="photos" checked>снимки</label>
          <label><input type="checkbox" data-layer="terrain" checked>местность</label><label><input type="checkbox" data-layer="canonn" checked>Canonn</label>
          <label id="aliftbox">подъём<input type="range" id="alift" min="0.3" max="2.5" step="0.1" value="1"></label></div>
        <div id="amsg" role="alert"></div>
      </div>
    </section>
    <section class="card"><h2>Снимки из игры</h2><div id="ashots"></div>
      <div class="abar" style="margin-top:8px"><button id="amore">Показать ещё</button></div>
      <div class="dim" style="font-size:13px;margin-top:6px">Новые снимки, сделанные у поверхности, пока «Разведчик» запущен, встают на карту сами. Остальные поставьте кнопкой «На карту».</div></section>
    <section class="card"><h2>Досье планеты</h2><div id="ainfo"></div></section>
    <section class="card"><h2>Маршруты и местность</h2><div id="aroutes"></div>
      <div class="abar" style="margin-top:8px"><button id="abio">Обход растений</button><button id="asnake">Поиск змейкой</button>
        <label>сторона, км<input type="number" id="aside" min="0.5" max="100" step="0.5" value="3"></label><label>шаг, м<input type="number" id="astep" min="50" max="5000" step="50" value="300"></label></div>
      <div class="dim" style="font-size:13px;margin-top:6px">Обход идёт по отмеченным растениям, начиная с ближайшего. Змейка строится вокруг центра карты.</div>
    </section>
    <section class="card"><h2>Заметки</h2><textarea id="anote" maxlength="4000" aria-label="Заметки о планете"></textarea></section>
    <section class="card"><h2>Условные знаки</h2><div class="alegend" id="alegend"></div>
      <div class="abar" style="margin-top:8px"><button id="asave">Сохранить лист картинкой</button></div>
      <div class="dim" style="font-size:13px;margin-top:6px">Пунктирная рамка — находки других игроков из базы Canonn. Цвет и пятна поверхности условные, по типу планеты. Высот рельефа игра не сообщает: местность на карте та, что нарисовали вы.</div></section>
  </div>`;

  const $ = id => root.querySelector('#' + id);
  const M = AtlasMap;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const canvas = $('acanvas'), g = canvas.getContext('2d');
  const layers = { tracks: true, seen: true, finds: true, photos: true, terrain: true, canonn: true };
  let sub = localStorage.getItem('planetSub') === 'atlas' ? 'atlas' : 'compass';
  let list = [], key = localStorage.getItem('atlasKey') || '', data = null, outer = null, mode = 'flat';
  let view = { lat: 0, lon: 0, mpp: 10 }, spin = { lat: 20, lon: 0 }, turn = { yaw: 0.45, pitch: 0.75 };
  let draft = [], noteTimers = {}, selected = '', card = null, hideTimer = null, noteSave = null, hits = [], unproject = null, last = '', busy = false;

  $('alook').value = localStorage.getItem('atlasLook') || 'type';
  if (!$('alook').value) $('alook').value = 'type';
  $('alook').onchange = () => { localStorage.setItem('atlasLook', $('alook').value); draw(); };
  const symbols = ['cp', 'op', 'rally', 'lz', 'base', 'obj', 'res', 'danger', 'unknown'];
  $('asymbol').innerHTML = symbols.map(k => '<option value="' + k + '">' + M.NAMES[k] + '</option>').join('');
  $('aterrain').innerHTML = Object.entries(M.TERRAIN).map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('');
  for (const kind of [...symbols, 'landing', 'bio', 'geo', 'poi', 'settlement', 'photo', 'plant', 'sample', 'material']) {
    const c = document.createElement('canvas'); c.width = c.height = 44; c.style.cssText = 'width:22px;height:22px';
    M.symbol(c.getContext('2d'), kind, 22, 22, 36);
    const span = document.createElement('span'); span.append(c, M.NAMES[kind]); $('alegend').append(span);
  }

  const active = () => sub === 'atlas' && planet.offsetParent !== null && !document.hidden;
  function show(name) {
    sub = name; localStorage.setItem('planetSub', name);
    compass.hidden = name !== 'compass'; root.hidden = name !== 'atlas';
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.sub === name);
    if (name === 'atlas') refresh(true);
  }
  tabs.addEventListener('click', e => { if (e.target.dataset.sub) show(e.target.dataset.sub); });

  /* ---------- список и данные ---------- */
  function paintList() {
    const q = $('afind').value.trim().toLowerCase();
    const html = list.filter(x => !q || x.name.toLowerCase().includes(q)).slice(0, 200).map(x => {
      const about = [x.here && 'вы здесь', x.landings && 'посадок ' + x.landings, x.km && 'следы ' + x.km + ' км', x.bio && 'биосигналов ' + x.bio, x.geo && 'геосигналов ' + x.geo,
        x.finds && 'находок ' + x.finds, x.drawn && 'ваших отметок ' + x.drawn, !x.landings && !x.walked && x.mapped && 'только картография'].filter(Boolean).join(' · ');
      return '<button data-key="' + x.key + '"' + (x.key === key ? ' class="on"' : '') + '>' + esc(x.name) + '<small>' + about + '</small></button>';
    }).join('') || '<span class="dim">' + (q ? 'Ничего не найдено.' : 'Планеты появятся после посадки или картографирования.') + '</span>';
    if ($('alist').dataset.html !== html) { $('alist').dataset.html = html; $('alist').innerHTML = html; }
  }

  async function refresh(force) {
    if (busy || !active()) return;
    busy = true;
    try {
      list = await (await fetch('/atlas')).json();
      paintList();
      if (!list.some(x => x.key === key)) key = list[0] ? list[0].key : '';
      if (key && (force || !data || data.key !== key || list.some(x => x.key === key && x.here))) await load();
    } catch { $('amsg').textContent = 'Программа не отвечает. Проверьте, запущен ли «Разведчик».'; }
    busy = false;
  }
  async function load() {
    const wanted = key;
    const res = await fetch('/atlas/body?key=' + encodeURIComponent(wanted));
    if (!res.ok || wanted !== key) return;
    const fresh = await res.json(), text = JSON.stringify(fresh);
    const first = !data || data.key !== fresh.key;
    if (!first && text === last) return;
    last = text; data = fresh;
    $('abody').hidden = false;
    $('atitle').textContent = data.name;
    if (first) {
      draft = []; outer = null; pick(null);
      $('anote').value = data.note || '';
      home();
      fetch('/atlas/external?key=' + encodeURIComponent(wanted)).then(r => r.json()).then(x => { if (wanted === key) { outer = x; info(); if (!data.points.length && !data.radius) home(); draw(); } }).catch(() => {});
    }
    info(); routes(); draw();
    if (first) { placing = ''; $('acancel').hidden = true; }
    loadShots();
  }

  const radius = () => data.radius || (outer && outer.spansh && outer.spansh.radius) || 1e6;
  function prepared() {
    const kinds = p => (p.kind === 'photo' ? layers.photos : p.mine || ['landing', 'settlement'].includes(p.kind) ? true : layers.finds);
    const other = layers.canonn && layers.finds && outer ? outer.canonn : [];
    const sc = data.scan || (outer && outer.spansh) || {};
    // пока открыта карточка сохранённой точки, на карте стоит её знак
    const extra = card && card.p.title ? [{ ...card.p, kind: 'obj', name: card.p.title }] : [];
    return { ...data, radius: radius(), cls: sc.cls, atmosphere: sc.atmosphere, shown: data.points.filter(kinds).concat(other, extra) };
  }

  // лист по отметкам: сначала окрестности последней посадки, по кнопке — все отметки планеты
  function home(everything) {
    const landing = data.points.filter(p => p.kind === 'landing').sort((a, b) => String(a.at).localeCompare(String(b.at))).pop();
    const all = data.points.map(p => [p.lat, p.lon]).concat(data.track, data.routes.flatMap(r => r.points), data.terrain.flatMap(t => t.points),
      outer && outer.canonn ? outer.canonn.map(p => [p.lat, p.lon]) : []);
    if (data.you) all.push([data.you.lat, data.you.lon]);
    const seed = data.you ? [data.you.lat, data.you.lon] : landing ? [landing.lat, landing.lon] : all.length ? all[all.length - 1] : [0, 0];
    const pr = M.projection(seed, radius());
    const flat = all.map(p => pr.to(p[0], p[1]));
    let near = everything ? flat : flat.filter(p => Math.hypot(p[0], p[1]) < 4000);
    if (near.length < 2) near = flat.filter(p => Math.hypot(p[0], p[1]) < 40000);
    if (!near.length) view = { lat: seed[0], lon: seed[1], mpp: 12 };
    else {
      const xs = near.map(p => p[0]), ys = near.map(p => p[1]);
      const mid = pr.from((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2);
      const w = canvas.clientWidth || 560, h = canvas.clientHeight || 440;
      const mpp = Math.max(600 / w, (Math.max(...xs) - Math.min(...xs)) / w, (Math.max(...ys) - Math.min(...ys)) / h) * 1.3;
      view = { lat: mid[0], lon: mid[1], mpp: Math.min(2000, mpp) };
    }
    spin = { lat: view.lat, lon: view.lon };
  }

  // миниатюры для карты грузятся один раз
  const thumbs = new Map();
  const address = id => '/atlas/photo?id=' + encodeURIComponent(id);
  function thumb(id) {
    let img = thumbs.get(id);
    if (!img) { img = new Image(); img.onload = () => draw(); img.src = address(id); thumbs.set(id, img); }
    return img.complete && img.naturalWidth ? img : null;
  }

  /* ---------- снимки ---------- */
  let shots = [], shown = 8, placing = '';
  async function loadShots() {
    try { shots = await (await fetch('/atlas/photos')).json(); } catch { return; }
    paintShots();
  }
  function paintShots() {
    const html = shots.slice(0, shown).map(s => '<div class="ashot' + (s.id === placing ? ' on' : '') + '"><a href="' + address(s.id) + '" target="_blank" rel="noopener"><img loading="lazy" alt="Снимок ' + esc(s.name) + '" src="' + address(s.id) + '"></a>' +
      '<small>' + new Date(s.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) + (s.on ? ' · на карте: ' + esc(s.on.name) : '') + '</small>' +
      '<div class="abar"><button data-place="' + esc(s.id) + '">' + (s.on ? 'Переставить' : 'На карту') + '</button>' + (data && data.you ? '<button data-here="' + esc(s.id) + '">Где я стою</button>' : '') + '</div></div>').join('') ||
      '<span class="dim">Снимков пока нет. В игре нажмите F10, и снимок появится здесь.</span>';
    if ($('ashots').dataset.html !== html) { $('ashots').dataset.html = html; $('ashots').innerHTML = html; }
    $('amore').hidden = shots.length <= shown;
  }
  function place(id) {
    placing = id;
    if (id) pick(null);
    $('acancel').hidden = !id;
    if (id) { if (mode !== 'flat') setMode('flat'); $('atool').value = 'look'; tool(); $('ahint').textContent = 'Щёлкните по карте там, где сделан снимок.'; canvas.scrollIntoView({ block: 'center' }); }
    else tool();
    canvas.classList.toggle('draw', !!id);
    paintShots();
  }
  async function attach(id, at) {
    if (await act({ action: 'photo', photo: id, lat: at[0], lon: at[1] })) { layers.photos = true; root.querySelector('[data-layer=photos]').checked = true; place(''); await loadShots(); draw(); }
  }

  function options() {
    return { ...layers, look: $('alook').value, thumb: layers.photos ? thumb : null, draft, measure: $('atool').value === 'measure', selected, yaw: turn.yaw, pitch: turn.pitch, lift: +$('alift').value };
  }
  function render(ctx, w, h) {
    const d = prepared();
    if (mode === 'globe') return M.globe(ctx, w, h, d, spin, options());
    return mode === 'relief' ? M.relief(ctx, w, h, d, view, options()) : M.flat(ctx, w, h, d, view, options());
  }
  let queued = false;
  function draw() {
    if (queued || !data) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const w = canvas.clientWidth, h = canvas.clientHeight, ratio = window.devicePixelRatio || 1;
      if (!w) return;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const r = render(g, w, h);
      hits = r.hits; unproject = r.from || null;
      settle();
    });
  }

  function info() {
    const s = data.scan, x = outer && outer.spansh, a = s || x;
    const row = (name, value) => value ? '<div class="row"><span class="dim">' + name + '</span><span style="white-space:normal">' + esc(value) + '</span></div>' : '';
    let html = '<div class="row"><span class="dim">Система</span><span style="white-space:normal">' + esc(data.system || 'не записана') + '</span></div>';
    if (a) html += row('Тип', a.cls) + row('Гравитация', a.gravity && a.gravity.toFixed(2) + ' g') + row('Температура', a.temperature && a.temperature + ' К') +
      row('Атмосфера', a.atmosphere || 'нет') + row('Давление', a.pressure > 0.0005 && a.pressure.toFixed(3) + ' атм') + row('Вулканизм', a.volcanism || 'нет') +
      row('Радиус', M.metres(radius())) + row('От точки входа', a.ls && a.ls.toLocaleString('ru-RU') + ' св. сек') +
      row('Материалы', a.materials.slice(0, 11).map(m => m[0] + ' ' + Number(m[1]).toFixed(1) + '%').join(', '));
    else html += '<div class="dim">Эту планету вы не сканировали.</div>';
    html += row('Биосигналы', String(data.signals.bio || (x && x.bio) || '')) + row('Геосигналы', String(data.signals.geo || (x && x.geo) || '')) +
      row('Роды растений', data.signals.genuses.join(', ')) + row('Ваши посадки', data.landings && String(data.landings)) + row('Пройдено по следам', data.km && data.km + ' км') +
      row('Картографирована вами', data.mapped ? 'да' : '');
    html += '<div class="dim" style="font-size:13px;margin-top:6px">' + (s ? 'Источник: ваши журналы.' : x ? 'Источник: база Spansh' + (x.updated ? ', данные от ' + x.updated.split('-').reverse().join('.') : '') + '.' : '') +
      (outer ? ' Находок других игроков в Canonn: ' + outer.canonn.length + '.' + (outer.failed.length ? ' Не ответили: ' + outer.failed.join(', ') + '.' : '') : ' Спрашиваю открытые базы...') + '</div>';
    $('ainfo').innerHTML = html;
  }

  const total = pts => pts.reduce((a, p, i) => i ? a + M.course(pts[i - 1], p, radius()).d : 0, 0);
  function routes() {
    const item = (id, title, about, go) => '<div class="arow"><div>' + esc(title) + '<small>' + about + '</small></div>' +
      (go ? '<button data-drive="' + id + '">На компас</button>' : '') + '<button data-show="' + id + '">Показать</button><button data-drop="' + id + '">Удалить</button></div>';
    $('aroutes').innerHTML = data.routes.map(r => item(r.id, r.name, M.metres(total(r.points)) + ' · точек ' + r.points.length, true)).join('') +
      data.terrain.map(t => item(t.id, t.name || M.TERRAIN[t.type], M.TERRAIN[t.type] + ' · размер ' + M.metres(t.size) + (t.type === 'plain' ? '' : ' · ' + M.metres(t.height)), false)).join('') ||
      '<span class="dim">Пока нет. Выберите на панели карты «Проложить маршрут» или «Нарисовать местность».</span>';
  }

  async function act(body) {
    $('amsg').textContent = '';
    try {
      const r = await (await fetch('/atlas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, ...body }) })).json();
      if (r.error) { $('amsg').textContent = r.error; return false; }
      data = r; last = JSON.stringify(r); routes(); draw();
      return true;
    } catch { $('amsg').textContent = 'Программа не отвечает.'; return false; }
  }
  // цель и маршрут передаются компасу
  async function toCompass(body) {
    $('amsg').textContent = '';
    try {
      const r = await (await fetch('/compass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: data.name, ...body }) })).json();
      $('amsg').textContent = r.error || '';
      if (!r.error) $('ahint').textContent = 'Передано на компас.';
      return !r.error;
    } catch { $('amsg').textContent = 'Программа не отвечает.'; return false; }
  }

  // карточка метки: появляется при наведении, щелчок закрепляет
  const coord = v => v.toFixed(4);
  function pick(p, pinned, at) {
    clearTimeout(hideTimer);
    flushNote();
    if (!p) { card = null; selected = ''; $('apick').innerHTML = ''; return draw(); }
    card = { p, pinned: !!pinned, at };
    selected = p.spot ? '' : p.id;
    const from = data.you ? M.course([data.you.lat, data.you.lon], [p.lat, p.lon], radius()) : null;
    const title = p.spot ? p.title || 'Точка на карте' : p.name || M.NAMES[p.kind];
    const about = p.spot ? '' : [M.NAMES[p.kind], p.at && new Date(p.at).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }), p.canonn && 'по данным Canonn'].filter(Boolean).join(' · ');
    const axis = (name, v) => '<div class="acoord"><span><span class="dim">' + name + '</span> ' + coord(v) + '</span><button data-copy="' + coord(v) + '" aria-label="Скопировать: ' + name.toLowerCase() + '">Копировать</button></div>';
    $('apick').innerHTML = '<div class="ahead"><div><b>' + esc(title) + '</b>' + (about ? '<small>' + esc(about) + '</small>' : '') + '</div><button data-close aria-label="Закрыть">×</button></div>' +
      (p.photo ? '<a href="' + address(p.photo) + '" target="_blank" rel="noopener"><img alt="Снимок из игры" src="' + address(p.photo) + '"></a>' : '') +
      axis('Широта', p.lat) + axis('Долгота', p.lon) +
      '<button data-copy="' + coord(p.lat) + ', ' + coord(p.lon) + '" style="width:100%;margin-top:6px">Копировать координаты</button>' +
      (from ? '<small>от вас ' + M.metres(from.d) + ', азимут ' + Math.round(from.az) % 360 + '°</small>' : '') +
      (p.spot ? '' : '<label>Заметка командира<textarea maxlength="1000">' + esc((data.notes || {})[p.id] || '') + '</textarea></label><small class="dim" id="asaved"></small>') +
      '<div class="abar"><button data-go>Вести сюда</button>' + (p.spot ? '<button data-add>Поставить метку</button>' : '') + (p.mine ? '<button data-rename>Переименовать</button>' : '') +
      (p.spot || p.canonn || p.kind === 'plant' ? '' : '<button data-remove>Убрать</button>') + '</div><small id="asent" style="color:var(--bio)"></small>';
    const img = $('apick').querySelector('img');
    if (img) img.onload = settle;
    settle();
    draw();
  }
  // место карточки: рядом с меткой, не закрывая её
  function settle() {
    if (!card) return;
    const box = $('apick'), hit = hits.find(h => h.p.id === card.p.id);
    if (hit) card.at = [hit.x, hit.y];
    else if (!card.p.spot && !card.pinned) return pick(null);
    const [x, y] = card.at || [0, 0], W = canvas.clientWidth, H = canvas.clientHeight;
    // в узком окне карточка открывается под картой целиком
    box.classList.toggle('under', W < 520);
    if (W < 520) { box.style.left = box.style.top = ''; return; }
    const w = box.offsetWidth, h = box.offsetHeight;
    let left = x + 22;
    if (left + w > W) left = Math.max(0, x - 22 - w);
    box.style.left = left + 'px';
    // высота считается заново, только если сдвинулась метка или изменилась карточка: при прокрутке страницы она не прыгает
    const place = [x, y, h, W, H].join();
    if (card.place === place) return;
    card.place = place;
    // карточка целиком в видимой части окна, ниже закреплённого меню; может выходить за край карты
    const r = canvas.getBoundingClientRect(), tabs = !document.fullscreenElement && document.getElementById('tabs');
    const above = Math.max(0, tabs ? tabs.getBoundingClientRect().bottom : 0) + 8 - r.top, below = innerHeight - 8 - r.top;
    const near = Math.max(0, Math.min(H - h, y - h / 2));
    box.style.top = Math.max(above, Math.min(below - h, near)) + 'px';
  }
  function flushNote() {
    if (!noteSave) return;
    const run = noteSave; noteSave = null; run();
  }
  const linger = () => { clearTimeout(hideTimer); if (card && !card.pinned) hideTimer = setTimeout(() => pick(null), 450); };
  async function copy(text, button) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = document.createElement('textarea'); t.value = text; $('apick').append(t); t.select(); document.execCommand('copy'); t.remove();
    }
    const label = button.dataset.label ||= button.textContent;
    button.textContent = 'Скопировано';
    setTimeout(() => { button.textContent = label; }, 1500);
  }
  $('apick').addEventListener('pointerenter', () => clearTimeout(hideTimer));
  $('apick').addEventListener('pointerleave', linger);
  $('apick').addEventListener('focusin', () => { if (card) card.pinned = true; });
  $('apick').addEventListener('input', e => {
    if (!card || e.target.tagName !== 'TEXTAREA') return;
    card.pinned = true;
    const owner = key, id = card.p.id, text = e.target.value;
    clearTimeout(noteTimers.mark);
    noteSave = async () => {
      clearTimeout(noteTimers.mark); noteSave = null;
      if (owner === key && await act({ action: 'mark-note', id, text }) && $('asaved')) $('asaved').textContent = 'Заметка сохранена.';
    };
    $('asaved').textContent = '';
    noteTimers.mark = setTimeout(() => flushNote(), 700);
  });
  $('apick').addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t || !card) return;
    card.pinned = true;
    const p = card.p, title = p.spot ? p.title || 'Точка на карте' : p.name || M.NAMES[p.kind];
    if ('copy' in t.dataset) copy(t.dataset.copy, t);
    else if ('go' in t.dataset) {
      if (await toCompass({ action: 'go', name: title, lat: p.lat, lon: p.lon }) && $('asent')) $('asent').textContent = 'Координаты переданы на компас.';
    } else if ('add' in t.dataset) {
      if (!await act({ action: 'point', symbol: $('asymbol').value, name: '', lat: p.lat, lon: p.lon })) return;
      const made = data.points.filter(x => x.mine && x.kind !== 'photo').pop();
      if (made) pick(made, true, card.at);
    } else if ('rename' in t.dataset) {
      const name = prompt('Название метки', p.name);
      if (name != null && await act({ action: 'rename', id: p.id, name })) pick({ ...p, name }, true, card.at);
    } else if ('remove' in t.dataset) {
      if (confirm('Убрать «' + title + '» с карты?') && await act({ action: 'remove', id: p.id })) { pick(null); loadShots(); }
    } else if ('close' in t.dataset) pick(null);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && card) pick(null); });
  const under = (x, y) => hits.map(h => ({ h, d: Math.hypot(h.x - x, h.y - y) })).filter(a => a.d < 16 || (a.h.w && Math.abs(a.h.x - x) <= a.h.w / 2 && Math.abs(a.h.y - y) <= a.h.h / 2))
    .sort((a, b) => a.d - b.d).map(a => a.h)[0];

  /* ---------- панель ---------- */
  const HINTS = { point: 'Щёлкните по карте, чтобы поставить знак.', route: 'Отмечайте этапы маршрута по порядку, затем нажмите «Готово».',
    terrain: 'Щёлкните центр. Для хребта и каньона отметьте несколько точек и нажмите «Готово».', measure: 'Отмечайте точки: на линии видны азимут и расстояние.' };
  function tool() {
    const t = $('atool').value;
    draft = [];
    if (t !== 'look' && mode !== 'flat') setMode('flat');
    $('asymbol').hidden = t !== 'point';
    $('aterrain').hidden = $('asizebox').hidden = $('aheightbox').hidden = t !== 'terrain';
    $('aheightbox').hidden = t !== 'terrain' || $('aterrain').value === 'plain';
    $('aname').hidden = !['point', 'route', 'terrain'].includes(t);
    const line = t === 'route' || (t === 'terrain' && ['ridge', 'canyon'].includes($('aterrain').value));
    $('adone').hidden = !line; $('aundo').hidden = !line && t !== 'measure';
    $('ahint').textContent = HINTS[t] || (mode === 'relief' ? 'Тяните мышью, чтобы повернуть и наклонить.' : 'Тяните мышью, колесо приближает. Щелчок по знаку открывает его.');
    canvas.classList.toggle('draw', t !== 'look');
    draw();
  }
  function setMode(m) {
    mode = m;
    if (card) pick(null);
    for (const b of root.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === m);
    $('aliftbox').hidden = m !== 'relief';
    if (m !== 'flat') $('atool').value = 'look';
    tool();
  }
  root.querySelector('#asheet').addEventListener('click', e => { if (e.target.dataset.mode) setMode(e.target.dataset.mode); });
  $('atool').onchange = () => { if (placing) place(''); pick(null); tool(); };
  $('acancel').onclick = () => place('');
  $('amore').onclick = () => { shown += 24; paintShots(); };
  $('ashots').addEventListener('click', e => {
    const t = e.target.dataset;
    if (t.place) place(t.place);
    else if (t.here && data.you) attach(t.here, [data.you.lat, data.you.lon]);
  });
  $('aterrain').onchange = () => {
    const t = $('aterrain').value;
    $('asize').value = t === 'canyon' || t === 'ridge' ? 300 : t === 'mount' ? 800 : 1000;
    $('aheight').value = t === 'mount' ? 300 : t === 'hills' ? 60 : 150;
    tool();
  };
  async function finish() {
    const t = $('atool').value, name = $('aname').value;
    const sent = t === 'route' ? await act({ action: 'route', name, points: draft })
      : await act({ action: 'terrain', name, type: $('aterrain').value, points: draft, size: +$('asize').value, height: $('aterrain').value === 'plain' ? 1 : +$('aheight').value });
    if (sent) { draft = []; $('aname').value = ''; draw(); }
  }
  $('adone').onclick = finish;
  $('aundo').onclick = () => { draft.pop(); draw(); };
  const zoom = k => { view.mpp = Math.max(0.3, Math.min(2000, view.mpp * k)); draw(); };
  $('aplus').onclick = () => zoom(1 / 1.5);
  $('aminus').onclick = () => zoom(1.5);
  $('ahome').onclick = () => { home(true); draw(); };
  $('ame').onclick = () => { if (data.you) { view.lat = spin.lat = data.you.lat; view.lon = spin.lon = data.you.lon; view.mpp = Math.min(view.mpp, 6); draw(); } else $('amsg').textContent = 'Вы сейчас не на этой планете.'; };
  $('afull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else $('asheet').requestFullscreen().catch(() => {}); };
  document.addEventListener('fullscreenchange', () => { $('afull').textContent = document.fullscreenElement ? 'Свернуть' : 'Во весь экран'; setTimeout(draw, 100); });
  $('alayers').addEventListener('input', e => { if (e.target.dataset.layer) layers[e.target.dataset.layer] = e.target.checked; draw(); });
  window.addEventListener('resize', draw);

  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.offsetX, y: e.offsetY, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerleave', linger);
  canvas.addEventListener('pointermove', e => {
    if (!drag) {                                     // наведение на метку
      if (e.pointerType !== 'mouse' || placing || $('atool').value !== 'look' || (card && card.pinned)) return;
      const hit = under(e.offsetX, e.offsetY);
      canvas.style.cursor = hit ? 'pointer' : '';
      if (!hit) linger();
      else if (card && card.p.id === hit.p.id) clearTimeout(hideTimer);
      else pick(hit.p, false, [hit.x, hit.y]);
      return;
    }
    const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag = { x: e.offsetX, y: e.offsetY, moved: true };
    if (card && !card.pinned) pick(null);
    if (mode === 'relief') { turn.yaw += dx * 0.008; turn.pitch = Math.max(0.25, Math.min(1.5, turn.pitch + dy * 0.006)); }
    else if (mode === 'globe') { spin.lon = ((spin.lon - dx * 0.3 + 540) % 360) - 180; spin.lat = Math.max(-89, Math.min(89, spin.lat + dy * 0.3)); }
    else { const c = M.projection([view.lat, view.lon], radius()).from(-dx * view.mpp, dy * view.mpp); view.lat = c[0]; view.lon = c[1]; }
    draw();
  });
  canvas.addEventListener('pointerup', e => {
    const click = drag && !drag.moved;
    drag = null;
    if (!click) return;
    const x = e.offsetX, y = e.offsetY, t = $('atool').value;
    if (placing) { if (unproject) attach(placing, unproject(x, y)); return; }
    if (t === 'look') {
      const hit = under(x, y);
      if (hit) return pick(hit.p, true, [hit.x, hit.y]);
      if (card) return pick(null);
      if (unproject) { const [lat, lon] = unproject(x, y); pick({ id: 'spot', spot: true, lat, lon }, true, [x, y]); }
      return;
    }
    if (!unproject) return;
    const at = unproject(x, y);
    if (t === 'point') act({ action: 'point', symbol: $('asymbol').value, name: $('aname').value, lat: at[0], lon: at[1] }).then(ok => { if (ok) $('aname').value = ''; });
    else { draft.push(at); if (t === 'terrain' && !['ridge', 'canyon'].includes($('aterrain').value)) finish(); else draw(); }
  });
  canvas.addEventListener('wheel', e => {
    if (mode === 'globe') return;
    e.preventDefault();
    zoom(e.deltaY > 0 ? 1.2 : 1 / 1.2);
  }, { passive: false });

  $('aroutes').addEventListener('click', e => {
    const { drive, show: see, drop } = e.target.dataset;
    const item = data.routes.concat(data.terrain).find(x => x.id === (drive || see || drop));
    if (!item) return;
    if (drive) toCompass({ action: 'path', name: item.name, points: item.points });
    else if (see) { pick(null); view.lat = item.points[0][0]; view.lon = item.points[0][1]; selected = item.id; if (mode === 'globe') setMode('flat'); draw(); canvas.scrollIntoView({ block: 'center' }); }
    else if (confirm('Удалить «' + (item.name || M.TERRAIN[item.type]) + '»?')) act({ action: 'remove', id: drop });
  });

  // обход отмеченных растений: каждый раз ближайшее, не ближе 100 м к уже включённым
  $('abio').onclick = () => {
    const left = data.points.filter(p => p.kind === 'bio' || p.kind === 'plant').map(p => [p.lat, p.lon]);
    let at = data.you ? [data.you.lat, data.you.lon] : [view.lat, view.lon];
    const path = data.you ? [at] : [];
    while (left.length && path.length < 40) {
      left.sort((a, b) => M.course(at, a, radius()).d - M.course(at, b, radius()).d);
      const next = left.shift();
      if (path.some(p => M.course(p, next, radius()).d < 100)) continue;
      path.push(at = next);
    }
    if (path.length < 2) { $('amsg').textContent = 'Для обхода нужны отмеченные растения: просканируйте их анализатором состава.'; return; }
    act({ action: 'route', name: 'Обход растений', points: path });
  };
  $('asnake').onclick = () => {
    const side = Math.max(500, Math.min(100000, +$('aside').value * 1000 || 3000)), step = Math.max(50, Math.min(5000, +$('astep').value || 300));
    const rows = Math.min(149, Math.round(side / step) + 1), pr = M.projection([view.lat, view.lon], radius()), points = [];
    for (let i = 0; i < rows; i++) {
      const n = side / 2 - side * i / Math.max(1, rows - 1), w = i % 2 ? side / 2 : -side / 2;
      points.push(pr.from(w, n), pr.from(-w, n));
    }
    act({ action: 'route', name: 'Поиск ' + M.metres(side), points });
  };

  let noteTimer = null;
  $('anote').addEventListener('input', () => { clearTimeout(noteTimer); const k = key, text = $('anote').value; noteTimer = setTimeout(() => { if (k === key) act({ action: 'note', text }); }, 800); });

  // лист целиком: карта с заголовком
  $('asave').onclick = () => {
    const sheet = document.createElement('canvas'), w = 1600, h = 1100;
    sheet.width = w; sheet.height = h + 70;
    const c = sheet.getContext('2d');
    c.fillStyle = '#0b0f14'; c.fillRect(0, 0, w, h + 70);
    c.fillStyle = '#ff9a2e'; c.font = '600 28px "Segoe UI"'; c.fillText(data.name, 24, 44);
    c.fillStyle = '#8296aa'; c.font = '18px "Segoe UI"'; c.textAlign = 'right';
    c.fillText('«Разведчик» © Malina Dmitry · ' + new Date().toLocaleDateString('ru-RU'), w - 24, 44);
    const map = document.createElement('canvas');
    map.width = w; map.height = h;
    const m = map.getContext('2d'), k = canvas.clientWidth / (w / 2);
    m.scale(2, 2);
    const keep = view.mpp;
    view.mpp *= k;
    render(m, w / 2, h / 2);
    view.mpp = keep;
    c.drawImage(map, 0, 70);
    const a = document.createElement('a');
    a.href = sheet.toDataURL('image/png'); a.download = 'Карта ' + data.name.replace(/[\\/:*?"<>|]+/g, ' ') + '.png';
    a.click();
  };

  $('alist').addEventListener('click', e => {
    const b = e.target.closest('button[data-key]');
    if (!b) return;
    pick(null);
    key = b.dataset.key; localStorage.setItem('atlasKey', key);
    paintList(); load();
  });
  $('afind').addEventListener('input', paintList);

  // переход из «Командира»: открыть планету, поставить метку в центр и раскрыть её карточку
  // at — место без своей метки на карте: сохранённая точка компаса или отметка растения
  window.showOnMap = async (planetKey, id, at) => {
    // в отдельном окне другого раздела карта открывается своим окном
    if (window.solo && window.solo !== 'map') {
      const opened = window.open('/?window=map&planet=' + encodeURIComponent(planetKey) + '&mark=' + encodeURIComponent(id), 'razvedchik-map', 'popup,width=1100,height=900');
      if (opened) opened.focus();
      return !!opened;
    }
    document.querySelector('[data-tab=map]').click();
    document.querySelector('[data-part=planet]').click();
    pick(null);
    key = planetKey; localStorage.setItem('atlasKey', key);
    show('atlas');
    try { await load(); } catch { $('amsg').textContent = 'Программа не отвечает.'; return false; }
    paintList();
    let p = data && data.key === planetKey && data.points.find(x => x.id === id);
    if (!p && at && data && data.key === planetKey) {
      // отметку растения на карте может заменять знак биологии в том же месте
      p = id && data.points.find(x => (x.kind === 'bio' || x.kind === 'plant') && M.course([x.lat, x.lon], [at.lat, at.lon], radius()).d < 30);
      p = p || { id: 'spot', spot: true, title: at.name || 'Без названия', lat: at.lat, lon: at.lon };
    }
    if (!p) { $('amsg').textContent = 'Этой метки на карте уже нет.'; return false; }
    if (placing) place('');
    $('atool').value = 'look';
    setMode('flat');
    const layer = p.kind === 'photo' ? 'photos' : 'finds';
    layers[layer] = true; root.querySelector('[data-layer=' + layer + ']').checked = true;
    view = { lat: p.lat, lon: p.lon, mpp: Math.min(view.mpp, 4) };
    spin = { lat: p.lat, lon: p.lon };
    // сначала прокрутка: место карточки считается от видимой части окна
    canvas.scrollIntoView({ block: 'center' });
    pick(p, true, [canvas.clientWidth / 2, canvas.clientHeight / 2]);
    // в узком окне карточка лежит под картой
    if (canvas.clientWidth < 520) $('awrap').scrollIntoView({ block: 'center' });
    return true;
  };

  setMode('flat');
  setInterval(() => refresh(false), 3000);
  // подраздел открывают снаружи: при появлении на экране данные подтягиваются сразу
  new IntersectionObserver(seen => { if (seen[0].isIntersecting) refresh(true); }).observe(root);
  show(sub);
  const asked = new URLSearchParams(location.search);
  if (asked.get('mark')) window.showOnMap(asked.get('planet'), asked.get('mark'));
})();
