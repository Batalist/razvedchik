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
    #cgauge .ticks{stroke:#ffb45c}
    #cgauge text{fill:#ffc27a;font:700 17px Bahnschrift,"Segoe UI",sans-serif;text-anchor:middle}
    #crose,#cneedle{transform-origin:180px 180px;transition:transform .3s cubic-bezier(.22,1,.36,1)}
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
    .cpoint{display:flex;gap:6px;align-items:center;border-top:1px solid var(--line);padding:6px 0}
    .cpoint div{flex:1;min-width:0;overflow-wrap:anywhere}
    .crange{display:grid;grid-template-columns:110px 1fr 46px;gap:8px;align-items:center;margin:6px 0;font-size:13px}
    .crange input{width:100%;accent-color:var(--accent)}
    #cback{transform-origin:180px 232px;animation:cblink .6s ease-in-out infinite alternate}
@keyframes cblink{to{opacity:.3}}
@media (prefers-reduced-motion:reduce){#crose,#cneedle{transition:none}#cback{animation:none}}
  </style>
  <section class="card"><h2>Компас</h2>
    <svg id="cgauge" viewBox="20 16 320 324" role="img" aria-label="Компас: стрелка показывает направление на цель">
      <circle cx="180" cy="180" r="128" fill="none" stroke="#ff9a2e" stroke-opacity=".4"/>
      <g id="crose" class="ticks">${ticks}${letters}</g>
      <polygon points="180,50 173,36 187,36" fill="#fff"/>
      <path id="cback" hidden d="M162 250 V232 A18 18 0 0 1 198 232 V246 M188 238 L198 250 L208 238" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<g id="cneedle" hidden><path d="M180 24L196 52L180 44L164 52Z" fill="currentColor"/><line x1="180" y1="98" x2="180" y2="140" stroke="currentColor" stroke-width="3" stroke-dasharray="5 5"/></g>
    </svg>
    <div id="cread" aria-live="polite"><div id="cdist">—</div><div id="chint"></div><div class="dim" id="cmore"></div></div>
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
    <div class="dim" style="font-size:13px">Появляется в центре экрана, пока идёт наведение, и не мешает мыши. Переместить: значок «Разведчика» у часов, «Переместить плашку». Игра должна идти в окне без рамки. В полёте игра обновляет координаты шагами, поэтому у цели компас точен до нескольких сотен метров, в ТРП — точнее.</div>
  </section>`;
  map.append(tabs, overview, planet);

  const el = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const km = m => m < 1000 ? m + ' м' : (m / 1000).toLocaleString('ru-RU', { maximumFractionDigits: m < 100000 ? 1 : 0 }) + ' км';
  const time = s => s < 60 ? s + ' с' : s < 3600 ? Math.floor(s / 60) + ' мин ' + s % 60 + ' с' : Math.floor(s / 3600) + ' ч ' + Math.floor(s % 3600 / 60) + ' мин';
  let part = localStorage.getItem('mapPart') === 'planet' ? 'planet' : 'map';
  let now = null, roseAngle = 0, needleAngle = 0, backSide = 0, listed = '';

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
    hint.textContent = !d.target ? 'Введите координаты цели' : d.otherBody ? 'Цель на другом небесном теле: ' + d.target.body :
      !d.has ? 'Жду координаты от игры: они появляются у поверхности планеты' : d.arrived ? 'Вы у цели' :
      d.turn == null ? 'Курс на цель ' + d.bearing + '°' : Math.abs(d.turn) <= 3 ? 'Курс верный' : behind ? 'Цель за спиной: разворот ' + (backSide > 0 ? 'вправо' : 'влево') :
      (d.turn > 0 ? 'Вправо ' : 'Влево ') + Math.abs(d.turn) + '°';
    const more = [];
    if (guide && !d.arrived) more.push('курс на цель ' + d.bearing + '°');
    if (guide && d.eta != null) more.push('≈ ' + time(d.eta));
    if (guide && d.descent != null) more.push('угол вниз ' + d.descent + '°');
    if (d.has) more.push('вы: ' + d.lat.toFixed(4) + ', ' + d.lon.toFixed(4));
    if (d.target) more.push((d.active ? 'ведём: ' : 'остановлено: ') + (d.target.name || d.target.lat + ', ' + d.target.lon));
    el('cmore').textContent = more.join(' · ');
    el('cstop').disabled = !d.active;
    el('cme').disabled = !d.has;
    el('cship').disabled = !d.ship;
    for (const [id, v] of [['cscale', d.scale], ['copacity', d.opacity]]) {
      if (document.activeElement !== el(id)) el(id).value = v;
      el(id).nextElementSibling.textContent = el(id).value + '%';
    }
    const html = d.saved.length ? d.saved.map(p => '<div class="cpoint"><div><b>' + esc(p.name || 'Без названия') + '</b><br><span class="dim">' +
      esc(p.lat + ', ' + p.lon + (p.body ? ' · ' + p.body : '')) + '</span></div><button data-go="' + esc(p.id) + '">Вести</button><button data-remove="' + esc(p.id) + '" aria-label="Удалить точку">Удалить</button></div>').join('') :
      '<span class="dim">Пока нет. Введите координаты и нажмите «Сохранить точку».</span>';
    if (html !== listed) el('clist').innerHTML = listed = html;
  }

  async function send(body) {
    el('cmsg').textContent = '';
    try {
      const r = await (await fetch('/compass', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (r.error) el('cmsg').textContent = r.error;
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
  for (const id of ['clat', 'clon', 'cname']) el(id).addEventListener('keydown', e => { if (e.key === 'Enter') typed('go'); });
  el('cme').onclick = () => { if (now && now.has) { el('clat').value = now.lat; el('clon').value = now.lon; } };
  el('cship').onclick = () => { if (now && now.ship) send({ action: 'go', name: 'Корабль', lat: now.ship.lat, lon: now.ship.lon, body: now.ship.body }); };
  el('clist').addEventListener('click', e => {
    const id = e.target.dataset.go || e.target.dataset.remove, p = now && now.saved.find(x => x.id === id);
    if (!p) return;
    if (e.target.dataset.go) send({ action: 'go', ...p });
    else if (confirm('Удалить точку «' + (p.name || p.lat + ', ' + p.lon) + '»?')) send({ action: 'remove', id });
  });
  for (const id of ['cscale', 'copacity']) el(id).addEventListener('change', () => send({ action: 'look', scale: +el('cscale').value, opacity: +el('copacity').value }));

  let busy = false;
  async function refresh() {
    if (busy || part !== 'planet' || map.hidden || document.hidden) return;
    busy = true;
    try { paint(await (await fetch('/compass')).json()); } catch {}
    busy = false;
  }
  setInterval(refresh, 500);
  show(part);
})();
