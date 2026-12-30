// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Карточки под обзорной картой: «Куда вернуться», «Непроданные данные», «Экспедиция», «Регионы» и история системы.
(() => {
  const host = document.getElementById('mxcards'), map = window.galaxyMap;
  if (!host || !map) return;
  const el = id => document.getElementById(id);
  const num = (n, d = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });
  const cr = v => v >= 1e9 ? num(v / 1e9, 2) + ' млрд кр' : v >= 1e6 ? num(v / 1e6, 1) + ' млн кр' : num(Math.round(v / 1000)) + ' тыс кр';
  const ly = d => d == null ? '' : d < 0.1 ? 'вы здесь' : num(d, d < 100 ? 1 : 0) + ' св. лет';
  const date = t => new Date(t).toLocaleDateString('ru-RU');
  const get = async url => (await fetch(url)).json();
  const post = async data => (await fetch('/mapx/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json();

  host.innerHTML = `<style>
    .mx summary{font-weight:600;min-height:28px}
    .mx summary span{font-weight:400;color:var(--dim);font-size:13px}
    .mx .row2{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;border-top:1px solid var(--line);padding:7px 0}
    .mx .row2>div:first-child{flex:1 1 220px;min-width:0;overflow-wrap:anywhere;text-align:left}
    .mx .row2 .acts{display:flex;flex-wrap:wrap;gap:6px}
    .mx .row2 small{display:block;color:var(--dim);font-size:12px}
    .mx button{min-height:32px}
    .mx .acts2{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center}
    .mx h3{margin:12px 0 2px;font-size:14px}
    .mx select{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font:inherit}
    .mx .shots{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
    .mx .shots img{width:110px;height:66px;object-fit:cover;border-radius:6px;border:1px solid var(--line)}
    .mx .pre{white-space:pre-wrap;font-size:13px;margin:4px 0 8px}
  </style>` + [['todo', 'Куда вернуться'], ['unsold', 'Непроданные данные'], ['plan', 'Экспедиция'], ['regions', 'Регионы галактики']]
    .map(([id, title]) => '<details class="card mx" id="mx-' + id + '"><summary>' + title + ' <span></span></summary><div></div></details>').join('');

  const head = (id, text) => { el('mx-' + id).querySelector('summary span').textContent = text ? '· ' + text : ''; };
  const body = id => el('mx-' + id).querySelector(':scope > div');
  const open = id => el('mx-' + id).open;
  const dim = text => '<div class="dim">' + text + '</div>';
  const see = name => '<button data-mx="see" data-name="' + esc(name) + '">На карте</button>';
  const copy = name => '<button data-copy="' + esc(name) + '">Копировать</button>';
  const add = (name, pos) => '<button data-mx="add" data-name="' + esc(name) + '" data-pos="' + pos.join(',') + '">В экспедицию</button>';
  const row = (title, about, acts) => '<div class="row2"><div><b>' + title + '</b>' + about + '</div><div class="acts">' + acts + '</div></div>';

  /* ---------- куда вернуться ---------- */
  const LIT = 50;
  let todo = [], sort = 'near', shown = 20;
  function drawTodo() {
    const list = todo.slice().sort(sort === 'near' ? (a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9) : (a, b) => b.value - a.value);
    head('todo', todo.length ? 'систем: ' + num(todo.length) : 'всё собрано');
    body('todo').innerHTML = '<div class="acts2"><label style="margin:0">Сначала <select data-mx="sort" aria-label="Порядок списка"><option value="near">ближайшие</option><option value="value">самые выгодные</option></select></label>' +
      '<label style="margin:0"><input type="checkbox" data-mx="light"' + (map.layer('todo') ? ' checked' : '') + '> подсветить на карте первые ' + LIT + '</label></div>' +
      (list.length ? list.slice(0, shown).map(s => row(esc(s.name), ' <span class="dim">' + ly(s.distance) + ' · не меньше ' + cr(s.value) + '</span>' +
        s.plants.map(p => '<small>Тело ' + esc(p.body) + ': растений не собрано ' + p.left + (p.genera.length ? ' (' + esc(p.genera.join(', ')) + ')' : '') + '</small>').join('') +
        s.maps.map(p => '<small>Тело ' + esc(p.body) + ': не отсканировано с поверхности, ещё ' + cr(p.value) + '</small>').join(''),
        see(s.name) + copy(s.name) + add(s.name, s.pos))).join('') + (list.length > shown ? '<div class="acts2"><button data-mx="more">Показать ещё</button></div>' : '')
        : dim('Недоделанного не осталось.')) + dim('Выгода оценочная: для растений взята самая дешёвая из возможных разновидностей, без надбавки первопроходца.');
    body('todo').querySelector('select').value = sort;
    map.set('todo', list.slice(0, LIT));      // кольца только у первых, иначе они сливаются в сплошную полосу
  }

  /* ---------- непроданные данные ---------- */
  function drawUnsold(u) {
    head('unsold', u.carto.value + u.bio.value ? '≈ ' + cr(u.carto.value + u.bio.value) : 'всё сдано');
    const places = (list, what) => list.length ? '<div class="dim" style="margin-top:6px">Где сдать (станции, где вы уже были):</div>' + list.map(p =>
      row(esc(p.name), ' <span class="dim">' + esc(p.system) + ' · ' + ly(p.distance) + (p.ls ? ' · ' + num(p.ls) + ' св. сек от входа' : '') + '</span>', see(p.system) + copy(p.system))).join('')
      : dim('В ваших журналах нет станций, где принимают ' + what + '.');
    body('unsold').innerHTML = '<h3>Картография: ≈ ' + cr(u.carto.value) + '</h3>' + (u.carto.count ? dim('Систем с несданными данными: ' + num(u.carto.count)) +
      u.carto.systems.slice(0, 8).map(s => row(esc(s.name), ' <span class="dim">тел: ' + s.bodies + ' · ≈ ' + cr(s.value) + '</span>', see(s.name))).join('') + places(u.carto.places, 'картографию')
      : dim('Несданных сканов нет.')) +
      '<h3>Биология: ≈ ' + cr(u.bio.value) + '</h3>' + (u.bio.items.length ? u.bio.items.map(s => row(esc(s.name), ' <span class="dim">' + esc(s.system) + ' · ' + cr(s.value) + '</span>', '')).join('') + places(u.bio.places, 'биологию')
      : dim('Несданных образцов нет.')) + '<div class="dim" style="margin-top:8px">Оценка по вашим журналам; точную сумму назовёт станция.</div>';
  }

  /* ---------- экспедиция ---------- */
  function drawPlan(p) {
    map.set('plan', p);
    head('plan', p.route.length ? 'целей: ' + p.route.length + ' · ' + num(p.total) + ' св. лет' : '');
    body('plan').innerHTML = (p.route.length ? '<div class="acts2"><button data-copy="' + esc(p.route[0].name) + '">Копировать следующую: ' + esc(p.route[0].name) + '</button></div>' +
      dim('Всего ' + num(p.total) + ' св. лет' + (p.range ? ', прыжков не меньше ' + num(p.jumps) + ' при дальности ' + num(p.range, 1) + ' св. лет' : '') + '. Порядок подобран от вашего корабля.') +
      p.route.map((t, i) => row((i + 1) + '. ' + esc(t.name), ' <span class="dim">' + num(t.distance) + ' св. лет' + (t.jumps ? ' · прыжков ' + t.jumps + '+' : '') + '</span>',
        see(t.name) + copy(t.name) + '<button data-mx="drop" data-name="' + esc(t.name) + '" aria-label="Убрать из экспедиции: ' + esc(t.name) + '">Убрать</button>')).join('')
      : dim('Добавьте цели кнопкой «В экспедицию»: в списке «Куда вернуться» или в карточке системы на карте.')) +
      (p.done.length ? '<h3>Посещены: ' + p.done.length + '</h3>' + dim(esc(p.done.join(', '))) : '') +
      (p.route.length || p.done.length ? '<div class="acts2">' + (p.done.length ? '<button data-mx="cleardone">Убрать посещённые</button>' : '') + '<button data-mx="clearall">Очистить всё</button></div>' : '');
  }

  /* ---------- регионы ---------- */
  let regions = null, picked = 0, gaps = [];
  function drawRegions() {
    if (!regions || !regions.ready) { body('regions').innerHTML = dim('Карта регионов ещё загружается.'); return; }
    const list = regions.list.slice().sort((a, b) => b.systems - a.systems || a.name.localeCompare(b.name));
    const been = list.filter(r => r.systems).length, r = list.find(x => x.no === picked);
    head('regions', 'были в ' + been + ' из ' + list.length);
    body('regions').innerHTML = '<div class="acts2"><label style="margin:0"><input type="checkbox" data-mx="borders"' + (map.layer('regions') ? ' checked' : '') + '> границы на карте</label>' +
      '<select data-mx="region" aria-label="Регион" style="max-width:100%">' + list.map(x => '<option value="' + x.no + '">' + esc(x.name) + (x.systems ? ' · были' : '') + (x.no === regions.here ? ' · вы здесь' : '') + '</option>').join('') + '</select></div>' +
      (r ? dim('Посещено систем: ' + num(r.systems) + '. Записей Кодекса у вас: ' + r.found + ', не хватает: ' + r.missing + ' (из тех, что здесь встречали игроки).') +
        gaps.slice(0, 60).map(g => row(esc(g.name), ' <span class="dim">' + esc(g.family) + (g.value ? ' · ' + 'образец ≈ ' + cr(g.value) : '') + '</span>', '')).join('') +
        (gaps.length > 60 ? dim('Показаны первые 60.') : '') : '');
    if (r) body('regions').querySelector('select').value = picked;
  }
  async function pickRegion(no) { picked = no; gaps = await get('/mapx/region?no=' + no); drawRegions(); }

  const loaders = {
    todo: async () => { todo = await get('/mapx/todo'); drawTodo(); },
    unsold: async () => drawUnsold(await get('/mapx/unsold')),
    plan: async () => drawPlan(await get('/mapx/plan')),
    regions: async () => { regions = await get('/mapx/regions'); map.set('regions', regions); if (!picked && regions.ready) await pickRegion(regions.here || 1); else drawRegions(); }
  };
  const load = id => loaders[id]().catch(err => { console.error(err); body(id).innerHTML = dim('Не получилось загрузить. Проверьте, что программа запущена.'); });
  // свежие данные: то, что открыто или нарисовано на карте
  function refresh() {
    for (const id of Object.keys(loaders)) if (open(id) || id === 'plan' || (map.layer(id) && (id === 'todo' || id === 'regions'))) load(id);
  }
  for (const id of Object.keys(loaders)) el('mx-' + id).addEventListener('toggle', () => { if (open(id)) load(id); });

  host.addEventListener('click', async e => {
    const b = e.target.closest('button[data-mx]');
    if (!b) return;
    const d = b.dataset;
    if (d.mx === 'see') window.showSystem(d.name);
    else if (d.mx === 'add') { drawPlan(await post({ add: { name: d.name, pos: d.pos.split(',').map(Number) } })); b.textContent = 'Добавлено'; }
    else if (d.mx === 'more') { shown += 20; drawTodo(); }
    else if (d.mx === 'drop') drawPlan(await post({ remove: d.name }));
    else if (d.mx === 'cleardone') drawPlan(await post({ clear: 'done' }));
    else if (d.mx === 'clearall') {
      if (b.dataset.sure) drawPlan(await post({ clear: 'all' }));
      else { b.dataset.sure = '1'; b.textContent = 'Нажмите ещё раз, чтобы очистить'; }
    }
  });
  host.addEventListener('change', e => {
    const d = e.target.dataset.mx;
    if (d === 'sort') { sort = e.target.value; drawTodo(); }
    else if (d === 'light') map.toggle('todo', e.target.checked);
    else if (d === 'borders') map.toggle('regions', e.target.checked);
    else if (d === 'region') pickRegion(Number(e.target.value));
  });

  /* ---------- история и экспедиция в карточке системы ---------- */
  map.card = (box, system) => {
    box.insertAdjacentHTML('beforeend', '<div class="mx"><div class="acts2">' + add(system.name, system.pos) + '</div><details><summary>История в этой системе</summary><div class="hist"></div></details></div>');
    const block = box.lastElementChild, details = block.querySelector('details');
    block.addEventListener('click', async e => {
      const b = e.target.closest('button[data-mx=add]');
      if (b) { drawPlan(await post({ add: { name: system.name, pos: system.pos } })); b.textContent = 'Добавлено'; }
    });
    details.addEventListener('toggle', async () => {
      const out = block.querySelector('.hist');
      if (!details.open || out.childElementCount) return;
      let h;
      try { h = await get('/mapx/history?id=' + encodeURIComponent(system.id)); } catch { out.innerHTML = dim('Не получилось загрузить.'); return; }
      out.innerHTML = '<h3>Посещения: ' + num(h.total || 0) + '</h3>' + dim(h.visits.map(t => new Date(t).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })).join(' · ') || 'нет данных') +
        (h.finds.length ? '<h3>Собранные растения</h3>' + dim(h.finds.map(f => esc(f.name) + (f.body ? ' (тело ' + esc(f.body) + ')' : '')).join(', ')) : '') +
        (h.codex.length ? '<h3>Записи Кодекса</h3>' + dim(h.codex.map(esc).join(', ')) : '') +
        (h.photos.length ? '<h3>Снимки</h3><div class="shots">' + h.photos.map(p => { const src = '/atlas/photo?id=' + encodeURIComponent(p.id); return '<a href="' + src + '" target="_blank" rel="noopener"><img loading="lazy" src="' + src + '" alt="Снимок ' + date(p.at) + '" onerror="this.parentNode.remove()"></a>'; }).join('') + '</div>' : '') +
        (h.diary.length ? '<h3>Из дневника</h3>' + h.diary.map(x => '<details><summary>' + esc(x.title || 'Запись') + ' · ' + new Date(x.date).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) + '</summary><div class="pre">' + esc(x.text) + '</div></details>').join('') : '');
    });
  };

  map.changed = refresh;
  // для вкладки «Разведка»: добавить цель и открыть раздел под картой
  window.expedition = { add: async (name, pos) => { const p = await post({ add: { name, pos } }); drawPlan(p); return p; },
    open: id => { el('mx-' + id).open = true; el('mx-' + id).scrollIntoView({ block: 'center' }); } };
  refresh();
})();
