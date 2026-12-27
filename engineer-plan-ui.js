// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Бортинженер: фильтры станций, склад, план доработки и маршрут покупок.
window.EngineerPlan = (() => {
  const block = 'border-top:1px solid var(--line);padding:7px 0';
  const select = 'background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:4px;font:inherit;max-width:100%';
  const note = text => '<div class="dim" style="font-size:12px">' + text + '</div>';
  const date = t => new Date(t).toLocaleDateString('ru-RU');

  // ---------- фильтры ----------
  const DEFAULT = { planet: true, ls: 0, days: 0, permit: true };
  function options() {
    try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem('engineerStations') || '{}') }; } catch { return { ...DEFAULT }; }
  }
  const pick = (name, title, list, value) => '<label style="display:block;margin-top:4px">' + title + ' <select data-filter="' + name + '" style="' + select + '">' +
    list.map(([v, t]) => '<option value="' + v + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
  const check = (name, title, value) => '<label style="display:block;margin-top:4px"><input type="checkbox" data-filter="' + name + '"' + (value ? ' checked' : '') + '> ' + title + '</label>';
  function filters() {
    const o = options(), changed = Object.keys(DEFAULT).some(k => o[k] !== DEFAULT[k]);
    return '<details data-keep="filters" style="margin:0 0 6px;font-size:13px"><summary>Фильтры станций' + (changed ? ' (включены)' : '') + '</summary>' +
      check('planet', 'Планетарные базы', o.planet) + check('permit', 'Системы с пропуском', o.permit) +
      pick('ls', 'От звезды не дальше', [[0, 'любое расстояние'], [500, '500 св. сек'], [1000, '1000 св. сек'], [5000, '5000 св. сек']], o.ls) +
      pick('days', 'Сведения не старше', [[0, 'любой давности'], [30, '30 дней'], [90, '90 дней'], [365, 'года']], o.days) + '</details>';
  }
  function setFilter(el) {
    const o = options();
    o[el.dataset.filter] = el.type === 'checkbox' ? el.checked : Number(el.value);
    localStorage.setItem('engineerStations', JSON.stringify(o));
  }

  // ---------- склад ----------
  // где лежит модуль, который не придётся покупать
  function warehouse(list, when, copy) {
    if (!list || !list.length) return '';
    const same = new Map();
    for (const x of list) {
      const key = x.station + '|' + x.system + '|' + x.transit + '|' + x.level;
      same.set(key, { ...x, count: (same.get(key) || { count: 0 }).count + 1 });
    }
    return '<div style="border-left:2px solid var(--bio);padding:2px 0 4px 8px;margin-top:6px"><div class="ready">Уже есть на складе</div>' +
      [...same.values()].map(x => '<div style="font-size:13px">' + x.count + ' шт.' + (x.level ? ', доработка ' + x.level + ' ур.' : '') +
        (x.transit ? ' · в пути' : (x.station ? ' · ' + copy(x.station) : '') + (x.system ? ' <span class="dim">система</span> ' + copy(x.system) : '')) + '</div>').join('') +
      note('Склад по записи игры от ' + date(when) + '.') + '</div>';
  }

  // ---------- план и маршрут ----------
  function route(r, copy, far) {
    if (!r) return '';
    if (r.busy) return note('Составляю маршрут…');
    if (r.error) return '<div class="warn card">' + esc(r.error) + '</div>';
    if (!r.stops.length && !(r.missing || []).length) return note('Покупать нечего: всё уже куплено или лежит на складе.');
    return (r.whole && r.stops.length ? '<div class="ready" style="margin-top:6px">Всё продаётся на одной станции</div>' : '') +
      r.stops.map((s, i) => '<div style="border-left:2px solid var(--accent);padding:2px 0 4px 8px;margin-top:6px"><div>' + (i + 1) + '. ' + copy(s.name) + ' <span class="dim">система</span> ' + copy(s.system) + '</div>' +
        note(esc((i ? 'от предыдущей ' : '') + far(s.leg) + ' · от звезды ' + Math.round(s.ls || 0).toLocaleString('ru-RU') + ' св. сек · ' + s.type + (s.planet ? ' на поверхности' : '')) +
          (s.permit ? ' · нужен пропуск' : '')) +
        (s.broker ? '<div style="font-size:13px">Открыть модуль у технического посредника Стражей</div>' : '') +
        (s.trade ? '<div style="font-size:13px">Обменять материалы у торговца: ' + s.trade.map(k => KIND[k]).join(', ') + '</div>' : '') +
        s.buy.map(b => '<div style="font-size:13px">' + esc(b.label) + (b.qty > 1 ? ' ×' + b.qty : '') + (b.price ? ' — ' + (b.price * b.qty).toLocaleString('ru-RU') + ' кр.' : '') + '</div>').join('') +
        (s.updated ? note('Сведения от ' + date(s.updated.replace(' ', 'T').replace(/\+00$/, 'Z'))) : '') + '</div>').join('') +
      ((r.spare || []).length ? note('Запасные станции со всем сразу:') + r.spare.map(s => note(copy(s.name) + ' система ' + copy(s.system) + ' · ' + esc(far(s.distance)))).join('') : '') +
      ((r.missing || []).length ? '<div class="warn card">Не нашлось в продаже с такими фильтрами: ' + esc(r.missing.join(', ')) + '</div>' : '') +
      note('От системы ' + esc(r.from) + '. Открытая база Spansh: наличие и цены могли измениться.');
  }

  const KIND = { Raw: 'сырьё', Manufactured: 'детали', Encoded: 'данные' };
  const line = text => '<div style="font-size:13px">' + text + '</div>';
  // материалы в плане: что выменять, что добыть и что уже обменяно
  function materials(m, now, goals) {
    if (!m) return '';
    const other = m.goal !== now.goal || Number(m.target) !== Number(now.target);
    const kinds = Object.keys(KIND).filter(k => m.list.some(x => x.type === k && x.trade.length));
    const gather = m.list.filter(x => x.rest);
    return '<div style="' + block + '"><b>Материалы для доработок</b>' + note(esc(goals[m.goal] || m.goal) + ', до уровня ' + m.target) +
      (other ? '<div class="s3d" style="margin:4px 0"><button data-retarget>Взять нынешнюю задачу и уровень</button></div>' : '') +
      (!m.known ? line('Списка материалов в записях игры пока нет: он появится после входа в игру.')
        : !m.list.length ? '<div class="ready">✓ Материалов хватает, менять ничего не нужно</div>' : '') +
      (m.known ? kinds.map(k => '<div style="margin-top:6px">У торговца: ' + KIND[k] + '</div>' + m.list.filter(x => x.type === k).flatMap(x =>
        x.trade.map(t => line('○ отдать ' + t.pay + ' «' + esc(t.from) + '» → получить ' + t.get + ' «' + esc(x.name) + '»'))).join('')).join('') +
        (gather.length ? '<div style="margin-top:6px">Добыть самим</div>' + gather.map(x => line('○ ' + esc(x.name) + ': ' + x.rest)).join('') : '') : '') +
      (m.done.length ? '<div style="margin-top:6px">Уже обменяно</div>' + m.done.map(t => line('✓ отдано ' + t.pay + ' «' + esc(t.from) + '» → получено ' + t.get + ' «' + esc(t.to) + '»')).join('') : '') + '</div>';
  }

  function plan(p, built, copy, far, now, goals) {
    const items = (p || {}).items || [], mats = (p || {}).materials;
    const rows = items.map(i => {
      const left = i.parts.reduce((a, x) => a + x.left, 0);
      return '<div style="' + block + '"><div class="row"><b>' + esc(i.title) + '</b><button data-drop="' + esc(i.key) + '" title="Убрать из плана" aria-label="Убрать из плана">×</button></div>' +
        (left ? i.parts.map(x => '<div style="font-size:13px">' + (x.left ? '○ ' : '✓ ') + esc(x.label) + ': ' + (x.left
          ? 'установлено или куплено ' + x.done + ' из ' + x.qty + (x.kept ? ', на складе ' + x.kept : '') : 'готово') + '</div>' + (x.left ? warehouse(x.places, p.stored, copy) : '')).join('')
          : '<div class="ready">✓ Выполнено</div>') + '</div>';
    }).join('');
    return '<section class="card"><h2>План доработки и покупок</h2>' +
      (items.length ? rows : note('Отметьте «В план» у нужных советов выше.' + (mats ? '' : ' Без отметок маршрут строится по всем советам.'))) +
      '<label style="display:block;font-size:13px;margin-top:4px"><input type="checkbox" data-mats' + (mats ? ' checked' : '') + '> Учитывать материалы и обмен у торговца</label>' +
      materials(mats, now, goals) +
      '<div class="s3d" style="margin:6px 0 0"><button data-route>' + (items.length || mats ? 'Построить маршрут по плану' : 'Где купить всё сразу') + '</button></div>' +
      route(built || (p || {}).route, copy, far) +
      (items.length || mats ? note('Купленное и обменянное отмечается само по записям игры. Когда прилетите в систему из маршрута, штурман напомнит, что взять.') : '') + '</section>';
  }

  // чем добрать недостающее у торговца материалами
  function trade(m) {
    if (!m.trade || !m.trade.length) return '';
    return m.trade.map(t => '<div class="dim" style="font-size:12px;padding-left:10px">обмен: отдать ' + t.pay + ' «' + esc(t.from) + '» → получить ' + t.get + '</div>').join('') +
      (m.rest ? '<div class="dim" style="font-size:12px;padding-left:10px">ещё ' + m.rest + ' обменом не закрыть, нужно добыть</div>' : '');
  }

  return { options, filters, setFilter, warehouse, plan, trade };
})();
