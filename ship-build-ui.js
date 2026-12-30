// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// «Корабль»: сохранённые сборки, пробная замена модулей и склад.
const ShipBuilds = (() => {
  const num = (n, digits = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
  const note = text => '<div class="dim" style="font-size:12px;margin-top:8px">' + text + '</div>';
  const when = t => t ? new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  const wait = s => s >= 3600 ? num(s / 3600) + ' ч' : s >= 60 ? Math.round(s / 60) + ' мин' : s ? '1 мин' : '';
  const type = t => (SHIP_DATA[t] || { name: t }).name;
  const FIELD = 'background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px 8px;min-width:0';
  const copy = name => name ? ' <button class="copy" data-copy="' + esc(name) + '" title="Скопировать название системы">' + esc(name) + '</button>' : '';
  const eng = x => x.eng ? '<span class="tag bio">' + esc(x.eng) + '</span>' : '';
  const where = p => (p.here ? '<b class="bio">на этой станции</b>' : esc(p.station || 'станция неизвестна')) + (p.here ? '' : copy(p.system) + (p.far != null ? ' <span class="dim">' + num(p.far, 0) + ' св. лет</span>' : '')) + (p.transit ? '<span class="tag">в пути</span>' : '');
  const CSS = `
  .bld-form{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.bld-form input,.bld-form select{${FIELD}}.bld-form input[type=text],.bld-form input[type=search]{flex:1 1 190px}.bld-form select{flex:1 1 150px;max-width:100%}
  .bld-head{display:flex;gap:4px 10px;align-items:baseline;flex-wrap:wrap}.bld-head b{overflow-wrap:anywhere}
  .bld-row{border-top:1px solid var(--line);padding:6px 0;overflow-wrap:anywhere}.bld-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.bld-tools button{padding:3px 9px;font-size:13px}
  #ship .bld-row,#ship .bld-row div.dim,#ship .bld-table td:first-child div.dim,#ship .bld-head+div.dim{text-align:left}
  .bld-err{color:var(--bad);margin-top:6px}.bld-now{color:var(--bio)}
  .bld-table{width:100%;border-collapse:collapse;font-size:14px}.bld-table th{text-align:right;color:var(--dim);font-weight:400;font-size:12px;padding:4px 6px}.bld-table td{border-top:1px solid var(--line);padding:6px;text-align:right;white-space:nowrap}
  .bld-table th:first-child,.bld-table td:first-child{text-align:left;white-space:normal;overflow-wrap:anywhere;padding-left:0}.bld-table button{padding:2px 9px;font-size:13px}
  .bld-up{color:var(--bio)}.bld-down{color:var(--bad)}.bld-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:8px}
  .bld-sum div{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px 9px}.bld-sum span{display:block;color:var(--dim);font-size:12px}.bld-sum b{display:block;font-size:16px}.bld-sum small{font-size:12px}
  .bld-check{display:inline-flex;gap:6px;align-items:center;cursor:pointer}
  @media(max-width:560px){.bld-table thead{display:none}.bld-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--line);padding:6px 0}.bld-table td{border:0;padding:1px 0;text-align:left;white-space:normal}.bld-table td:first-child{grid-column:1/-1}.bld-table td[data-h]::before{content:attr(data-h) " ";color:var(--dim);font-size:12px}.bld-table td.bld-act{grid-column:1/-1;margin-top:4px}}`;
  // станции склада без повторов: «Vinci Gateway ×2»
  const places = list => { const n = new Map(); for (const s of list) { const k = (s.station || s.system) + (s.eng ? ' (' + s.eng + ')' : ''); n.set(k, (n.get(k) || 0) + 1); } const all = [...n]; return all.slice(0, 2).map(([k, c]) => esc(k) + (c > 1 ? ' ×' + c : '')).join(', ') + (all.length > 2 ? ', других станций: ' + (all.length - 2) : ''); };
  let styled = false;
  const style = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };
  const get = async url => (await fetch(url)).json();
  // щелчок по названию системы копирует его
  document.addEventListener('click', async e => {
    const b = e.target.closest('#ship [data-copy]');
    if (!b) return;
    const text = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Скопировано'; } catch { b.textContent = 'Не удалось скопировать'; }
    setTimeout(() => { b.textContent = text; }, 1200);
  });

  // ---------- сборки ----------
  function changes(d) {
    if (!d) return '';
    if (d.ready) return '<div class="bld-now">Корабль уже собран так.</div>';
    const line = r => '<div class="bld-row">' + esc(r.name) + eng(r);
    // одинаковые строки сводятся в одну с числом повторов
    const merge = rows => { const n = new Map(); for (const r of rows) n.set(r, (n.get(r) || 0) + 1); return [...n].map(([r, k]) => k > 1 ? r.replace(/^<div class="bld-row">/, '<div class="bld-row"><b>' + k + ' ×</b> ') : r).join(''); };
    const part = (title, list, draw) => list.length ? '<div style="margin-top:8px"><b>' + title + ' (' + list.length + ')</b>' + merge(list.map(draw)) + '</div>' : '';
    const weak = r => r.weak ? ' <span style="color:var(--accent)">нужна доработка' + (r.eng ? ': ' + esc(r.eng) : '') + '</span>' : '';
    const kept = d.rows.filter(r => r.how === 'store').sort((a, b) => b.place.here - a.place.here || a.place.system.localeCompare(b.place.system) || a.place.station.localeCompare(b.place.station));
    const buy = d.rows.filter(r => r.how === 'buy');
    return part('Снять', d.off, r => line(r) + '</div>') + part('Переставить на корабле', d.rows.filter(r => r.how === 'move'), r => line(r) + weak(r) + '</div>') +
      part('Взять со склада', kept, r => line(r) + '<div class="dim">' + where(r.place) + (r.place.time && !r.place.here ? ' · доставка ' + wait(r.place.time) + (r.place.cost ? ', ' + cr(r.place.cost) + ' кр' : '') : '') + weak(r) + '</div></div>') +
      part('Купить', buy, r => line(r) + '<div class="dim">' + (r.cost ? 'около ' + cr(r.cost) + ' кр' : 'цена неизвестна') + weak(r) + '</div></div>') +
      part('Переключить на правой панели', d.tune, t => '<div class="bld-row">' + esc(t.name) + ': ' + [t.on != null && (t.on ? 'включить' : 'выключить'), t.priority != null && 'приоритет ' + t.priority].filter(Boolean).join(', ') + '</div>');
  }
  const brief = b => num(b.jump) + ' св. лет · груз ' + num(b.cargo, 0) + ' т · бак ' + num(b.fuel, 0) + ' т' + (b.about ? ' · ' + esc(b.about) : '');
  const steps = d => d ? d.ready ? 'стоит сейчас' : 'отличий: ' + (d.rows.length + d.off.length + d.tune.length) : 'другой корабль';

  function builds() {
    style();
    const el = document.createElement('div');
    el.innerHTML = '<section class="card"><h2>Сохранить нынешнюю сборку</h2><form class="bld-form"><input type="text" maxlength="60" placeholder="Название, например «Экзобиология»" aria-label="Название сборки"><button>Сохранить</button></form><div class="bld-err" role="status"></div>' +
      note('Сборка — это список модулей с доработками, питанием и приоритетами. Она хранится в файле builds.json на вашем компьютере. Менять модули в игре нужно самому: программа только подсказывает.') + '</section><div data-list></div>';
    const form = el.querySelector('form'), input = form.querySelector('input'), err = el.querySelector('.bld-err'), list = el.querySelector('[data-list]'), open = new Set();
    let id = '', shown = '', sure = null, editing = null, asked = 0;
    const flag = k => 'data-key="' + esc(k) + '"' + (open.has(k) ? ' open' : '');
    function paint(d) {
      err.textContent = d.error && !d.saved ? d.error : '';
      if (d.error && !d.saved) return;
      form.hidden = !d.ship;
      const saved = b => '<section class="card"><div class="bld-head"><b style="font-size:16px">' + esc(b.name) + '</b><span class="' + (b.diff && b.diff.ready ? 'bld-now' : 'dim') + '">' + steps(b.diff) + '</span></div><div class="dim">' + esc(type(b.ship.type)) + (b.ship.name ? ' «' + esc(b.ship.name) + '»' : '') + ' · ' + brief(b) + '</div>' +
        (b.diff && !b.diff.ready ? '<details ' + flag('s' + b.id) + ' style="margin-top:6px"><summary>Что поменять</summary><div class="species">' + changes(b.diff) + '</div></details>' : '') +
        (editing === b.id ? '<form class="bld-form" data-rename="' + b.id + '"><input type="text" maxlength="60" value="' + esc(b.name) + '" aria-label="Новое название"><button>Готово</button></form>' : '') +
        '<div class="bld-tools"><button data-edit="' + b.id + '">Переименовать</button><button data-slef="' + b.id + '">Скопировать для EDSY</button><button data-drop="' + b.id + '">' + (sure === b.id ? 'Точно удалить' : 'Удалить') + '</button></div></section>';
      const own = d.ship ? d.saved.filter(b => b.ship.type === d.ship.type) : [], other = d.saved.filter(b => !own.includes(b));
      const html = (d.error ? '<section class="card warn">' + esc(d.error) + '</section>' : '') + '<h2 style="margin:16px 0 0">Сохранённые сборки (' + d.saved.length + ')</h2>' +
        (own.length ? own.map(saved).join('') : '<section class="card dim">Для этого корабля сборок пока нет. Введите название выше и нажмите «Сохранить».</section>') +
        (other.length ? '<details ' + flag('other') + ' style="margin-top:10px"><summary>Для других кораблей (' + other.length + ')</summary>' + other.map(saved).join('') + '</details>' : '') +
        (d.seen.length > 1 ? '<section class="card"><h2>Встречались в журнале</h2>' + d.seen.filter(b => !(b.diff && b.diff.ready)).map(b => '<div class="bld-row"><div class="bld-head"><b>' + when(b.time) + '</b><span class="dim">' + steps(b.diff) + '</span>' + (b.saved ? '<span class="tag bio">' + esc(b.saved) + '</span>' : '') + '</div><div class="dim">' + brief(b) + '</div>' +
          '<details ' + flag('j' + b.id) + '><summary>Что поменять, чтобы вернуть</summary><div class="species">' + changes(b.diff) + '</div></details>' +
          (b.saved ? '' : '<div class="bld-tools"><button data-keep="' + esc(b.id) + '">Сохранить под названием из поля вверху</button></div>') + '</div>').join('') + note('Последние разные сборки этого корабля из записей игры.') + '</section>' : '') +
        note(d.storeTime ? 'Склад по записи от ' + when(d.storeTime) + ' с поправками на то, что вы брали и сдавали потом. Полный список игра пишет, когда вы открываете оснащение на станции.' : 'Склад неизвестен: откройте оснащение на любой станции.');
      if (html === shown || list.contains(document.activeElement) && document.activeElement.tagName === 'INPUT' && editing) return;
      shown = html; list.innerHTML = html;
    }
    async function update(next = id) {
      id = next; const mine = ++asked;
      try { const d = await get('/builds' + (id ? '?id=' + id : '')); if (mine === asked) paint(d); } catch {}
    }
    async function send(body) {
      asked++;
      const d = await (await fetch('/builds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, ship: id }) })).json();
      paint(d);
      return !d.error;
    }
    form.addEventListener('submit', async e => { e.preventDefault(); if (await send({ op: 'save', name: input.value })) input.value = ''; });
    list.addEventListener('submit', async e => { e.preventDefault(); const f = e.target, name = f.querySelector('input').value; editing = null; shown = ''; if (document.activeElement) document.activeElement.blur(); await send({ op: 'rename', id: f.dataset.rename, name }); });
    list.addEventListener('toggle', e => { const k = e.target.dataset.key; if (k) e.target.open ? open.add(k) : open.delete(k); }, true);
    list.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const s = b.dataset;
      if (s.edit) { editing = editing === s.edit ? null : s.edit; await update(); const i = list.querySelector('[data-rename] input'); if (i) { i.focus(); i.select(); } }
      else if (s.drop) { if (sure === s.drop) { sure = null; await send({ op: 'drop', id: s.drop }); } else { sure = s.drop; update(); setTimeout(() => { if (sure === s.drop) { sure = null; update(); } }, 4000); } }
      else if (s.keep) { if (!input.value.trim()) { err.textContent = 'Сначала введите название сборки.'; input.focus(); input.scrollIntoView({ block: 'center' }); } else if (await send({ op: 'save', id: s.keep, name: input.value })) input.value = ''; else input.scrollIntoView({ block: 'center' }); }
      else if (s.slef) {
        const text = b.textContent;
        try { const d = await get('/builds/slef?id=' + s.slef); if (d.error) throw 0; await navigator.clipboard.writeText(JSON.stringify(d)); b.textContent = 'Скопировано'; } catch { b.textContent = 'Не удалось скопировать'; }
        setTimeout(() => { b.textContent = text; }, 1500);
      }
    });
    return { el, update };
  }

  // ---------- замена ----------
  function swap() {
    style();
    const el = document.createElement('div');
    el.innerHTML = '<section class="card"><h2>Что будет, если заменить</h2><div class="dim">Выберите гнездо и примерьте модуль. Это расчёт: на корабле ничего не меняется.</div><div class="bld-form"><select data-slot aria-label="Гнездо или отсек"></select></div><div data-sum></div></section><section class="card" data-options hidden><div class="bld-form"><select data-group aria-label="Вид модуля"></select>' +
      '<select data-sort aria-label="Порядок"><option value="size">Сначала крупные</option><option value="full">Сначала дальность</option><option value="power">Сначала экономные</option><option value="cost">Сначала дешёвые</option></select><label class="bld-check"><input type="checkbox" data-own> Только со склада</label></div><div data-table></div></section>';
    const q = s => el.querySelector(s), slot = q('[data-slot]'), group = q('[data-group]'), sort = q('[data-sort]'), own = q('[data-own]'), sum = q('[data-sum]'), table = q('[data-table]'), box = q('[data-options]');
    let id = null, set = {}, d = null, shown = {}, asked = 0, busy = false;
    const put = (node, key, html) => { if (shown[key] !== html) { shown[key] = html; node.innerHTML = html; } };
    const delta = (a, b, unit, good, digits = 1) => { const n = b - a; return Math.abs(n) < 0.005 ? '<small class="dim">без изменений</small>' : '<small class="' + (good === 0 ? 'dim' : n * good > 0 ? 'bld-up' : 'bld-down') + '">' + (n > 0 ? '+' : '−') + num(Math.abs(n), digits) + ' ' + unit + '</small>'; };
    function paint() {
      if (!d.ship) { put(sum, 'sum', '<div class="dim" style="margin-top:8px">Нужен свой корабль с оснащением: выберите его вверху вкладки.</div>'); box.hidden = true; slot.hidden = true; return; }
      slot.hidden = false;
      const kinds = [...new Set(d.slots.map(s => s.kind))], value = slot.value;
      put(slot, 'slots', kinds.map(k => '<optgroup label="' + k + '">' + d.slots.filter(s => s.kind === k).map(s => '<option value="' + s.slot + '">' + esc(s.title + ': ' + (s.next || s.name)) + '</option>').join('') + '</optgroup>').join(''));
      slot.value = d.slot || value;
      const a = d.base, b = d.result, used = d.slots.filter(s => s.next != null);
      const cell = (name, now, diff) => '<div><span>' + name + '</span><b>' + now + '</b>' + diff + '</div>';
      put(sum, 'sum', '<div class="bld-sum">' + cell('Прыжок, полный бак', num(b.full) + ' св. лет', delta(a.full, b.full, 'св. лет', 1)) + cell('С полным трюмом', num(b.laden) + ' св. лет', delta(a.laden, b.laden, 'св. лет', 1)) + cell('Масса без груза', num(b.mass) + ' т', delta(a.mass, b.mass, 'т', -1)) +
        cell('Энергия', num(b.armed) + (b.cap ? ' из ' + num(b.cap) : '') + ' МВт', delta(a.armed, b.armed, 'МВт', -1, 2)) + cell('Груз', num(b.cargo, 0) + ' т', delta(a.cargo, b.cargo, 'т', 1, 0)) + cell('Топливо', num(b.fuel, 0) + ' т', delta(a.fuel, b.fuel, 'т', 0, 0)) + '</div>' +
        (b.cap && b.armed > b.cap ? '<div class="bld-err">Мощности реактора не хватит, когда орудия выпущены.</div>' : '') + (b.heavy ? '<div class="bld-err">Корабль с топливом и грузом тяжелее, чем поднимут такие двигатели.</div>' : '') + (b.unknown ? '<div class="bld-err">Масса одного из модулей неизвестна, расчёт неполный.</div>' : '') +
        (used.length ? '<div style="margin-top:10px"><b>Примерка (' + used.length + ')</b> <button data-reset style="padding:2px 9px;font-size:13px">Сбросить всё</button>' + used.map(s => '<div class="bld-row">' + esc(s.title) + ': <span class="dim">' + esc(s.name) + '</span> → <b>' + esc(s.next) + '</b> <button data-undo="' + s.slot + '" style="padding:1px 8px;font-size:13px">Вернуть</button></div>').join('') + (b.cost ? '<div class="dim">Новые модули стоят около ' + cr(b.cost) + ' кр без скидок.</div>' : '') + '</div>' : '') +
        (b.blind ? note('Нет данных о расходе энергии модулей: ' + b.blind + '. В расчёт они не вошли.') : ''));
      box.hidden = !d.slot;
      if (!d.slot) return;
      const now = d.slots.find(s => s.slot === d.slot), groups = [...new Set(d.options.map(o => o.group))];
      put(group, 'group', '<option value="">Все виды модулей</option>' + groups.map(g => '<option>' + esc(g) + '</option>').join(''));
      if (group.dataset.slot !== d.slot) { group.dataset.slot = d.slot; const same = d.options.find(o => o.item && o.item === now.item); group.value = same ? same.group : ''; }
      const order = { size: () => 0, full: (x, y) => y.full - x.full, power: (x, y) => x.power - y.power, cost: (x, y) => x.cost - y.cost }[sort.value];
      const list = d.options.filter(o => (!group.value || o.group === group.value) && (!own.checked || o.stored)).slice().sort(order), part = list.slice(0, 80);
      put(table, 'table', !list.length ? '<div class="dim" style="margin-top:8px">Таких модулей ' + (own.checked ? 'на складе нет.' : 'нет.') + '</div>' : '<table class="bld-table"><thead><tr><th>Модуль</th><th>Прыжок</th><th>Масса</th><th>Энергия</th><th>Цена</th><th></th></tr></thead><tbody>' + part.map(o => {
        const chosen = set[d.slot] === o.item, installed = set[d.slot] == null && o.item === now.item;
        return '<tr><td>' + esc(o.name) + (installed ? '<span class="tag bio">стоит сейчас</span>' : '') + (o.over ? '<span class="tag" style="color:var(--bad)">не хватит энергии</span>' : '') + (o.heavy ? '<span class="tag" style="color:var(--bad)">слишком тяжёлый корабль</span>' : '') +
          (o.stored ? '<div class="dim" style="font-size:12px">На складе: ' + places(o.stored) + '</div>' : '') + '</td><td data-h="прыжок">' + num(o.full) + '<br>' + delta(d.result.full, o.full, 'св. лет', 1) + '</td><td data-h="масса">' + num(o.mass) + ' т<br>' + delta(d.result.mass, o.mass, 'т', -1) + '</td><td data-h="энергия">' + num(o.power, 2) + '<br>' + delta(d.result.armed, o.power, 'МВт', -1, 2) +
          '</td><td data-h="цена">' + (o.cost ? cr(o.cost) : '—') + '</td><td class="bld-act">' + (installed ? '' : '<button data-try="' + esc(o.item) + '"' + (chosen ? ' class="on"' : '') + '>' + (chosen ? 'Примерено' : 'Примерить') + '</button>') + '</td></tr>';
      }).join('') + '</tbody></table>' + (list.length > part.length ? note('Показано 80 из ' + list.length + '. Выберите вид модуля, чтобы сузить список.') : '') +
        note('Разница посчитана относительно примерки вверху. Новые модули считаются без инженерных доработок, кроме отмеченных. Цены из таблицы сообщества, без скидок. Некоторые модули продают только посредники или за особые условия.'));
    }
    async function load() {
      const mine = ++asked;
      const p = new URLSearchParams({ set: JSON.stringify(set) });
      if (id) p.set('id', id);
      if (slot.value) p.set('slot', slot.value);
      try { const x = await get('/swap?' + p); if (mine !== asked) return; d = x; if (d.set) set = d.set; paint(); } catch {}
    }
    async function update(next = id) {
      if (id !== next) { id = next; set = {}; slot.innerHTML = ''; shown = {}; }
      if (busy || el.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;     // открытый список не перерисовывается
      busy = true; try { await load(); if (d && d.ship && !d.slot) await load(); } finally { busy = false; }
    }
    slot.addEventListener('change', () => load());
    for (const x of [group, sort, own]) x.addEventListener('change', () => d && paint());
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.try != null) { if (set[d.slot] === b.dataset.try) delete set[d.slot]; else set = { ...set, [d.slot]: b.dataset.try }; load(); }
      else if (b.dataset.undo) { delete set[b.dataset.undo]; load(); }
      else if ('reset' in b.dataset) { set = {}; load(); }
    });
    return { el, update };
  }

  // ---------- склад ----------
  function storage() {
    style();
    const el = document.createElement('div');
    el.innerHTML = '<section class="card"><h2>Склад модулей</h2><div class="bld-form"><input type="search" placeholder="Модуль, доработка, станция или система" aria-label="Поиск по складу"><select data-system aria-label="Система"></select><select data-kind aria-label="Вид модуля"></select></div>' +
      '<div class="bld-form"><label class="bld-check"><input type="checkbox" data-eng> Только доработанные</label><label class="bld-check"><input type="checkbox" data-fit> Пригодятся этому кораблю</label></div><div data-mods></div></section><section class="card"><h2>Ангар кораблей</h2><div data-ships></div></section>';
    const q = s => el.querySelector(s), text = q('input[type=search]'), system = q('[data-system]'), kind = q('[data-kind]'), eng_ = q('[data-eng]'), fit = q('[data-fit]'), mods = q('[data-mods]'), ships = q('[data-ships]'), open = new Set(), shown = {};
    let d = null, id = '', all = false, asked = 0;
    const put = (node, key, html) => { if (shown[key] === html) return; const v = node.value; shown[key] = html; node.innerHTML = html; if (node.tagName === 'SELECT') { node.value = v; if (node.selectedIndex < 0) node.value = ''; } };
    const count = list => { const m = new Map(); for (const x of list) m.set(x, (m.get(x) || 0) + 1); return [...m]; };
    function paint() {
      if (!d) return;
      put(system, 'system', '<option value="">Все системы</option>' + count(d.modules.map(m => m.system)).sort((a, b) => b[1] - a[1]).map(([n, c]) => '<option value="' + esc(n) + '">' + esc(n || 'в пути') + ' (' + c + ')</option>').join(''));
      put(kind, 'kind', '<option value="">Все виды</option>' + count(d.modules.map(m => m.kind)).sort((a, b) => a[0].localeCompare(b[0], 'ru')).map(([n, c]) => '<option value="' + esc(n) + '">' + esc(n) + ' (' + c + ')</option>').join(''));
      const words = text.value.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
      const list = d.modules.filter(m => { const t = [m.name, m.eng, m.station, m.system].join(' ').toLowerCase().replace(/ё/g, 'е'); return words.every(w => t.includes(w)) && (!system.value || m.system === system.value) && (!kind.value || m.kind === kind.value) && (!eng_.checked || m.level) && (!fit.checked || m.fit); });
      const same = new Map();
      for (const m of list) { const k = [m.name, m.eng, m.system, m.station, m.transit].join('|'); if (same.has(k)) same.get(k).n++; else same.set(k, { ...m, n: 1 }); }
      const rows = [...same.values()].sort((a, b) => b.here - a.here || a.kind.localeCompare(b.kind, 'ru') || (b.size || 0) - (a.size || 0) || b.level - a.level), part = all ? rows : rows.slice(0, 40);
      put(mods, 'mods', !d.time ? '<div class="dim" style="margin-top:8px">Склад пока неизвестен: откройте оснащение на любой станции.</div>' : '<div class="dim" style="margin-top:8px">Найдено: ' + list.length + ' из ' + d.modules.length + '</div>' + part.map(m => '<div class="bld-row"><b>' + esc(m.name) + '</b>' + (m.n > 1 ? ' ×' + m.n : '') + eng(m) + (m.fit ? '<span class="tag" style="color:var(--accent)">пригодится</span>' : '') + '<div class="dim">' + where(m) +
        (m.time && !m.here ? ' · доставка ' + wait(m.time) + (m.cost ? ', ' + cr(m.cost) + ' кр' : '') : '') + '</div></div>').join('') + (rows.length > part.length ? '<button data-all style="margin-top:8px">Показать все: ' + rows.length + '</button>' : '') +
        note('По записи от ' + when(d.time) + ' с поправками на то, что вы брали и сдавали потом. Цена и время доставки — до станции, где список был открыт. «Пригодится» — модуль того же вида и размера, что стоит на корабле, но с доработкой выше уровнем.'));
      put(ships, 'ships', !d.shipsTime ? '<div class="dim">Список кораблей игра запишет, когда вы откроете верфь.</div>' : d.ships.slice().sort((a, b) => b.here - a.here || (a.far ?? 1e9) - (b.far ?? 1e9)).map(s => '<div class="bld-row"><b>' + esc(type(s.type)) + '</b>' + (s.name ? ' «' + esc(s.name) + '»' : '') + '<div class="dim">' + where(s) + (s.time && !s.here ? ' · доставка ' + wait(s.time) + (s.cost ? ', ' + cr(s.cost) + ' кр' : '') : '') + (s.value ? ' · стоит ' + cr(s.value) + ' кр' : '') + '</div></div>').join('') +
        note('В ангаре кораблей: ' + d.ships.length + '. По записи верфи от ' + when(d.shipsTime) + '.'));
    }
    async function update(next = id) { id = next; const mine = ++asked; try { const x = await get('/storage' + (id ? '?id=' + id : '')); if (mine === asked) { d = x; if (!el.contains(document.activeElement) || document.activeElement.tagName !== 'SELECT') paint(); } } catch {} }
    text.addEventListener('input', () => { all = false; paint(); });
    for (const x of [system, kind, eng_, fit]) x.addEventListener('change', () => { all = false; paint(); });
    el.addEventListener('click', e => { if ('all' in e.target.dataset) { all = true; paint(); } });
    return { el, update };
  }

  return { builds, swap, storage };
})();
