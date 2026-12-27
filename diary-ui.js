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
    '<textarea data-text rows="7" maxlength="6000" aria-label="Текст записи" style="' + field + ';resize:vertical"></textarea>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-summary>Итог от штурмана</button><button data-save>Записать в дневник</button></div>' +
    '<div data-note role="status" class="dim" style="font-size:13px;margin-top:6px"></div>' +
    '<div class="dim" style="font-size:12px;margin-top:6px">Черновик можно править. Пока вы не нажмёте «Записать в дневник», ничего не сохраняется. По кнопке «Итог от штурмана» текст черновика отправляется в GigaChat.</div></section>' +
    '<div data-entries></div>';
  document.querySelector('main').insertBefore(box, document.querySelector('main > p:last-of-type'));

  const q = name => box.querySelector('[data-' + name + ']');
  const period = q('period'), title = q('title'), text = q('text'), note = q('note'), list = q('entries'), summary = q('summary');
  let draft = {}, entries = [], dirty = false, editing = '';

  const post = async (url, body) => {
    try { return await (await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); }
    catch { return { error: 'Нет связи с программой.' }; }
  };

  // дата по календарю игры: время UTC, год на 1286 больше нашего
  const gameDate = v => { const d = new Date(v); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года'; };

  function paint() {
    list.innerHTML = !entries.length ? '<section class="card dim">В дневнике пока нет записей.</section>' : entries.map(x => '<section class="card" data-id="' + esc(x.id) + '">' + (x.id === editing
      ? '<input data-edit-title maxlength="120" aria-label="Название записи" value="' + esc(x.title) + '" style="' + field + '"><textarea data-edit-text rows="7" maxlength="6000" aria-label="Текст записи" style="' + field + '">' + esc(x.text) +
        '</textarea><div style="display:flex;gap:6px;margin-top:8px"><button data-act="store">Сохранить изменения</button><button data-act="cancel">Отмена</button></div>'
      : '<h2>' + esc(x.title || 'Без названия') + '</h2><div style="white-space:pre-wrap">' + esc(x.text) + '</div><div class="dim" style="font-size:12px;margin-top:6px">' +
        esc(gameDate(x.created)) + (x.edited ? ', изменена ' + esc(gameDate(x.edited)) : '') +
        '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-act="edit">Изменить</button><button data-act="read">Озвучить</button><button data-act="delete">Удалить</button></div>') + '</section>').join('');
  }

  // fresh — заменить черновик даже после правок (после записи или смены периода)
  async function load(fresh) {
    try {
      const d = await (await fetch('/diary?period=' + period.value)).json();
      if (d.error) { note.textContent = d.error; return; }
      entries = d.entries;
      if (fresh || !dirty) { draft = d.draft; title.value = draft.title; text.value = draft.text; dirty = false; }
      if (!editing) paint();
    } catch { note.textContent = 'Нет связи с программой.'; }
  }

  period.addEventListener('change', () => { note.textContent = ''; load(true); });
  title.addEventListener('input', () => { dirty = true; });
  text.addEventListener('input', () => { dirty = true; });
  summary.addEventListener('click', async () => {
    summary.disabled = true; note.textContent = 'Штурман составляет итог...';
    const r = await post('/diary/summary', { text: text.value });
    summary.disabled = false; note.textContent = r.error || 'Итог добавлен в черновик. Проверьте его перед записью.';
    if (r.text) { text.value = (text.value.trim() + '\n\n' + r.text).slice(0, 6000); dirty = true; }
  });
  q('save').addEventListener('click', async () => {
    const r = await post('/diary/save', { title: title.value, text: text.value, from: draft.from, to: draft.to });
    note.textContent = r.error || 'Записано.';
    if (r.ok) load(true);
  });
  list.addEventListener('click', async e => {
    const act = e.target.dataset.act, card = e.target.closest('[data-id]');
    if (!act || !card) return;
    const id = card.dataset.id, x = entries.find(v => v.id === id);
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
