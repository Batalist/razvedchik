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
    #scv{height:min(56vh,420px);cursor:grab} #rcv{height:220px}
    #scanner .swrap{position:relative} #stip{position:absolute;pointer-events:none;background:rgba(10,16,24,.97);border:1px solid var(--line);border-radius:8px;padding:6px 10px;font-size:13px;max-width:260px}
    #scanner .sbar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}
    #scanner .shead{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:8px 0} #scanner .shead label{margin:0;display:flex;gap:8px;align-items:center;flex:1 1 220px;min-width:0} #scanner .shead [hidden]{display:none}
    #srange{flex:1;min-width:80px;accent-color:var(--accent)} #sradius{min-width:88px;text-align:right;font-variant-numeric:tabular-nums}
    #scanner .seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;max-width:100%} #scanner .seg button{border:0;border-radius:0;background:none;padding:6px 12px}
    #scanner .seg button+button{border-left:1px solid var(--line)} #scanner .seg button.on{background:#1c2836;color:var(--accent)}
    #snote:not(:empty){margin:8px 0;padding:7px 10px;border-radius:8px;background:#1b2028;font-size:13px} #snote div+div{margin-top:4px} #snote b{color:var(--accent);font-weight:600}
    #scats{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    #scats button{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:14px;font-size:13px} #scats button[aria-pressed=false]{color:var(--dim);text-decoration:line-through;background:none}
    #scats button[aria-pressed=false] .cdot{opacity:.3} #scats span{font-variant-numeric:tabular-nums;color:var(--dim)} #scats .none{opacity:.65}
    #scanner .cdot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none} #scanner .cdot.hunt{border-radius:1px;transform:rotate(45deg)} #scanner .cdot.rule{border-radius:1px} #scanner .cdot.unknown{background:none!important;border:1.5px solid #8b949e}
    #scanner .place{border-top:1px solid var(--line);padding:9px 8px;margin:0 -8px} #scanner .place.sel{background:#1c2836}
    #scanner .place h3{margin:0;font-size:14px;display:flex;justify-content:space-between;gap:10px;align-items:baseline} #scanner .place h3 em{font-style:normal;font-weight:400;font-size:13px;color:var(--dim);text-align:right;white-space:nowrap}
    #scanner .place h3 em.way{color:var(--bio)}
    #scanner .sname{all:unset;cursor:pointer;font-weight:600;overflow-wrap:anywhere;border-bottom:1px dotted #48607a} #scanner .sname:hover{color:var(--accent)} #scanner .sname:focus-visible{outline:2px solid var(--accent);outline-offset:2px} #scanner .sname.ok{color:var(--bio)}
    #scanner .what{display:grid;grid-template-columns:9px 1fr;gap:3px 8px;align-items:baseline;margin-top:4px;font-size:13px;overflow-wrap:anywhere}
    #scanner .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px} #scanner .acts button{display:inline-flex;gap:5px;align-items:center;padding:3px 9px;font-size:13px} #scanner .acts svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    #scanner .acts button:disabled{color:var(--bio);cursor:default;border-color:transparent;background:none}
    #sfind{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin:10px 0 4px} #sfind label{margin:0;grid-column:1/-1;font-size:13px} #sfind [hidden]{display:none} #sort{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px 8px;font:inherit}
    #slist h4{margin:12px 0 4px;font-size:13px;font-weight:600;color:var(--dim)} #smsg:not(:empty){margin:6px 0;color:var(--accent);font-size:13px}
    #sready{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);background:rgba(10,16,24,.97);border:1px solid var(--bio);color:var(--bio);border-radius:14px;padding:4px 12px;font-size:13px;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
    #srules form{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 14px;margin-top:8px} #srules form label{margin:0;font-size:13px} #srules form .wide{grid-column:1/-1}
    #srules input:not([type=checkbox]),#srules select{width:100%;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font:inherit} #srules .two{display:grid;grid-template-columns:1fr 1fr;gap:6px}
    #srules .checks{display:flex;flex-wrap:wrap;gap:4px 16px} #srules .rule{display:flex;justify-content:space-between;gap:10px;align-items:center;border-top:1px solid var(--line);padding:7px 0} #srules .rule>span:last-child{display:flex;gap:6px;flex:none}
    #route-card.big{position:fixed;inset:8px;z-index:20;margin:0;overflow:auto} #route-card.big #rcv{height:65vh}
    #chat{max-height:220px;overflow:auto} #chat p{margin:4px 0} #chat .you{color:var(--dim)}
    #q{flex:1;min-width:120px;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 10px;font:inherit}
  </style>
  <section class="card"><h2>Сканер окрестностей</h2><div id="sstat" class="dim" role="status"></div>
    <div class="shead"><div class="seg" id="sscope" role="group" aria-label="Где искать"><button data-scope="near">Вокруг меня</button><button data-scope="route">Вдоль маршрута</button></div>
      <label id="srow">Радиус <input type="range" id="srange" min="0" max="200" step="5"><span id="sradius"></span></label><button id="sway" hidden>Проверить маршрут</button></div>
    <div id="snote"></div>
    <div class="swrap"><canvas id="scv" tabindex="0" aria-label="Трёхмерный сканер. Тяните, чтобы повернуть, колесо меняет масштаб."></canvas><div id="stip" hidden></div><div id="sready" role="status" hidden></div></div>
    <div class="sbar"><button id="srescan">Сканировать заново</button><button id="stop">Вид сверху</button><button id="sspin">Вращение</button></div>
    <div id="scats" role="group" aria-label="Что показывать"></div><div id="ssel"></div></section>
  <section class="card" id="sfound"><h2>Что нашлось</h2><div class="seg" id="sviews" role="group" aria-label="Список"><button data-view="found"></button><button data-view="blank"></button><button data-view="later"></button></div>
    <div id="sfind"><input type="search" id="sq" placeholder="Название или находка" aria-label="Поиск по списку"><select id="sort" aria-label="Порядок"><option value="best">Выгоднее</option><option value="near">Ближе</option><option value="value">Дороже</option></select>
      <label id="snew"><input type="checkbox" id="snever"> только где я не был</label></div>
    <div id="smsg" role="status"></div><div id="slist"></div>
    <details id="srules" style="margin-top:12px"><summary>Свои правила</summary><div id="srlist"></div></details></section>
  <section class="card" id="route-card"><h2>Маршрут из игры</h2><div id="rinfo" class="dim"></div><canvas id="rcv" aria-label="Упрощённая карта галактики с маршрутом"></canvas>
    <div class="sbar"><button id="rplay">Проиграть маршрут</button><button id="rbig">Развернуть</button><button id="rall">Вся галактика</button></div><div id="rlist" hidden></div></section>
  <section class="card"><h2>Штурман</h2><div id="chat"></div>
    <div class="sbar"><input id="q" maxlength="300" placeholder="Спросите штурмана" aria-label="Вопрос штурману"><button id="send">Спросить</button><button id="talk">Сказать голосом</button></div>
    <label><input type="checkbox" id="wake"> слушать постоянно и отвечать на слово «Штурман»</label><div id="mstate" class="dim"></div></section>`;
  document.getElementById('codex').after(box);

  // фигура штурмана: видна на любой вкладке, пока идёт разговор
  document.body.insertAdjacentHTML('beforeend', `<style>
    #pilot{position:fixed;right:12px;bottom:12px;z-index:30;display:flex;align-items:flex-end;gap:8px;max-width:calc(100% - 24px);pointer-events:none}
    #pilot[hidden]{display:none} #pilot p{margin:0;background:rgba(10,16,24,.97);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-width:300px;max-height:160px;overflow:hidden;font-size:13px}
    #pilot canvas{width:150px;height:150px;flex:none}
      </style><div id="pilot" hidden><p></p><canvas width="300" height="300" role="img" aria-label="Штурман"></canvas></div>`);

  const el = id => document.getElementById(id);
  const R = window.scanRank;
  const COLOR = { hunt: '#ffe14d', rule: '#f4f7fa', thargoid: '#ff5d6c', guardian: '#3fe0d0', elw: '#4fd07a', exotic: '#b07cff', poi: '#ff9ad5', ammonia: '#d9c34a', bio: '#a8e06a', terra: '#c9733a', water: '#3d8bff', trader: '#ff9a2e', broker: '#e8c08a', unknown: '#8b949e' };
  const NAME = { hunt: 'Для Кодекса', rule: 'Свои правила', thargoid: 'Таргоиды', guardian: 'Древние', elw: 'Землеподобные', exotic: 'Чёрные дыры и нейтронные', poi: 'Интересные места', ammonia: 'Аммиачные', bio: 'Богатая жизнь', terra: 'Терраформируемые', water: 'Водные', trader: 'Торговцы материалами', broker: 'Брокеры технологий', unknown: 'Белые пятна' };
  // буква в имени системы — её масса; доли звёзд посчитаны по 4600 системам, где побывал автор
  const GUESS = { a: 'коричневый карлик T, Y или L (87 %), заправки не будет', b: 'красный карлик M (96 %)', c: 'звезда K (74 %), реже M или G', d: 'звезда F (47 %), реже A или G; изредка нейтронная (4 %)',
    e: 'звезда B (72 %), иногда нейтронная (10 %) или A', f: 'звезда B или Хербига; таких систем мало', g: 'очень массивная звезда или чёрная дыра', h: 'чёрная дыра или очень массивная звезда' };
  const ICONS = { goal: 'M12 21V8M12 8l7-3v8l-7 3M5 21h14', later: 'M6 4h12v17l-6-4-6 4z', hide: 'M3 12c3-5 6-7 9-7s6 2 9 7c-3 5-6 7-9 7s-6-2-9-7M4 4l16 16', show: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M12 2v4M12 18v4M2 12h4M18 12h4', back: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10', ok: 'M5 13l4 4L19 7' };
  const ico = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
  const load = () => { try { return JSON.parse(localStorage.getItem('scanCats')) || {}; } catch { return {}; } };
  const off = load();
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let around = null, corridor = null, own = { later: [], hidden: [], rules: [], matches: [] }, types = {}, live = {}, seen = -1, selected = '', yaw = 0.5, pitch = 0.55, zoom = 1, spin = true, dots = [], raf = 0;
  let scope = 'near', view = 'found', sort = localStorage.getItem('scanSort') || 'best', never = localStorage.getItem('scanNever') === '1', query = '', limit = 20, plan = new Set(), editing = null;
  if (!['best', 'near', 'value'].includes(sort)) sort = 'best';
  el('sort').value = sort; el('snever').checked = never;
  const empty = { places: [], systems: [], unknown: [], limits: [], failed: [] };
  const data = () => scope === 'route' ? corridor && !corridor.error ? corridor : { ...empty, radius: 100, route: true } : around;
  const num = (n, d = 0) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: d });
  const word = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const copyButton = name => '<button class="copy" data-copy="' + esc(name) + '">Скопировать название</button>';
  const cdot = k => '<i class="cdot ' + k + '" style="background:' + COLOR[k] + '"></i>';

  // Буфер обмена закрыт, если окно потеряло внимание; тогда копируем старым способом.
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const area = document.createElement('textarea');
    area.value = text; area.style.cssText = 'position:fixed;opacity:0'; document.body.append(area); area.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    area.remove(); return ok;
  }
  let readyTimer = 0;
  async function copied(name) {
    const ok = await copyText(name), note = el('sready');
    note.textContent = ok ? 'Скопировано: ' + name : 'Браузер не дал скопировать. Название — под радаром.';
    note.hidden = false; clearTimeout(readyTimer); readyTimer = setTimeout(() => { note.hidden = true; }, 1800);
  }

  /* ---------- отбор и порядок ---------- */
  let cache = { key: '' };
  // лишние прыжки, расстояние и выгода считаются от нынешнего места корабля
  function items() {
    const d = data(), stamp = [seen, scope, live.system, live.jump, (live.route || []).length, (live.route || []).slice(-1).map(x => x.name)].join('|');
    if (cache.key !== stamp) {
      const stops = R.ahead(live.route, live.here, live.system), gone = new Set(own.hidden), onRoute = stops.length > 1;
      const count = p => {
        const extra = R.detour(p.pos, stops, live.here, live.jump), full = { ...p, d: live.here ? R.dist(live.here, p.pos) : p.d, extra, onRoute };
        full.value = R.value(full); full.s = R.score(full, extra);
        if (scope === 'route' && onRoute) full.off = R.aside(p.pos, stops);
        return full;
      };
      cache = { key: stamp, onRoute, places: !d ? [] : d.places.filter(p => !gone.has(p.name)).map(count),
        blank: !d ? [] : d.unknown.filter(u => !gone.has(u.name)).map(u => count({ id: 'u' + u.name, name: u.name, pos: u.pos, unknown: u, cats: [] })) };
    }
    return cache;
  }
  const found = () => items().places.map(p => ({ ...p, cats: p.cats.filter(c => !off[c.k]) })).filter(p => p.cats.length);
  // всё, что показывается точкой на радаре
  const shownDots = () => found().concat(off.unknown ? [] : items().blank);
  const lead = p => p.cats.reduce((a, c) => (c.w || R.WEIGHT[c.k]) > (a.w || R.WEIGHT[a.k]) ? c : a).k;
  const fits = p => !query || (p.name + ' ' + p.cats.map(c => NAME[c.k] + ' ' + c.text).join(' ')).toLowerCase().includes(query);
  const ORDER = { best: (a, b) => b.s - a.s, near: (a, b) => a.d - b.d, value: (a, b) => b.value - a.value || b.s - a.s };
  const letter = name => (/ [A-Z]{2}-[A-Z] ([a-h])/.exec(name) || [])[1];

  const summaries = new Map();
  function summary(c) {
    if (!c.summary || !c.url) return '';
    if (!summaries.has(c.url)) {
      summaries.set(c.url, 'Перевожу описание…');
      post('/codex/translate', { id: 'sum|' + c.url }).then(r => r.json()).then(r => { summaries.set(c.url, r.ru || r.error || ''); card(); }, () => summaries.delete(c.url));
    }
    return '<div class="dim">' + esc(summaries.get(c.url)) + '</div>';
  }
  function way(p) {
    if (p.extra == null) return '';
    if (!p.onRoute) return p.extra ? num(p.extra) + ' ' + word(p.extra, 'прыжок', 'прыжка', 'прыжков') : 'вы здесь';
    return p.extra ? '+' + num(p.extra) + ' ' + word(p.extra, 'прыжок', 'прыжка', 'прыжков') : 'по пути';
  }
  const head = p => '<h3><button class="sname" data-name="' + esc(p.name) + '" title="Скопировать название">' + esc(p.name) + '</button><em' + (p.onRoute && p.extra === 0 ? ' class="way"' : '') + '>' + num(p.d, p.d < 100 ? 1 : 0) + ' св. лет' + (way(p) ? ' · ' + way(p) : '') + '</em></h3>';
  function what(p, full) {
    if (p.unknown) {
      const mass = letter(p.name);
      return '<div class="what">' + cdot('unknown') + '<span>' + (mass ? 'Вероятно, ' + GUESS[mass] : 'В базе о системе ничего нет') +
        (full ? '<div class="dim">В базе Spansh о системе ничего нет. Это не обещает первого открытия: её мог посетить тот, кто не передаёт данные. Место примерное, в кубе ' + p.unknown.size + ' св. лет.</div>' : '') + '</span></div>';
    }
    // одно тело не повторяем: терраформируемый водный мир уже назван подробнее
    const cats = p.cats.filter(c => !(c.k === 'water' && p.cats.some(x => x.k === 'terra' && x.body === c.body))), few = full ? cats : cats.slice(0, 4);
    return '<div class="what">' + few.map(c => cdot(c.k) + '<span>' + esc(c.text) + (full && c.url ? ' <a href="' + esc(c.url) + '" target="_blank" rel="noopener">источник</a>' : '') + (full ? summary(c) : '') + '</span>').join('') +
      (cats.length > few.length ? '<span></span><span class="dim">и ещё ' + (cats.length - few.length) + '</span>' : '') +
      (p.been || p.off != null ? '<span></span><span class="dim">' + [p.off != null && num(p.off) + ' св. лет от линии маршрута', p.been && 'вы здесь были'].filter(Boolean).join(' · ') + '</span>' : '') + '</div>';
  }
  function acts(p) {
    const id = esc(p.id), kept = own.later.some(x => x.name === p.name);
    return '<div class="acts"><button data-do="show" data-id="' + id + '" title="Показать на радаре">' + ico('show') + 'На радаре</button>' +
      (plan.has(p.name) ? '<button disabled>' + ico('ok') + 'В экспедиции</button>' : '<button data-do="plan" data-id="' + id + '" title="Добавить в план экспедиции на вкладке «Карта»">' + ico('goal') + 'В экспедицию</button>') +
      (kept ? '<button data-do="back" data-id="' + id + '" title="Убрать из отложенного">' + ico('ok') + 'Отложено</button>' : '<button data-do="later" data-id="' + id + '" title="Сохранить в списке «Отложено»">' + ico('later') + 'Отложить</button>') +
      '<button data-do="hide" data-id="' + id + '" title="Больше не показывать эту систему">' + ico('hide') + 'Скрыть</button></div>';
  }
  const row = p => '<div class="place' + (p.id === selected ? ' sel' : '') + '">' + head(p) + what(p, false) + acts(p) + '</div>';
  const all = () => items().places.concat(items().blank);

  function card() {
    const p = all().find(x => x.id === selected);
    el('ssel').innerHTML = p ? '<div class="place sel" style="margin-top:10px;border:0;border-radius:8px">' + head(p) + what(p, true) + acts(p).replace(/<button data-do="show".*?<\/button>/, '') + '</div>' :
      '<div class="dim" style="margin-top:8px">Щёлкните точку на радаре: название системы скопируется, а сведения появятся здесь.</div>';
  }
  const setHtml = (box, html) => { if (box.dataset.html === html) return; box.innerHTML = html; box.dataset.html = html; };
  function list() {
    const places = found(), blank = items().blank, later = own.later;
    const label = { found: 'Находки ' + places.length, blank: 'Белые пятна ' + blank.length, later: 'Отложено ' + later.length };
    for (const b of el('sviews').children) { b.textContent = label[b.dataset.view]; b.classList.toggle('on', b.dataset.view === view); b.setAttribute('aria-pressed', b.dataset.view === view); }
    el('sort').hidden = view === 'later'; el('snew').hidden = view !== 'found';
    const more = n => n > limit ? '<div class="sbar"><button data-do="more">Показать ещё ' + Math.min(30, n - limit) + '</button><span class="dim">всего ' + n + '</span></div>' : '';
    let html = '';
    if (view === 'found') {
      const some = places.filter(p => fits(p) && !(never && p.been)).sort(ORDER[sort]);
      html = some.slice(0, limit).map(row).join('') + more(some.length) ||
        '<p class="dim">' + (scope === 'route' && !(corridor && !corridor.error) ? 'Маршрут ещё не проверен.' : query || never || places.length < items().places.length ? 'Под фильтры ничего не подошло.' : 'Пока ничего не нашлось.') + '</p>';
    } else if (view === 'blank') {
      const some = blank.filter(fits).sort(sort === 'value' ? ORDER.near : ORDER[sort]);
      const near = some.filter(p => p.extra != null && p.extra <= 1), far = some.filter(p => !near.includes(p)), first = near.slice(0, limit), rest = far.slice(0, Math.max(0, limit - first.length));
      html = '<p class="dim">Номера систем в кубе космоса идут подряд. Если номер пропущен, система в игре есть, а в базе о ней ничего нет.</p>' +
        (first.length ? '<h4>' + (items().onRoute ? 'Рядом с маршрутом: ' : 'В одном прыжке: ') + near.length + '</h4>' + first.map(row).join('') : '') + (rest.length ? '<h4>Остальные: ' + far.length + '</h4>' + rest.map(row).join('') : '') + more(some.length) +
        (some.length ? '' : '<p class="dim">' + (scope === 'route' ? 'Белые пятна ищутся только вокруг корабля: переключите радар на «Вокруг меня».' : query ? 'Под фильтр ничего не подошло.' : 'В ближайших кубах пропусков нет.') + '</p>');
    } else {
      const some = later.filter(x => !query || (x.name + ' ' + x.text).toLowerCase().includes(query)), open = el('shid') && el('shid').open;
      html = some.slice(0, limit).map(x => '<div class="place">' + head({ name: x.name, d: live.here ? R.dist(live.here, x.pos) : 0 }) + '<div class="what"><span></span><span>' + esc(x.text) + (x.about ? ' Место примерное.' : '') + (x.been ? '<div class="dim">вы здесь были</div>' : '') + '</span></div>' +
        '<div class="acts">' + (plan.has(x.name) ? '<button disabled>' + ico('ok') + 'В экспедиции</button>' : '<button data-do="plan" data-kept="' + esc(x.name) + '">' + ico('goal') + 'В экспедицию</button>') + '<button data-do="back" data-kept="' + esc(x.name) + '">' + ico('back') + 'Убрать</button></div></div>').join('') + more(some.length) ||
        '<p class="dim">' + (query ? 'Под фильтр ничего не подошло.' : 'Здесь появятся системы, которые вы отложите кнопкой «Отложить».') + '</p>';
      if (own.hidden.length) html += '<details style="margin-top:12px"' + (open ? ' open' : '') + ' id="shid"><summary class="dim">Скрытые системы: ' + own.hidden.length + '</summary>' +
        own.hidden.map(n => '<div class="row" style="margin-top:6px"><span>' + esc(n) + '</span><span><button data-do="back" data-kept="' + esc(n) + '">Показывать снова</button></span></div>').join('') + '</details>';
    }
    setHtml(el('slist'), html);
  }
  function cats() {
    const places = items().places;
    setHtml(el('scats'), Object.keys(COLOR).filter(k => !(scope === 'route' && ['unknown', 'trader', 'broker'].includes(k)) && !(k === 'rule' && !own.rules.length)).map(k => {
      const n = k === 'unknown' ? items().blank.length : places.filter(p => p.cats.some(c => c.k === k)).length;
      return '<button data-k="' + k + '" aria-pressed="' + !off[k] + '"' + (n ? '' : ' class="none"') + '>' + cdot(k) + NAME[k] + ' <span>' + n + '</span></button>';
    }).join(''));
  }
  const refresh = () => { cats(); list(); card(); notes(); };

  /* ---------- предупреждения о том, что видно не всё ---------- */
  function notes() {
    const d = data(), out = [];
    if (scope === 'route') {
      if (corridor && corridor.error) out.push(esc(corridor.error));
      else if (corridor && corridor.covered < corridor.total) out.push('<b>Проверены первые ' + num(corridor.covered) + ' из ' + num(corridor.total) + ' св. лет.</b> Когда долетите, проверьте маршрут снова.');
      else if (!corridor && !live.along) out.push((live.route || []).length > 1 ? 'Проверка идёт только по кнопке: запросов много, это может занять минуту и больше. Ищем в полосе по 25 св. лет от линии маршрута.' : 'Проложите маршрут на карте галактики в игре.');
    } else if (d && d.covered < d.radius) out.push('<b>Белые пятна и серые точки видны до ' + num(d.covered) + ' св. лет, а не до ' + num(d.radius) + '.</b> База отдаёт не больше 500 систем за раз. Находки ищутся на весь радиус.');
    for (const x of (d && d.limits) || []) out.push(scope === 'route' ? esc(x.title) + ': в плотных местах маршрута показано не всё.' : esc(x.title) + ': показаны ближайшие ' + num(x.shown) + ' тел из ' + num(x.count) + ', до ' + num(x.to) + ' св. лет.');
    if (d && d.failed && d.failed.length) out.push('Не ответили: ' + esc(d.failed.join(', ')) + '. Нажмите «' + (scope === 'route' ? 'Проверить снова' : 'Сканировать заново') + '».');
    setHtml(el('snote'), out.map(x => '<div>' + x + '</div>').join(''));
  }

  /* ---------- свои правила ---------- */
  function rulesView() {
    if (editing) return;                              // не стираем то, что человек набирает
    el('srlist').innerHTML = '<p class="dim">Правило ищет планеты по вашим условиям в базе и проверяет тела, которые вы сканируете сами: о новом совпадении штурман скажет. Не больше пяти правил.</p>' +
      own.rules.map(r => '<div class="rule"><span><b>' + esc(r.name) + '</b><div class="dim">' + esc(r.words) + '</div></span><span><button data-do="edit" data-rule="' + r.id + '">Изменить</button><button data-do="unrule" data-rule="' + r.id + '">Удалить</button></span></div>').join('') +
      (own.matches.length ? '<h4 style="margin:10px 0 4px">В этой системе подходят</h4>' + own.matches.slice(0, 20).map(m => '<div>Тело ' + esc(m.body) + ' <span class="dim">' + esc(m.rule) + '</span></div>').join('') : '') +
      '<div class="sbar">' + (own.rules.length < 5 ? '<button data-do="edit" data-rule="">Новое правило</button>' : '') +
      (own.rules.length ? '' : '<button data-do="sample" data-sample="rings">Пример: кольца и посадка</button><button data-do="sample" data-sample="heavy">Пример: тяжесть выше 3 g</button>') + '</div>';
  }
  function form(r) {
    editing = r;
    const v = k => r[k] == null ? '' : esc(String(r[k]).replace('.', ','));
    const two = (title, a, b) => '<label>' + title + '<span class="two"><input name="' + a + '" inputmode="decimal" placeholder="от" aria-label="' + title + ', от" value="' + v(a) + '"><input name="' + b + '" inputmode="decimal" placeholder="до" aria-label="' + title + ', до" value="' + v(b) + '"></span></label>';
    const one = (title, a) => '<label>' + title + '<input name="' + a + '" inputmode="decimal" placeholder="любое" value="' + v(a) + '"></label>';
    const check = (title, a) => '<label><input type="checkbox" name="' + a + '"' + (r[a] ? ' checked' : '') + '> ' + title + '</label>';
    el('srlist').innerHTML = '<form><label class="wide">Название<input name="name" maxlength="40" placeholder="Например: кольца и посадка" value="' + esc(r.name || '') + '"></label>' +
      '<div class="wide checks">' + check('можно сесть', 'landable') + check('есть кольца', 'rings') + check('терраформируемая', 'terra') + '</div>' +
      '<label>Тип планеты<select name="type"><option value="">любой</option>' + Object.entries(types).map(([k, t]) => '<option value="' + k + '"' + (r.type === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      two('Тяжесть, g', 'gMin', 'gMax') + two('Температура, K', 'tMin', 'tMax') + one('Не дальше от звезды, св. сек', 'lsMax') + one('Сигналов жизни, от', 'bioMin') + one('Геологических сигналов, от', 'geoMin') +
      '<div class="wide sbar"><button type="submit">Сохранить правило</button><button type="button" data-do="cancel">Отмена</button><span id="srerr" style="color:var(--bad)" role="status"></span></div></form>';
    el('srlist').querySelector('[name=name]').focus();
  }
  const SAMPLES = { rings: { name: 'Кольца и посадка', landable: true, rings: true }, heavy: { name: 'Тяжесть выше 3 g', landable: true, gMin: 3 } };

  const say = text => { el('smsg').textContent = text; if (text) setTimeout(() => { if (el('smsg').textContent === text) el('smsg').textContent = ''; }, 5000); };
  async function change(body) {
    try {
      const r = await (await post('/scan/own', body)).json();
      if (r.error) return r.error;
      own = r.own; cache.key = ''; refresh();
      return '';
    } catch { return 'Программа не отвечает.'; }
  }
  async function doing(t) {
    const act = t.dataset.do, kept = t.dataset.kept, p = kept ? own.later.find(x => x.name === kept) || { name: kept } : t.dataset.id && all().find(x => x.id === t.dataset.id);
    if (act === 'more') { limit += 30; return list(); }
    if (act === 'edit') { editing = null; return form(own.rules.find(r => r.id === t.dataset.rule) || {}); }
    if (act === 'sample') return form({ ...SAMPLES[t.dataset.sample] });
    if (act === 'cancel') { editing = null; return rulesView(); }
    if (act === 'unrule') { const r = own.rules.find(x => x.id === t.dataset.rule); if (r && confirm('Удалить правило «' + r.name + '»?')) { say(await change({ act: 'unrule', id: r.id })); rulesView(); } return; }
    if (!p) return;
    if (act === 'show') { selected = p.id; zoom = 1; card(); list(); return el('scv').scrollIntoView({ block: 'center' }); }
    if (act === 'later') say(await change({ act: 'later', name: p.name, pos: p.pos, about: !!p.unknown, text: p.unknown ? 'Белое пятно: ' + (GUESS[letter(p.name)] || 'нет сведений') + '.' : p.cats.map(c => c.text).slice(0, 3).join('; ') }) || p.name + ' — в списке «Отложено».');
    else if (act === 'hide') { if (selected === p.id) selected = ''; say(await change({ act: 'hide', name: p.name }) || p.name + ' больше не показывается. Вернуть можно в «Отложено».'); }
    else if (act === 'back') say(await change({ act: 'back', name: p.name }));
    else if (act === 'plan') {
      try {
        const r = await (await post('/mapx/plan', { add: { name: p.name, pos: p.pos } })).json();
        plan = new Set(r.route.map(x => x.name));
        say(plan.has(p.name) ? p.name + ' — в плане экспедиции на вкладке «Карта».' + (p.unknown || p.about ? ' Место примерное.' : '') : 'В плане экспедиции уже 100 целей.');
        list(); card();
      } catch { say('Не удалось добавить в экспедицию.'); }
    }
  }
  const loadPlan = () => fetch('/mapx/plan').then(r => r.json()).then(r => { plan = new Set(r.route.map(x => x.name)); list(); card(); }).catch(() => {});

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
    const now = data(), radius = (now ? now.radius : (window.prefs || {}).scanRadius || 50) / zoom;
    const s = Math.min(W / 2.15, H / 1.7) / radius, cx = W / 2, cy = H / 2;
    const centre = live.here || (now && now.pos) || [0, 0, 0];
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
    if (now) {
      ctx.fillStyle = 'rgba(170,190,210,.45)';
      for (const p of now.systems) { const q = at([p[1], p[2], p[3]]); if (Math.hypot(p[1] - centre[0], p[2] - centre[1], p[3] - centre[2]) <= radius) ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2); }
    }
    // граница, до которой видны белые пятна
    if (now && now.covered < now.radius && !now.route && now.covered < radius) { ctx.strokeStyle = 'rgba(255,154,46,.55)'; ctx.setLineDash([3, 5]); ring(now.covered); ctx.setLineDash([]); }
    const r = live.route || [];
    if (r.length > 1) { ctx.strokeStyle = '#5ec8ff'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); let on = false; for (const p of r) { const q = at(p.pos); if (Math.hypot(p.pos[0] - centre[0], p.pos[1] - centre[1], p.pos[2] - centre[2]) > radius * 1.3) { on = false; continue; } on ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); on = true; } ctx.stroke(); ctx.setLineDash([]); }
    const shown = shownDots().filter(p => Math.hypot(p.pos[0] - centre[0], p.pos[1] - centre[1], p.pos[2] - centre[2]) <= radius * 1.05).map(p => [p, at(p.pos)]).sort((a, b) => b[1][2] - a[1][2]);
    for (const [p, q] of shown) {
      const main = p.unknown ? 'unknown' : lead(p), color = COLOR[main];
      const foot = project(p.pos[0] - centre[0], 0, p.pos[2] - centre[2]);
      ctx.strokeStyle = color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(foot[0], foot[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.fillStyle = color; ctx.fillRect(foot[0] - 2, foot[1] - 1, 4, 2); ctx.globalAlpha = 1;
      ctx.beginPath();
      // цель Кодекса — ромб, своё правило — квадрат: различаются и без цвета
      if (main === 'hunt') { ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0] + 7, q[1]); ctx.lineTo(q[0], q[1] + 7); ctx.lineTo(q[0] - 7, q[1]); ctx.closePath(); }
      else if (main === 'rule') ctx.rect(q[0] - 5, q[1] - 5, 10, 10);
      else ctx.arc(q[0], q[1], p.unknown ? 3.5 : 5, 0, 7);
      if (p.unknown) { ctx.lineWidth = 1.5; ctx.stroke(); } else ctx.fill();
      [...new Set(p.cats.map(c => c.k))].filter(k => k !== main).slice(0, 2).forEach((k, i) => { ctx.fillStyle = COLOR[k]; ctx.fillRect(q[0] + 6 + i * 5, q[1] - 6, 4, 4); });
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
    if (drag && drag[2] < 5) { const hit = near(e); if (hit) { selected = hit.p.id; card(); list(); copied(hit.p.name); } }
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
    tip.innerHTML = '<b>' + esc(hit.p.name) + '</b> <span class="dim">' + num(hit.p.d, 1) + ' св. лет' + (way(hit.p) ? ' · ' + way(hit.p) : '') + '</span>' + what(hit.p, false) + '<div class="dim">Щёлкните, чтобы скопировать название</div>';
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
  // обращение только в начале фразы: слово «штурман» посреди обычного разговора вопросом не считается
  const CALL = /^\s*(?:(?:эй|ну|так|а|и|слушай|послушай|привет|окей|скажи|товарищ)[\s,.!]+){0,2}штурман(?![а-яё])[\s,.!?:—-]*/i;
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
      const m = CALL.exec(text);
      if (once) { once = false; post('/ai/listen', { on: false }); ask(m ? text.slice(m[0].length) : text); if (!wake) rec.stop(); }
      else if (m) { const rest = text.slice(m[0].length); if (rest) ask(rest); else { once = true; post('/ai/listen', { on: true }); } }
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
  el('wake').onchange = e => { wake = e.target.checked; localStorage.setItem('scanWake', wake ? '1' : '0'); if (!wake && rec) rec.abort(); mstate(wake ? 'Слушаю. Скажите «Штурман, что рядом интересного».' : ''); };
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
          '<div class="dim">' + (talk.hasKey ? 'Спросите, например: «что рядом интересного?»' : 'Без ключа GigaChat штурман отвечает только заготовками. <button onclick="openSettings(\'pilot\',\'gkey\')">Вставить ключ</button>') + '</div>';
        el('chat').scrollTop = 1e6;
      }
      const pilot = el('pilot'), last = [...talk.dialog].reverse().find(d => d.who === 'ai');
      pilot.hidden = !talk.mode || (window.prefs || {}).avatar === false;
      pilot.className = talk.mode;
      pilot.querySelector('p').textContent = talk.mode === 'listening' ? 'Слушаю, командир…' : talk.mode === 'thinking' ? 'Думаю…' : last ? last.text : 'На связи.';
    } catch {}
    setTimeout(pollTalk, 1000);
  }

  let where = '', holding = false;
  const radiusText = n => n ? n + ' св. лет' : 'выключен';
  function status() {
    const radius = (window.prefs || {}).scanRadius ?? 50, n = live.along, route = scope === 'route', ready = corridor && !corridor.error;
    el('sstat').textContent = route ? n ? 'Проверяю маршрут: запрос ' + n.done + ' из ' + (n.total || '…') + '.' : ready ? 'Маршрут от ' + corridor.system + ' к ' + corridor.to + '.' : 'Находки рядом с проложенным курсом.' :
      radius === 0 ? 'Сканер выключен: сдвиньте радиус вправо.' : live.busy ? 'Сканирую окрестности…' : live.error || (around ? around.system : 'Жду игру.');
    if (!holding) { el('srange').value = radius; el('sradius').textContent = radiusText(radius); }
    el('srow').hidden = el('srescan').hidden = route; el('sway').hidden = !route;
    el('sway').disabled = !!n || (live.route || []).length < 2; el('sway').textContent = ready ? 'Проверить снова' : 'Проверить маршрут';
    for (const b of el('sscope').children) { b.classList.toggle('on', b.dataset.scope === scope); b.setAttribute('aria-pressed', b.dataset.scope === scope); }
  }
  el('srange').addEventListener('input', () => { holding = true; el('sradius').textContent = radiusText(Number(el('srange').value)); });
  el('srange').addEventListener('change', async () => {
    try { window.prefs = { ...window.prefs, ...await (await post('/settings', { scanRadius: Number(el('srange').value) })).json() }; } catch { say('Не удалось сохранить радиус.'); }
    holding = false; zoom = 1; status(); poll();
  });
  el('sq').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); limit = 20; list(); });
  el('sort').addEventListener('change', e => { sort = e.target.value; keep('scanSort', sort); limit = 20; list(); });
  el('snever').addEventListener('change', e => { never = e.target.checked; keep('scanNever', never ? '1' : '0'); limit = 20; list(); });
  el('srlist').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.elements, rule = { id: (editing || {}).id };
    for (const k of ['name', 'type', 'gMin', 'gMax', 'tMin', 'tMax', 'lsMax', 'bioMin', 'geoMin']) rule[k] = f[k].value;
    for (const k of ['landable', 'rings', 'terra']) rule[k] = f[k].checked;
    const error = await change({ act: 'rule', rule });
    if (error) { el('srerr').textContent = error; return; }
    editing = null; rulesView(); say('Правило сохранено, ищу подходящие планеты.'); poll();
  });
  async function poll() {
    if (box.hidden) return;
    try {
      const v = await (await fetch('/scan?v=' + seen)).json();
      live = v;
      const at = v.system + '|' + v.jump + '|' + (v.route || []).length;
      if ('data' in v) { around = v.data; corridor = v.corridor; own = v.own; types = v.types; seen = v.v; refresh(); rulesView(); }
      else if (at !== where) refresh();                // прыгнули или сменили маршрут: крюк уже другой
      where = at;
      status(); notes();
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

  box.addEventListener('click', async e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.copy || t.dataset.name) {
      const name = t.dataset.copy || t.dataset.name, ok = await copyText(name), was = t.dataset.was || t.textContent;
      t.dataset.was = was; t.textContent = ok ? 'Скопировано' : 'Не удалось скопировать'; t.classList.toggle('ok', ok);
      setTimeout(() => { t.textContent = was; t.classList.remove('ok'); }, 1200);
    }
    else if (t.dataset.do) doing(t);
    else if (t.dataset.k) { const k = t.dataset.k; off[k] = !off[k]; keep('scanCats', JSON.stringify(off)); cats(); list(); card(); el('scats').querySelector('[data-k=' + k + ']').focus(); }
    else if (t.dataset.scope) { scope = t.dataset.scope; zoom = 1; limit = 20; selected = ''; if (scope === 'route' && view === 'blank') view = 'found'; status(); refresh(); }
    else if (t.dataset.view) { view = t.dataset.view; limit = 20; list(); }
    else if (t.id === 'sway') { const r = await (await post('/scan/route')).json(); if (r.error) say(r.error); poll(); }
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
    status(); refresh(); rulesView(); loadPlan();
    poll();
    if (!raf) raf = requestAnimationFrame(frame);
  });
})();
