// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Карта»: галактика и система, вид сверху (2D) и объёмный (3D). Обычный холст, без библиотек.
(() => {
  const tabs = document.getElementById('tabs');
  tabs.insertAdjacentHTML('beforeend', '<button data-tab="map">Карта</button>');
  const box = document.createElement('div');
  box.id = 'map';
  box.hidden = true;
  box.innerHTML = `<style>
    body.wide main{max-width:1200px}
    .mbar{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}
    .mbar .sep{width:1px;align-self:stretch;background:var(--line)}
    #mwrap{position:relative;margin-top:8px;background:#05080c;border:1px solid var(--line);border-radius:10px;overflow:hidden}
    #mcv{display:block;width:100%;height:clamp(340px,62vh,760px);cursor:grab;touch-action:none;outline:none}
    #mcv:focus-visible{box-shadow:inset 0 0 0 2px var(--accent)}
    #mwrap:fullscreen #mcv{height:100vh}
    #mhint{position:absolute;left:10px;top:8px;right:54px;font-size:12px;color:var(--dim);pointer-events:none;text-shadow:0 0 4px #000}
    #mzoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:4px}
    #mzoom button{width:36px;height:36px;padding:0}
    #map select,#map textarea{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font:inherit}
    #map textarea{width:100%;min-height:52px;margin:6px 0}
    #msearch{flex:1;min-width:160px}
    #mopts{margin-top:8px;padding:6px 12px}
    #mopts summary{min-height:26px;color:var(--text)}
    #mopts summary span{color:var(--accent);font-size:13px}
    #mlayers label{margin:0;font-size:13px;white-space:nowrap}
    #mlegend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--dim);margin-top:6px}
    #mlegend i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
    .mgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
    .mstat{border:1px solid var(--line);border-radius:8px;padding:6px 10px}
    .mstat b{display:block;font-size:19px;font-variant-numeric:tabular-nums}
    .mstat span{font-size:12px;color:var(--dim)}
    .mbars .r{display:grid;grid-template-columns:110px 1fr 56px;gap:8px;align-items:center;font-size:13px}
    .mbars .r i{display:block;height:9px;border-radius:3px;background:var(--accent)}
    .mbars .r span:last-child{text-align:right;font-variant-numeric:tabular-nums}
    .kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;font-size:13px;margin:6px 0}
    .kv span:nth-child(odd){color:var(--dim)}
    #melwlist{max-height:320px;overflow:auto}
    #mlist button{display:flex;width:100%;justify-content:space-between;gap:8px;text-align:left;margin-top:4px}
    #map [hidden]{display:none}
    #mtip{position:absolute;z-index:3;width:max-content;max-width:min(320px,calc(100% - 16px));overflow:auto;background:rgba(10,16,24,.97);border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:8px;padding:8px 10px;font-size:13px;line-height:1.35;box-shadow:0 6px 20px rgba(0,0,0,.6)}
    #mtip .kv{margin:4px 0}
    #mtip h3{display:flex;align-items:center;gap:6px;margin:0;font-size:14px}
    #mtip h4{display:flex;align-items:center;gap:6px;margin:8px 0 0;font-size:13px;border-top:1px solid var(--line);padding-top:6px}
    #mtip button{display:block;width:100%;text-align:left;margin-top:3px}
    #mtip a,#minfo a{color:var(--accent)}
    .mic{width:16px;height:16px;vertical-align:-3px;flex:none}
    #mlayers label .mic,#map .mbar label .mic{margin:0 2px}
    #mlegend span{display:inline-flex;align-items:center;gap:4px}
  </style>
  <div class="mbar" role="toolbar" aria-label="Вид карты">
    <button data-scope="galaxy">Галактика</button><button data-scope="system">Система</button><span class="sep"></span>
    <button data-view="2d">2D</button><button data-view="3d">3D</button><span class="sep"></span>
    <button id="mme">К кораблю</button><button id="mall">Показать всё</button><button id="mfull">Во весь экран</button><button id="mshot">Сохранить картинку</button>
  </div>
  <div class="mbar" data-for="galaxy"><input type="search" id="msearch" placeholder="Найти систему или место" list="mnames" aria-label="Найти систему или место"><datalist id="mnames"></datalist><button id="mplay">Проиграть путь</button><button id="mruler">Линейка</button></div>
  <details class="card" id="mopts"><summary>Слои и фильтры <span></span></summary>
  <div class="mbar" data-for="galaxy">
    <label>Период <select id="mperiod"><option value="0">всё время</option><option value="365">год</option><option value="90">90 дней</option><option value="30">30 дней</option><option value="7">7 дней</option><option value="1">сутки</option></select></label>
    <label>Цвет <select id="mcolor"><option value="star">класс звезды</option><option value="age">давность посещения</option><option value="value">ценность данных</option><option value="find">находки</option><option value="visits">число посещений</option></select></label>
    </div>
  <div class="mbar" role="group" aria-label="Фильтр"><span class="dim" id="mfiltert">Только системы:</span>
    <label><input type="checkbox" id="melw"> с землеподобными мирами</label>
    <label><input type="checkbox" id="mtharg"> с Таргоидами</label>
    <label><input type="checkbox" id="mguard"> со следами Древних</label>
    <label id="mbeenbox" hidden><input type="checkbox" id="mbeen"> где я был</label>
  </div>
  <div class="mbar" id="mlayers"></div></details>
  <div class="mbar" data-for="system"><button id="mspin">Движение орбит</button><button id="mback">Моя система</button></div>
  <div id="mwrap"><canvas id="mcv" tabindex="0" aria-label="Карта. Стрелки двигают, плюс и минус меняют масштаб."></canvas><div id="mhint"></div><div id="mtip" role="tooltip" hidden></div>
    <div id="mzoom"><button id="min" title="Ближе" aria-label="Ближе">+</button><button id="mout" title="Дальше" aria-label="Дальше">&minus;</button></div></div>
  <div id="mlegend"></div>
  <section class="card" id="minfo" hidden></section>
  <section class="card" id="mlist" hidden></section>
  <div id="mxcards"></div>
  <section class="card" id="mstats"></section>`;
  document.getElementById('codex').after(box);

  const el = id => document.getElementById(id);
  const canvas = el('mcv'), ctx = canvas.getContext('2d');
  const num = (n, d = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });
  const day = t => t ? new Date(t * 1000).toLocaleDateString('ru-RU') : '—';
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const load = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
  const store = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  const LAYERS = {
    galaxy: [['path', 'путь', 1], ['route', 'проложенный маршрут', 1], ['places', 'интересные места', 1], ['marks', 'мои метки', 1], ['range', 'дальность прыжка', 1],
      ['finds', 'кольца находок', 0], ['todo', 'куда вернуться', 0], ['plan', 'экспедиция', 1], ['regions', 'регионы', 0], ['deaths', 'гибели', 0], ['grid', 'сетка', 1], ['scale', 'кольца расстояний', 1], ['names', 'названия', 1]],
    system: [['orbits', 'орбиты', 1], ['rings', 'кольца', 1], ['bio', 'жизнь и геология', 1], ['value', 'цены', 0], ['signs', 'значки', 1], ['stations', 'станции', 1], ['land', 'где сесть', 0], ['names', 'названия', 1]]
  };
  let layers = load('mapLayers', {});
  for (const list of Object.values(LAYERS)) for (const [k, , on] of list) if (!(k in layers)) layers[k] = !!on;

  let scope = load('mapScope', 'galaxy'), view = load('mapView', '2d');
  let G = null, S = null, stampNow = '', systemId = '', loading = false, selected = null, ruler = null, play = null, spin = false, clock = 0;
  const TOP = Math.PI / 2;
  const cams = { galaxy: { at: [0, 0, 0], k: 0.05, yaw: 0, pitch: view === '2d' ? TOP : 0.55 }, system: { at: [0, 0, 0], k: 1, yaw: 0.5, pitch: view === '2d' ? TOP : 0.6 } };
  let W = 0, H = 0, picks = [], queued = false, fitted = { galaxy: false, system: false };
  const cam = () => cams[scope];

  /* ---------- проекция: в 2D это вид строго сверху ---------- */
  function project(p) {
    const c = cam(), dx = p[0] - c.at[0], dy = p[1] - c.at[1], dz = p[2] - c.at[2];
    const x = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw), z = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
    const depth = z * Math.cos(c.pitch) - dy * Math.sin(c.pitch);
    const persp = view === '3d' ? Math.max(0.35, Math.min(2.2, 900 / Math.max(200, 900 + depth * c.k * 0.6))) : 1;
    return [W / 2 + x * c.k * persp, H / 2 - (z * Math.sin(c.pitch) + dy * Math.cos(c.pitch)) * c.k * persp, depth, persp];
  }
  const draw = () => { if (!queued) { queued = true; setTimeout(paint, 16); } };

  let taken = [];
  function label(text, x, y, color, force, size = 12) {
    ctx.font = size + 'px "Segoe UI", sans-serif';
    const w = ctx.measureText(text).width, r = [x - 2, y - size, x + w + 2, y + 3];
    if (!force && taken.some(t => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) return false;
    taken.push(r);
    ctx.fillStyle = 'rgba(5,8,12,.75)'; ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    return true;
  }
  const dot = (x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.fill(); };
  const ring = (x, y, r, color, width = 1.5) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
  function line(points, color, width = 1, dash = []) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
    points.forEach((p, i) => { const q = project(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  const circle = (center, r, color, dash) => line(Array.from({ length: 73 }, (_, i) => [center[0] + r * Math.cos(i / 36 * Math.PI), center[1], center[2] + r * Math.sin(i / 36 * Math.PI)]), color, 1, dash);

  /* ---------- пиктограммы: одни и те же на карте, в легенде и в подсказках (поле 24x24) ---------- */
  const ICONS = {
    earth: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3.5 9c4 0 4 3 7 3s1 5 3 8.5M14 3.5c-1 3 1 4 3 4s2 3 3.5 3'],
    thargoid: ['M12 1l2.8 6.4L22 6.500L17.600 12L22 17.500l-7.200-.9L12 23l-2.8-6.4L2 17.500L6.400 12L2 6.500l7.200.9zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z', 1],
    guardian: ['M12 3L21 20H3zM12 9v11M7.5 14.500h9'],
    place: ['M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12zM12 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4'],
    mark: ['M12 2l3 6.5 7 .8-5.2 4.800 1.400 7L12 17.500L5.800 21l1.400-7L2 9.300l7-.8z', 1],
    station: ['M8 3h8l5 5v8l-5 5H8l-5-5V8zM9 10h6v4H9z'],
    bio: ['M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM3 21l11-11'],
    geo: ['M3 21l6-11h6l6 11zM12 7V2M9 7L7 3M15 7l2-4'],
    death: ['M12 3a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM9 10v2M15 10v2M10 21v-3M14 21v-3'],
    carrier: ['M2 10l6-4h8l6 6-6 6H8l-6-4zM8 6v12'],
    ship: ['M12 2l8 20-8-5-8 5z', 1],
    fuel: ['M12 3s7 8 7 12a7 7 0 1 1-14 0c0-4 7-12 7-12z', 1]
  };
  const paths = {};
  // форма рамки отличает категории и без цвета (как в военной символике)
  const FRAMES = {
    thargoid: 'M12 0L24 12L12 24L0 12z',
    guardian: 'M6 1.600h12L24 12l-6 10.400H6L0 12z',
    elw: 'M12 1a11 11 0 1 0 0 22a11 11 0 1 0 0-22z',
    bio: 'M6 1h12a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5z',
    geo: 'M6 1h12a5 5 0 0 1 5 5v12a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V6a5 5 0 0 1 5-5z',
    station: 'M2 2h20v20H2z'
  };
  const KICON = { elw: 'earth', thargoid: 'thargoid', guardian: 'guardian', bio: 'bio', geo: 'geo', station: 'station' };
  const SIGNS = { thargoid: ['#ff5d6c', 'Таргоиды'], guardian: ['#3fe0d0', 'Древние'], elw: ['#4fd07a', 'Землеподобный мир'], bio: ['#5fd38d', 'Жизнь'], geo: ['#ffa24d', 'Геология'], station: ['#ff9a2e', 'Станции и поселения'] };
  const path2d = d => paths[d] || (paths[d] = new Path2D(d));
  function glyph(name, x, y, size, color) {
    const [d, fill] = ICONS[name];
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24);
    ctx.lineWidth = 2.2; ctx.lineJoin = ctx.lineCap = 'round'; ctx.setLineDash([]);
    if (fill) { ctx.fillStyle = color; ctx.fill(path2d(d), 'evenodd'); } else { ctx.strokeStyle = color; ctx.stroke(path2d(d)); }
    ctx.restore();
  }
  // сплошная рамка: вы там были; пунктир: известно только из каталога
  function symbol(kind, x, y, size, color, visited) {
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24);
    ctx.fillStyle = visited ? 'rgba(30,48,66,.96)' : 'rgba(5,8,12,.9)'; ctx.fill(path2d(FRAMES[kind]));
    ctx.strokeStyle = color; ctx.lineWidth = visited ? 2.4 : 1.9; ctx.setLineDash(visited ? [] : [3.5, 2.5]); ctx.stroke(path2d(FRAMES[kind]));
    ctx.restore();
    glyph(KICON[kind], x, y, size * 0.58, color);
  }
  const icon = (name, color) => '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[name][0] + '" ' + (ICONS[name][1] ? 'fill="' + color + '" fill-rule="evenodd"' : 'fill="none" stroke="' + color + '" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"') + '/></svg>';
  const badge = (kind, color, visited = true) => '<svg class="mic" viewBox="-2 -2 28 28" aria-hidden="true"><path d="' + FRAMES[kind] + '" fill="none" stroke="' + color + '" stroke-width="2"' + (visited ? '' : ' stroke-dasharray="4 3"') + '/><g transform="translate(5 5) scale(.58)"><path d="' + ICONS[KICON[kind]][0] + '" ' + (ICONS[KICON[kind]][1] ? 'fill="' + color + '" fill-rule="evenodd"' : 'fill="none" stroke="' + color + '" stroke-width="3"') + '/></g></svg>';

  /* ---------- галактика ---------- */
  const STARS = { O: '#9db4ff', B: '#aec3ff', A: '#dbe4ff', F: '#fbf8ff', G: '#ffe9a8', K: '#ffc46b', M: '#ff7f50', L: '#c0503a', T: '#8c4a5a', Y: '#6b4a5a', N: '#5ef0ff', D: '#ffffff', H: '#b07cff' };
  const starColor = c => STARS[c] || (/^D/.test(c) ? '#ffffff' : /^W|^C|^S|^MS/.test(c) ? '#ff5fb0' : /^T|^AeBe/.test(c) ? '#ffa24d' : '#7b8da0');
  const heat = t => 'hsl(' + Math.round(220 - 220 * Math.max(0, Math.min(1, t))) + ',85%,62%)';
  const LEGEND = {
    star: [['#dbe4ff', 'O B A'], ['#fbf8ff', 'F'], ['#ffe9a8', 'G'], ['#ffc46b', 'K'], ['#ff7f50', 'M'], ['#c0503a', 'L T Y'], ['#5ef0ff', 'нейтронная'], ['#b07cff', 'чёрная дыра'], ['#7b8da0', 'неизвестно']],
    age: [[heat(0), 'давно'], [heat(0.5), 'в середине'], [heat(1), 'недавно']],
    value: [['#4a5b6c', 'нет сканов'], [heat(0.1), 'до 100 тыс'], [heat(0.5), 'около 1 млн'], [heat(1), '10 млн и больше']],
    find: [['#5fd38d', 'собрана биология'], ['#a8e06a', 'есть биосигналы'], ['#c99bff', 'записи кодекса'], ['#5ec8ff', 'землеподобные и водные миры'], ['#ff9a2e', 'есть станции'], ['#4a5b6c', 'ничего']],
    visits: [[heat(0), '1 раз'], [heat(0.5), 'несколько'], [heat(1), 'часто']]
  };
  // поля строки системы
  const ID = 0, NAME = 1, STAR = 5, VISITS = 6, FIRST = 7, LAST = 8, SCANNED = 9, COUNT = 10, BIO = 11, GEO = 12, VALUE = 13, FIRSTS = 14, ORG = 15, CODEX = 16, STATIONS = 17, EARTH = 18, ELW = 19, ELWLIST = 20;
  const KINDS = [['melw', 'elw', '#4fd07a', 'Землеподобные миры'], ['mtharg', 'thargoid', '#ff5d6c', 'Таргоиды'], ['mguard', 'guardian', '#3fe0d0', 'Древние']];
  const filtering = () => KINDS.some(k => el(k[0]).checked);
  // системы под фильтрами, ближние первыми; период ограничивает только ваши посещения
  function matches() {
    const from = since(), ids = from ? new Set(G.path.filter(p => p[1] >= from).map(p => p[0])) : null;
    const index = new Map(G.systems.map((s, i) => [s[ID], i])), found = new Map(), been = el('mbeen').checked;
    const add = (id, name, at, kind, note, site) => {
      let m = found.get(id);
      if (!m) found.set(id, m = { id, name, pos: at, index: index.get(id) ?? -1, kinds: [], notes: [], sites: {} });
      m.kinds.push(kind); m.notes.push(note); if (site) m.sites[kind[1]] = site;
    };
    for (const kind of KINDS) {
      if (!el(kind[0]).checked) continue;
      if (kind[1] === 'elw') G.systems.forEach((s, i) => { if (s[ELW] && (!ids || ids.has(i))) add(s[ID], s[NAME], pos(s), kind, s[ELW] > 1 ? 'землеподобных: ' + s[ELW] : 'землеподобный мир'); });
      else for (const x of G[kind[1]]) {
        const i = index.get(x[0]);
        if (been && (i === undefined || (ids && !ids.has(i)))) continue;
        add(x[0], x[1], [x[2], x[3], x[4]], kind, x[5].concat(x[7]).slice(0, 3).join(', ') || 'сигналы на поверхности', x);
      }
    }
    return [...found.values()].sort((a, b) => dist(a.pos, shipPos()) - dist(b.pos, shipPos()));
  }
  const pos = s => [s[2], s[3], s[4]];
  let span = [0, 1];
  function color(s) {
    const mode = el('mcolor').value;
    if (mode === 'star') return starColor(s[STAR]);
    if (mode === 'age') return heat((s[LAST] - span[0]) / (span[1] - span[0] || 1));
    if (mode === 'value') return s[VALUE] ? heat((Math.log10(s[VALUE]) - 4) / 3) : '#4a5b6c';
    if (mode === 'visits') return heat(Math.log(s[VISITS] || 1) / Math.log(20));
    return s[ORG] ? '#5fd38d' : s[BIO] ? '#a8e06a' : s[CODEX] ? '#c99bff' : s[EARTH] ? '#5ec8ff' : s[STATIONS] ? '#ff9a2e' : '#4a5b6c';
  }
  const since = () => { const d = Number(el('mperiod').value); return d ? Date.now() / 1000 - d * 86400 : 0; };
  const shipPos = () => G && G.here >= 0 ? pos(G.systems[G.here]) : [0, 0, 0];
  const LAND = [['Sol', 0, 0, 0], ['Sagittarius A*', 25.2, -20.9, 25900], ['Colonia', -9530.5, -910.3, 19808.1], ['Beagle Point', -1111.6, -134.2, 65269.8]];

  function nice(x) { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }

  /* ---------- дополнения: регионы, «куда вернуться», экспедиция ---------- */
  const extra = {};
  function paintRegions() {
    const y = view === '3d' ? shipPos()[1] : cam().at[1], r = extra.regions;
    ctx.beginPath(); ctx.strokeStyle = 'rgba(94,200,255,.38)'; ctx.lineWidth = 1;
    for (const [x1, z1, x2, z2] of r.lines) { const a = project([x1, y, z1]), b = project([x2, y, z2]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    for (const [no, x, z] of r.labels) {
      const q = project([x, y, z]), name = (r.list.find(v => v.no === no) || {}).name;
      if (name && q[0] > 0 && q[0] < W - 40 && q[1] > 20 && q[1] < H) { ctx.font = '12px "Segoe UI", sans-serif'; label(name, q[0] - ctx.measureText(name).width / 2, q[1], '#8fc9ea'); }
    }
  }
  function paintExtra() {
    if (layers.todo && !filtering()) for (const s of extra.todo || []) {
      const q = project(s.pos);
      if (q[0] > -10 && q[0] < W + 10 && q[1] > -10 && q[1] < H + 10) ring(q[0], q[1], cam().k > 0.3 ? 8 : 4, '#5fd38d', 1.5);
    }
    const p = extra.plan;
    if (layers.plan && p && p.route.length) {
      line([G.here >= 0 ? shipPos() : p.route[0].pos, ...p.route.map(t => t.pos)], '#ff5fb0', 2, [8, 5]);
      p.route.forEach((t, i) => { const q = project(t.pos); dot(q[0], q[1], 4, '#ff5fb0'); label(String(i + 1), q[0] + 6, q[1] - 6, '#ff9fd0'); });
    }
  }
  window.galaxyMap = {
    card: null, changed: null,
    layer: k => !!layers[k],
    set(k, data) { extra[k] = data; draw(); },
    toggle(k, on) { layers[k] = on; store('mapLayers', layers); controls(); if (on && this.changed) this.changed(); }
  };

  function paintGalaxy() {
    if (!G) return;
    const c = cam(), from = since(), route = G.path.filter(p => p[1] >= from);
    const shown = play != null ? route.slice(0, play) : route;
    const active = from || play != null ? new Set(shown.map(p => p[0])) : null;
    const step = nice(110 / c.k);
    if (layers.grid) {
      const n = Math.ceil(Math.max(W, H) / c.k / step) + 1, y = view === '3d' ? shipPos()[1] : c.at[1];
      const gx = Math.round(c.at[0] / step) * step, gz = Math.round(c.at[2] / step) * step;
      for (let i = -n; i <= n; i++) {
        line([[gx + i * step, y, gz - n * step], [gx + i * step, y, gz + n * step]], '#121d29');
        line([[gx - n * step, y, gz + i * step], [gx + n * step, y, gz + i * step]], '#121d29');
      }
    }
    if (layers.scale && G.here >= 0) for (let i = 1; i <= 4; i++) {
      circle(shipPos(), step * i, '#2f5578', [2, 4]);
      const q = project([shipPos()[0] + step * i, shipPos()[1], shipPos()[2]]);
      if (q[0] > 0 && q[0] < W - 40 && q[1] > 20 && q[1] < H) label(num(step * i), q[0] + 3, q[1] - 3, '#6d859c', false, 11);
    }
    if (layers.regions && extra.regions && extra.regions.ready) paintRegions();
    if (layers.path && !filtering()) for (let i = 1; i < shown.length; i++) {
      const a = G.systems[shown[i - 1][0]], b = G.systems[shown[i][0]];
      // длинные разрывы — это гибель, носитель или перенос; прыжками их не считаем
      if (dist(pos(a), pos(b)) > 600) line([pos(a), pos(b)], 'rgba(255,154,46,.18)', 1, [3, 5]);
      else line([pos(a), pos(b)], 'rgba(255,154,46,' + (0.18 + 0.6 * i / shown.length) + ')', 1);
    }
    if (layers.places && !filtering()) for (const p of G.places) {
      const q = project([p[2], p[3], p[4]]);
      if (q[0] < -5 || q[0] > W + 5 || q[1] < -5 || q[1] > H + 5) continue;
      if (c.k > 0.25) glyph('place', q[0], q[1], 13, 'rgba(201,155,255,.9)');
      else { ctx.fillStyle = 'rgba(201,155,255,.75)'; ctx.fillRect(q[0] - 2, q[1] - 2, 4, 4); }
      picks.push({ x: q[0], y: q[1], r: 8, type: 'place', item: p, rank: 1 });
    }
    const near = c.k > 1.2;
    G.systems.forEach((s, i) => {
      if (active && !active.has(i)) return;
      if (filtering()) return;
      const q = project(pos(s));
      if (q[0] < -10 || q[0] > W + 10 || q[1] < -10 || q[1] > H + 10) return;
      const r = Math.max(1.4, Math.min(6, (1.4 + Math.log10(c.k + 1) * 2.2) * q[3]));
      if (view === '3d' && near) line([pos(s), [s[2], shipPos()[1], s[4]]], 'rgba(130,150,170,.18)');
      dot(q[0], q[1], r, color(s));
      if (layers.finds && (s[ORG] || s[BIO])) ring(q[0], q[1], r + 3, '#5fd38d', 1);
      picks.push({ x: q[0], y: q[1], r: r + 5, type: 'system', item: i, rank: 2 });
      if (layers.names && c.k > 4) label(s[NAME], q[0] + r + 3, q[1] + 4, '#9fb3c8');
    });
    if (filtering()) {
      const groups = [];
      for (const m of matches()) {
        const q = project(m.pos);
        if (q[0] < -10 || q[0] > W + 10 || q[1] < -10 || q[1] > H + 10) continue;
        const g = groups.find(g => Math.abs(g.x - q[0]) < 22 && Math.abs(g.y - q[1]) < 22);
        g ? g.list.push(m) : groups.push({ x: q[0], y: q[1], list: [m] });
      }
      // дальние рисуются первыми, чтобы ближние оставались сверху
      for (const g of groups.slice().reverse()) {
        const m = g.list[0], kind = m.kinds[0], visited = g.list.some(x => x.index >= 0);
        symbol(kind[1], g.x, g.y, 20, kind[2], visited);
        [...new Set(g.list.flatMap(x => x.kinds))].filter(k => k !== kind).forEach((k, i) => symbol(k[1], g.x - 9 + i * 12, g.y + 12, 12, k[2], visited));
        if (g.list.length > 1) {
          const text = String(g.list.length);
          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          const w = ctx.measureText(text).width + 8;
          ctx.fillStyle = '#e8f0f8'; ctx.fillRect(g.x + 6, g.y - 17, w, 13); ctx.fillStyle = '#05080c'; ctx.fillText(text, g.x + 10, g.y - 7);
        }
        taken.push([g.x - 11, g.y - 11, g.x + 11, g.y + 11]);
        picks.push(g.list.length > 1 ? { x: g.x, y: g.y, r: 13, type: 'cluster', item: g.list, rank: 3 } : { x: g.x, y: g.y, r: 12, type: 'match', item: m, rank: 3 });
      }
      if (layers.names) for (const g of groups) if (g.list.length === 1 && (c.k > 0.3 || g.list[0].index >= 0)) label(g.list[0].name, g.x + 14, g.y + 4, g.list[0].kinds[0][2]);
    }
    for (const l of LAND) {
      const q = project(l.slice(1));
      ring(q[0], q[1], 5, '#dbe6f0', 1);
      if (layers.names) label(l[0], q[0] + 8, q[1] - 6, '#dbe6f0');
      picks.push({ x: q[0], y: q[1], r: 9, type: 'land', item: l, rank: 1 });
    }
    if (layers.route && G.route.length > 1) {
      line(G.route.map(r => r.pos), '#5ec8ff', 2, [6, 4]);
      for (const r of G.route) { const q = project(r.pos); dot(q[0], q[1], 2.5, /^[KGBFOAM]$/.test(r.star) ? '#5ec8ff' : '#ff6b5e'); }
      const q = project(G.route[G.route.length - 1].pos); label('цель: ' + G.route[G.route.length - 1].name, q[0] + 6, q[1] + 14, '#5ec8ff', true);
    }
    paintExtra();
    if (layers.marks) G.systems.forEach((s, i) => {
      if (!(s[NAME] in G.marks)) return;
      const q = project(pos(s));
      glyph('mark', q[0], q[1], 15, '#ffd84d');
      if (layers.names) label(G.marks[s[NAME]].split('\n')[0].slice(0, 28) || s[NAME], q[0] + 10, q[1] - 4, '#ffd84d');
      picks.push({ x: q[0], y: q[1], r: 10, type: 'system', item: i, rank: 3 });
    });
    if (layers.deaths) for (const [i, t] of G.deaths) if (t >= from) {
      const q = project(pos(G.systems[i])); glyph('death', q[0], q[1], 14, '#ff6b5e');
      picks.push({ x: q[0], y: q[1], r: 8, type: 'system', item: i, rank: 2 });
    }
    if (G.carrier >= 0) { const q = project(pos(G.systems[G.carrier])); glyph('carrier', q[0], q[1], 18, '#5ec8ff'); label('носитель', q[0] + 9, q[1] + 16, '#5ec8ff'); }
    if (play != null && shown.length) { const q = project(pos(G.systems[shown[shown.length - 1][0]])); ring(q[0], q[1], 10, '#fff', 2); label(day(shown[shown.length - 1][1]), q[0] + 14, q[1], '#fff', true, 14); }
    if (G.here >= 0) {
      const q = project(shipPos());
      if (q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) {
        // корабль за краем экрана: стрелка на краю показывает, в какую он сторону
        const dx = q[0] - W / 2, dy = q[1] - H / 2, t = Math.min((W / 2 - 26) / Math.abs(dx || 1), (H / 2 - 40) / Math.abs(dy || 1));
        const x = W / 2 + dx * t, y = H / 2 + dy * t, text = 'корабль · ' + num(dist(shipPos(), c.at)) + ' св. лет';
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2); glyph('ship', 0, 0, 18, '#ff9a2e'); ctx.restore();
        ctx.font = '12px "Segoe UI", sans-serif';
        label(text, Math.max(8, Math.min(W - ctx.measureText(text).width - 8, x - 60)), y + (dy > 0 ? -16 : 24), '#ff9a2e', true);
      } else {
        glyph('ship', q[0], q[1], 16, '#ff9a2e'); ring(q[0], q[1], 14, 'rgba(255,154,46,.55)', 1);
        label('Вы: ' + G.systems[G.here][NAME], q[0] + 18, q[1] + 4, '#ff9a2e', true, 13);
      }
      if (layers.range && G.jump && G.jump * c.k > 14) circle(shipPos(), G.jump, 'rgba(255,154,46,.5)', [4, 4]);
    }
    if (ruler && ruler.length) {
      for (const p of ruler) { const q = project(p.pos); ring(q[0], q[1], 7, '#fff', 2); }
      if (ruler.length === 2) {
        line([ruler[0].pos, ruler[1].pos], '#fff', 1.5, [5, 4]);
        const q = project(ruler[0].pos.map((v, i) => (v + ruler[1].pos[i]) / 2));
        label(measure(), q[0] + 6, q[1] - 6, '#fff', true, 13);
      }
    }
    if (selected && selected.pos) { const q = project(selected.pos); ring(q[0], q[1], 12, '#fff', 1.5); }
    // масштабная линейка
    const w = step * c.k; ctx.fillStyle = '#8296aa'; ctx.fillRect(12, H - 14, w, 2); ctx.font = '12px "Segoe UI"'; ctx.fillText(num(step) + ' св. лет', 12, H - 20);
    el('mhint').textContent = (filtering() ? 'Найдено систем: ' + num(matches().length) + ' · сплошная рамка: вы там были' : active ? 'Показано систем: ' + num(active.size) : 'Систем: ' + num(G.systems.length)) + ' · ' +
      (view === '3d' ? 'тяните, чтобы вращать; Shift — сдвигать' : 'тяните, чтобы сдвигать') + (ruler ? ' · линейка: отметьте две точки' : '');
  }
  function measure() {
    const d = dist(ruler[0].pos, ruler[1].pos);
    return num(d, 1) + ' св. лет' + (G.jump ? ' · прыжков не меньше ' + Math.max(1, Math.ceil(d / G.jump)) : '');
  }

  /* ---------- система ---------- */
  const PLANET = { 'Metal rich body': ['#d8a47f', 'Богатая металлами'], 'High metal content body': ['#c98a62', 'Много металлов'], 'Rocky body': ['#a39a8e', 'Каменистая'],
    'Icy body': ['#bfe3f5', 'Ледяная'], 'Rocky ice body': ['#93b4c4', 'Камень и лёд'], 'Earthlike body': ['#4fd07a', 'Землеподобная'], 'Water world': ['#3d8bff', 'Водный мир'],
    'Ammonia world': ['#d9c34a', 'Аммиачный мир'], 'Water giant': ['#4aa6d9', 'Водный гигант'] };
  const look = b => b.kind === 'star' ? [starColor(b.type), 'Звезда ' + b.type] : PLANET[b.type] ||
    (/giant/i.test(b.type) ? ['#d9a866', 'Газовый гигант ' + (/class (\w+)/i.test(b.type) ? 'класса ' + RegExp.$1 : /water/i.test(b.type) ? 'с водной жизнью' : /ammonia/i.test(b.type) ? 'с аммиачной жизнью' : '')] : ['#888', b.type]);
  const size = b => b.kind === 'star' ? 15 : /giant/i.test(b.type) ? 12 : 5 + Math.min(3, (b.radius || 0) / 3000);

  function angle(b, time) {
    const rad = Math.PI / 180;
    if (!b.period) return (b.anom || 0) * rad + b.id;
    const M = rad * ((b.anom || 0) + 360 * (((time - (b.epoch || time)) / 86400000 / b.period) % 1));
    let E = M;
    for (let i = 0; i < 6; i++) E -= (E - b.ecc * Math.sin(E) - M) / (1 - b.ecc * Math.cos(E));
    return Math.atan2(Math.sqrt(Math.max(0, 1 - b.ecc * b.ecc)) * Math.sin(E), Math.cos(E) - b.ecc);
  }
  function orbit(b, r, nu) {
    const rad = Math.PI / 180, u = nu + (b.argp || 0) * rad, n = (b.node || 0) * rad, i = view === '3d' ? (b.inc || 0) * rad : 0;
    return [r * (Math.cos(n) * Math.cos(u) - Math.sin(n) * Math.sin(u) * Math.cos(i)), r * Math.sin(u) * Math.sin(i), r * (Math.sin(n) * Math.cos(u) + Math.cos(n) * Math.sin(u) * Math.cos(i))];
  }
  // направление на орбите настоящее, расстояния сжаты, чтобы всё было видно
  function layout(time) {
    const ids = new Set(S.bodies.map(b => b.id)), kids = new Map();
    for (const b of S.bodies) {
      let p = (b.parents || []).find(id => ids.has(id) && id !== b.id);
      if (p === undefined) p = 'root';
      if (!kids.has(p)) kids.set(p, []);
      kids.get(p).push(b);
    }
    for (const l of kids.values()) l.sort((a, b) => (a.sma || a.ls) - (b.sma || b.ls) || a.id - b.id);
    const radius = new Map(), extent = new Map();
    const measureBody = b => {
      let edge = size(b) + 10;
      for (const k of kids.get(b.id) || []) { measureBody(k); const r = edge + extent.get(k.id) + 8; radius.set(k.id, r); edge = r + extent.get(k.id); }
      extent.set(b.id, edge);
    };
    const roots = kids.get('root') || [];
    roots.forEach(measureBody);
    let edge = 0;
    roots.forEach((b, i) => { const r = i ? edge + extent.get(b.id) + 20 : 0; radius.set(b.id, r); edge = i ? r + extent.get(b.id) : extent.get(b.id); });
    const place = new Map(), orbits = [];
    const put = (b, c) => {
      const r = radius.get(b.id);
      const p = r ? orbit(b, r, angle(b, time)).map((v, i) => v + c[i]) : c;
      place.set(b.id, p);
      if (r) orbits.push({ b, r, c });
      for (const k of kids.get(b.id) || []) put(k, p);
    };
    roots.forEach(b => put(b, [0, 0, 0]));
    return { place, orbits, edge: edge || 100 };
  }

  /* ---------- значки тел: те же правила, что и на карте галактики ---------- */
  const siteFor = group => G && S && G[group].find(x => x[0] === S.address);
  const fullName = b => b.name === 'главная' ? S.name : S.name + ' ' + b.name;
  const seen = (x, b) => x[7].some(t => [fullName(b), b.name].some(n => t === 'сигналы на ' + n || t === 'руины или постройка на ' + n));
  const mine = b => b.source === 'scan' || !!b.own || (b.organics || []).length > 0;
  function marksOf(b) {
    const list = [];
    for (const group of ['thargoid', 'guardian']) {
      const x = siteFor(group);
      if (x && (seen(x, b) || x[6].includes(b.name) || (x[8] || []).some(i => i.n === b.name))) list.push([group, seen(x, b) || mine(b)]);
    }
    if (b.type === 'Earthlike body') list.push(['elw', mine(b)]);
    if (b.bio) list.push(['bio', mine(b)]);
    if (b.geo) list.push(['geo', mine(b)]);
    return list;
  }
  const visibleMarks = b => marksOf(b).filter(([k]) => k === 'bio' || k === 'geo' ? layers.bio : layers.signs);
  const wanted = () => KINDS.filter(k => el(k[0]).checked).map(k => k[1]);
  const badges = list => list.map(([k, own]) => badge(k, SIGNS[k][0], own)).join('');
  function countBox(x, y, n) {
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    const w = ctx.measureText(n).width + 8;
    ctx.fillStyle = '#e8f0f8'; ctx.fillRect(x, y, w, 13); ctx.fillStyle = '#05080c'; ctx.fillText(n, x + 4, y + 10);
    return w;
  }

  let L = null;
  function paintSystem() {
    el('mhint').textContent = loading ? 'Загружаю систему...' : !S ? 'Нет данных о системе' : S.name + ' · тел на карте: ' + S.bodies.length + (S.count ? ' · всего в системе по гудку: ' + S.count : '') +
      ' · расстояния сжаты' + (S.base === 'error' ? ' · база Spansh не ответила, только ваши сканы' : '');
    if (!S || !S.bodies.length) return;
    L = layout(Date.now() + clock);
    if (layers.orbits) for (const o of L.orbits) line(Array.from({ length: 73 }, (_, i) => orbit(o.b, o.r, i / 36 * Math.PI).map((v, k) => v + o.c[k])), '#1d2b3a');
    const list = S.bodies.map(b => ({ b, q: project(L.place.get(b.id)) })).sort((a, b) => b.q[2] - a.q[2]);
    const z = Math.max(0.55, Math.min(2.2, Math.sqrt(cam().k)));
    const want = wanted(), dimmed = b => want.length && !marksOf(b).some(([k]) => want.includes(k));
    for (const { b, q } of list) {
      const r = size(b) * z * q[3], col = look(b)[0];
      ctx.globalAlpha = dimmed(b) ? 0.25 : 1;
      if (view === '3d') { const g = ctx.createRadialGradient(q[0] - r / 3, q[1] - r / 3, r * 0.1, q[0], q[1], r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, col); g.addColorStop(1, b.kind === 'star' ? col : '#10151c'); dot(q[0], q[1], r, g); }
      else dot(q[0], q[1], r, col);
      if (b.kind === 'star') ring(q[0], q[1], r + 3, col + '55', 4);
      if (layers.rings && b.rings && b.rings.length) { ctx.beginPath(); ctx.ellipse(q[0], q[1], r * 1.9, r * (view === '3d' ? 0.6 * Math.max(0.2, Math.sin(cam().pitch)) : 0.75), -0.3, 0, 7); ctx.strokeStyle = 'rgba(220,200,160,.75)'; ctx.lineWidth = 1.5; ctx.stroke(); }
      if (layers.land && b.landable) ring(q[0], q[1], r + 2.5, '#5ec8ff', 1.5);
      if (selected && selected.body === b.id) ring(q[0], q[1], r + 6, '#fff', 2);
      if (state.body === b.id && S.address === state.here) { ring(q[0], q[1], r + 9, '#ff9a2e', 2); label('вы здесь', q[0] - 26, q[1] - r - 14, '#ff9a2e', true); }
      picks.push({ x: q[0], y: q[1], r: Math.max(10, r + 4), type: 'body', item: b, rank: 2 });
    }
    ctx.globalAlpha = 1;
    if (want.length) el('mhint').textContent = S.name + ' · тел под фильтром: ' + S.bodies.filter(b => !dimmed(b)).length + ' · расстояния сжаты';
    const groups = [];
    for (const { b, q } of list.slice().reverse()) {
      const signs = visibleMarks(b);
      if (!signs.length) continue;
      const g = groups.find(g => Math.abs(g.x - q[0]) < 18 && Math.abs(g.y - q[1]) < 18);
      const item = { b, signs, r: size(b) * z * q[3] };
      g ? g.list.push(item) : groups.push({ x: q[0], y: q[1], list: [item] });
    }
    const order = Object.keys(SIGNS), first = s => order.indexOf(s[0]);
    for (const g of groups) {
      const { b, r } = g.list[0];
      if (g.list.length === 1) g.list[0].signs.forEach(([k, own], i) => {
        const x = g.x - r - 9 - i * 16, y = g.y - r + 1;
        ctx.globalAlpha = dimmed(b) ? 0.25 : 1;
        symbol(k, x, y, 15, SIGNS[k][0], own);
        taken.push([x - 8, y - 8, x + 8, y + 8]);
        picks.push({ x, y, r: 8, type: 'body', item: b, rank: 2 });
      });
      else {
        const [k, own] = g.list.flatMap(i => i.signs).sort((a, c) => first(a) - first(c))[0], x = g.x - r - 11, y = g.y - r - 3;
        ctx.globalAlpha = g.list.every(i => dimmed(i.b)) ? 0.25 : 1;
        symbol(k, x, y, 17, SIGNS[k][0], own);
        const w = countBox(x - 8, y + 6, String(g.list.length));
        taken.push([x - 9, y - 9, x - 8 + w, y + 19]);
        picks.push({ x, y: y + 3, r: 13, type: 'bodies', item: g.list.map(i => i.b), rank: 3 });
      }
      ctx.globalAlpha = 1;
    }
    // что известно о системе целиком, даже если планета в каталоге не названа
    ['thargoid', 'guardian'].filter(k => layers.signs && siteFor(k)).forEach((k, i) => {
      const y = H - 24 - i * 26, own = siteFor(k)[7].length > 0 || G.systems.some(s => s[ID] === S.address);
      symbol(k, 22, y, 20, SIGNS[k][0], own);
      label('в системе: ' + SIGNS[k][1], 36, y + 4, SIGNS[k][0], true);
      taken.push([10, y - 11, 160, y + 11]);
      picks.push({ x: 22, y, r: 13, type: 'sys', item: k, rank: 3 });
    });
    // подписи не должны закрывать тела и значки станций
    for (const { b, q } of list) { const r = size(b) * z * q[3]; taken.push([q[0] - r, q[1] - r, q[0] + r, q[1] + r]); }
    const hosts = new Map();
    if (layers.stations) for (const s of S.stations) {
      const host = S.bodies.find(b => b.id === s.body) || S.bodies.reduce((a, b) => Math.abs(b.ls - s.ls) < Math.abs(a.ls - s.ls) ? b : a);
      if (!hosts.has(host.id)) hosts.set(host.id, { host, list: [] });
      hosts.get(host.id).list.push(s);
    }
    for (const { host, list: docks } of hosts.values()) {
      const q = project(L.place.get(host.id)), r = size(host) * z * q[3];
      const x = q[0] + r * 0.7 + 2, y = q[1] - r * 0.7 - 12, text = docks.length > 1 ? String(docks.length) : '';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      const w = text ? ctx.measureText(text).width + 13 : 9;
      symbol('station', x + 8, y + 6.5, 16, '#ff9a2e', docks.some(s => s.visited));
      if (text) countBox(x + 16, y, text);
      taken.push([x, y, x + w + 4, y + 13]);
      picks.push({ x: x + (w + 4) / 2, y: y + 6, r: 11, type: 'station', item: docks, rank: 3 });
    }
    for (const { b, q } of list.slice().sort((a, b) => (b.b.bio || 0) - (a.b.bio || 0) || b.b.mapValue - a.b.mapValue)) {
      const r = size(b) * z * q[3];
      const tags = [layers.names && b.name, layers.bio && b.bio && 'жизнь ' + b.bio, layers.bio && b.geo && 'гео ' + b.geo,
        layers.value && (b.mapValue || b.value) && short(b.mapValue || b.value)].filter(Boolean).join(' · ');
      if (!tags) continue;
      ctx.font = '12px "Segoe UI", sans-serif';
      const w = ctx.measureText(tags).width, color = layers.bio && b.bio ? '#5fd38d' : '#b9c9da';
      [[r + 3, r + 9], [r + 3, -r - 3], [-r - 3 - w, r + 9], [-r - 3 - w, -r - 3], [-w / 2, r + 16]].some(([dx, dy]) => label(tags, q[0] + dx, q[1] + dy, color));
    }
  }
  const short = n => n >= 1e6 ? num(n / 1e6, 1) + ' млн' : num(n / 1000) + ' тыс';

  function paint() {
    queued = false;
    if (box.hidden) return;
    const d = shotScale || window.devicePixelRatio || 1, w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    W = w; H = h; picks = []; taken = [];
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    scope === 'galaxy' ? paintGalaxy() : paintSystem();
  }

  /* ---------- картинка: текущий вид карты с заголовком и условными обозначениями ---------- */
  let shotScale = 0;
  // кольца и маршрут: те же цвета и штрихи, что на карте, и расстояния словами
  function lineKeys() {
    if (scope !== 'galaxy' || !G) return [];
    const list = [], k = cam().k, ship = G.here >= 0;
    const inFrame = p => { const q = project(p); return q[0] >= 0 && q[0] <= W && q[1] >= 0 && q[1] <= H; };
    const ringSeen = r => Array.from({ length: 72 }, (_, i) => i / 36 * Math.PI).some(a => inFrame([shipPos()[0] + r * Math.cos(a), shipPos()[1], shipPos()[2] + r * Math.sin(a)]));
    if (layers.scale && ship) {
      const step = nice(110 / k), radii = [1, 2, 3, 4].map(i => step * i).filter(ringSeen);
      if (radii.length) list.push({ line: '#2f5578', dash: [2, 4], text: 'кольца расстояний от корабля: ' + radii.map(r => num(r)).join(', ') + ' св. лет' });
    }
    if (layers.range && ship && G.jump && G.jump * k > 14 && ringSeen(G.jump)) list.push({ line: 'rgba(255,154,46,.5)', dash: [4, 4], text: 'дальность прыжка: ' + num(G.jump, 1) + ' св. лет' });
    if (layers.route) {
      if (G.route.length > 1) {
        const total = G.route.slice(1).reduce((a, r, i) => a + dist(G.route[i].pos, r.pos), 0);
        list.push({ line: '#5ec8ff', dash: [6, 4], text: 'проложенный маршрут до ' + G.route[G.route.length - 1].name + ': прыжков ' + (G.route.length - 1) + ', ' + num(total, 1) + ' св. лет' + (G.route.some(r => inFrame(r.pos)) ? '' : ' (за краем кадра)') });
        list.push({ color: '#5ec8ff', text: 'на маршруте можно заправиться' });
        list.push({ color: '#ff6b5e', text: 'на маршруте заправки нет' });
      } else list.push({ text: 'маршрут в игре не проложен' });
    }
    return list;
  }
  async function saveImage() {
    if (!canvas.clientWidth) return;
    // значки легенды нарисованы в SVG, превращаем их в картинки до съёмки карты
    const items = await Promise.all([...el('mlegend').querySelectorAll('span')].map(async n => {
      const svg = n.querySelector('svg'), dot = n.querySelector('i'), item = { text: n.textContent.trim(), color: dot ? dot.style.backgroundColor : '' };
      if (svg) {
        const copy = svg.cloneNode(true);
        copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', 28); copy.setAttribute('height', 28);
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
        try { await img.decode(); item.img = img; } catch {}
      }
      return item;
    }));
    items.push(...lineKeys().map(item => ({ ...item, row: !item.color })));
    const d = Math.max(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    const css = getComputedStyle(document.body), dim = css.getPropertyValue('--dim').trim() || '#8595a6';
    const now = new Date(), two = n => String(n).padStart(2, '0');
    const galaxyView = scope === 'galaxy';
    const name = 'Разведчик · ' + (galaxyView ? 'карта галактики' : 'система ' + (S ? S.name : '')) + ' · ' + view.toUpperCase();
    const note = [now.toLocaleString('ru-RU', { dateStyle: 'long', timeStyle: 'short' }),
      ...KINDS.filter(k => el(k[0]).checked).map(k => (galaxyView ? 'фильтр: ' : 'выделено: ') + k[3].toLowerCase()),
      galaxyView && el('mperiod').value !== '0' ? 'период: ' + el('mperiod').selectedOptions[0].text : ''].filter(Boolean).join(' · ');

    const out = document.createElement('canvas'), o = out.getContext('2d');
    // раскладка легенды по строкам
    o.font = '13px "Segoe UI", sans-serif';
    let x = 12, y = 0;
    for (const item of items) {
      item.mark = item.line ? 34 : item.img ? 20 : item.color ? 14 : 0;
      const size = item.mark + o.measureText(item.text).width;
      if ((item.row || x + size > w - 12) && x > 12) { x = 12; y += 22; }
      item.x = x; item.y = y; x += size + 14;
    }
    const top = 54, legend = items.length ? y + 34 : 0;
    out.width = Math.round(w * d); out.height = Math.round((top + h + legend) * d);
    o.scale(d, d);
    o.fillStyle = '#080c11'; o.fillRect(0, 0, w, top + h + legend);
    o.textBaseline = 'middle';
    o.fillStyle = '#ff9a2e'; o.font = 'bold 16px "Segoe UI", sans-serif'; o.fillText(name, 12, 19, w - 24);
    o.fillStyle = dim; o.font = '12px "Segoe UI", sans-serif'; o.fillText(note, 12, 40, w - 24);

    // карта перерисовывается в двойном разрешении, чтобы подписи были чёткими
    shotScale = d;
    try { draw(); o.drawImage(canvas, 0, top, w, h); } finally { shotScale = 0; draw(); }

    o.font = '13px "Segoe UI", sans-serif';
    for (const item of items) {
      const cy = top + h + 17 + item.y;
      if (item.line) {
        o.strokeStyle = item.line; o.lineWidth = 2; o.setLineDash(item.dash); o.beginPath(); o.moveTo(item.x, cy); o.lineTo(item.x + 26, cy); o.stroke(); o.setLineDash([]);
      } else if (item.img) o.drawImage(item.img, item.x, cy - 8, 16, 16);
      else if (item.color) { o.fillStyle = item.color; o.beginPath(); o.arc(item.x + 5, cy, 4.5, 0, 7); o.fill(); }
      o.fillStyle = dim; o.fillText(item.text, item.x + item.mark, cy, w - 24 - item.mark);
    }
    const blob = await new Promise(r => out.toBlob(r, 'image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'razvedchik-karta-' + (galaxyView ? 'galaktika' : 'sistema') + '-' + now.getFullYear() + '-' + two(now.getMonth() + 1) + '-' + two(now.getDate()) + '-' + two(now.getHours()) + two(now.getMinutes()) + two(now.getSeconds()) + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const button = el('mshot');
    button.textContent = 'Сохранено в «Загрузки»';
    setTimeout(() => { button.textContent = 'Сохранить картинку'; }, 2500);
  }

  /* ---------- камера ---------- */
  function fit(points) {
    if (!points.length || !W) return;
    const lo = [0, 1, 2].map(i => Math.min(...points.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...points.map(p => p[i])));
    const c = cam(); c.at = lo.map((v, i) => (v + hi[i]) / 2); c.yaw = scope === 'system' && view === '3d' ? 0.5 : 0;
    c.k = Math.max(0.002, Math.min(20, 0.88 * Math.min(W / Math.max(30, hi[0] - lo[0]), H / Math.max(30, hi[2] - lo[2]))));
    draw();
  }
  function fitAll() {
    if (scope === 'galaxy') { if (G) fit(filtering() ? matches().map(m => m.pos) : G.path.filter(p => p[1] >= since()).map(p => pos(G.systems[p[0]]))); }
    else if (L) { const c = cam(); c.at = [0, 0, 0]; c.k = Math.max(0.05, Math.min(6, 0.46 * Math.min(W, H) / L.edge)); draw(); }
  }
  function toShip() {
    if (scope === 'galaxy') { cam().at = shipPos().slice(); cam().k = Math.max(cam().k, 4); draw(); }
    else openSystem(state.here);
  }
  function zoom(f, x = W / 2, y = H / 2) {
    const c = cam(), k = Math.max(scope === 'galaxy' ? 0.002 : 0.05, Math.min(scope === 'galaxy' ? 80 : 20, c.k * f));
    if (view === '2d') { const dx = (x - W / 2), dy = (y - H / 2); c.at[0] += dx / c.k - dx / k; c.at[2] -= dy / c.k - dy / k; }
    c.k = k; draw();
  }
  function move(dx, dy) {
    const c = cam(), s = Math.max(0.3, Math.sin(c.pitch));
    const x = -dx / c.k, z = dy / c.k / s;
    c.at[0] += x * Math.cos(c.yaw) + z * Math.sin(c.yaw); c.at[2] += -x * Math.sin(c.yaw) + z * Math.cos(c.yaw);
    draw();
  }
  const pointers = new Map();
  let travelled = 0, pinch = 0;
  canvas.addEventListener('pointerdown', e => { hideTip(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.offsetX, e.offsetY]); if (pointers.size === 1) travelled = 0; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const old = pointers.get(e.pointerId);
    if (!old) { if (e.pointerType !== 'touch') hover(e.offsetX, e.offsetY); return; }
    const dx = e.offsetX - old[0], dy = e.offsetY - old[1];
    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
    if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; travelled = 99; return; }
    travelled += Math.abs(dx) + Math.abs(dy);
    if (view === '3d' && !e.shiftKey && !(e.buttons & 2)) { const c = cam(); c.yaw += dx * 0.008; c.pitch = Math.max(0.05, Math.min(TOP, c.pitch + dy * 0.008)); draw(); }
    else move(dx, dy);
  });
  const up = e => { pointers.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerup', e => { if (travelled < 6) click(e.offsetX, e.offsetY); up(e); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); hideTip(); zoom(e.deltaY < 0 ? 1.25 : 0.8, e.offsetX, e.offsetY); }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const step = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    if (e.key === 'Enter') { const p = find(W / 2, H / 2, 60); if (p) showTip(p); return; }
    hideTip();
    if (step) move(...step); else if (e.key === '+' || e.key === '=') zoom(1.3); else if (e.key === '-') zoom(0.77); else return;
    e.preventDefault();
  });

  /* ---------- выбор и карточки ---------- */
  function find(x, y, reach) {
    let best = null, score = Infinity;
    for (const p of picks) { const d = Math.hypot(p.x - x, p.y - y); if (d <= (reach || p.r) && d - p.rank * 4 < score) { best = p; score = d - p.rank * 4; } }
    return best;
  }
  function click(x, y) {
    const best = find(x, y);
    hideTip();
    if (best && best.type === 'cluster') {
      // приближаем к группе; если дальше некуда, остаётся список в подсказке
      const mid = best.item[0].pos.map((v, i) => best.item.reduce((a, m) => a + m.pos[i], 0) / best.item.length);
      if (cam().k < 79) { cam().at = mid; cam().k = Math.min(80, cam().k * 3); draw(); } else showTip(best);
      return;
    }
    if (!best) { if (!ruler) { selected = null; el('minfo').hidden = true; draw(); } return; }
    if (scope === 'galaxy') return pick(best);
    if (best.type === 'bodies') {
      const at = [0, 1, 2].map(i => best.item.reduce((a, b) => a + L.place.get(b.id)[i], 0) / best.item.length);
      if (cam().k < 19) { cam().at = at; cam().k = Math.min(20, cam().k * 2); draw(); } else showTip(best);
      return;
    }
    selected = best.type === 'body' ? { body: best.item.id } : null;
    if (best.type === 'body') bodyCard(best.item); else if (best.type === 'sys') show(systemSite(best.item)); else stationCard(best.item);
    draw();
  }
  const tip = el('mtip');
  let tipKey = '', tipTimer = null, hideTimer = null;
  const keyOf = p => scope + p.type + (p.type === 'system' ? p.item : p.type === 'match' ? p.item.id : p.type === 'cluster' ? p.item[0].id + ':' + p.item.length :
    p.type === 'body' ? p.item.id : p.type === 'bodies' ? p.item.map(b => b.id).join() : p.type === 'sys' ? p.item : p.type === 'station' ? p.item[0].name : p.item[0]);
  function hideTip() { clearTimeout(tipTimer); clearTimeout(hideTimer); tipTimer = hideTimer = null; tipKey = ''; tip.hidden = true; canvas.style.cursor = ''; }
  // небольшая задержка перед скрытием: на подсказку можно навести мышь и открыть ссылку
  function leaveTip() { clearTimeout(tipTimer); tipTimer = null; if (!tip.hidden && !hideTimer) hideTimer = setTimeout(hideTip, 450); else if (tip.hidden) tipKey = ''; }
  function hover(x, y) {
    const p = find(x, y);
    canvas.style.cursor = p ? 'pointer' : '';
    const prefs = window.prefs || {};
    if (!p || prefs.tips === false) return leaveTip();
    const key = keyOf(p);
    if (key === tipKey) { clearTimeout(hideTimer); hideTimer = null; return; }
    clearTimeout(tipTimer);
    // пока открыта подсказка, соседний значок по пути к ней не должен сразу её подменять
    tipTimer = setTimeout(() => showTip(p), tip.hidden ? prefs.tipDelay ?? 120 : Math.max(300, prefs.tipDelay || 0));
    tipKey = key;
  }
  function showTip(p) {
    clearTimeout(hideTimer); hideTimer = null;
    tipKey = keyOf(p);
    tip.innerHTML = tipHtml(p);
    tip.hidden = false;
    tip.scrollTop = 0;
    tip.style.maxHeight = (H - 16) + 'px';
    tip.style.left = '0px'; tip.style.top = '0px';
    const w = tip.offsetWidth;
    let h = tip.offsetHeight;
    const side = p.x + 14 + w <= W - 8 ? p.x + 14 : p.x - 14 - w >= 8 ? p.x - 14 - w : null;
    let top = Math.max(8, Math.min(H - h - 8, p.y - 20));
    if (side === null) {
      // сбоку не помещается: ставим под значком или над ним, чтобы не закрыть его
      const below = H - p.y - 24, above = p.y - 24, down = below >= h || below >= above;
      h = Math.min(h, down ? below : above);
      tip.style.maxHeight = h + 'px';
      top = down ? p.y + 16 : p.y - 16 - h;
    }
    tip.style.left = (side === null ? Math.max(8, Math.min(W - w - 8, p.x - w / 2)) : side) + 'px';
    tip.style.top = top + 'px';
  }
  canvas.addEventListener('pointerleave', leaveTip);
  tip.addEventListener('pointerenter', () => { clearTimeout(tipTimer); clearTimeout(hideTimer); tipTimer = hideTimer = null; });
  tip.addEventListener('pointerleave', leaveTip);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });

  const link = (url, text) => /^https?:\/\//.test(url || '') ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + text + '</a>' : '';
  const spanshUrl = id => 'https://spansh.co.uk/system/' + id;
  const canonnUrl = name => 'https://signals.canonn.tech/?system=' + encodeURIComponent(name);
  const scoop = c => !c ? '' : /^[KGBFOAM](_|$)/.test(c) ? ' · можно заправиться' : ' · без заправки';
  const planetLine = b => '<div><b>' + esc(b.n) + '</b>: ' + [b.count && 'сигналов ' + b.count, b.ls != null && num(b.ls) + ' св. сек', b.land != null && (b.land ? 'посадка есть' : 'без посадки'),
    b.g && num(b.g, 2) + ' g', b.temp && num(b.temp) + ' K'].filter(Boolean).join(', ') + '</div>';
  // дополнительные сведения по включённому фильтру, с источником
  function kindInfo(m, kind, limit) {
    const head = '<h4>' + badge(kind[1], kind[2], m.index >= 0) + kind[3] + '</h4>';
    if (kind[1] === 'elw') {
      const list = (G.systems[m.index] || [])[ELWLIST] || [];
      return head + list.map(b => '<div><b>' + esc(b[0]) + '</b>: ' + [num(b[1]) + ' св. сек', b[2] && num(b[2], 2) + ' g', b[3] && num(b[3]) + ' K'].filter(Boolean).join(', ') + '</div>').join('') +
        '<div class="dim">Источник: ваш журнал полётов · ' + link(spanshUrl(m.id), 'система на Spansh') + '</div>';
    }
    const x = m.sites[kind[1]];
    if (!x) return '';
    const info = x[8] || [], date = info.map(b => b.date).filter(Boolean).sort().pop();
    const src = [info.length && link(spanshUrl(m.id), 'Spansh') + ' (планеты и сигналы' + (date ? ', данные от ' + date.split('-').reverse().join('.') : '') + ')',
      x[5].length && link(canonnUrl(m.name), 'Canonn Signals') + ' (что найдено)', x[7].length && 'ваш журнал полётов'].filter(Boolean);
    return head + rows([['Что найдено', esc(x[5].join(', ') || 'сигналы на поверхности')], ['Замечено вами', esc(x[7].join(', '))]]) +
      info.slice(0, limit).map(planetLine).join('') + (info.length > limit ? '<div class="dim">и ещё планет: ' + (info.length - limit) + '</div>' : '') +
      '<div class="dim">Источник: ' + src.join('; ') + '</div>';
  }
  function basic(i) {
    const s = G.systems[i];
    return rows([['Звезда', esc(s[STAR] || 'неизвестна') + scoop(s[STAR])], ['От вас', away(pos(s))], ['Посещений', s[VISITS]], ['Последний раз', day(s[LAST])],
      ['Просканировано тел', s[SCANNED] ? s[SCANNED] + (s[COUNT] ? ' из ' + s[COUNT] : '') : ''], ['Оценка сканов', s[VALUE] ? short(s[VALUE]) + ' кр' : ''],
      ['Открыли первым', s[FIRSTS] || ''], ['Биосигналов', s[BIO] || ''], ['Собрано видов', s[ORG] || ''], ['Станций посещено', s[STATIONS] || ''],
      ['Заметка', esc((G.marks[s[NAME]] || '').slice(0, 120))]]);
  }
  const title = (mark, text) => '<h3>' + mark + esc(text) + '</h3>';
  function systemSite(group) {
    const x = siteFor(group), index = G.systems.findIndex(s => s[ID] === S.address);
    return kindInfo({ id: S.address, name: S.name, index, sites: { [group]: x } }, KINDS.find(k => k[1] === group), 12);
  }
  // сведения по каждому значку тела и откуда они взяты
  function bodyExtra(b) {
    const spanshLink = link(spanshUrl(S.address), 'Spansh'), from = own => own ? 'ваш журнал полётов; ' + link(spanshUrl(S.address), 'система на Spansh') : spanshLink;
    return marksOf(b).map(([k, own]) => {
      let text = '', source = from(own);
      if (k === 'thargoid' || k === 'guardian') {
        const x = siteFor(k), hit = (x[8] || []).find(i => i.n === b.name);
        text = (hit ? planetLine(hit) : '') + rows([['В системе найдено', esc(x[5].join(', '))], ['Замечено вами', seen(x, b) ? 'сигналы или постройка на этом теле' : '']]);
        source = [hit && spanshLink + (hit.date ? ' (данные от ' + hit.date.split('-').reverse().join('.') + ')' : ''), x[5].length && link(canonnUrl(S.name), 'Canonn Signals'), seen(x, b) && 'ваш журнал полётов'].filter(Boolean).join('; ') || spanshLink;
      }
      if (k === 'elw') text = rows([['Гравитация', b.gravity ? num(b.gravity, 2) + ' g' : ''], ['Температура', b.temp ? num(b.temp) + ' K' : ''], ['Давление', b.pressure ? num(b.pressure, 2) + ' атм' : '']]);
      if (k === 'bio') text = rows([['Сигналов', b.bio], ['Роды', (b.genuses || []).map(esc).join(', ')], ['Уже собрано', (b.organics || []).map(esc).join(', ')]]);
      if (k === 'geo') text = rows([['Сигналов', b.geo], ['Вулканизм', esc(volcano(b.volcanism))]]);
      return '<h4>' + badge(k, SIGNS[k][0], own) + SIGNS[k][1] + '</h4>' + text + '<div class="dim">Источник: ' + source + '</div>';
    }).join('') || (b.source === 'scan' ? '' : '<div class="dim">' + link(spanshUrl(S.address), 'Система на Spansh') + '</div>');
  }
  // русские названия для того, что приходит из каталогов и журнала по-английски
  const PLACE = { 'Sights and Scenery': 'Виды и пейзажи', 'Planetary Features': 'Особенности планет', 'Mystery and Xenology': 'Загадки и ксенология', 'Tourist Beacons': 'Туристические маяки',
    'Notable Stellar Phenomena': 'Заметные звёздные явления', Community: 'Места сообщества', 'Stellar Features': 'Особенности звёзд', 'Deep Space Outpost': 'Аванпост в дальнем космосе',
    'Inhabited System': 'Обитаемая система', Historical: 'Историческое место', Nebulae: 'Туманности', Memorials: 'Памятные места', 'Green Gas Giants': 'Зелёные газовые гиганты',
    'Planetary Circumnavigation': 'Кругосветное путешествие по планете', Organic: 'Органика', Glitches: 'Аномалии игры' };
  const STATION = { coriolis: 'Станция «Кориолис»', coriolisstarport: 'Станция «Кориолис»', orbis: 'Станция «Орбис»', orbisstarport: 'Станция «Орбис»', ocellus: 'Станция «Оцеллус»', ocellusstarport: 'Станция «Оцеллус»',
    bernal: 'Станция «Оцеллус»', dodec: 'Станция «Додекаэдр»', dodecstarport: 'Станция «Додекаэдр»', outpost: 'Аванпост', craterport: 'Планетарный порт', planetaryport: 'Планетарный порт', surfacestation: 'Наземная станция',
    crateroutpost: 'Планетарный аванпост', planetaryoutpost: 'Планетарный аванпост', onfootsettlement: 'Пешее поселение', odysseysettlement: 'Пешее поселение', settlement: 'Поселение', surfacesettlement: 'Наземное поселение',
    asteroidbase: 'Астероидная база', megaship: 'Мегакорабль', dockableplanetstation: 'Наземная станция', planetaryconstructiondepot: 'Наземная стройка', spaceconstructiondepot: 'Орбитальная стройка' };
  const stationType = t => STATION[String(t || '').replace(/\s/g, '').toLowerCase()] || t || '';
  const RINGS = { rocky: 'каменистые', icy: 'ледяные', metalrich: 'богатые металлами', metalic: 'металлические', metallic: 'металлические' };
  const ringType = t => RINGS[String(t || '').replace(/\s/g, '').toLowerCase()] || t;

  // описания мест переводятся по мере показа
  const summaries = new Map();   // ссылка на место -> { ru } | { error } | null (переводится)
  function summaryHtml(x, limit) {
    const text = x[6] || '', done = summaries.get(x[7]);
    const cut = s => limit && s.length > limit ? s.slice(0, limit) + '…' : s;
    if (!text) return '';
    if (!x[7]) return '<div>' + esc(cut(text)) + '</div>';
    if (done === undefined || (done && done.error)) translateSummary(x[7]);
    const now = summaries.get(x[7]);
    return '<div data-sum="' + esc(x[7]) + '" data-limit="' + (limit || 0) + '">' + (now && now.ru ? esc(cut(now.ru)) : '<span class="dim">Перевожу описание…</span>') + '</div>';
  }
  async function translateSummary(url) {
    summaries.set(url, null);
    let result = { error: 'Перевести не получилось, попробуйте позже.' };
    try {
      const res = await fetch('/codex/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'sum|' + url }) });
      const data = await res.json();
      if (data.ru || data.error) result = data;
    } catch {}
    summaries.set(url, result);
    for (const n of document.querySelectorAll('[data-sum]')) {
      if (n.dataset.sum !== url) continue;
      const limit = Number(n.dataset.limit), text = result.ru || result.error;
      n.textContent = limit && text.length > limit ? text.slice(0, limit) + '…' : text;
    }
  }

  function tipHtml(p) {
    if (p.type === 'sys') return title(badge(p.item, SIGNS[p.item][0]), S.name) + systemSite(p.item);
    if (p.type === 'bodies') return title('', 'Тел рядом: ' + p.item.length) + '<div class="dim">Щёлкните значок, чтобы приблизить</div>' +
      p.item.slice(0, 10).map(b => '<button data-body="' + b.id + '">' + badges(marksOf(b)) + ' ' + esc(b.name) + ' <span class="dim">' + num(b.ls) + ' св. сек</span></button>').join('');
    if (p.type === 'system') {
      const s = G.systems[p.item];
      return title(icon(s[NAME] in G.marks ? 'mark' : 'fuel', s[NAME] in G.marks ? '#ffd84d' : starColor(s[STAR])), s[NAME]) + basic(p.item);
    }
    if (p.type === 'match') {
      const m = p.item;
      return title(badge(m.kinds[0][1], m.kinds[0][2], m.index >= 0), m.name) +
        (m.index >= 0 ? basic(m.index) : rows([['От вас', away(m.pos)], ['До Sol', num(dist(m.pos, [0, 0, 0])) + ' св. лет'], ['Вы там были', 'нет, только каталог']])) +
        m.kinds.map(k => kindInfo(m, k, 4)).join('');
    }
    if (p.type === 'cluster') return title('', 'Систем рядом: ' + p.item.length) + '<div class="dim">Щёлкните значок, чтобы приблизить</div>' +
      p.item.slice(0, 8).map(m => '<button data-match="' + esc(m.id) + '">' + badge(m.kinds[0][1], m.kinds[0][2], m.index >= 0) + ' ' + esc(m.name) + ' <span class="dim">' + num(dist(m.pos, shipPos())) + ' св. лет</span></button>').join('') +
      (p.item.length > 8 ? '<div class="dim">и ещё ' + (p.item.length - 8) + '</div>' : '');
    if (p.type === 'place') {
      const x = p.item;
      return title(icon('place', '#c99bff'), x[0]) + rows([['Тип', esc(PLACE[x[1]] || x[1] || '')], ['Система', esc(x[5] || '')], ['От вас', away([x[2], x[3], x[4]])]]) +
        summaryHtml(x, 320) + (x[7] ? '<div class="dim">Источник: ' + link(x[7], 'каталог интересных мест EDAstro') + '</div>' : '');
    }
    if (p.type === 'land') return title('', p.item[0]) + rows([['От вас', away(p.item.slice(1))]]);
    if (p.type === 'station') return p.item.slice(0, 5).map(s => title(icon('station', '#ff9a2e'), s.name) + rows([['Тип', esc(stationType(s.type))], ['От точки входа', num(s.ls) + ' св. сек'], ['Экономика', esc(s.economy || '')], ['Площадка', s.pads || ''], ['Вы там были', s.visited ? 'да, по вашему журналу' : 'нет, только база Spansh']])).join('') +
      (p.item.length > 5 ? '<div class="dim">и ещё ' + (p.item.length - 5) + '</div>' : '') + '<div class="dim">' + link(spanshUrl(S.address), 'Система на Spansh') + '</div>';
    const b = p.item;
    return title(badges(marksOf(b)), b.name) + '<div class="dim">' + esc(look(b)[1]) + '</div>' + rows([['От точки входа', num(b.ls) + ' св. сек'], ['Посадка', b.kind === 'planet' ? (b.landable ? 'можно' : 'нельзя') : ''],
      ['Гравитация', b.gravity ? num(b.gravity, 2) + ' g' : ''], ['Температура', b.temp ? num(b.temp) + ' K' : ''], ['Атмосфера', esc(air(b.atmosphere))],
      ['Биосигналы', b.bio || ''], ['Геосигналы', b.geo || ''], ['Скан с картой', b.mapValue ? '≈ ' + short(b.mapValue) + ' кр' : ''], ['Данные', b.source === 'scan' ? 'ваш скан' : 'база Spansh']]) + bodyExtra(b);
  }
  const copy = name => '<button class="copy" data-copy="' + esc(name) + '">Скопировать название</button>';
  const rows = list => '<div class="kv">' + list.filter(r => r && r[1] !== '' && r[1] != null && r[1] !== false).map(r => '<span>' + r[0] + '</span><span>' + r[1] + '</span>').join('') + '</div>';
  const away = p => !G || G.here < 0 ? '' : !dist(p, shipPos()) ? 'вы здесь' : num(dist(p, shipPos()), 1) + ' св. лет' + (G.jump ? ' · прыжков не меньше ' + Math.max(1, Math.ceil(dist(p, shipPos()) / G.jump)) : '');
  function show(html) { const n = el('minfo'); n.innerHTML = html; n.hidden = false; }
  function matchCard(m) {
    show('<h2>Система из каталога</h2><b>' + esc(m.name) + '</b>' + rows([['От вас', away(m.pos)], ['До Sol', num(dist(m.pos, [0, 0, 0])) + ' св. лет'], ['Вы там были', m.index >= 0 ? 'да' : 'нет']]) +
      m.kinds.map(k => kindInfo(m, k, 20)).join('') + '<div class="mbar"><button data-open="' + esc(m.id) + '">Открыть карту системы</button>' + copy(m.name) + '</div>');
  }
  function pick(p) {
    if (p.type === 'match') {
      const m = p.item;
      if (ruler) return pick({ type: 'land', item: [m.name, ...m.pos] });
      selected = { pos: m.pos, index: m.index };
      if (Object.keys(m.sites).length) matchCard(m); else systemCard(m.index);
      return draw();
    }
    const at = p.type === 'system' ? pos(G.systems[p.item]) : p.type === 'place' ? [p.item[2], p.item[3], p.item[4]] : p.item.slice(1);
    const name = p.type === 'system' ? G.systems[p.item][NAME] : p.item[0];
    if (ruler) { if (ruler.length === 2) ruler = []; ruler.push({ pos: at, name }); if (ruler.length === 2) show('<h2>Линейка</h2><b>' + esc(ruler[0].name) + ' — ' + esc(ruler[1].name) + '</b><div>' + measure() + '</div>'); return draw(); }
    selected = { pos: at, index: p.type === 'system' ? p.item : -1 };
    if (p.type === 'system') systemCard(p.item);
    else if (p.type === 'place') show('<h2>Интересное место</h2><b>' + esc(name) + '</b>' + rows([['Тип', esc(PLACE[p.item[1]] || p.item[1] || '')], ['Система', esc(p.item[5] || '')], ['От вас', away(at)], ['До Sol', num(dist(at, [0, 0, 0])) + ' св. лет']]) +
      summaryHtml(p.item) + '<div class="mbar">' + copy(p.item[5] || name) + (p.item[7] ? '<a href="' + esc(p.item[7]) + '" target="_blank" rel="noopener">Страница каталога</a>' : '') + '</div>');
    else show('<h2>Ориентир</h2><b>' + esc(name) + '</b>' + rows([['От вас', away(at)]]) + copy(name));
    draw();
  }
  function systemCard(i) {
    const s = G.systems[i], note = G.marks[s[NAME]];
    show('<h2>Система</h2><b>' + esc(s[NAME]) + '</b>' + rows([['Главная звезда', esc(s[STAR] || 'неизвестна')], ['От вас', away(pos(s))], ['До Sol', num(dist(pos(s), [0, 0, 0]), 1) + ' св. лет'],
      ['Высота над плоскостью', num(s[3], 1) + ' св. лет'], ['Посещений', s[VISITS]], ['Первый раз', day(s[FIRST])], ['Последний раз', day(s[LAST])],
      ['Просканировано тел', s[SCANNED] ? s[SCANNED] + (s[COUNT] ? ' (по гудку всего ' + s[COUNT] + ')' : '') : ''], ['Оценка сканов', s[VALUE] ? short(s[VALUE]) + ' кр' : ''],
      ['Открыли первым, тел', s[FIRSTS] || ''], ['Биосигналов', s[BIO] || ''], ['Геосигналов', s[GEO] || ''], ['Собрано видов', s[ORG] || ''], ['Записей кодекса', s[CODEX] || ''],
      ['Землеподобных миров', s[ELW] || ''], ['Землеподобные, водные и аммиачные', s[EARTH] || ''], ['Станций посещено', s[STATIONS] || '']]) +
      '<div class="mbar"><button data-open="' + s[ID] + '">Открыть карту системы</button>' + copy(s[NAME]) + '</div>' +
      '<textarea id="mnote" maxlength="500" placeholder="Моя заметка об этой системе" aria-label="Моя заметка">' + esc(note || '') + '</textarea>' +
      '<div class="mbar"><button data-mark="' + esc(s[NAME]) + '">Сохранить метку</button>' + (note != null ? '<button data-unmark="' + esc(s[NAME]) + '">Убрать метку</button>' : '') + '</div>');
    if (window.galaxyMap.card) window.galaxyMap.card(el('minfo'), { id: s[ID], name: s[NAME], pos: pos(s) });
  }
  // «thin carbon dioxide atmosphere» -> «углекислый газ, разреженная»
  const pick1 = (text, list) => (list.find(([re]) => re.test(text)) || [])[1];
  function air(t) {
    if (!t) return '';
    const gas = pick1(t, [[/carbon dioxide/i, 'углекислый газ'], [/sulphur dioxide/i, 'диоксид серы'], [/ammonia/i, 'аммиак'], [/methane/i, 'метан'], [/nitrogen/i, 'азот'], [/oxygen/i, 'кислород'], [/water/i, 'водяной пар'], [/argon/i, 'аргон'], [/neon/i, 'неон'], [/helium/i, 'гелий'], [/silicate/i, 'пары силикатов'], [/metallic/i, 'пары металлов']]);
    if (!gas) return t;
    return [gas + (/-rich/i.test(t) ? ' (с примесями)' : ''), /thin/i.test(t) ? 'разреженная' : /thick/i.test(t) ? 'плотная' : '', /hot/i.test(t) ? 'горячая' : ''].filter(Boolean).join(', ');
  }
  function volcano(t) {
    if (!t) return '';
    const kind = pick1(t, [[/silicate vapour/i, 'гейзеры паров силикатов'], [/silicate/i, 'силикатная магма'], [/metallic/i, 'металлическая магма'], [/rocky/i, 'каменная магма'], [/water geyser/i, 'водяные гейзеры'], [/water/i, 'водяная магма'], [/carbon dioxide/i, 'гейзеры углекислого газа'], [/ammonia/i, 'аммиачная магма'], [/methane/i, 'метановая магма'], [/nitrogen/i, 'азотная магма']]);
    if (!kind) return t;
    return kind + (/major/i.test(t) ? ', сильный' : /minor/i.test(t) ? ', слабый' : '');
  }
  const METALS = { iron: 'железо', sulphur: 'сера', carbon: 'углерод', nickel: 'никель', phosphorus: 'фосфор', chromium: 'хром', manganese: 'марганец', vanadium: 'ванадий', molybdenum: 'молибден', tungsten: 'вольфрам', technetium: 'технеций', germanium: 'германий', zinc: 'цинк', arsenic: 'мышьяк', selenium: 'селен', zirconium: 'цирконий', cadmium: 'кадмий', tin: 'олово', tellurium: 'теллур', niobium: 'ниобий', yttrium: 'иттрий', antimony: 'сурьма', polonium: 'полоний', ruthenium: 'рутений', mercury: 'ртуть' };
  function bodyCard(b) {
    show('<h2>Небесное тело</h2><b>' + esc(b.name) + '</b> ' + esc(look(b)[1]) + rows([
      ['От точки входа', num(b.ls) + ' св. сек'], ['Посадка', b.kind === 'planet' ? (b.landable ? 'можно' : 'нельзя') : ''],
      ['Гравитация', b.gravity ? num(b.gravity, 2) + ' g' + (b.gravity > 1 && b.landable ? ' — опасно' : '') : ''], ['Температура', b.temp ? num(b.temp) + ' K' : ''],
      ['Атмосфера', esc(air(b.atmosphere))], ['Давление', b.pressure > 0.001 ? num(b.pressure, 3) + ' атм' : ''], ['Вулканизм', esc(volcano(b.volcanism))],
      ['Радиус', b.radius ? num(b.radius) + ' км' : ''], [b.kind === 'star' ? 'Масса, солнц' : 'Масса, земель', b.mass ? num(b.mass, 4) : ''],
      ['Терраформируемая', b.terraform ? 'да' : ''], ['Год (оборот по орбите)', b.period ? num(b.period, 2) + ' сут.' : ''], ['Большая полуось', b.sma ? num(b.sma, 4) + ' а. е.' : ''],
      ['Эксцентриситет', b.sma ? num(b.ecc, 3) : ''], ['Наклон орбиты', b.sma ? num(b.inc, 1) + '°' : ''], ['Сутки', b.rotation ? num(Math.abs(b.rotation), 2) + ' сут.' + (b.locked ? ', в приливном захвате' : '') : ''],
      ['Кольца', (b.rings || []).map(r => esc(r.name.replace(S.name, '').trim() + (r.type ? ' (' + ringType(r.type) + ')' : ''))).join(', ')],
      ['Биосигналы', b.bio || ''], ['Роды', (b.genuses || []).map(esc).join(', ')], ['Уже собрано', (b.organics || []).map(esc).join(', ')], ['Геосигналы', b.geo || ''],
      ['Скан стоит', b.value ? '≈ ' + short(b.value) + ' кр' : ''], ['С картографией', b.mapValue ? '≈ ' + short(b.mapValue) + ' кр' : ''], ['Картографирована вами', b.mapped ? 'да' : ''],
      ['Первооткрытие', b.source === 'scan' && !b.discovered ? 'до вас никто не открывал' : ''], ['Данные', b.source === 'scan' ? 'ваш скан' : 'база Spansh']]) +
      ((b.materials || []).length ? '<div class="dim">Материалы: ' + b.materials.slice().sort((a, c) => c[1] - a[1]).map(m => esc(METALS[m[0].toLowerCase()] || m[0]) + ' ' + num(m[1], 1) + '%').join(', ') + '</div>' : '') + bodyExtra(b));
  }
  const stationCard = list => show('<h2>' + (list.length > 1 ? 'Станции и поселения: ' + list.length : 'Станция') + '</h2>' + list.map(s => '<b>' + esc(s.name) + '</b>' + rows([['Тип', esc(stationType(s.type))], ['От точки входа', num(s.ls) + ' св. сек'], ['Экономика', esc(s.economy || '')], ['Крупнейшая площадка', s.pads || '']]) + '<div class="mbar">' + copy(s.name) + '</div>').join(''));

  function systemList() {
    const n = el('mlist');
    if (scope === 'galaxy') {
      el('mbeenbox').hidden = !el('mtharg').checked && !el('mguard').checked;
      n.hidden = !G || !filtering();
      if (n.hidden) return;
      const list = matches(), shown = list.slice(0, 100);
      const titles = KINDS.filter(k => el(k[0]).checked).map(k => k[3] + ': ' + num(list.filter(m => m.kinds.includes(k)).length));
      n.innerHTML = '<h2>' + titles.join(' · ') + '</h2>' + (list.length ? '<div class="dim">Систем всего ' + num(list.length) + (list.length > shown.length ? ', показаны ' + shown.length + ' ближайших' : '') + '</div><div id="melwlist">' +
        shown.map(m => '<button data-match="' + esc(m.id) + '"><span>' + badge(m.kinds[0][1], m.kinds[0][2], m.index >= 0) + ' <b>' + esc(m.name) + '</b>' + (m.index >= 0 ? ' · были' : '') +
          '<br><span class="dim">' + esc(m.notes.join('; ')) + '</span></span><span style="white-space:nowrap">' + (dist(m.pos, shipPos()) ? num(dist(m.pos, shipPos())) + ' св. лет' : 'вы здесь') + '</span></button>').join('') + '</div>' :
        '<div class="dim">По этим условиям ничего не нашлось.</div>') +
        (G.sitesUpdated ? '<div class="dim">Каталог мест Spansh и Canonn от ' + day(G.sitesUpdated / 1000) + '</div>' : '<div class="dim">Каталог мест ещё загружается.</div>');
      return;
    }
    n.hidden = !S;
    if (n.hidden) return;
    const a = S.about, best = S.bodies.filter(b => b.bio || b.mapValue >= 300000).sort((x, y) => (y.bio || 0) - (x.bio || 0) || y.mapValue - x.mapValue).slice(0, 8);
    n.innerHTML = '<h2>О системе ' + esc(S.name) + '</h2>' + rows([['Население', a.population ? num(a.population) : ''], ['Принадлежность', esc(a.allegiance)], ['Власть', esc(a.government)], ['Фракция', esc(a.faction)],
      ['Экономика', esc(a.economy)], ['Безопасность', esc(a.security)], ['Держава', esc(a.power)], ['Звёзд и планет', S.bodies.length || 'нет данных'],
      ['Посадочных', S.bodies.filter(b => b.landable).length || ''], ['Биосигналов', S.bodies.reduce((x, b) => x + (b.bio || 0), 0) || ''], ['Станций и поселений', S.stations.length || ''],
      ['Сканы всех тел', short(S.bodies.reduce((x, b) => x + (b.mapValue || b.value), 0)) + ' кр'], ['Записи кодекса', S.codex.map(esc).join(', ')]]) +
      (best.length ? '<h2>Куда заглянуть</h2>' + best.map(b => '<button data-body="' + b.id + '"><span>' + badges(marksOf(b)) + ' <b>' + esc(b.name) + '</b> ' + esc(look(b)[1]) + '</span><span>' + [b.bio && 'жизнь ' + b.bio, b.mapValue && short(b.mapValue)].filter(Boolean).join(' · ') + '</span></button>').join('') : '');
  }

  /* ---------- аналитика ---------- */
  const bars = list => { const max = Math.max(1, ...list.map(r => r[1])); return '<div class="mbars">' + list.map(r => '<div class="r"><span>' + esc(r[0]) + '</span><span><i style="width:' + (r[1] / max * 100) + '%"></i></span><span>' + num(r[1]) + '</span></div>').join('') + '</div>'; };
  function stats() {
    const n = el('mstats');
    n.hidden = scope !== 'galaxy' || !G;
    if (n.hidden) return;
    const from = since(), route = G.path.filter(p => p[1] >= from), ids = [...new Set(route.map(p => p[0]))], list = ids.map(i => G.systems[i]);
    const real = route.filter(p => p[2] > 0), total = real.reduce((a, p) => a + p[2], 0), far = list.reduce((a, s) => Math.max(a, dist(pos(s), [0, 0, 0])), 0);
    const sum = k => list.reduce((a, s) => a + s[k], 0);
    const months = new Map(), classes = new Map();
    for (const p of real) { const m = new Date(p[1] * 1000).toISOString().slice(0, 7); months.set(m, (months.get(m) || 0) + 1); }
    for (const s of list) if (s[STAR]) classes.set(s[STAR], (classes.get(s[STAR]) || 0) + 1);
    const stat = (v, t) => '<div class="mstat"><b>' + v + '</b><span>' + t + '</span></div>';
    const top = (k, f) => list.filter(s => s[k]).sort((a, b) => b[k] - a[k]).slice(0, 5).map(s => '<div class="row"><button class="copy" data-go="' + s[ID] + '">' + esc(s[NAME]) + '</button><span>' + f(s[k]) + '</span></div>').join('') || '<div class="dim">Пока нет</div>';
    n.innerHTML = '<h2>Аналитика за выбранный период</h2><div class="mgrid">' + stat(num(ids.length), 'разных систем') + stat(num(real.length), 'прыжков') + stat(num(total), 'световых лет пройдено') +
      stat(num(real.length ? total / real.length : 0, 1), 'средний прыжок, св. лет') + stat(num(real.reduce((a, p) => Math.max(a, p[2]), 0), 1), 'самый длинный прыжок') + stat(num(far), 'дальше всего от Sol') +
      stat(num(sum(SCANNED)), 'тел просканировано') + stat(num(sum(FIRSTS)), 'тел открыто первым') + stat(short(sum(VALUE)), 'кредитов — оценка сканов') + stat(num(sum(ORG)), 'видов жизни собрано') +
      stat(num(sum(EARTH)), 'землеподобных и водных') + stat(num(G.deaths.filter(d => d[1] >= from).length), 'гибелей') + '</div>' +
      '<h2 style="margin-top:12px">Прыжки по месяцам</h2>' + bars([...months].sort().slice(-12)) +
      '<h2 style="margin-top:12px">Звёзды на пути</h2>' + bars([...classes].sort((a, b) => b[1] - a[1]).slice(0, 8)) +
      '<h2 style="margin-top:12px">Самые ценные системы</h2>' + top(VALUE, v => short(v) + ' кр') +
      '<h2 style="margin-top:12px">Где вы бываете чаще</h2>' + top(VISITS, v => num(v) + ' раз') +
      (Object.keys(G.marks).length ? '<h2 style="margin-top:12px">Мои метки</h2>' + Object.entries(G.marks).map(([name, note]) => { const s = G.systems.find(x => x[NAME] === name); return s ? '<div class="row"><button class="copy" data-go="' + s[ID] + '">' + esc(name) + '</button><span style="white-space:normal">' + esc(note) + '</span></div>' : ''; }).join('') : '');
  }

  /* ---------- загрузка и управление ---------- */
  const state = { here: '', body: null };
  async function openSystem(id) {
    if (!id) return;
    const fresh = id !== systemId;
    systemId = id; scope = 'system'; store('mapScope', scope);
    if (fresh) { S = null; L = null; selected = null; el('minfo').hidden = true; loading = true; }
    controls();
    let data = null;
    try { data = await (await fetch('/map/system?id=' + id)).json(); } catch {}
    if (id !== systemId) return;
    loading = false; S = data && data.bodies ? data : null;
    if (fresh && S && S.bodies.length) { W = canvas.clientWidth; H = canvas.clientHeight; L = layout(Date.now()); fitAll(); }
    systemList(); draw();
  }
  function controls() {
    for (const b of box.querySelectorAll('[data-scope]')) { b.classList.toggle('on', b.dataset.scope === scope); b.setAttribute('aria-pressed', b.dataset.scope === scope); }
    for (const b of box.querySelectorAll('[data-view]')) { b.classList.toggle('on', b.dataset.view === view); b.setAttribute('aria-pressed', b.dataset.view === view); }
    for (const n of box.querySelectorAll('[data-for]')) n.hidden = n.dataset.for !== scope;
    el('mfiltert').textContent = scope === 'galaxy' ? 'Только системы:' : 'Выделить тела:';
    if (scope === 'system') el('mbeenbox').hidden = true;
    el('mlayers').innerHTML = LAYERS[scope].map(([k, t]) => '<label><input type="checkbox" data-l="' + k + '"' + (layers[k] ? ' checked' : '') + '> ' + t + '</label>').join('');
    const signs = list => list.map(([n, c, t]) => '<span>' + icon(n, c) + t + '</span>').join('');
    const keys = (list, on) => on ? list.map(([c, t]) => '<span><i style="background:' + c + '"></i>' + t + '</span>').join('') : '';
    const more = scope === 'galaxy' ? signs([['ship', '#ff9a2e', 'корабль'], ['place', '#c99bff', 'интересные места'], ['mark', '#ffd84d', 'метки'], ['death', '#ff6b5e', 'гибели'], ['carrier', '#5ec8ff', 'носитель']]
      .filter(x => x[0] === 'death' ? layers.deaths : x[0] === 'place' ? layers.places : x[0] === 'mark' ? layers.marks : x[0] === 'carrier' ? G && G.carrier >= 0 : true)) +
      keys([['#5fd38d', 'куда вернуться']], layers.todo) + keys([['#ff5fb0', 'экспедиция']], layers.plan && extra.plan?.route?.length) + keys([['#5ec8ff', 'границы регионов']], layers.regions) +
      KINDS.filter(k => el(k[0]).checked).map(k => '<span>' + badge(k[1], k[2]) + k[3] + '</span>').join('') + (filtering() ? '<span>сплошная рамка: вы там были, пунктир: только каталог, число: несколько систем рядом</span>' : '') :
      Object.entries(SIGNS).map(([k, [c, name]]) => '<span>' + badge(k, c) + name + '</span>').join('') +
      '<span>сплошная рамка: ваши данные, пунктир: только из базы, число: несколько тел рядом</span>';
    el('mxcards').hidden = scope !== 'galaxy';
    el('mlegend').innerHTML = (scope === 'galaxy' ? (filtering() ? [] : LEGEND[el('mcolor').value].concat([['#ff9a2e', 'ваш путь']])) :
      [['#ffc46b', 'звёзды'], ['#a39a8e', 'каменистые'], ['#c98a62', 'металлы'], ['#bfe3f5', 'ледяные'], ['#d9a866', 'гиганты'], ['#4fd07a', 'землеподобные'], ['#3d8bff', 'водные']])
      .map(([c, t]) => '<span><i style="background:' + c + '"></i>' + t + '</span>').join('') + more;
    const active = KINDS.filter(k => el(k[0]).checked).length + (scope === 'galaxy' && el('mperiod').value !== '0' ? 1 : 0);
    el('mopts').querySelector('summary span').textContent = active ? '· включено фильтров: ' + active : '';
    el('mspin').classList.toggle('on', spin);
    el('mruler').classList.toggle('on', !!ruler);
    systemList(); stats(); draw();
  }
  let updating = false;
  async function update() {
    if (box.hidden || updating) return;
    updating = true;
    try {
      const v = await (await fetch('/map/version')).json();
      const moved = v.here !== state.here; state.here = v.here; state.body = v.body;
      if (v.version !== stampNow) {
        const data = await (await fetch('/map')).json();
        const selectedId = G && selected && selected.index >= 0 ? G.systems[selected.index][ID] : null;
        G = data; stampNow = v.version;
        if (selectedId) selected.index = G.systems.findIndex(s => s[ID] === selectedId);
        span = G.systems.reduce((a, s) => [Math.min(a[0], s[LAST]), Math.max(a[1], s[LAST])], [Infinity, 0]);
        el('mnames').innerHTML = G.systems.map(s => '<option value="' + esc(s[NAME]) + '">').join('') + G.places.map(p => '<option value="' + esc(p[0]) + '">').join('');
        if (!fitted.galaxy) { fitted.galaxy = true; const was = scope; scope = 'galaxy'; W = canvas.clientWidth; H = canvas.clientHeight; fitAll(); scope = was; }
        if (!document.activeElement || document.activeElement.id !== 'mnote') { stats(); }
        if (scope === 'galaxy') systemList();
        if (window.galaxyMap.changed) window.galaxyMap.changed();
        controls();
        if (scope === 'system') openSystem(moved || !systemId ? state.here : systemId);
      }
      if (scope === 'system' && !systemId) openSystem(state.here);
      draw();
    } catch {}
    updating = false;
  }
  async function refresh() { await update(); setTimeout(refresh, 3000); }
  function search(value) {
    const q = value.trim().toLowerCase();
    if (!q || !G) return;
    const find = (list, key) => { let i = list.findIndex(x => x[key].toLowerCase() === q); return i >= 0 ? i : list.findIndex(x => x[key].toLowerCase().startsWith(q)); };
    let i = find(G.systems, NAME), p = i >= 0 ? { type: 'system', item: i } : null;
    if (!p && (i = find(G.places, 0)) >= 0) p = { type: 'place', item: G.places[i] };
    if (!p && (i = find(LAND, 0)) >= 0) p = { type: 'land', item: LAND[i] };
    if (!p) return show('<div class="dim">Не нашлось среди посещённых систем и интересных мест.</div>');
    const was = ruler; pick(p); if (!was) { cam().at = selected.pos.slice(); cam().k = Math.max(cam().k, 3); draw(); }
  }
  let playing = null;
  function stopPlay() { clearInterval(playing); playing = null; play = null; el('mplay').textContent = 'Проиграть путь'; el('mplay').classList.remove('on'); draw(); }
  el('mplay').onclick = () => {
    if (playing) return stopPlay();
    const total = G ? G.path.filter(p => p[1] >= since()).length : 0, step = Math.max(1, Math.ceil(total / 400));
    if (!total) return;
    play = 1; el('mplay').textContent = 'Остановить'; el('mplay').classList.add('on');
    playing = setInterval(() => { play += step; if (play >= total) return stopPlay(); draw(); }, 50);
  };
  let spinning = null;
  el('mspin').onclick = () => { spin = !spin; clearInterval(spinning); if (spin) spinning = setInterval(() => { clock += 0.25 * 86400000; draw(); }, 60); else clock = 0; controls(); };
  el('mruler').onclick = () => { ruler = ruler ? null : []; if (ruler) show('<div class="dim">Отметьте на карте две точки или найдите их по названию.</div>'); else el('minfo').hidden = true; controls(); };
  el('mme').onclick = toShip;
  el('mshot').onclick = () => saveImage().catch(err => { console.error(err); el('mshot').textContent = 'Не удалось сохранить'; });
  el('mall').onclick = fitAll;
  el('mback').onclick = () => openSystem(state.here);
  el('min').onclick = () => zoom(1.4);
  el('mout').onclick = () => zoom(0.7);
  el('mfull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : el('mwrap').requestFullscreen().catch(() => {});
  el('mperiod').onchange = () => { stopPlay(); controls(); fitAll(); };
  el('mopts').open = load('mapOptions', false);
  el('mopts').ontoggle = () => store('mapOptions', el('mopts').open);
  for (const id of ['melw', 'mtharg', 'mguard', 'mbeen']) el(id).onchange = () => { controls(); fitAll(); };
  el('mcolor').onchange = controls;
  el('msearch').onchange = e => search(e.target.value);
  el('mlayers').onchange = e => { layers[e.target.dataset.l] = e.target.checked; store('mapLayers', layers); controls(); const m = window.galaxyMap; if (m.changed) m.changed(); };
  box.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t) return;
    const d = t.dataset;
    hideTip();
    if (d.scope) { if (d.scope === 'system') return openSystem(systemId || state.here); scope = 'galaxy'; store('mapScope', scope); el('minfo').hidden = true; selected = null; controls(); }
    else if (d.view) { view = d.view; store('mapView', view); for (const c of Object.values(cams)) { c.pitch = view === '2d' ? TOP : 0.6; c.yaw = view === '2d' ? 0 : c.yaw || 0.4; } controls(); }
    else if (d.open) openSystem(d.open);
    else if (d.copy) { await navigator.clipboard.writeText(d.copy); t.textContent = 'Скопировано'; }
    else if (d.go) { const i = G.systems.findIndex(s => s[ID] === d.go); if (i >= 0) { const was = ruler; pick({ type: 'system', item: i }); if (!was) { cam().at = pos(G.systems[i]); cam().k = Math.max(cam().k, 3); } el('mwrap').scrollIntoView({ block: 'nearest' }); draw(); } }
    else if (d.match) { const m = matches().find(m => m.id === d.match); if (m) { const was = ruler; pick({ type: 'match', item: m }); if (!was) { cam().at = m.pos.slice(); cam().k = Math.max(cam().k, 3); } el('mwrap').scrollIntoView({ block: 'nearest' }); draw(); } }
    else if (d.body) { const b = S.bodies.find(x => x.id === Number(d.body)); selected = { body: b.id }; bodyCard(b); cam().at = L.place.get(b.id).slice(); cam().k = Math.max(cam().k, 1.8); el('mwrap').scrollIntoView({ block: 'nearest' }); draw(); }
    else if (d.mark || d.unmark) {
      const name = d.mark || d.unmark, note = d.mark ? el('mnote').value.trim() : null;
      try { G.marks = await (await fetch('/map/mark', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, note }) })).json(); } catch { return; }
      t.textContent = d.mark ? 'Сохранено' : 'Убрано'; stats(); draw();
    }
  });
  // переход из «Командира»: система на обзорной карте галактики
  window.showSystem = async name => {
    if (window.solo && window.solo !== 'map') {
      const opened = window.open('/?window=map&system=' + encodeURIComponent(name), 'razvedchik-map', 'popup,width=1100,height=900');
      if (opened) opened.focus();
      return !!opened;
    }
    document.querySelector('[data-tab=map]').click();
    document.querySelector('[data-part=map]').click();
    scope = 'galaxy'; store('mapScope', scope); selected = null; ruler = null;
    stopPlay(); controls();
    for (let i = 0; !G && i < 100; i++) { await new Promise(r => setTimeout(r, 100)); update(); }
    const i = G ? G.systems.findIndex(s => s[NAME] === name) : -1;
    if (i < 0) { show('<div class="dim">Системы «' + esc(name) + '» нет на карте.</div>'); return false; }
    W = canvas.clientWidth; H = canvas.clientHeight;
    pick({ type: 'system', item: i });
    cam().at = pos(G.systems[i]); cam().k = Math.max(cam().k, 3); fitted.galaxy = true;
    el('mwrap').scrollIntoView({ block: 'center' });
    draw();
    return true;
  };
  addEventListener('load', () => { const name = new URLSearchParams(location.search).get('system'); if (name) window.showSystem(name); });

  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    if (name === 'map') { for (const b of tabs.children) b.classList.toggle('on', b === e.target); document.getElementById('scout').hidden = true; document.getElementById('codex').hidden = true; }
    box.hidden = name !== 'map';
    document.body.classList.toggle('wide', name === 'map');
    if (name === 'map') { controls(); update(); }
  });
  new ResizeObserver(draw).observe(canvas);
  for (const [id, kind, color] of KINDS) el(id).insertAdjacentHTML('afterend', badge(kind, color));
  controls();
  refresh();
  if (location.hash === '#map') tabs.lastElementChild.click();
})();
