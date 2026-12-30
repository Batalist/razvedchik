// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Подраздел «Планета» вкладки «Карта»: компас к точке по координатам.
(() => {
  const map = document.getElementById('map');
  const overview = document.createElement('div');
  overview.append(...[...map.childNodes]);
  const tabs = document.createElement('div');
  tabs.className = 's3d'; tabs.style.margin = '10px 0 0';
  tabs.innerHTML = '<button data-part="map">Обзор</button><button data-part="planet">Планета</button>';
  const planet = document.createElement('div');

  const ticks = Array.from({ length: 36 }, (_, i) => '<line x1="180" y1="52" x2="180" y2="' + (i % 9 === 0 ? 66 : i % 3 === 0 ? 62 : 57) + '" transform="rotate(' + i * 10 + ' 180 180)" stroke-width="' + (i % 3 === 0 ? 2 : 1) + '"/>').join('');
  const letters = ['С', 'В', 'Ю', 'З'].map((l, i) => '<text x="180" y="86" transform="rotate(' + i * 90 + ' 180 180)">' + l + '</text>').join('');

  planet.innerHTML = `<style>
    .s3d button[data-part].on{border-color:var(--accent);color:var(--accent)}
    #cgauge{display:block;width:min(100%,300px);margin:0 auto}
    #cgauge [hidden]{display:none}
    #cgauge .ticks{stroke:#ffb45c}
    #cgauge text{fill:#ffc27a;font:700 17px Bahnschrift,"Segoe UI",sans-serif;text-anchor:middle}
    #crose,#cneedle,#cplant{transform-origin:180px 180px;transition:transform .3s cubic-bezier(.22,1,.36,1)}
    #cread{text-align:center}
    #cdist{font:34px/1.1 Bahnschrift,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
    #chint{font-weight:600;font-size:16px;color:var(--accent)}
    #chint.ok{color:var(--bio)} #chint.no{color:var(--bad)}
    .cfields{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
    .cfields label{margin:0;font-size:13px;color:var(--dim)}
    .cfields input{display:block;width:100%;margin-top:2px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:7px 10px;font:inherit}
    .cfields input:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
    .cbuttons{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    .cbuttons button{min-height:34px}
    #cgo{background:var(--accent);border-color:var(--accent);color:#1a1005;font-weight:600}
    #cmsg{margin-top:6px;color:var(--bad);font-size:13px} #cmsg:empty{display:none}
    .cpoint{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px solid var(--line);padding:6px 0}
    .cpoint div{flex:1 1 200px;min-width:0;overflow-wrap:anywhere}
    .crange{display:grid;grid-template-columns:110px 1fr 46px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
    .crange input{width:100%;accent-color:var(--accent)}
    #cfilter{justify-content:center;margin:0 0 10px} #cfilter button.on{border-color:var(--accent);color:var(--accent)}
    .cselects{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}
    .cselects label{margin:0;font-size:13px;color:var(--dim)}
    .cselects select{display:block;width:100%;margin-top:2px;min-height:36px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font:inherit}
    #cstart{background:var(--accent);border-color:var(--accent);color:#1a1005;font-weight:600} #cstart:disabled{opacity:.5}
    #cchart{display:block;width:min(100%,340px);margin:10px auto 4px;background:var(--bg);border:1px solid var(--line);border-radius:10px}
    #cbar{height:6px;border-radius:3px;background:var(--line);overflow:hidden;margin:8px 0} #cbar i{display:block;height:100%;background:var(--bio);transition:width .3s}
    .ckind{width:18px;height:18px;vertical-align:-4px;margin-right:4px}
    #cback{transform-origin:180px 232px;animation:cblink .6s ease-in-out infinite alternate}
@keyframes cblink{to{opacity:.3}}
@media (prefers-reduced-motion:reduce){#crose,#cneedle,#cplant{transition:none}#cback{animation:none}}
  </style>
  <section class="card"><h2>Компас</h2>
    <svg id="cgauge" viewBox="20 16 320 324" role="img" aria-label="Компас: стрелка показывает направление на цель">
      <circle cx="180" cy="180" r="128" fill="none" stroke="#ff9a2e" stroke-opacity=".4"/>
      <g id="crose" class="ticks">${ticks}${letters}</g>
      <polygon points="180,50 173,36 187,36" fill="#fff"/>
      <path id="cback" hidden d="M162 250 V232 A18 18 0 0 1 198 232 V246 M188 238 L198 250 L208 238" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<g id="cplant" hidden><g id="csprout"><circle cx="180" cy="52" r="19" fill="#071410" id="cbadge" stroke="var(--bio)" stroke-width="2.5"/><g id="cleaf"><path d="M180 64V51" stroke="var(--bio)" stroke-width="3" stroke-linecap="round"/><path d="M180 55C172 56 168 51 168 44C175 43 180 47 180 55ZM180 51C180 43 185 39 193 40C193 48 188 52 180 51Z" fill="var(--bio)"/></g><g id="cvolcano" hidden><path d="M167 62L176 48H184L193 62Z" fill="#ffb45c"/><path d="M178 45Q174 42 177 38M183 45Q187 42 184 38" fill="none" stroke="#ffb45c" stroke-width="2.5" stroke-linecap="round"/></g></g></g>
<g id="cneedle" hidden><path d="M180 24L196 52L180 44L164 52Z" fill="currentColor"/><line x1="180" y1="98" x2="180" y2="140" stroke="currentColor" stroke-width="3" stroke-dasharray="5 5"/></g>
    </svg>
    <div id="cread" aria-live="polite"><div id="cdist">—</div><div id="chint"></div><div class="dim" id="cmore"></div><div id="cplantline" style="color:var(--bio);font-weight:600"></div></div>
  </section>
  <section class="card"><h2>Поиск мест</h2>
    <div class="cbuttons" id="cfilter" role="group" aria-label="Что искать"><button data-filter="all">Всё</button><button data-filter="bio">Биология</button><button data-filter="geo">Геология</button></div>
    <div id="csite" class="dim"></div>
    <div id="csetup">
      <div class="cselects">
        <label>Как искать<select id="cshape"><option value="spiral">По спирали от вас</option><option value="strips">Полосами вперёд</option></select></label>
        <label>Между витками<select id="cstep"></select></label>
        <label>Участок<select id="clarge"><option value="">Небольшой</option><option value="1">Большой</option></select></label>
      </div>
      <div id="cplan" class="dim" style="font-size:13px;margin-top:6px"></div>
      <div class="cbuttons"><button id="cstart">Начать поиск</button></div>
    </div>
    <div id="crun" hidden>
      <div id="crunline" style="margin-top:8px"></div><div id="cbar"><i></i></div>
      <svg id="cchart" viewBox="0 0 340 340" role="img" aria-label="Схема поиска: осмотренные и оставшиеся точки"></svg>
      <div class="dim" style="font-size:13px;text-align:center">Зелёным — осмотрено, белая стрелка — вы, север вверху.</div>
      <div class="cbuttons"><button id="cskip">Пропустить точку</button><button id="cpause"></button><button id="cend">Закончить поиск</button></div>
    </div>
    <div id="csmsg" role="alert" style="margin-top:6px;color:var(--bad);font-size:13px"></div>
    <div id="chints" class="dim" style="font-size:13px;margin-top:6px"></div>
  </section>
  <section class="card"><h2>Отмеченные места</h2>
    <label class="check"><input type="checkbox" id="cplants"> Показывать отмеченные места на компасе</label>
    <label class="check"><input type="checkbox" id="ccatalog"> Добавлять находки других игроков из каталога Canonn</label>
    <div id="ccatline" class="dim" style="font-size:13px"></div>
    <div class="cbuttons" style="align-items:center"><select id="cgenus" aria-label="Что отметить" style="min-height:34px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px 8px;font:inherit"></select><button id="cmark">Отметить здесь</button></div>
    <div id="cpmsg" role="alert" style="margin-top:6px;color:var(--bad);font-size:13px"></div>
    <div id="cmarks"></div>
    <div class="dim" style="font-size:13px;margin-top:6px">Игра не сообщает, где растёт жизнь и где геология. Отметка появляется, когда вы сканируете находку анализатором состава, или по кнопке. Запоминается ваше место, поэтому отметка с корабля примерная. Для каталога Canonn через интернет передаётся только название системы.</div>
  </section>
  <section class="card"><h2>Куда лететь</h2>
    <div class="cfields">
      <label>Широта<input id="clat" inputmode="decimal" placeholder="-12.3456" autocomplete="off"></label>
      <label>Долгота<input id="clon" inputmode="decimal" placeholder="145.6789" autocomplete="off"></label>
      <label>Название (по желанию)<input id="cname" maxlength="60" autocomplete="off"></label>
    </div>
    <div class="cbuttons"><button id="cgo">Вести к точке</button><button id="cstop">Остановить</button><button id="csave">Сохранить точку</button>
      <button id="cme">Взять моё место</button><button id="cship">К кораблю</button></div>
    <div id="cmsg" role="alert"></div>
    <div class="dim" style="margin-top:8px;font-size:13px">Обе координаты можно вставить в поле широты одной строкой.</div>
  </section>
  <section class="card"><h2>Сохранённые точки</h2><div id="clist"></div></section>
  <section class="card"><h2>Компас поверх игры</h2>
    <div class="crange"><label for="cscale" style="margin:0">Размер</label><input type="range" id="cscale" min="60" max="160" step="5"><span></span></div>
    <div class="crange"><label for="copacity" style="margin:0">Непрозрачность</label><input type="range" id="copacity" min="30" max="100" step="5"><span></span></div>
    <label class="check"><input type="checkbox" id="csound"> Звук при подлёте к цели</label>
    <div class="dim" style="font-size:13px">Появляется в центре экрана, пока идёт наведение, и не мешает мыши. Переместить: значок «Разведчика» у часов, «Переместить плашку». Игра должна идти в окне без рамки. В полёте игра обновляет координаты шагами, поэтому у цели компас точен до нескольких сотен метров, в ТРП — точнее.</div>
  </section>`;
  map.append(tabs, overview, planet);

  const el = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const km = m => m < 1000 ? m + ' м' : (m / 1000).toLocaleString('ru-RU', { maximumFractionDigits: m < 100000 ? 1 : 0 }) + ' км';
  const time = s => s < 60 ? s + ' с' : s < 3600 ? Math.floor(s / 60) + ' мин ' + s % 60 + ' с' : Math.floor(s / 3600) + ' ч ' + Math.floor(s % 3600 / 60) + ' мин';
  let part = localStorage.getItem('mapPart') === 'planet' ? 'planet' : 'map';
  let now = null, roseAngle = 0, needleAngle = 0, plantAngle = 0, backSide = 0, listed = '', marked = '', offered = '', aimed = '';

  function show(name) {
    part = name;
    localStorage.setItem('mapPart', name);
    overview.hidden = name !== 'map'; planet.hidden = name !== 'planet';
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.part === name);
    if (name === 'map') window.dispatchEvent(new Event('resize'));
    else refresh();
  }
  tabs.addEventListener('click', e => { if (e.target.dataset.part) show(e.target.dataset.part); });

  const shortest = (from, to) => from + ((((to - from) % 360) + 540) % 360) - 180;
  function paint(d) {
    now = d;
    const guide = d.target && d.has && !d.otherBody;
    if (guide && d.heading != null) el('crose').style.transform = 'rotate(' + (roseAngle = shortest(roseAngle, -d.heading)) + 'deg)';
    const needle = guide && d.turn != null && !d.arrived, good = guide && (d.arrived || (d.turn != null && Math.abs(d.turn) <= 3));
    el('cneedle').toggleAttribute('hidden', !needle);
    el('cneedle').style.color = good ? 'var(--bio)' : 'var(--accent)';
    if (needle) el('cneedle').style.transform = 'rotate(' + (needleAngle = shortest(needleAngle, d.turn)) + 'deg)';
    el('cdist').textContent = guide ? km(d.distance) : '—';
    // цель за спиной; около 180° сторона разворота не скачет
  const behind = needle && Math.abs(d.turn) >= 135;
  if (!behind) backSide = 0; else if (!backSide || Math.abs(d.turn) < 170) backSide = d.turn > 0 ? 1 : -1;
  el('cback').toggleAttribute('hidden', !behind);
  el('cneedle').querySelector('line').style.display = behind ? 'none' : '';
  el('cback').style.transform = 'scaleX(' + (backSide || 1) + ')';
  const hint = el('chint');
    hint.className = good ? 'ok' : d.otherBody ? 'no' : '';
    hint.textContent = !d.target ? 'Начните поиск или введите координаты цели' : d.otherBody ? 'Цель на другом небесном теле: ' + d.target.body :
      !d.has ? 'Жду координаты от игры: они появляются у поверхности планеты' : d.arrived ? 'Вы у цели' :
      d.turn == null ? 'Курс на цель ' + d.bearing + '°' : Math.abs(d.turn) <= 3 ? 'Курс верный' : behind ? 'Цель за спиной: разворот ' + (backSide > 0 ? 'вправо' : 'влево') :
      (d.turn > 0 ? 'Вправо ' : 'Влево ') + Math.abs(d.turn) + '°';
    const more = [];
    if (guide && !d.arrived) more.push('курс на цель ' + d.bearing + '°');
    if (guide && d.eta != null) more.push('≈ ' + time(d.eta));
    if (guide && d.note) more.push(d.note);
    if (guide && d.descent != null) more.push('угол вниз ' + d.descent + '°');
    if (d.has) more.push('вы: ' + d.lat.toFixed(4) + ', ' + d.lon.toFixed(4));
    if (d.target) more.push((d.active ? 'ведём: ' : 'остановлено: ') + (d.target.name ? d.target.name + ' · ' : '') + d.target.lat.toFixed(4) + ', ' + d.target.lon.toFixed(4));
    // новая цель, в том числе с карты планеты, попадает в поля «Куда лететь»
    const goal = d.target ? d.target.lat + ' ' + d.target.lon : '';
    if (goal !== aimed && !['clat', 'clon', 'cname'].includes(document.activeElement && document.activeElement.id)) {
      aimed = goal;
      if (d.target) { el('clat').value = d.target.lat.toFixed(4); el('clon').value = d.target.lon.toFixed(4); el('cname').value = d.target.name || ''; }
    }
    el('cmore').textContent = more.join(' · ');
    el('cstop').disabled = !d.active;
    paintPlants(d, guide);
    paintSearch(d);
    el('cme').disabled = !d.has;
    el('cship').disabled = !d.ship;
    if (document.activeElement !== el('csound')) el('csound').checked = d.sound !== false;
    for (const [id, v] of [['cscale', d.scale], ['copacity', d.opacity]]) {
      if (document.activeElement !== el(id)) el(id).value = v;
      el(id).nextElementSibling.textContent = el(id).value + '%';
    }
    const html = d.saved.length ? d.saved.map(p => '<div class="cpoint"><div><b>' + esc(p.name || 'Без названия') + '</b><br><span class="dim">' +
      esc(p.lat + ', ' + p.lon + (p.body ? ' · ' + p.body : '')) + '</span></div><span style="display:flex;flex-wrap:wrap;gap:6px">' + (p.body ? '<button data-see="' + esc(p.id) + '">Показать на карте</button>' : '') + '<button data-go="' + esc(p.id) + '">Вести</button><button data-remove="' + esc(p.id) + '" aria-label="Удалить точку">Удалить</button></span></div>').join('') :
      '<span class="dim">Пока нет. Введите координаты и нажмите «Сохранить точку».</span>';
    if (html !== listed) el('clist').innerHTML = listed = html;
  }

  const KIND = { bio: '<svg class="ckind" viewBox="165 38 30 28" aria-label="Биология"><path d="M180 64V51" stroke="var(--bio)" stroke-width="3" stroke-linecap="round"/><path d="M180 55C172 56 168 51 168 44C175 43 180 47 180 55ZM180 51C180 43 185 39 193 40C193 48 188 52 180 51Z" fill="var(--bio)"/></svg>',
    geo: '<svg class="ckind" viewBox="165 36 30 28" aria-label="Геология"><path d="M167 62L176 48H184L193 62Z" fill="#ffb45c"/><path d="M178 45Q174 42 177 38M183 45Q187 42 184 38" fill="none" stroke="#ffb45c" stroke-width="2.5" stroke-linecap="round"/></svg>' };
  let stepped = '', hinted = '';
  function paintSearch(d) {
    if (!d.filter) return;          // программа ещё не перезапущена
    for (const b of el('cfilter').children) { b.classList.toggle('on', b.dataset.filter === d.filter); b.setAttribute('aria-pressed', b.dataset.filter === d.filter); }
    const s = d.search, x = d.site, open = s && !s.finished;
    el('csite').textContent = x && !x.mapped && !x.bio && !x.geo ? 'Число сигналов неизвестно: планета не картографирована.' : x ? (d.filter !== 'geo' ? 'Биосигналов: ' + (x.bio || 0) + (x.done ? ', собрано ' + x.done : '') + '. ' : '') + (d.filter !== 'bio' ? (x.mapped && !x.geo ? 'Геологии на этой планете нет. ' : 'Геосигналов: ' + (x.geo || 0) + '. ') : '') +
      (x.mapped ? '' : 'Планета не картографирована, данные могут быть неполными.') : 'Подлетите к планете: поиск начинается у поверхности, когда игра передаёт координаты.';
    el('csetup').hidden = !!open; el('crun').hidden = !s;
    const steps = x ? x.steps : [], options = steps.map((m, i) => '<option value="' + i + '">' + km(m) + (i ? '' : ' (внимательно)') + '</option>').join('') || '<option value="0">—</option>';
    if (options !== stepped) { const was = el('cstep').value; el('cstep').innerHTML = stepped = options; if (was && steps[was]) el('cstep').value = was; }
    el('cstart').disabled = !x;
    if (x) {
      const w = steps[+el('cstep').value || 0], n = el('clarge').value ? 8 : 5;
      el('cplan').textContent = el('cshape').value === 'spiral' ? 'Круг радиусом ' + km(w * n) + ', путь около ' + km(Math.round(Math.PI * w * n * n)) + '.'
        : 'Квадрат со стороной ' + km(w * Math.round(1.8 * n)) + ' вправо и вперёд от вас, путь около ' + km(w * Math.round(1.8 * n) * (Math.round(1.8 * n) + 2)) + '.';
    } else el('cplan').textContent = '';
    if (s) {
      el('crunline').innerHTML = '<b>' + (s.finished ? 'Участок осмотрен' : s.paused ? 'Поиск на паузе' : 'Идёт поиск') + '</b> · осмотрено ' + s.done + ' из ' + s.total + (s.finds ? ' · находок ' + s.finds : '') + (s.here ? '' : '<br><span class="dim">Планета: ' + esc(s.body) + '</span>');
      el('cbar').firstElementChild.style.width = Math.round(s.done / s.total * 100) + '%';
      el('cskip').hidden = el('cpause').hidden = !!s.finished;
      el('cskip').disabled = s.paused || !s.here;
      el('cpause').textContent = s.paused ? 'Продолжить' : 'Пауза';
      el('cpause').disabled = s.paused && !s.here;
      el('cend').textContent = s.finished ? 'Убрать схему' : 'Закончить поиск';
      if (s.chart) el('cchart').innerHTML = chart(s.chart, s);
    }
    const hints = d.filter === 'geo' ? 'Геологию высматривайте по столбам пара и светлым или тёмным пятнам с небольшой высоты.' :
      x && x.hints.length ? '<b>' + (x.known ? 'Где растёт' : 'Где может расти') + ':</b> ' + x.hints.map(h => esc(h[0].toLowerCase() + ' — ' + h[1])).join('; ') + '.' : '';
    if (hints !== hinted) el('chints').innerHTML = hinted = hints;
    if (document.activeElement !== el('ccatalog')) el('ccatalog').checked = d.catalogOn;
    const c = d.catalog;
    el('ccatline').textContent = !c ? '' : c.state === 'loading' ? 'Спрашиваю каталог…' : c.state === 'failed' ? 'Каталог не ответил, попробую ещё раз через пять минут.' : c.state === 'wait' ? '' :
      (c.count ? 'В каталоге на этой планете: ' + c.count + '.' : 'В каталоге на этой планете пока ничего нет.') + (c.unplaced ? ' Ещё у ' + c.unplaced + ' находок в системе не указана планета.' : '');
  }
  // схема поиска: путь, осмотренные точки, отметки и командир
  function chart(c, s) {
    const all = c.points, xs = all.map(p => p[0]).concat(0), ys = all.map(p => p[1]).concat(0);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
    const k = 300 / span, at = p => [(170 + (p[0] - cx) * k).toFixed(1), (170 - (p[1] - cy) * k).toFixed(1)], inside = p => p.every(v => v >= 6 && v <= 334);
    const done = new Set(c.done), r = Math.max(2.5, Math.min(9, s.width * k * .32));
    let out = '<polyline points="' + all.map(p => at(p).join()).join(' ') + '" fill="none" stroke="var(--dim)" stroke-opacity=".45"/>';
    all.forEach((p, i) => { const [x, y] = at(p); out += '<circle cx="' + x + '" cy="' + y + '" r="' + r.toFixed(1) + '" fill="' + (done.has(i) ? 'var(--bio)' : i === c.i && !s.finished ? 'var(--accent)' : 'var(--line)') + '"' + (done.has(i) ? ' fill-opacity=".6"' : '') + '/>'; });
    for (const m of c.marks) { const p = at(m).map(Number); if (inside(p)) out += '<rect x="' + (p[0] - 4) + '" y="' + (p[1] - 4) + '" width="8" height="8" transform="rotate(45 ' + p + ')" fill="' + (m[2] === 'geo' ? '#ffb45c' : 'var(--bio)') + '" stroke="#071410" stroke-width="1.5"/>'; }
    if (c.you) {
      const p = at(c.you).map(v => Math.max(9, Math.min(331, v)));
      out += '<path d="M0 -9L6 7L0 3.5L-6 7Z" transform="translate(' + p + ') rotate(' + (c.you[2] || 0) + ')" fill="#fff" stroke="#071410" stroke-width="1.5"/>';
    }
    return out;
  }

  function paintPlants(d, guide) {
    if (!d.genera) return;          // программа ещё не перезапущена
    const p = d.plant;
    el('cplant').toggleAttribute('hidden', !p || p.turn == null);
    if (p && p.turn != null) {
      const geo = p.kind === 'geo';
      el('cleaf').toggleAttribute('hidden', geo); el('cvolcano').toggleAttribute('hidden', !geo);
      el('cbadge').setAttribute('stroke', geo ? '#ffb45c' : 'var(--bio)');
      el('cplant').style.transform = 'rotate(' + (plantAngle = shortest(plantAngle, p.turn)) + 'deg)';
      el('csprout').setAttribute('transform', 'rotate(' + -p.turn + ' 180 52)');
    }
    // без цели по координатам крупно показывается растение
    const main = p && !d.target;
    el('cplantline').textContent = p ? (main ? p.title : guide ? p.line : p.title + ' — ' + p.big + ' · ' + p.hint) : '';
    if (main) { el('cdist').textContent = p.big; el('chint').textContent = p.hint; el('chint').className = p.arrived ? 'ok' : ''; }
    if (p && !guide && d.heading != null) el('crose').style.transform = 'rotate(' + (roseAngle = shortest(roseAngle, -d.heading)) + 'deg)';
    if (document.activeElement !== el('cplants')) el('cplants').checked = d.plants;
    const options = d.genera.map(g => '<option value="' + esc(g.genus) + '">' + esc(g.name) + '</option>').join('');
    if (options !== offered) {
      const was = el('cgenus').value;
      el('cgenus').innerHTML = offered = options;
      if (d.genera.some(g => g.genus === was)) el('cgenus').value = was;
    }
    el('cgenus').hidden = !d.genera.length;
    el('cmark').disabled = !d.has || !d.genera.length;
    let html = d.marks.length ? d.marks.map(m => '<div class="cpoint"><div>' + (KIND[m.kind] || '') + '<b>' + esc(m.name) + '</b>' + (m.distance == null ? '' : ' <span class="dim">' + km(m.distance) + '</span>') +
      (m.canonn || m.seen ? '<br><span class="dim" style="font-size:13px">' + [m.canonn && 'каталог Canonn', m.seen && 'осмотрено'].filter(Boolean).join(' · ') + '</span>' : '') + '</div><button data-lead="' + esc(m.id) + '">Вести</button>' + (m.key ? '<button data-see="' + esc(m.id) + '">Показать на карте</button>' : '') + '<button data-unmark="' + esc(m.id) + '">' + (m.canonn ? 'Скрыть' : 'Удалить') + '</button></div>').join('') : '<div class="dim" style="padding:6px 0">Отметок здесь пока нет.</div>';
    if (d.total > d.marks.length) html += '<div class="dim" style="font-size:13px">Показаны ближайшие ' + d.marks.length + ' из ' + d.total + '.</div>';
    if (html !== marked) el('cmarks').innerHTML = marked = html;
  }

  async function send(body, box = 'cmsg') {
    el('cmsg').textContent = el('cpmsg').textContent = el('csmsg').textContent = '';
    try {
      const r = await (await fetch('/compass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (r.error) el(box).textContent = r.error;
      else paint(r);
    } catch { el('cmsg').textContent = 'Программа не отвечает. Проверьте, запущен ли «Разведчик».'; }
  }

  const number = s => { const t = s.trim().replace(/−/g, '-').replace(',', '.'); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
  // «12.34, -56.78», «12,34 -56,78» и «12.34 / -56.78» из одной строки
  function pair(text) {
    const found = text.replace(/−/g, '-').match(/^\s*(-?\d+(?:[.,]\d+)?)°?\s*(?:[;\/|]|,\s|\s)\s*(-?\d+(?:[.,]\d+)?)°?\s*$/) || text.match(/^\s*(-?\d+\.\d+),(-?\d+\.\d+)\s*$/);
    return found ? [found[1].replace(',', '.'), found[2].replace(',', '.')] : null;
  }
  el('clat').addEventListener('paste', e => {
    const both = pair(e.clipboardData.getData('text'));
    if (both) { e.preventDefault(); [el('clat').value, el('clon').value] = both; }
  });
  function typed(action) {
    const both = !el('clon').value.trim() && pair(el('clat').value);
    if (both) [el('clat').value, el('clon').value] = both;
    const lat = number(el('clat').value), lon = number(el('clon').value);
    if (Number.isNaN(lat) || Number.isNaN(lon)) { el('cmsg').textContent = 'Введите широту и долготу числами, например -12.3456 и 145.6789.'; return; }
    send({ action, lat, lon, name: el('cname').value });
  }
  el('cgo').onclick = () => typed('go');
  el('csave').onclick = () => typed('save');
  el('cstop').onclick = () => send({ action: 'stop' });
  el('cmark').onclick = () => send({ action: 'mark', genus: el('cgenus').value }, 'cpmsg');
  el('cfilter').onclick = e => { if (e.target.dataset.filter) send({ action: 'filter', filter: e.target.dataset.filter }, 'csmsg'); };
  el('cstart').onclick = () => send({ action: 'search', shape: el('cshape').value, step: +el('cstep').value, large: !!el('clarge').value }, 'csmsg');
  el('cskip').onclick = () => send({ action: 'search-skip' }, 'csmsg');
  el('cpause').onclick = () => send({ action: now && now.search && now.search.paused ? 'search-resume' : 'stop' }, 'csmsg');
  el('cend').onclick = () => send({ action: 'search-end' }, 'csmsg');
  for (const id of ['cshape', 'cstep', 'clarge']) el(id).addEventListener('change', () => now && paintSearch(now));
  el('ccatalog').addEventListener('change', () => send({ action: 'look', catalog: el('ccatalog').checked }, 'cpmsg'));
  el('cmarks').addEventListener('click', e => {
    const lead = e.target.dataset.lead && now.marks.find(x => x.id === e.target.dataset.lead);
    if (lead) send({ action: 'go', name: lead.name, lat: lead.lat, lon: lead.lon }, 'cpmsg');
    if (e.target.dataset.unmark) send({ action: 'unmark', id: e.target.dataset.unmark }, 'cpmsg');
    const m = e.target.dataset.see && now.marks.find(x => x.id === e.target.dataset.see);
    if (m) window.showOnMap(m.key, m.id, m);
  });
  // у сохранённой точки есть только название планеты: ключ берётся из списка картографии
  async function see(p) {
    el('cmsg').textContent = '';
    try {
      const found = (await (await fetch('/atlas')).json()).find(x => x.name === p.body);
      if (found) window.showOnMap(found.key, '', p);
      else el('cmsg').textContent = 'Планеты «' + p.body + '» ещё нет в картографии.';
    } catch { el('cmsg').textContent = 'Программа не отвечает. Проверьте, запущен ли «Разведчик».'; }
  }
  el('cplants').addEventListener('change', () => send({ action: 'look', plants: el('cplants').checked }));
  for (const id of ['clat', 'clon', 'cname']) el(id).addEventListener('keydown', e => { if (e.key === 'Enter') typed('go'); });
  el('cme').onclick = () => { if (now && now.has) { el('clat').value = now.lat; el('clon').value = now.lon; } };
  el('cship').onclick = () => { if (now && now.ship) send({ action: 'go', name: 'Корабль', lat: now.ship.lat, lon: now.ship.lon, body: now.ship.body }); };
  el('clist').addEventListener('click', e => {
    const id = e.target.dataset.see || e.target.dataset.go || e.target.dataset.remove, p = now && now.saved.find(x => x.id === id);
    if (!p) return;
    if (e.target.dataset.see) see(p);
    else if (e.target.dataset.go) send({ action: 'go', ...p });
    else if (confirm('Удалить точку «' + (p.name || p.lat + ', ' + p.lon) + '»?')) send({ action: 'remove', id });
  });
  el('csound').addEventListener('change', () => send({ action: 'look', sound: el('csound').checked }));
  for (const id of ['cscale', 'copacity']) el(id).addEventListener('change', () => send({ action: 'look', scale: +el('cscale').value, opacity: +el('copacity').value }));

  let busy = false;
  async function refresh() {
    if (busy || part !== 'planet' || map.hidden || document.hidden) return;
    busy = true;
    try { paint(await (await fetch('/compass?full=1')).json()); } catch {}
    busy = false;
  }
  setInterval(refresh, 500);
  show(part);
})();
