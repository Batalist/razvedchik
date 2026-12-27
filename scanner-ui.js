// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Сканер»: трёхмерный сканер окрестностей, маршрут из игры и разговор со штурманом.
(() => {
  const tabs = document.getElementById('tabs');
  const tab = document.createElement('button');
  tab.dataset.tab = 'scanner'; tab.textContent = 'Сканер';
  tabs.insertBefore(tab, tabs.querySelector('[data-tab=settings]'));
  const box = document.createElement('div');
  box.id = 'scanner';
  box.hidden = true;
  box.innerHTML = `<style>
    #scanner canvas{display:block;width:100%;touch-action:none;background:#05090d;border-radius:8px}
    #scv{height:min(62vh,460px);cursor:grab} #rcv{height:220px}
    #scanner .swrap{position:relative} #stip{position:absolute;pointer-events:none;background:rgba(10,16,24,.97);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:8px;padding:6px 10px;font-size:13px;max-width:260px}
    #scats{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:8px;font-size:13px} #scats label{margin:0;white-space:nowrap}
    #scats i{display:inline-block;width:10px;height:10px;border-radius:50%;margin:0 2px}
    #scanner .place{border-top:1px solid var(--line);padding:6px 0} #scanner .place.sel{background:#1c2836}
    #scanner .sbar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}
    #route-card.big{position:fixed;inset:8px;z-index:20;margin:0;overflow:auto} #route-card.big #rcv{height:65vh}
    #chat{max-height:220px;overflow:auto} #chat p{margin:4px 0} #chat .you{color:var(--dim)}
    #q{flex:1;min-width:120px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit}
  </style>
  <section class="card"><h2>Сканер окрестностей</h2><div id="sstat" class="dim" role="status"></div>
    <div class="swrap"><canvas id="scv" tabindex="0" aria-label="Трёхмерный сканер. Тяните, чтобы повернуть, колесо меняет масштаб."></canvas><div id="stip" hidden></div></div>
    <div class="sbar"><button id="srescan">Сканировать заново</button><button id="stop">Вид сверху</button><button id="sspin">Вращение</button></div>
    <div id="scats"></div><div id="ssel"></div></section>
  <section class="card" id="route-card"><h2>Маршрут из игры</h2><div id="rinfo" class="dim"></div><canvas id="rcv" aria-label="Упрощённая карта галактики с маршрутом"></canvas>
    <div class="sbar"><button id="rplay">Проиграть маршрут</button><button id="rbig">Развернуть</button><button id="rall">Вся галактика</button></div><div id="rlist" hidden></div></section>
  <section class="card"><h2>Штурман</h2><div id="chat"></div>
    <div class="sbar"><input id="q" maxlength="300" placeholder="Спросите штурмана" aria-label="Вопрос штурману"><button id="send">Спросить</button><button id="talk">Сказать голосом</button></div>
    <label><input type="checkbox" id="wake"> слушать постоянно и отвечать на слово «Разведчик»</label><div id="mstate" class="dim"></div></section>
  <section class="card"><h2>Что нашлось</h2><div id="slist"></div></section>`;
  document.getElementById('codex').after(box);

  // фигура штурмана: видна на любой вкладке, пока идёт разговор
  document.body.insertAdjacentHTML('beforeend', `<style>
    #pilot{position:fixed;right:12px;bottom:12px;z-index:30;display:flex;align-items:flex-end;gap:8px;max-width:calc(100% - 24px);pointer-events:none}
    #pilot[hidden]{display:none} #pilot p{margin:0;background:rgba(10,16,24,.97);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-width:300px;max-height:160px;overflow:hidden;font-size:13px}
    #pilot canvas{width:150px;height:150px;flex:none}
      </style><div id="pilot" hidden><p></p><canvas width="300" height="300" role="img" aria-label="Штурман"></canvas></div>`);

  const el = id => document.getElementById(id);
  const COLOR = { thargoid: '#ff5d6c', guardian: '#3fe0d0', elw: '#4fd07a', exotic: '#b07cff', poi: '#ff9ad5', ammonia: '#d9c34a', bio: '#a8e06a', water: '#3d8bff', trader: '#ff9a2e', broker: '#e8c08a', unknown: '#8b949e' };
  const NAME = { thargoid: 'Таргоиды', guardian: 'Древние', elw: 'Землеподобные', exotic: 'Чёрные дыры и нейтронные', poi: 'Интересные места', ammonia: 'Аммиачные', bio: 'Богатая жизнь', water: 'Водные', trader: 'Торговцы материалами', broker: 'Брокеры технологий', unknown: 'Нет сведений' };
  const load = () => { try { return JSON.parse(localStorage.getItem('scanCats')) || {}; } catch { return {}; } };
  const off = load();
  let data = null, live = {}, seen = -1, selected = '', yaw = 0.5, pitch = 0.55, zoom = 1, spin = true, dots = [], raf = 0;
  const num = (n, d = 0) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d });
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const copyButton = name => '<button class="copy" data-copy="' + esc(name) + '">Скопировать название</button>';

  // всё, что можно показать точкой: находки и системы без сведений
  function items() {
    if (!data) return [];
    const out = data.places.map(p => ({ ...p, cats: p.cats.filter(c => !off[c.k]) })).filter(p => p.cats.length);
    if (!off.unknown) for (const u of data.unknown) out.push({ id: 'u' + u.name, name: u.name, pos: u.pos, d: u.d, unknown: u, cats: [] });
    return out;
  }
  function detour(p) {
    const r = live.route || [];
    if (r.length < 2) return '';
    return 'от маршрута ' + num(Math.min(...r.map(x => Math.hypot(x.pos[0] - p.pos[0], x.pos[1] - p.pos[1], x.pos[2] - p.pos[2])))) + ' св. лет';
  }
  const summaries = new Map();
  function summary(c) {
    if (!c.summary || !c.url) return '';
    if (!summaries.has(c.url)) {
      summaries.set(c.url, 'Перевожу описание…');
      post('/codex/translate', { id: 'sum|' + c.url }).then(r => r.json()).then(r => { summaries.set(c.url, r.ru || r.error || ''); card(); }, () => summaries.delete(c.url));
    }
    return '<div>' + esc(summaries.get(c.url)) + '</div>';
  }
  function info(p, full) {
    let html = '<b>' + esc(p.name) + '</b> <span class="dim">' + num(p.d, 1) + ' св. лет' + (detour(p) ? ' · ' + detour(p) : '') + (p.been ? ' · вы были' : '') + '</span>';
    if (p.unknown) return html + '<div class="dim">В базе Spansh о системе ничего нет: вероятно, данные о ней никто не передавал. Положение примерное, в кубе ' + p.unknown.size + ' св. лет.</div>';
    return html + p.cats.map(c => '<div><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + COLOR[c.k] + '"></i> ' + esc(c.text) +
      (full && c.url ? ' <a href="' + esc(c.url) + '" target="_blank" rel="noopener">источник</a>' : '') + (full ? summary(c) : '') + '</div>').join('');
  }
  function card() {
    const p = items().find(x => x.id === selected);
    el('ssel').innerHTML = p ? '<div style="margin-top:8px">' + info(p, true) + '<div class="sbar">' + copyButton(p.name) + '</div></div>' : '<div class="dim" style="margin-top:8px">Щёлкните точку на сканере или строку в списке, чтобы скопировать название системы.</div>';
  }
  function list() {
    const all = items(), found = all.filter(p => !p.unknown), empty = all.filter(p => p.unknown);
    const row = p => '<div class="place' + (p.id === selected ? ' sel' : '') + '" data-id="' + esc(p.id) + '">' + info(p, false) + '<div>' + copyButton(p.name) + ' <button data-show="' + esc(p.id) + '">Показать</button></div></div>';
    el('slist').innerHTML = Object.keys(COLOR).filter(k => k !== 'unknown').map(k => {
      const some = found.filter(p => p.cats[0].k === k);
      return some.length ? '<details' + (['thargoid', 'guardian', 'elw', 'exotic', 'poi'].includes(k) ? ' open' : '') + '><summary>' + NAME[k] + ': ' + some.length + '</summary>' + some.slice(0, 12).map(row).join('') + '</details>' : '';
    }).join('') + (empty.length ? '<details><summary style="color:' + COLOR.unknown + '">Нет сведений в базе: ' + empty.length + '</summary>' + empty.slice(0, 20).map(row).join('') + '</details>' : '') ||
      '<div class="dim">Пока ничего не нашлось.</div>';
  }
  function cats() {
    el('scats').innerHTML = Object.keys(COLOR).map(k => {
      const n = !data ? 0 : k === 'unknown' ? data.unknown.length : data.places.filter(p => p.cats.some(c => c.k === k)).length;
      return '<label><input type="checkbox" data-k="' + k + '"' + (off[k] ? '' : ' checked') + '><i style="background:' + COLOR[k] + '"></i>' + NAME[k] + ' ' + n + '</label>';
    }).join('');
  }

  /* ---------- трёхмерный сканер ---------- */
  function size(canvas) {
    const d = window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight, ctx = canvas.getContext('2d');
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    return [ctx, w, h];
  }
  function paint(time) {
    const canvas = el('scv'), [ctx, W, H] = size(canvas);
    dots = [];
    const radius = (data ? data.radius : (window.prefs || {}).scanRadius || 50) / zoom;
    const s = Math.min(W / 2.15, H / 1.7) / radius, cx = W / 2, cy = H / 2;
    const centre = live.here || (data && data.pos) || [0, 0, 0];
    const project = (x, y, z) => {
      const X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = -x * Math.sin(yaw) + z * Math.cos(yaw);
      return [cx + X * s, cy - (y * Math.cos(pitch) + Z * Math.sin(pitch)) * s, Z * Math.cos(pitch) - y * Math.sin(pitch)];
    };
    const at = p => project(p[0] - centre[0], p[1] - centre[1], p[2] - centre[2]);
    const ring = r => { ctx.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 36 * Math.PI, q = project(r * Math.cos(a), 0, r * Math.sin(a)); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); };
    ctx.font = '11px "Segoe UI", sans-serif';
    ctx.strokeStyle = '#1d3a52'; ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) { ring(radius * i / 4); const q = project(radius * i / 4, 0, 0); ctx.fillStyle = '#5d7a93'; ctx.fillText(num(radius * i / 4), q[0] + 3, q[1] - 2); }
    for (let i = 0; i < 8; i++) { const a = i / 4 * Math.PI, o = project(0, 0, 0), q = project(radius * Math.cos(a), 0, radius * Math.sin(a)); ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = '#122636'; ctx.stroke(); }
    // луч сканера
    const turn = (time / 1000) % (Math.PI * 2), o = project(0, 0, 0);
    for (let i = 0; i < 24; i++) {
      const a = turn - i * 0.035, q = project(radius * Math.cos(a), 0, radius * Math.sin(a)), r = project(radius * Math.cos(a - 0.035), 0, radius * Math.sin(a - 0.035));
      ctx.fillStyle = 'rgba(94,200,255,' + (live.busy ? 0.3 : 0.16) * (1 - i / 24) + ')'; ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(q[0], q[1]); ctx.lineTo(r[0], r[1]); ctx.fill();
    }
    if (data) {
      ctx.fillStyle = 'rgba(170,190,210,.45)';
      for (const p of data.systems) { const q = at([p[1], p[2], p[3]]); if (Math.hypot(p[1] - centre[0], p[2] - centre[1], p[3] - centre[2]) <= radius) ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2); }
    }
    const r = live.route || [];
    if (r.length > 1) { ctx.strokeStyle = '#5ec8ff'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); let on = false; for (const p of r) { const q = at(p.pos); if (Math.hypot(p.pos[0] - centre[0], p.pos[1] - centre[1], p.pos[2] - centre[2]) > radius * 1.3) { on = false; continue; } on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); on = true; } ctx.stroke(); ctx.setLineDash([]); }
    const shown = items().filter(p => Math.hypot(p.pos[0] - centre[0], p.pos[1] - centre[1], p.pos[2] - centre[2]) <= radius * 1.05).map(p => [p, at(p.pos)]).sort((a, b) => b[1][2] - a[1][2]);
    for (const [p, q] of shown) {
      const color = p.unknown ? COLOR.unknown : COLOR[p.cats[0].k];
      const foot = project(p.pos[0] - centre[0], 0, p.pos[2] - centre[2]);
      ctx.strokeStyle = color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(foot[0], foot[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.fillStyle = color; ctx.fillRect(foot[0] - 2, foot[1] - 1, 4, 2); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(q[0], q[1], p.unknown ? 3.5 : 5, 0, 7);
      if (p.unknown) { ctx.lineWidth = 1.5; ctx.stroke(); } else ctx.fill();
      [...new Set(p.cats.map(c => c.k))].slice(1, 3).forEach((k, i) => { ctx.fillStyle = COLOR[k]; ctx.fillRect(q[0] + 6 + i * 5, q[1] - 6, 4, 4); });
      if (p.id === selected) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], 10, 0, 7); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '12px "Segoe UI", sans-serif'; ctx.fillText(p.name, q[0] + 13, q[1] + 4); }
      dots.push({ x: q[0], y: q[1], p });
    }
    ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.moveTo(o[0], o[1] - 9); ctx.lineTo(o[0] + 6, o[1] + 6); ctx.lineTo(o[0] - 6, o[1] + 6); ctx.fill();
    ctx.font = '12px "Segoe UI", sans-serif'; ctx.fillText(live.system || '', o[0] + 9, o[1] + 4);
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) spin = false;
  function frame(time) {
    if (box.hidden) { raf = 0; return; }
    if (spin && !drag && el('stip').hidden) yaw += 0.0015;
    paint(still ? 0 : time);
    paintRoute(time);
    raf = requestAnimationFrame(frame);
  }
  let drag = null;
  const canvas = el('scv');
  const near = e => dots.reduce((best, d) => { const r = Math.hypot(d.x - e.offsetX, d.y - e.offsetY); return r < 12 && (!best || r < best.r) ? { r, ...d } : best; }, null);
  canvas.addEventListener('pointerdown', e => { drag = [e.offsetX, e.offsetY, 0]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', e => {
    if (drag && drag[2] < 5) { const hit = near(e); if (hit) { selected = hit.p.id; card(); list(); } }
    drag = null;
  });
  canvas.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.offsetX - drag[0], dy = e.offsetY - drag[1];
      yaw += dx * 0.008; pitch = Math.max(0, Math.min(Math.PI / 2, pitch + dy * 0.008));
      drag = [e.offsetX, e.offsetY, drag[2] + Math.abs(dx) + Math.abs(dy)];
      el('stip').hidden = true; return;
    }
    const hit = near(e), tip = el('stip');
    tip.hidden = !hit;
    if (!hit) return;
    tip.innerHTML = info(hit.p, false) + '<div class="dim">Щёлкните, чтобы скопировать название</div>';
    tip.style.left = Math.max(0, Math.min(canvas.clientWidth - tip.offsetWidth, hit.x + 12)) + 'px';
    tip.style.top = Math.max(0, Math.min(canvas.clientHeight - tip.offsetHeight, hit.y + 12)) + 'px';
  });
  canvas.addEventListener('pointerleave', () => { el('stip').hidden = true; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(1, Math.min(12, zoom * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') yaw -= 0.2; else if (e.key === 'ArrowRight') yaw += 0.2; else if (e.key === '+' || e.key === '=') zoom = Math.min(12, zoom * 1.2); else if (e.key === '-') zoom = Math.max(1, zoom / 1.2); else return;
    e.preventDefault();
  });

  /* ---------- маршрут ---------- */
  let whole = false, playFrom = 0, routeKey = '';
  const LAND = [['Sol', 0, 0], ['Sagittarius A*', 25, 25900], ['Colonia', -9530, 19808], ['Beagle Point', -1112, 65270]];
  function paintRoute(time) {
    const [ctx, W, H] = size(el('rcv'));
    const r = live.route || [], here = live.here;
    let points = r.length > 1 ? r.map(x => [x.pos[0], x.pos[2]]) : here ? [[here[0], here[2]]] : [[0, 0]];
    if (whole) points = points.concat([[-45000, -20000], [45000, 70000]]);
    const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const k = Math.min((W - 80) / Math.max(40, Math.max(...xs) - Math.min(...xs)), (H - 50) / Math.max(40, Math.max(...zs) - Math.min(...zs)));
    const q = p => [W / 2 + (p[0] - mx) * k, H / 2 - (p[1] - mz) * k];
    // диск галактики вокруг центра
    const c = q([25, 25900]);
    ctx.fillStyle = 'rgba(94,140,190,.07)'; for (const f of [1, 0.6, 0.25]) { ctx.beginPath(); ctx.arc(c[0], c[1], 45000 * f * k, 0, 7); ctx.fill(); }
    ctx.font = '11px "Segoe UI", sans-serif';
    for (const [name, x, z] of LAND) { const p = q([x, z]); ctx.strokeStyle = '#8fa6bb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, 7); ctx.stroke(); ctx.fillStyle = '#8fa6bb'; ctx.fillText(name, p[0] + 6, p[1] - 4); }
    if (r.length > 1) {
      ctx.strokeStyle = '#5ec8ff'; ctx.lineWidth = 2; ctx.beginPath(); r.forEach((x, i) => { const p = q([x.pos[0], x.pos[2]]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
      for (const x of r) { const p = q([x.pos[0], x.pos[2]]); ctx.fillStyle = x.fuel ? '#5ec8ff' : '#ff6b5e'; ctx.beginPath(); ctx.arc(p[0], p[1], r.length > 150 ? 1.5 : 3, 0, 7); ctx.fill(); }
      const end = r[r.length - 1], e = q([end.pos[0], end.pos[2]]); ctx.fillStyle = '#5ec8ff'; ctx.font = '12px "Segoe UI", sans-serif'; ctx.fillText(end.name, Math.min(W - ctx.measureText(end.name).width - 6, e[0] + 8), Math.max(14, e[1] - 8));
    }
    if (playFrom && r.length > 1) {
      // проигрывание: от 6 до 30 секунд в зависимости от числа прыжков
      const t = Math.min(1, (time - playFrom) / Math.max(6000, Math.min(30000, r.length * 250))), f = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(f)), a = r[i].pos, b = r[i + 1].pos, u = f - i;
      const p = q([a[0] + (b[0] - a[0]) * u, a[2] + (b[2] - a[2]) * u]), now = r[t === 1 ? r.length - 1 : i];
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 8, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '13px "Segoe UI", sans-serif'; ctx.fillText('прыжок ' + Math.min(r.length - 1, Math.floor(f + 0.001)) + ' из ' + (r.length - 1) + ': ' + now.name + ' (' + now.star + (now.fuel ? ', можно заправиться' : ', без заправки') + ')', 8, H - 8);
      if (t === 1 && time - playFrom > 33000) playFrom = 0;
    }
    if (here) { const p = q([here[0], here[2]]); ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 7); ctx.lineTo(p[0] + 5, p[1] + 5); ctx.lineTo(p[0] - 5, p[1] + 5); ctx.fill(); }
  }
  function routeText() {
    const r = live.route || [];
    const key = r.map(x => x.name).join() + '|' + el('route-card').classList.contains('big');
    if (key === routeKey) return;
    routeKey = key;
    const total = r.slice(1).reduce((a, x, i) => a + Math.hypot(x.pos[0] - r[i].pos[0], x.pos[1] - r[i].pos[1], x.pos[2] - r[i].pos[2]), 0);
    el('rinfo').textContent = r.length > 1 ? 'До ' + r[r.length - 1].name + ': прыжков ' + (r.length - 1) + ', ' + num(total) + ' св. лет. Красные точки — без заправки.' : 'Проложите маршрут на карте галактики в игре, и он появится здесь.';
    el('rplay').disabled = r.length < 2;
    el('rlist').hidden = r.length < 2 || !el('route-card').classList.contains('big');
    el('rlist').innerHTML = r.map((x, i) => '<div class="row"><span>' + i + '. ' + esc(x.name) + ' <span class="dim">' + esc(x.star) + (x.fuel ? '' : ' · без заправки') + '</span></span><span>' + copyButton(x.name) + '</span></div>').join('');
  }

  /* ---------- разговор и микрофон ---------- */
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let wake = localStorage.getItem('scanWake') === '1', rec = null, once = false, talk = {};
  el('wake').checked = wake;
  const mstate = t => { el('mstate').textContent = t; };
  const ask = text => { if (text.trim()) post('/ai/ask', { text }); };
  const aloud = () => window.helpSpeaking || Date.now() - localStorage.getItem('soloSpeaking') < 1500;
  // галочку могли переключить в другом окне
  addEventListener('storage', e => { if (e.key !== 'scanWake') return; wake = el('wake').checked = e.newValue === '1'; if (!wake && rec) rec.abort(); });
  function hear() {
    // откреплённое окно слушает только по кнопке, иначе вопрос уйдёт дважды
    if (!(once || (wake && !window.solo)) || rec || talk.speaking || aloud()) return;          // пока штурман говорит, не слушаем
    if (!Recognition) { mstate('Этот браузер не умеет распознавать речь.'); wake = once = false; return; }
    rec = new Recognition();
    rec.lang = 'ru-RU'; rec.continuous = true;
    rec.onresult = e => {
      const text = e.results[e.results.length - 1][0].transcript.trim();
      mstate('Услышал: ' + text);
      const m = /разведчик[а-я]*[,.!]?\s*/i.exec(text);
      if (once) { once = false; post('/ai/listen', { on: false }); ask(m ? text.slice(m.index + m[0].length) : text); if (!wake) rec.stop(); }
      else if (m) { const rest = text.slice(m.index + m[0].length); if (rest) ask(rest); else { once = true; post('/ai/listen', { on: true }); } }
    };
    rec.onerror = e => {
      if (['no-speech', 'aborted'].includes(e.error)) return;
      wake = once = false; el('wake').checked = false;
      mstate(e.error === 'not-allowed' ? 'Нет доступа к микрофону. Разрешите его для этого окна.' : 'Распознавание не работает: ' + e.error);
    };
    rec.onend = () => { rec = null; if (once && !wake) once = false; };
    try { rec.start(); } catch { rec = null; }
  }
  setInterval(() => { if ((talk.speaking || aloud()) && rec) rec.abort(); else hear(); }, 700);
  el('talk').onclick = () => { once = true; mstate('Говорите…'); post('/ai/listen', { on: true }); if (rec) rec.abort(); else hear(); };
  el('wake').onchange = e => { wake = e.target.checked; localStorage.setItem('scanWake', wake ? '1' : '0'); if (!wake && rec) rec.abort(); mstate(wake ? 'Слушаю. Скажите «Разведчик, что рядом интересного».' : ''); };
  el('send').onclick = () => { ask(el('q').value); el('q').value = ''; };
  el('q').onkeydown = e => { if (e.key === 'Enter') el('send').click(); };

  let chatKey = '';
  async function pollTalk() {
    try {
      talk = await (await fetch('/ai/state')).json();
      const key = JSON.stringify(talk.dialog) + talk.hasKey;
      if (key !== chatKey) {
        chatKey = key;
        el('chat').innerHTML = talk.dialog.map(d => '<p class="' + (d.who === 'you' ? 'you' : '') + '">' + (d.who === 'you' ? 'Вы: ' : 'Штурман: ') + esc(d.text) + '</p>').join('') ||
          '<div class="dim">' + (talk.hasKey ? 'Спросите, например: «что рядом интересного?»' : 'Без ключа GigaChat штурман отвечает только заготовками. Ключ вставляется в настройках.') + '</div>';
        el('chat').scrollTop = 1e6;
      }
      const pilot = el('pilot'), last = [...talk.dialog].reverse().find(d => d.who === 'ai');
      pilot.hidden = !talk.mode || (window.prefs || {}).avatar === false;
      pilot.className = talk.mode;
      pilot.querySelector('p').textContent = talk.mode === 'listening' ? 'Слушаю, командир…' : talk.mode === 'thinking' ? 'Думаю…' : last ? last.text : 'На связи.';
    } catch {}
    setTimeout(pollTalk, 1000);
  }

  async function poll() {
    if (box.hidden) return;
    try {
      const v = await (await fetch('/scan?v=' + seen)).json();
      live = v;
      if ('data' in v) { data = v.data; seen = v.v; cats(); list(); card(); }
      const radius = (window.prefs || {}).scanRadius;
      el('sstat').textContent = radius === 0 ? 'Сканер выключен: задайте радиус в настройках.' : v.busy ? 'Сканирую окрестности…' : v.error ? v.error :
        data ? data.system + ' · радиус ' + data.radius + ' св. лет (меняется в настройках) · серые кольца: пропуски в ближайших кубах космоса' + (data.partial ? ' · часть запросов не прошла' : '') : 'Жду игру.';
      routeText();
    } catch { el('sstat').textContent = 'Программа не отвечает.'; }
  }
  setInterval(poll, 1500);
  // фигура штурмана рисуется, только пока она на экране
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const face = el('pilot').querySelector('canvas'), ink = face.getContext('2d');
  (function animate(now) {
    if (face.offsetParent || !el('pilot').hidden) Avatar.paint(ink, face.width, (window.prefs || {}).avatarStyle || 0, talk.mode, calm.matches ? 0.18 : now / 3000);
    requestAnimationFrame(animate);
  })(0);
  pollTalk();

  box.addEventListener('change', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    off[k] = !e.target.checked; localStorage.setItem('scanCats', JSON.stringify(off)); list(); card();
  });
  box.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.copy) { await navigator.clipboard.writeText(t.dataset.copy); const was = t.textContent; t.textContent = 'Скопировано'; setTimeout(() => { t.textContent = was; }, 1200); }
    else if (t.dataset.show) { selected = t.dataset.show; card(); list(); el('scv').scrollIntoView({ block: 'center' }); }
    else if (t.id === 'srescan') post('/scan/now');
    else if (t.id === 'stop') { pitch = pitch > 1.4 ? 0.55 : Math.PI / 2; yaw = 0; spin = false; }
    else if (t.id === 'sspin') spin = !spin;
    else if (t.id === 'rplay') playFrom = performance.now();
    else if (t.id === 'rbig') { t.textContent = el('route-card').classList.toggle('big') ? 'Свернуть' : 'Развернуть'; routeText(); }
    else if (t.id === 'rall') { whole = !whole; t.textContent = whole ? 'Только маршрут' : 'Вся галактика'; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && el('route-card').classList.contains('big')) el('rbig').click(); });
  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'scanner';
    box.hidden = !mine;
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'settings']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    cats(); card(); list();
    poll();
    if (!raf) raf = requestAnimationFrame(frame);
  });
})();
