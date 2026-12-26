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
  const COLOR = { Emerald: 'изумруд', Lime: 'лайм', Green: 'зелёный', Turquoise: 'бирюза', Grey: 'серый', Amethyst: 'аметист', Teal: 'сине-зелёный',
    Indigo: 'индиго', Red: 'красный', Mauve: 'лиловый', Yellow: 'жёлтый', Orange: 'оранжевый', Cyan: 'голубой', Cobalt: 'кобальт', Aquamarine: 'аквамарин',
    Sage: 'шалфей', Ocher: 'охра', Gold: 'золотой', White: 'белый', Maroon: 'бордовый', Magenta: 'пурпурный', Blue: 'синий' };
  let data = null, tab = 'bio', filter = 'all', query = '', shown = 40, current = '', place = '', orders = { poi: 'distance' };
  const openFamilies = new Set();

  box.innerHTML = '<div class="chips" id="cxTabs"></div>' +
    '<section class="card"><input type="search" id="cxSearch" placeholder="Поиск по названию"><div class="chips" id="cxFilter"></div>' +
    '<div class="pick"><input type="search" id="cxSystem" list="cxSystems" placeholder="Система, где я был"><datalist id="cxSystems"></datalist>' +
    '<button id="cxHere">Текущая</button></div>' +
    '<div class="chips" id="cxSort"></div>' +
    '<div class="row"><span class="dim" id="cxInfo"></span><button id="cxUpdate">Обновить базу</button></div></section><div id="cxWarn" role="status"></div><div id="cxList"></div>';

  const chips = (id, items, value) => { $(id).innerHTML = Object.entries(items).map(([k, v]) => '<button data-k="' + k + '"' + (k === value ? ' class="on"' : '') + '>' + v + '</button>').join(''); };
  const safe = url => /^https:\/\//.test(url || '') ? esc(url) : '';

  async function load() {
    try { data = await (await fetch('/codex')).json(); } catch { return; }
    draw();
  }

  function draw() {
    const cat = data?.catalog || {};
    chips('cxTabs', cat.error ? { ...TABS, poi: TABS.poi + ' (!)' } : TABS, tab);
    chips('cxFilter', tab === 'poi' ? { all: 'Все', found: 'Где я был', missing: 'Не был' } : { all: 'Все', found: 'Открыто мной', missing: 'Ещё не открыто' }, filter);
    const order = orders[tab] || 'name';
    chips('cxSort', { name: 'По названию', distance: 'По расстоянию' }, order);
    if (!data) return;
    const far = d => d != null ? d.toLocaleString('ru-RU') + ' св. лет' : '';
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
    let html = '', all = [];
    if (tab === 'poi') {
      all = data.places;
      const list = all.filter(p => (!wanted || (p.visited && there(p.system))) && pass(p.visited) && (!q || (p.name + ' ' + p.system + ' ' + p.region + ' ' + p.type + ' ' + (TYPE[p.type] || '')).toLowerCase().includes(q)))
        .sort((a, b) => order === 'distance' ? (a.distance ?? 1e9) - (b.distance ?? 1e9) : a.name.localeCompare(b.name));
      html = list.slice(0, shown).map(p => item('poi|' + p.id, p.visited, esc(p.name),
        esc(TYPE[p.type] || p.type) + ' · ' + esc(p.region), far(p.distance))).join('');
      if (list.length > shown) html += '<button id="cxMore">Показать ещё (' + (list.length - shown) + ')</button>';
    } else {
      all = data.entries.filter(e => e.group === tab);
      const families = new Map();
      for (const e of all) {
        if ((wanted && !e.systems.some(there)) || !pass(!!e.found) || (q && !(e.en + ' ' + e.ru + ' ' + e.family + ' ' + (FAMILY[e.family] || '')).toLowerCase().includes(q))) continue;
        if (!families.has(e.family)) families.set(e.family, []);
        families.get(e.family).push(e);
      }
      if (order === 'distance') {
        // общий список: сначала то, что найдено ближе всего; ненайденное в конце
        const list = [...families.values()].flat().sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
        html = list.slice(0, shown).map(e => item(e.id, !!e.found, esc(e.ru || e.en), e.nearest ? esc(e.nearest) : 'вы это не находили',
          far(e.distance))).join('');
        if (list.length > shown) html += '<button id="cxMore">Показать ещё (' + (list.length - shown) + ')</button>';
        families.clear();
      }
      for (const [family, list] of families) {
        const total = all.filter(e => e.family === family);
        const isOpen = q || wanted || openFamilies.has(tab + family);
        html += '<section class="card"><div class="family" data-f="' + esc(family) + '"><b>' + esc(FAMILY[family] || family) + '</b><span class="dim">' +
          total.filter(e => e.found).length + ' из ' + total.length + (isOpen ? ' ▾' : ' ▸') + '</span></div>' +
          (isOpen ? list.map(e => item(e.id, !!e.found, esc(e.ru || e.en), e.ru && e.ru !== e.en ? esc(e.en) : '', e.value ? cr(e.value) : '')).join('') : '') + '</section>';
      }
    }
    const done = all.filter(x => x.found || x.visited).length;
    $('cxInfo').textContent = data.busy || data.status ? data.status :
      (tab === 'poi' ? 'Посещено ' : 'Открыто ') + done + ' из ' + all.length + (data.updated ? ' · база от ' + data.updated.split('-').reverse().join('.') : '');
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

  const item = (id, found, title, sub, right) => '<div class="item" data-id="' + esc(id) + '"><div class="row head"><span><i class="dot' + (found ? ' got' : '') + '"></i>' + title +
    (sub ? ' <span class="dim">' + sub + '</span>' : '') + '</span><span>' + right + '</span></div></div>';

  const details = new Map();
  async function showDetail(id) {
    const node = [...box.querySelectorAll('.item')].find(x => x.dataset.id === id);
    if (!node) return;
    node.querySelector('.detail')?.remove();
    const el = document.createElement('div');
    el.className = 'detail';
    node.appendChild(el);
    const d = details.get(id);
    const e = data.entries.find(x => x.id === id), p = data.places.find(x => 'poi|' + x.id === id);
    let html = '<button class="say">Озвучить</button>';
    if (e) {
      if (e.found) html += '<div class="bio">Открыто' + (e.found.system ? ': ' + esc(e.found.system) + ', ' + esc(e.found.region || '') + (e.found.date ? ', ' + e.found.date.split('-').reverse().join('.') : '') : '') + '</div>';
      else html += '<div class="dim">Вы это ещё не находили.</div>';
      if (e.cond) html += '<div><b>Где искать:</b> ' + esc(e.cond) + '</div>';
      const colours = e.variants.filter(v => v.name);
      if (colours.length) html += '<div><b>Варианты:</b> ' + colours.map(v => '<span class="' + (v.found ? 'bio' : 'dim') + '">' + esc(COLOR[v.name] || v.name) + '</span>').join(', ') + '</div>';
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
      if (colours.length) out.push('Варианты: ' + colours.join(', '));
    }
    if (p) out.push(p.name, (TYPE[p.type] || p.type) + '. ' + p.region, p.visited ? 'Вы здесь были.' : 'Вы здесь ещё не были.');
    // нейроголос русский, поэтому английский оригинал вслух не читается
    if (d?.ru) out.push(d.ru);
    else if (d && !d.text) out.push('Описания в источниках нет.');
    else if (d && /[а-яё]{4}/i.test(d.text)) out.push(d.text);
    else out.push('Русского описания пока нет.');
    return out;
  }

  box.addEventListener('click', async ev => {
    const t = ev.target;
    if (t.closest('.say')) return window.reader.read(speech(t.closest('.item').dataset.id));
    const copyBtn = t.closest('.copy');
    if (copyBtn) { await navigator.clipboard.writeText(copyBtn.dataset.name); copyBtn.textContent = 'Скопировано'; setTimeout(() => { copyBtn.textContent = copyBtn.dataset.name; }, 1200); return; }
    if (t.id === 'cxHere' || t.closest('.go')) {
      place = t.id === 'cxHere' ? data?.system || '' : t.closest('.go').dataset.system;
      $('cxSystem').value = place; current = ''; shown = 40; return draw();
    }
    if (t.closest('#cxSort button')) { orders[tab] = t.dataset.k; shown = 40; current = ''; return draw(); }
    if (t.closest('#cxTabs button')) { tab = t.dataset.k; filter = 'all'; query = ''; $('cxSearch').value = ''; shown = 40; current = ''; return draw(); }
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
      current = current === id ? '' : id;
      if (current) showDetail(id);
    }
  });
  $('cxSystem').oninput = e => { place = e.target.value; shown = 40; current = ''; draw(); };
  $('cxSearch').oninput = e => { query = e.target.value; shown = 40; draw(); };

  // перерисовываем только когда в базе что-то изменилось
  let seen = '';
  async function watch() {
    if (!box.hidden) {
      try {
        const v = await (await fetch('/codex/version')).json();
        const key = v.version + '|' + v.status + '|' + v.system;
        if (key !== seen) { seen = key; await load(); }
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
