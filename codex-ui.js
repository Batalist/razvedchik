// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
(() => {
  const box = $('codex');
  const TABS = { bio: 'Биология', geo: 'Геология', civ: 'Цивилизации', astro: 'Звёзды и планеты', poi: 'Интересные места' };
  const FAMILY = { Aleoida: 'Алеоиды', 'Amphora Plant': 'Амфоры', Anemone: 'Анемоны', Aster: 'Астры', Bacterium: 'Бактерии', 'Bark Mounds': 'Корковые холмы',
    'Brain Tree': 'Мозговые деревья', Cactoida: 'Кактусоиды', 'Calcite Plates': 'Кальцитовые пластины', 'Chalice Pod': 'Кубковые стручки', Clypeus: 'Клипеусы',
    'Collared Pod': 'Воротничковые стручки', Concha: 'Моллюски (Concha)', Electricae: 'Электрицея', Fonticulua: 'Фонтикулы', Frutexa: 'Кустарники',
    Fumerola: 'Дымники', Fungoida: 'Фунгоиды', Gyre: 'Гиры', 'Ice Crystals': 'Ледяные кристаллы', 'Metallic Crystals': 'Металлические кристаллы',
    'Mineral Spheres': 'Минеральные сферы', Mollusc: 'Космические моллюски', Osseus: 'Оссии', Peduncle: 'Стебельчатые', Quadripartite: 'Четырёхчастные',
    Recepta: 'Рецептоиды', Rhizome: 'Ризомы', 'Crystalline Shard': 'Кристаллические осколки', 'Silicate Crystals': 'Силикатные кристаллы', Stolon: 'Столоны',
    Stratum: 'Стратумы', 'Sinuous Tuber': 'Извилистые клубни', Tubus: 'Тубусы', Tussock: 'Дерновины', Void: 'Обитатели пустоты', Fumarole: 'Фумаролы',
    'Gas Vent': 'Газовые выходы', Geyser: 'Гейзеры', 'Lava Spout': 'Лавовые фонтаны', 'Lagrange Cloud': 'Лагранжевы облака', 'Storm Cloud': 'Грозовые облака',
    Guardian: 'Стражи', Thargoid: 'Таргоиды', Planets: 'Планеты' };
  const TYPE = { 'Sights and Scenery': 'Виды и пейзажи', 'Planetary Features': 'Особенности планет', 'Mystery and Xenology': 'Тайны и ксенология',
    'Tourist Beacons': 'Туристические маяки', 'Notable Stellar Phenomena': 'Звёздные феномены', Community: 'Сообщество', 'Stellar Features': 'Особенности звёзд',
    'Deep Space Outpost': 'Дальний форпост', 'Inhabited System': 'Обитаемая система', Historical: 'Историческое место', Nebulae: 'Туманности', Memorials: 'Мемориалы',
    'Green Gas Giants': 'Зелёные газовые гиганты', 'Planetary Circumnavigation': 'Кругосветный маршрут', Organic: 'Жизнь', Glitches: 'Аномалии игры' };
  const hunt = window.cxHunt, { COLOR } = hunt;
  let data = null, tab = 'bio', filter = 'all', query = '', shown = 40, current = '', place = '', orders = { poi: 'distance' };
  const openFamilies = new Set();
  const { icon, ring, place: placeIcon } = window.cxIcons;
  // вид раздела: каталог, подборка «Что искать» или лента открытий
  let view = 'catalog', scope = 'here', gallery = false, seekData = null, feedData = null, nearest = new Map(), goalError = '', progressData = null, trip = {};
  const places = new Map(), kin = new Map();      // свои находки и раскрытые сравнения
  try { gallery = localStorage.getItem('cxGallery') === '1'; scope = localStorage.getItem('cxScope') || 'here'; } catch {}
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  document.head.insertAdjacentHTML('beforeend', `<style>
  .cxi { fill:none; stroke:currentColor; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; flex:none; vertical-align:-4px; }
  .cxr { position:relative; display:inline-grid; place-items:center; flex:none; color:var(--dim); }
  .cxr > svg:first-child { position:absolute; inset:0; width:100%; height:100%; transform:rotate(-90deg); fill:none; stroke-width:2.5; }
  .cxr circle { stroke:var(--line); }
  .cxr .arc { stroke:var(--accent); stroke-linecap:round; }
  .cxr.some { color:var(--text); }
  .cxr.full { color:var(--bio); } .cxr.full .arc { stroke:var(--bio); }
  #cxViews { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:10px; }
  #cxViews button { display:flex; align-items:center; justify-content:center; gap:6px; padding:7px 4px; }
  #cxTabs { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); }
  #cxTabs[hidden], .cxscope[hidden] { display:none; }
  @media (max-width:560px) { #cxViews { grid-template-columns:repeat(2,1fr); } }
  @media (max-width:460px) { #cxTabs { grid-template-columns:repeat(3,minmax(0,1fr)); } }
  #codex .item .row .lead { flex:1; min-width:0; text-align:left; white-space:normal; }
  #codex .item .row .lead > span { text-align:left; white-space:normal; min-width:0; overflow-wrap:anywhere; }
  #codex .item .row .lead > .st { text-align:center; }
  #codex .item .row > span:last-child:not(.lead) { align-self:center; }
  #cxTabs button { display:flex; flex-direction:column; align-items:center; gap:3px; padding:8px 2px; font-size:12px; line-height:1.2; }
  #cxTabs small { color:var(--dim); }
  .cxscope { display:flex; align-items:center; gap:8px; margin-bottom:8px; }
  .cxscope select { flex:1; background:var(--bg); color:var(--text); border:1px solid var(--line); border-radius:6px; padding:6px 8px; font:inherit; }
  .family { align-items:center; } .family .name { flex:1; display:flex; align-items:center; gap:10px; min-width:0; }
  .item .head { align-items:center; }
  .item .lead { display:flex; align-items:center; gap:9px; min-width:0; }
  .st { display:inline-grid; place-items:center; width:26px; height:26px; flex:none; border-radius:50%; border:1px solid var(--line); color:var(--dim); }
  .st.got { color:var(--bio); border-color:var(--bio); background:rgba(95,211,141,.12); }
  .st.else { color:var(--accent); border-color:var(--accent); border-style:dashed; }
  .star { padding:2px 4px; border:0; background:none; color:var(--dim); line-height:0; }
  .star.on { color:var(--accent); } .star.on .cxi { fill:currentColor; }
  .tiles { display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:8px; padding-top:8px; }
  .tiles .item { border:1px solid var(--line); border-radius:8px; padding:0; overflow:hidden; }
  .tiles .item.open { grid-column:1/-1; }
  .tiles .head { display:block; }
  .tiles .pic { display:grid; place-items:center; aspect-ratio:4/3; background:var(--bg); color:var(--dim); overflow:hidden; }
  .tiles .pic img { width:100%; height:100%; object-fit:cover; }
  .tiles .item:not(.got) .pic img { filter:grayscale(1) brightness(.5); }
  .tiles .cap { display:block; padding:5px 7px; font-size:13px; line-height:1.25; }
  .tiles .got { border-color:var(--bio); }
  .tiles .detail { padding:4px 10px 8px; }
  .facts { display:grid; gap:5px; margin:6px 0; }
  .facts div { display:flex; gap:8px; align-items:flex-start; } .facts .cxi { color:var(--accent); margin-top:2px; }
  .acts { display:flex; flex-wrap:wrap; gap:6px; margin:6px 0; }
  .acts button { display:inline-flex; align-items:center; gap:5px; }
  .hit { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:4px 0; border-top:1px dashed var(--line); }
  .new { font-size:12px; color:var(--accent); border:1px solid var(--accent); border-radius:4px; padding:0 4px; white-space:nowrap; }
  </style>`);

  box.innerHTML = '<div id="cxViews"></div><div class="chips" id="cxTabs"></div>' +
    '<section class="card" id="cxTools"><div class="cxscope" id="cxScopeRow"></div><input type="search" id="cxSearch" placeholder="Поиск по названию"><div class="chips" id="cxFilter"></div>' +
    '<div class="pick"><input type="search" id="cxSystem" list="cxSystems" placeholder="Система, где я был"><datalist id="cxSystems"></datalist>' +
    '<button id="cxHere">Текущая</button></div>' +
    '<div class="chips" id="cxSort"></div><div class="chips" id="cxMode"></div>' +
    '<div class="row"><span class="dim" id="cxInfo"></span><button id="cxUpdate">Обновить базу</button></div></section><div id="cxWarn" role="status"></div><div id="cxList"></div>';
  const far = d => d != null ? d.toLocaleString('ru-RU') + ' св. лет' : '';
  const regionName = n => data?.regionNames?.[n] || '';
  // выбранный регион: 0 — вся галактика
  const region = () => scope === 'all' ? 0 : scope === 'here' ? data?.region || 0 : Number(scope) || 0;
  const have = e => region() ? e.regions.includes(region()) : !!e.found;
  const possible = e => !region() || !e.stats || e.can.includes(region());
  const counts = list => [list.filter(e => e.visited ?? have(e)).length, list.filter(e => e.visited !== undefined || possible(e) || have(e)).length];
  const status = e => have(e) ? ['got', 'Открыто'] : e.found ? ['else', 'Открыто в другом регионе'] : ['', 'Ещё не открыто'];
  const lamp = e => { const [c, t] = status(e); return '<span class="st ' + c + '" title="' + t + '">' + icon(e.family, 17) + '</span>'; };
  const star = id => { const on = seekData?.goals?.includes(id); return '<button class="star' + (on ? ' on' : '') + '" data-goal="' + esc(id) + '" aria-pressed="' + !!on + '" title="' + (on ? 'Убрать из целей' : 'Сделать целью') + '">' + icon('goal', 18) + '</button>'; };
  const entry = (e, tiles = gallery) => tiles ?
    '<div class="item' + (have(e) ? ' got' : '') + '" data-id="' + esc(e.id) + '"><div class="head"><span class="pic">' +
      (safe(e.image) ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + safe(e.image) + '">' : icon(e.family, 40)) +
      '</span><span class="cap">' + esc(e.ru || e.en) + '</span></div></div>' :
    '<div class="item" data-id="' + esc(e.id) + '"><div class="row head"><span class="lead">' + lamp(e) + '<span>' + esc(e.ru || e.en) +
      (e.ru && e.ru !== e.en ? ' <span class="dim">' + esc(e.en) + '</span>' : '') + '</span></span><span>' + (e.value ? cr(e.value) : '') + '</span></div></div>';

  function chrome() {
    $('cxViews').innerHTML = [['catalog', 'Каталог'], ['seek', 'Что искать'], ['progress', 'Прогресс', 'goal'], ['feed', 'Лента']].map(([k, t, i]) =>
      '<button data-view="' + k + '"' + (view === k ? ' class="on"' : '') + '>' + icon(i || k) + t + '</button>').join('');
    $('cxTabs').hidden = view !== 'catalog';
    $('cxTools').hidden = view !== 'catalog';
  }
  function scopeRow() {
    const names = data.regionNames || [];
    if (!names.length) return '<span class="dim">Карта регионов скачивается: прогресс пока показан по всей галактике.</span>';
    const opt = (v, t) => '<option value="' + v + '"' + (String(scope) === String(v) ? ' selected' : '') + '>' + esc(t) + '</option>';
    // сколько записей открыто в каждом регионе
    const got = new Map();
    for (const e of data.entries) for (const n of e.regions) got.set(n, (got.get(n) || 0) + 1);
    return icon('poi') + '<select id="cxScope" aria-label="Регион">' + opt('here', 'Я здесь: ' + (regionName(data.region) || 'регион неизвестен')) + opt('all', 'Вся галактика') +
      names.map((n, i) => n ? opt(i, n + (got.get(i) ? ' · открыто ' + got.get(i) : '')) : '').join('') + '</select>';
  }

  function drawSeek() {
    if (!seekData) return '<p class="dim">Подбираю...</p>';
    const r = data.region, byId = new Map(data.entries.map(e => [e.id, e]));
    const card = (title, body) => '<section class="card"><h2>' + title + '</h2>' + body + '</section>';
    let html = '';
    const goals = seekData.goals.map(id => byId.get(id)).filter(Boolean);
    html += card('Мои цели ' + goals.length + ' из 5', goals.length ? goals.map(e => '<div class="item" data-id="' + esc(e.id) + '"><div class="row head"><span class="lead">' +
      '<span class="st ' + (e.found ? 'got' : '') + '">' + icon(e.family, 17) + '</span><span>' + esc(e.ru || e.en) + '</span></span><span>' + star(e.id) + '</span></div></div>').join('') :
      '<div class="dim">Откройте запись в каталоге и нажмите «В цели»: штурман напомнит, когда она может оказаться рядом.</div>') +
      (goalError ? '<div class="warn card">' + esc(goalError) + '</div>' : '');
    const bodies = new Map();
    for (const x of seekData.here) { const k = x.body ? 'Тело ' + x.body : 'Замечено в этой системе'; if (!bodies.has(k)) bodies.set(k, []); bodies.get(k).push(x); }
    const cut = (name, list) => openFamilies.has('body' + name) ? list : list.slice(0, 6);
    html += card('В этой системе', bodies.size ? [...bodies].map(([name, list]) => '<div style="margin-top:6px"><b>' + esc(name) + '</b></div>' +
      cut(name, list).map(x => '<div class="item" data-id="' + esc(x.id) + '"><div class="row head"><span class="lead"><span class="st ' + (x.fresh || x.colour?.fresh ? 'else' : 'got') + '">' + icon(x.family, 17) + '</span><span>' +
        esc(x.title) + ' ' + hunt.badge(x) + hunt.tintLine(x) + '</span></span><span>' + (x.value ? cr(x.value) : '') + '</span></div></div>').join('') +
      (list.length > 6 ? '<button data-more="body' + esc(name) + '">' + (openFamilies.has('body' + name) ? 'Свернуть' : 'Показать все (' + list.length + ')') + '</button>' : '') +
      (list.some(x => x.bodyId != null && x.bodyId === seekData.near) ? '<div class="acts"><button data-scout="' + (list.every(x => x.geo) ? 'geo' : 'all') + '">' + icon('seek', 15) + ' Искать по компасу</button><span class="dim" id="cxScout"></span></div>' : '')).join('') :
      '<div class="dim">' + (seekData.system ? 'Нового здесь пока не видно. Просканируйте систему FSS: прогноз строится по телам с сигналами жизни и геологии.' : 'Жду данных игры.') + '</div>');
    html += card('Маршрут охоты', hunt.route(trip));
    if (r) {
      const open = data.entries.filter(e => e.group !== 'astro' && (e.can.includes(r) || (e.group === 'geo' && !e.stats)) && !e.regions.includes(r));
      const groups = ['bio', 'geo', 'civ'].map(g => {
        const list = open.filter(e => e.group === g).sort((a, b) => (b.value || 0) - (a.value || 0) || a.en.localeCompare(b.en));
        if (!list.length) return '';
        const key = 'seek' + g, all = openFamilies.has(key);
        return '<div style="margin-top:8px">' + icon(g) + ' <b>' + TABS[g] + '</b> <span class="dim">' + list.length + '</span></div>' +
          list.slice(0, all ? list.length : 6).map(e => entry(e, false)).join('') + (list.length > 6 ? '<button data-more="' + key + '">' + (all ? 'Свернуть' : 'Показать все (' + list.length + ')') + '</button>' : '');
      }).join('');
      html += card('Не открыто в регионе ' + esc(regionName(r)), (groups || '<div class="dim">Всё, что здесь встречали игроки, у вас уже есть.</div>') +
        '<div class="dim" style="margin-top:6px">Перечислено то, что другие пилоты уже находили в этом регионе. Для фумарол, гейзеров и лавовых фонтанов такой статистики нет, поэтому показаны все типы.</div>');
      const first = hunt.pioneers(data.entries, r, openFamilies.has('pioneers'));
      if (first) html += card('Можно стать первым', first);
    }
    return html;
  }

  function drawFeed() {
    if (!feedData) return '<p class="dim">Загружаю...</p>';
    if (!feedData.list.length) return '<p class="dim">В журналах пока нет записей Кодекса.</p>';
    const byName = new Map(data.entries.map(e => [e.ru, e]));
    const total = feedData.list.reduce((a, x) => a + x.voucher, 0);
    return '<section class="card"><h2>Последние открытия</h2>' + (total ? '<div>' + icon('value') + ' Награды за показанные записи: <b>' + cr(total) + '</b></div>' : '') +
      feedData.list.map(x => {
        const e = byName.get(x.name) || byName.get(x.name.replace(/ - .*$/, ''));
        return '<div class="item"><div class="row"><span class="lead"><span class="st got">' + icon(e ? e.family : 'catalog', 17) + '</span><span>' + esc(x.name) +
          (x.isNew ? ' <span class="new">новое</span>' : '') + '<br><span class="dim">' + esc([x.system, feedData.regionNames[x.region], new Date(x.at).toLocaleDateString('ru-RU')].filter(Boolean).join(' · ')) +
          '</span></span></span><span>' + (x.voucher ? cr(x.voucher) : '') + '</span></div></div>';
      }).join('') + '</section>';
  }

  async function refresh() {
    try {
      seekData = await (await fetch('/codex/seek')).json();
      if (view === 'progress') progressData = await (await fetch('/codex/progress')).json();
      if (view === 'feed') feedData = await (await fetch('/codex/feed')).json();
    } catch {}
  }
  const post = async (url, body) => (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();

  const chips = (id, items, value) => { $(id).innerHTML = Object.entries(items).map(([k, v]) => '<button data-k="' + k + '"' + (k === value ? ' class="on"' : '') + '>' + v + '</button>').join(''); };
  const safe = url => /^https:\/\//.test(url || '') ? esc(url) : '';

  async function load() {
    places.clear();
    try { data = await (await fetch('/codex')).json(); } catch { return; }
    await refresh();
    draw();
  }

  function draw() {
    const cat = data?.catalog || {};
    chrome();
    if (!data) return;
    $('cxTabs').innerHTML = Object.entries(TABS).map(([k, t]) => {
      const list = k === 'poi' ? data.places : data.entries.filter(e => e.group === k), [done, total] = counts(list);
      return '<button data-k="' + k + '"' + (k === tab ? ' class="on"' : '') + '>' + ring(k, done, total, 38) + '<span>' + t + (k === 'poi' && cat.error ? ' (!)' : '') + '</span><small>' + done + ' из ' + total + '</small></button>';
    }).join('');
    $('cxScopeRow').innerHTML = scopeRow();
    $('cxScopeRow').hidden = tab === 'poi';
    $('cxMode').innerHTML = tab === 'poi' ? '' : [['', 'list', 'Список'], ['1', 'tiles', 'Галерея']].map(([v, i, t]) =>
      '<button data-gallery="' + v + '"' + (gallery === !!v ? ' class="on"' : '') + '>' + icon(i, 16) + ' ' + t + '</button>').join('');
    chips('cxFilter', tab === 'poi' ? { all: 'Все', found: 'Где я был', missing: 'Не был' } : { all: 'Все', found: 'Открыто мной', missing: 'Ещё не открыто' }, filter);
    const order = orders[tab] || 'name';
    chips('cxSort', { name: 'По названию', distance: 'По расстоянию' }, order);
    // выбор системы: точное название, а пока печатают — по части названия
    const known = new Map();
    for (const e of data.entries) for (const s of e.systems) known.set(s, (known.get(s) || 0) + 1);
    for (const p of data.places) if (p.visited && !known.has(p.system)) known.set(p.system, 0);
    const options = [...known].sort((a, b) => a[0].localeCompare(b[0])).map(([s, n]) => '<option value="' + esc(s) + '">' + (n ? 'записей: ' + n : 'интересное место') + '</option>').join('');
    if ($('cxSystems').dataset.html !== options) { $('cxSystems').innerHTML = options; $('cxSystems').dataset.html = options; }
    const wanted = place.trim().toLowerCase();
    const exact = [...known.keys()].some(s => s.toLowerCase() === wanted);
    const there = s => { const n = s.toLowerCase(); return exact ? n === wanted : n.includes(wanted); };
    $('cxFilter').hidden = !!wanted;
    const q = query.trim().toLowerCase();
    const pass = found => wanted || filter === 'all' || (filter === 'found') === found;
    if (view !== 'catalog') {
      $('cxWarn').innerHTML = '';
      $('cxList').innerHTML = view === 'seek' ? drawSeek() : view === 'progress' ? hunt.progress(progressData, FAMILY, openFamilies.has('regions')) : drawFeed();
      if (current) showDetail(current);
      return;
    }
    let html = '', all = [];
    if (tab === 'poi') {
      all = data.places;
      const list = all.filter(p => (!wanted || (p.visited && there(p.system))) && pass(p.visited) && (!q || (p.name + ' ' + p.system + ' ' + p.region + ' ' + p.type + ' ' + (TYPE[p.type] || '')).toLowerCase().includes(q)))
        .sort((a, b) => order === 'distance' ? (a.distance ?? 1e9) - (b.distance ?? 1e9) : a.name.localeCompare(b.name));
      html = list.slice(0, shown).map(p => '<div class="item" data-id="poi|' + esc(p.id) + '"><div class="row head"><span class="lead"><span class="st' + (p.visited ? ' got' : '') + '">' +
        icon(placeIcon(p.type), 17) + '</span><span>' + esc(p.name) + ' <span class="dim">' + esc(TYPE[p.type] || p.type) + ' · ' + esc(p.region) + '</span></span></span><span>' + far(p.distance) + '</span></div></div>').join('');
      if (list.length > shown) html += '<button id="cxMore">Показать ещё (' + (list.length - shown) + ')</button>';
    } else {
      all = data.entries.filter(e => e.group === tab);
      const families = new Map();
      for (const e of all) {
        if ((wanted && !e.systems.some(there)) || (!wanted && !possible(e) && !have(e)) || !pass(have(e)) || (q && !(e.en + ' ' + e.ru + ' ' + e.family + ' ' + (FAMILY[e.family] || '')).toLowerCase().includes(q))) continue;
        if (!families.has(e.family)) families.set(e.family, []);
        families.get(e.family).push(e);
      }
      if (order === 'distance') {
        // общий список: сначала то, что найдено ближе всего; ненайденное в конце
        const list = [...families.values()].flat().sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
        html = list.slice(0, shown).map(e => '<div class="item" data-id="' + esc(e.id) + '"><div class="row head"><span class="lead">' + lamp(e) + '<span>' + esc(e.ru || e.en) +
          ' <span class="dim">' + esc(e.nearest || 'вы это не находили') + '</span></span></span><span>' + far(e.distance) + '</span></div></div>').join('');
        if (list.length > shown) html += '<button id="cxMore">Показать ещё (' + (list.length - shown) + ')</button>';
        families.clear();
      }
      for (const [family, list] of families) {
        const [got, total] = counts(all.filter(e => e.family === family));
        const isOpen = q || wanted || openFamilies.has(tab + family);
        html += '<section class="card"><div class="family" data-f="' + esc(family) + '"><span class="name">' + ring(family, got, total) + '<b>' + esc(FAMILY[family] || family) + '</b></span><span class="dim">' +
          got + ' из ' + total + (isOpen ? ' ▾' : ' ▸') + '</span></div>' +
          (isOpen ? (gallery ? '<div class="tiles">' + list.map(e => entry(e)).join('') + '</div>' : list.map(e => entry(e)).join('')) : '') + '</section>';
      }
    }
    const [done, total] = counts(all);
    $('cxInfo').textContent = data.busy || data.status ? data.status :
      (tab === 'poi' ? 'Посещено ' : 'Открыто ') + done + ' из ' + total + (data.updated ? ' · база от ' + data.updated.split('-').reverse().join('.') : '');
    if (wanted && !data.busy) {
      const counts = Object.entries(TABS).map(([k, title]) => [title, k === 'poi' ? data.places.filter(p => p.visited && there(p.system)).length :
        data.entries.filter(e => e.group === k && e.systems.some(there)).length]).filter(x => x[1]);
      $('cxInfo').textContent = counts.length ? counts.map(x => x[0] + ': ' + x[1]).join(' · ') : 'В этой системе записей нет.';
    }
    let warn = '';
    if (tab === 'poi' && cat.error) {
      const at = cat.retryAt ? new Date(cat.retryAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';
      warn = '<section class="card warn"><b>Каталог интересных мест не загрузился</b><div>Причина: ' + esc(cat.error) + '.</div>' +
        '<div>' + (data.places.length ? 'Показаны места, загруженные ранее.' : 'Остальные разделы «Кодекса» это не затрагивает.') + '</div>' +
        '<div class="dim">' + (cat.loading ? 'Пробую ещё раз...' : at ? 'Программа сама повторит попытку в ' + at + '.' : '') + '</div>' +
        '<button id="cxRetry"' + (cat.loading ? ' disabled' : '') + '>Повторить сейчас</button></section>';
    }
    $('cxWarn').innerHTML = warn;
    const empty = data.busy ? 'База скачивается...' : tab === 'poi' && cat.loading ? 'Загружаю каталог мест...' : tab === 'poi' && cat.error && !data.places.length ? '' : 'Ничего не найдено.';
    $('cxList').innerHTML = html || (empty ? '<p class="dim">' + empty + '</p>' : '');
    if (current) showDetail(current);
  }

  // места своих находок подгружаются отдельно, чтобы карточка открывалась сразу
  async function loadPlaces(id) {
    places.set(id, null);
    try { places.set(id, await (await fetch('/codex/spots?id=' + encodeURIComponent(id))).json()); } catch { places.set(id, { list: [] }); }
    const el = current === id && box.querySelector('.item.open .spots');
    if (el) el.innerHTML = hunt.spots(places.get(id));
  }

  const details = new Map();
  async function showDetail(id) {
    const node = [...box.querySelectorAll('.item')].find(x => x.dataset.id === id);
    if (!node) return;
    node.querySelector('.detail')?.remove();
    const el = document.createElement('div');
    el.className = 'detail';
    node.appendChild(el);
    node.classList.add('open');
    const d = details.get(id);
    const e = data.entries.find(x => x.id === id), p = data.places.find(x => 'poi|' + x.id === id);
    const can = e && e.group !== 'astro';
    let html = '<div class="acts"><button class="say">Озвучить</button>' +
      (e ? '<button data-goal="' + esc(id) + '">' + icon('goal', 15) + (seekData?.goals?.includes(id) ? ' Убрать из целей' : ' В цели') + '</button>' : '') +
      (can ? '<button data-near="' + esc(id) + '">' + icon('seek', 15) + ' Найти ближайшее</button>' : '') +
      (e && e.group === 'bio' && e.cond ? '<button data-kin="' + (kin.has(id) ? 'off' : 'on') + '">' + icon('tiles', 15) + (kin.has(id) ? ' Скрыть сравнение' : ' Сравнить похожие') + '</button>' : '') + '</div>';
    if (e && kin.has(id)) html += hunt.compare(e, data.entries, kin.get(id) === 'all', safe);
    const hit = nearest.get(id);
    if (hit) html += hit.wait ? '<div class="dim">Ищу в Spansh...</div>' : hit.error ? '<div class="dim">' + esc(hit.error) + '</div>' :
      !hit.list.length ? '<div class="dim">В базе Spansh мест с этой находкой нет.</div>' :
      '<div class="dim">Ближайшие к системе ' + esc(hit.from) + ' по данным Spansh. Нажмите название, чтобы скопировать.</div>' + hit.list.map(h =>
        '<div class="hit"><span><button class="copy" data-name="' + esc(h.system) + '">' + esc(h.system) + '</button> <span class="dim">' + esc(h.body.startsWith(h.system) ? h.body.slice(h.system.length).trim() : h.body) +
        ' · ' + h.ls.toLocaleString('ru-RU') + ' св. сек</span></span><span>' + far(h.distance) + '</span></div>').join('');
    if (e) {
      if (e.found) html += '<div class="bio">Открыто' + (e.found.system ? ': ' + esc(e.found.system) + ', ' + esc(e.found.region || '') + (e.found.date ? ', ' + e.found.date.split('-').reverse().join('.') : '') : '') + '</div>';
      else html += '<div class="dim">Вы это ещё не находили.</div>';
      if (e.cond) html += '<div><b>Где искать:</b></div><div class="facts">' + e.cond.split('; ').map(part => '<div>' +
        icon(/^планета/.test(part) ? 'planet' : /^атмосфера/.test(part) ? 'air' : / K$/.test(part) ? 'temp' : /^вулканизм/.test(part) ? 'fire' : /^дальше/.test(part) ? 'sun' : 'range', 16) +
        '<span>' + esc(part) + '</span></div>').join('') + '</div>';
      if (e.stats && regionName(data.region)) html += '<div class="dim">' + (e.can.includes(data.region) ? 'В регионе ' + esc(regionName(data.region)) + ' это уже встречали.' : 'В регионе ' + esc(regionName(data.region)) + ' это пока не встречали.') +
        (e.regions.length ? ' У вас открыто в регионах: ' + e.regions.length + '.' : '') + '</div>';
      html += hunt.tints(e, region());
      if (e.found && e.group !== 'astro') html += '<div class="spots">' + hunt.spots(places.get(id)) + '</div>';
    }
    if (e && e.systems.length) html += '<div><b>Встречалось в:</b> ' + e.systems.slice(0, 12).map(s => '<button class="go" data-system="' + esc(s) + '">' + esc(s) + '</button>').join(' ') +
      (e.systems.length > 12 ? ' <span class="dim">и ещё ' + (e.systems.length - 12) + '</span>' : '') + '</div>';
    if (p) html += '<div>Система: <button class="copy" data-name="' + esc(p.system) + '">' + esc(p.system) + '</button>' + (p.visited ? ' <span class="bio">вы здесь были</span>' : '') + '</div>';
    if (!d) html += '<div class="dim">Загружаю описание...</div>';
    else {
      if (safe(d.image)) html += '<img alt="" referrerpolicy="no-referrer" src="' + safe(d.image) + '">';
      if (d.ru) html += '<p>' + esc(d.ru) + '</p><details><summary>Оригинал</summary><p>' + esc(d.text) + '</p></details>';
      else if (d.text) html += '<p>' + esc(d.text) + '</p><div class="dim">' + esc(d.error || 'Перевожу на русский...') + '</div>';
      else html += '<div class="dim">Описания в источниках нет.</div>';
      if (d.source) html += '<div class="dim">Источник: ' + (safe(d.url) ? '<a target="_blank" rel="noopener" href="' + safe(d.url) + '">' + esc(d.source) + '</a>' : esc(d.source)) + '</div>';
    }
    el.innerHTML = html;
    if (e && e.found && e.group !== 'astro' && !places.has(id)) loadPlaces(id);
    if (d) return;
    const answer = await (await fetch('/codex/entry?id=' + encodeURIComponent(id))).json();
    if (!answer.id) return;
    details.set(id, answer);
    if (current === id) showDetail(id);
    if (answer.text && !answer.ru) {
      const done = await (await fetch('/codex/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })).json();
      if (done.id) { details.set(id, done); if (current === id) showDetail(id); }
    }
  }

  // что читает штурман в открытой карточке
  function speech(id) {
    const e = data.entries.find(x => x.id === id), p = data.places.find(x => 'poi|' + x.id === id), d = details.get(id);
    const out = [];
    if (e) {
      out.push(e.ru || e.en, e.found ? 'Уже открыто.' : 'Вы это ещё не находили.');
      if (e.cond) out.push('Где искать: ' + e.cond.replace(/(\d+)\s*[–-]\s*(\d+)\s*K(?![a-z])/g, 'от $1 до $2 кельвинов').replace(/;/g, '.'));
      const colours = e.variants.filter(v => v.name).map(v => COLOR[v.name] || v.name);
      if (colours.length) out.push('Расцветки: ' + colours.join(', '));
    }
    if (p) out.push(p.name, (TYPE[p.type] || p.type) + '. ' + p.region, p.visited ? 'Вы здесь были.' : 'Вы здесь ещё не были.');
    // нейроголос русский, поэтому английский оригинал вслух не читается
    if (d?.ru) out.push(d.ru);
    else if (d && !d.text) out.push('Описания в источниках нет.');
    else if (d && /[а-яё]{4}/i.test(d.text)) out.push(d.text);
    else out.push('Русского описания пока нет.');
    return out;
  }

  // маршрут, сравнение, свои находки, поиск по компасу
  async function huntClick(t) {
    const go = t.closest('[data-route]');
    if (go) {
      const mode = go.dataset.route;
      trip = { mode, wait: true }; draw();
      let answer;
      try { answer = await post('/codex/route', { mode }); } catch { answer = { error: 'Не получилось, попробуйте позже.' }; }
      trip = answer.error ? { mode, error: answer.error } : { mode, data: answer };
      if (view === 'seek') draw();
      return true;
    }
    if (t.closest('[data-plan]')) {
      try { for (const s of trip.data.stops) await post('/mapx/plan', { add: { name: s.name, pos: s.pos } }); trip.added = true; } catch { trip.error = 'Не получилось добавить маршрут, попробуйте ещё раз.'; }
      draw();
      return true;
    }
    const same = t.closest('[data-kin]');
    if (same) {
      const id = same.closest('.item').dataset.id;
      if (same.dataset.kin === 'off') kin.delete(id); else kin.set(id, same.dataset.kin);
      showDetail(id);
      return true;
    }
    const lead = t.closest('[data-lead]');
    if (lead) {
      const p = JSON.parse(lead.dataset.lead), e = data.entries.find(x => x.id === lead.closest('.item').dataset.id);
      let answer;
      try { answer = await post('/compass', { action: 'go', name: e.ru || e.en, lat: p.lat, lon: p.lon, body: p.body }); } catch { answer = { error: 'Не получилось.' }; }
      lead.textContent = answer.error || (p.here ? 'Компас ведёт' : 'Компас включится у планеты');
      return true;
    }
    const scout = t.closest('[data-scout]');
    if (scout) {
      let answer;
      try { answer = await post('/compass', { action: 'filter', filter: scout.dataset.scout }); if (!answer.error) answer = await post('/compass', { action: 'search', shape: 'spiral', step: 0 }); } catch { answer = { error: 'Не получилось.' }; }
      $('cxScout').textContent = answer.error || 'Компас ведёт поиск по спирали.';
      return true;
    }
    const shot = t.closest('[data-shot]');
    if (shot) { shot.classList.toggle('big'); return true; }
    const no = t.closest('[data-region]');
    if (no) { scope = no.dataset.region; keep('cxScope', scope); view = 'catalog'; tab = 'bio'; current = ''; shown = 40; draw(); return true; }
    return false;
  }

  box.addEventListener('click', async ev => {
    const t = ev.target;
    const goal = t.closest('[data-goal]');
    if (goal) {
      const id = goal.dataset.goal, answer = await post('/codex/goal', { id, on: !seekData?.goals?.includes(id) });
      goalError = answer.error || '';
      if (goalError) goal.textContent = goalError;
      seekData = { ...(seekData || { here: [] }), goals: answer.goals };
      if (!goalError) { await refresh(); draw(); }
      return;
    }
    const near = t.closest('[data-near]');
    if (near) {
      const id = near.dataset.near;
      nearest.set(id, { wait: true }); showDetail(id);
      try { nearest.set(id, await post('/codex/near', { id })); } catch { nearest.set(id, { error: 'Не получилось, попробуйте позже.' }); }
      if (current === id) showDetail(id);
      return;
    }
    if (await huntClick(t)) return;
    const viewBtn = t.closest('[data-view]');
    if (viewBtn) { view = viewBtn.dataset.view; current = ''; await refresh(); return draw(); }
    const mode = t.closest('[data-gallery]');
    if (mode) { gallery = !!mode.dataset.gallery; keep('cxGallery', mode.dataset.gallery); current = ''; return draw(); }
    const more = t.closest('[data-more]');
    if (more) { const k = more.dataset.more; openFamilies.has(k) ? openFamilies.delete(k) : openFamilies.add(k); return draw(); }
    if (t.closest('.say')) return window.reader.read(speech(t.closest('.item').dataset.id));
    const copyBtn = t.closest('.copy');
    if (copyBtn) { await navigator.clipboard.writeText(copyBtn.dataset.name); copyBtn.textContent = 'Скопировано'; setTimeout(() => { copyBtn.textContent = copyBtn.dataset.name; }, 1200); return; }
    if (t.id === 'cxHere' || t.closest('.go')) {
      place = t.id === 'cxHere' ? data?.system || '' : t.closest('.go').dataset.system;
      $('cxSystem').value = place; current = ''; shown = 40; return draw();
    }
    if (t.closest('#cxSort button')) { orders[tab] = t.dataset.k; shown = 40; current = ''; return draw(); }
    const tabBtn = t.closest('#cxTabs button');
    if (tabBtn) { tab = tabBtn.dataset.k; filter = 'all'; query = ''; $('cxSearch').value = ''; shown = 40; current = ''; return draw(); }
    if (t.closest('#cxFilter button')) { filter = t.dataset.k; shown = 40; return draw(); }
    if (t.id === 'cxMore') { shown += 40; return draw(); }
    if (t.id === 'cxRetry') { await fetch('/codex/places', { method: 'POST' }); return load(); }
    if (t.id === 'cxUpdate') { await fetch('/codex/update', { method: 'POST' }); return load(); }
    const family = t.closest('.family');
    if (family) { const k = tab + family.dataset.f; openFamilies.has(k) ? openFamilies.delete(k) : openFamilies.add(k); return draw(); }
    const head = t.closest('.head');
    if (head) {
      const node = head.parentElement, id = node.dataset.id;
      box.querySelector('.detail')?.remove();
      box.querySelector('.item.open')?.classList.remove('open');
      current = current === id ? '' : id;
      if (current) showDetail(id);
    }
  });
  box.addEventListener('change', ev => {
    if (ev.target.id !== 'cxScope') return;
    scope = ev.target.value; keep('cxScope', scope); current = ''; shown = 40; draw();
  });
  $('cxSystem').oninput = e => { place = e.target.value; shown = 40; current = ''; draw(); };
  $('cxSearch').oninput = e => { query = e.target.value; shown = 40; draw(); };

  // перерисовываем только когда в базе что-то изменилось
  let seen = '';
  async function watch() {
    if (!box.hidden) {
      try {
        const v = await (await fetch('/codex/version')).json();
        const key = v.version + '|' + v.status + '|' + v.system + '|' + v.region;
        if (key !== seen) { seen = key; await load(); }
        else if (view === 'seek' && data && !current) {
          // сканирование меняет подборку, а версия справочника при этом та же
          const before = JSON.stringify(seekData);
          await refresh();
          if (JSON.stringify(seekData) !== before) draw();
        }
      } catch {}
    }
    setTimeout(watch, 2000);
  }
  $('tabs').addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    for (const b of $('tabs').children) b.classList.toggle('on', b === e.target);
    $('scout').hidden = name !== 'scout';
    box.hidden = name !== 'codex';
    if (name === 'codex' && !data) load();
  });
  watch();
})();
