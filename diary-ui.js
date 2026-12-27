// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Дневник»: черновик экспедиции и одобренные командиром записи, которые можно править.
(() => {
  const tabs = document.getElementById('tabs');
  const button = document.createElement('button');
  button.dataset.tab = 'diary'; button.textContent = 'Дневник';
  tabs.insertBefore(button, tabs.querySelector('[data-tab=settings]'));

  const field = 'width:100%;box-sizing:border-box;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px;font:inherit;margin-top:6px';
  const box = document.createElement('div');
  box.id = 'diary'; box.hidden = true;
  box.innerHTML = '<section class="card"><h2>Новая запись</h2>' +
    '<select data-period aria-label="За какое время" style="' + field + '"><option value="day">За сегодня</option><option value="week">За семь дней</option><option value="since">После последней записи</option><option value="all">За всё время</option></select>' +
    '<input data-title maxlength="120" aria-label="Название записи" style="' + field + '">' +
    '<textarea data-text rows="18" maxlength="30000" aria-label="Текст записи" style="' + field + ';resize:vertical"></textarea>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-save>Записать в дневник</button><button data-copy>Копировать</button><button data-again>Новый комментарий штурмана</button><button data-reset>Составить заново</button></div>' +
    '<div data-note role="status" class="dim" style="font-size:13px;margin-top:6px"></div>' +
    '<div class="dim" style="font-size:12px;margin-top:6px">Черновик можно править. Пока вы не нажмёте «Записать в дневник», ничего не сохраняется. С подключённым ключом GigaChat черновик отправляется туда для комментария штурмана; это можно выключить в настройках. Время в записи — игровое (UTC).</div></section>' +
    '<section class="card" data-tools hidden><input type="search" data-search placeholder="Поиск по записям" aria-label="Поиск по записям" style="' + field + ';margin-top:0">' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px">' +
    ['С', 'по'].map((label, i) => '<label style="display:flex;align-items:center;gap:6px;flex:1 1 180px">' + label + '<input type="date" data-' + (i ? 'until' : 'since') + ' aria-label="' + (i ? 'Записи по дату' : 'Записи с даты') + '" style="' + field + ';margin-top:0;color-scheme:dark"></label>').join('') +
    '<button data-clear hidden>Сбросить даты</button></div>' +
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px"><button data-export>Сохранить в файл</button><span data-found role="status" class="dim" style="font-size:13px"></span></div></section>' +
    '<div data-entries></div>';
  document.querySelector('main').insertBefore(box, document.querySelector('main > p:last-of-type'));

  const q = name => box.querySelector('[data-' + name + ']');
  const period = q('period'), title = q('title'), text = q('text'), note = q('note'), list = q('entries'), again = q('again'), search = q('search'), tools = q('tools'), exporter = q('export');
  const since = q('since'), until = q('until'), clear = q('clear');
  let draft = {}, entries = [], dirty = false, editing = '', turn = 0;
  const open = new Set();

  // буфер обмена: запасной способ нужен, если браузер не дал доступ
  async function copy(value) {
    try { await navigator.clipboard.writeText(value); return true; } catch {}
    const t = document.createElement('textarea');
    t.value = value; document.body.append(t); t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
  const copied = async (button, value) => {
    const label = button.textContent;
    button.textContent = await copy(value) ? 'Скопировано' : 'Не получилось';
    setTimeout(() => { button.textContent = label; }, 1600);
  };

  // комментарий и новости приходят позже и дописываются, не затирая правки командира
  const COMMENT = /\n*КОММЕНТАРИЙ ШТУРМАНА\n[\s\S]*$/;
  async function extras(force) {
    const mine = ++turn;
    again.disabled = true;
    const before = note.textContent;       // «Записано» и другие сообщения не затираются
    if (!before || force) note.textContent = 'Штурман дописывает запись...';
    const r = await post('/diary/extra', { period: period.value, again: force });
    if (mine !== turn) return;
    again.disabled = false;
    let value = text.value.trimEnd();
    const tail = (value.match(COMMENT) || [''])[0].trim();
    value = value.replace(COMMENT, '');
    if (r.news && !value.includes('НОВОСТИ GALNET')) value += '\n\n' + r.news;
    const block = r.comment || tail;
    if (block) value += '\n\n' + block;
    text.value = value.slice(0, 30000);
    note.textContent = r.error || (force || !before ? r.note || '' : before);
  }

  const post = async (url, body) => {
    try { return await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); }
    catch { return { error: 'Нет связи с программой.' }; }
  };

  // дата по календарю игры: время UTC, год на 1286 больше нашего
  const gameDate = v => { const d = new Date(v); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года'; };

  // поиск по всем словам запроса в названии, тексте и дате; «ё» и «е» не различаются
  const plain = s => String(s).toLowerCase().replace(/ё/g, 'е');
  const words = () => plain(search.value).split(/\s+/).filter(Boolean);
  // день записи по календарю игры в виде 3312-12-27; так же пишут поля периода
  const gameDay = v => { const d = new Date(v); return (d.getUTCFullYear() + 1286) + d.toISOString().slice(4, 10); };
  // границы периода; обычный год (2026) тоже понимается, обратный порядок дат не мешает
  function range() {
    const [a, b] = [since, until].map(f => {
      const year = +f.value.slice(0, 4);
      return year < 1000 ? '' : (year < 2500 ? year + 1286 : year) + f.value.slice(4);
    });
    return a && b && a > b ? [b, a] : [a, b];
  }
  const filtering = () => words().length > 0 || range().some(Boolean);
  const found = () => {
    const w = words(), [a, b] = range();
    return entries.filter(x => {
      const day = gameDay(x.created), all = plain(x.title + '\n' + gameDate(x.created) + '\n' + x.text);
      return (!a || day >= a) && (!b || day <= b) && w.every(v => all.includes(v));
    });
  };
  // свёрнутая запись показывает место, где нашлось первое слово
  function preview(x) {
    if (x.text.length <= 500 || open.has(x.id)) return x.text;
    const at = words().length ? plain(x.text).indexOf(words()[0]) : -1, from = at > 300 ? x.text.lastIndexOf('\n', at - 100) + 1 : 0;
    return (from ? '…' : '') + x.text.slice(from, from + 500) + (from + 500 < x.text.length ? '…' : '');
  }

  function paint() {
    const shown = found(), searching = filtering();
    tools.hidden = !entries.length;
    clear.hidden = !since.value && !until.value;
    // календарь открывается сразу на месяцах, где есть записи
    const days = entries.map(x => gameDay(x.created)).sort();
    for (const f of [since, until]) { f.min = days[0] || ''; f.max = days[days.length - 1] || ''; }
    q('found').textContent = searching ? 'Найдено: ' + shown.length + ' из ' + entries.length : '';
    exporter.textContent = searching ? 'Сохранить найденное в файл' : 'Сохранить все записи в файл';
    exporter.disabled = !shown.length;
    list.innerHTML = !entries.length ? '<section class="card dim">В дневнике пока нет записей.</section>' : !shown.length ? '<section class="card dim">Под поиск и даты не подходит ни одна запись.</section>' : shown.map(x => '<section class="card" data-id="' + esc(x.id) + '">' + (x.id === editing
      ? '<input data-edit-title maxlength="120" aria-label="Название записи" value="' + esc(x.title) + '" style="' + field + '"><textarea data-edit-text rows="18" maxlength="30000" aria-label="Текст записи" style="' + field + '">' + esc(x.text) +
        '</textarea><div style="display:flex;gap:6px;margin-top:8px"><button data-act="store">Сохранить изменения</button><button data-act="cancel">Отмена</button></div>'
      : '<h2>' + esc(x.title || 'Без названия') + '</h2><div style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(preview(x)) + '</div>' +
        (x.text.length > 500 ? '<button data-act="more" style="margin-top:6px">' + (open.has(x.id) ? 'Свернуть' : 'Показать полностью') + '</button>' : '') + '<div class="dim" style="font-size:12px;margin-top:6px">' +
        esc(gameDate(x.created)) + (x.edited ? ', изменена ' + esc(gameDate(x.edited)) : '') +
        '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-act="copy">Копировать</button><button data-act="edit">Изменить</button><button data-act="read">Озвучить</button><button data-act="delete">Удалить</button></div>') + '</section>').join('');
  }

  // fresh — заменить черновик даже после правок (после записи или смены периода)
  async function load(fresh) {
    try {
      const d = await (await fetch('/diary?period=' + period.value)).json();
      if (d.error) { note.textContent = d.error; return; }
      entries = d.entries;
      const rebuild = fresh || !dirty;
      if (rebuild) { draft = d.draft; title.value = draft.title; text.value = draft.text; dirty = false; }
      if (!editing) paint();
      if (rebuild) extras(false);
    } catch { note.textContent = 'Нет связи с программой.'; }
  }

  // перерисовка стёрла бы несохранённую правку
  const refilter = () => {
    if (editing) { q('found').textContent = 'Сначала сохраните или отмените правку записи.'; return; }
    paint();
  };
  for (const f of [search, since, until]) f.addEventListener('input', refilter);
  clear.addEventListener('click', () => { since.value = until.value = ''; refilter(); });
  // файл собирается прямо в браузере: старые записи сверху, кодировка понятна Блокноту и Word
  exporter.addEventListener('click', () => {
    const body = found().slice().reverse().map(x => (x.title || 'Без названия') + '\n' + gameDate(x.created) + '\n\n' + x.text).join('\n\n' + '-'.repeat(40) + '\n\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff' + body.replace(/\r?\n/g, '\r\n') + '\r\n'], { type: 'text/plain;charset=utf-8' }));
    link.download = 'Дневник Разведчика ' + new Date().toLocaleDateString('sv-SE') + '.txt';
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    q('found').textContent = 'Файл в папке «Загрузки».';
  });

  period.addEventListener('change', () => { note.textContent = ''; load(true); });
  title.addEventListener('input', () => { dirty = true; });
  text.addEventListener('input', () => { dirty = true; });
  again.addEventListener('click', () => { dirty = true; extras(true); });
  q('reset').addEventListener('click', () => { if (!dirty || confirm('Заменить черновик? Ваши правки в нём пропадут.')) { note.textContent = ''; load(true); } });
  q('copy').addEventListener('click', e => copied(e.target, title.value + '\n\n' + text.value));
  q('save').addEventListener('click', async () => {
    const r = await post('/diary/save', { title: title.value, text: text.value, from: draft.from, to: draft.to });
    note.textContent = r.error || 'Записано.';
    if (r.ok) load(true);
  });
  list.addEventListener('click', async e => {
    const act = e.target.dataset.act, card = e.target.closest('[data-id]');
    if (!act || !card) return;
    const id = card.dataset.id, x = entries.find(v => v.id === id);
    if (act === 'copy') copied(e.target, (x.title || 'Без названия') + '\n' + gameDate(x.created) + '\n\n' + x.text);
    if (act === 'more') { open.has(id) ? open.delete(id) : open.add(id); paint(); }
    if (act === 'edit') { editing = id; paint(); }
    if (act === 'cancel') { editing = ''; paint(); }
    if (act === 'read' && window.reader) window.reader.read([x.title + '.', x.text]);
    if (act === 'store') {
      const r = await post('/diary/save', { id, title: card.querySelector('[data-edit-title]').value, text: card.querySelector('[data-edit-text]').value });
      note.textContent = r.error || 'Изменения сохранены.';
      if (r.ok) { editing = ''; load(); }
    }
    if (act === 'delete' && confirm('Удалить запись «' + (x.title || 'Без названия') + '»? Вернуть её будет нельзя.')) {
      const r = await post('/diary/delete', { id });
      note.textContent = r.error || 'Запись удалена.';
      load();
    }
  });

  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'diary';
    box.hidden = !mine;
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'scanner', 'ship', 'settings', 'help']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    load();
  });
})();
