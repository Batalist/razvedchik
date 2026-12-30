// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// «Корабль» → «Готовность»: табло дальнего полёта, честная дальность, аварийная энергия и посадка.
const ShipReady = (() => {
  const num = (n, digits = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
  const ly = n => num(n) + ' св. лет';
  const mw = n => num(n, 2) + ' МВт';
  const row = (name, value) => '<div class="row"><span class="dim">' + name + '</span><span>' + value + '</span></div>';
  const note = text => '<div class="dim rdy-note">' + text + '</div>';
  const CSS = `
  .rdy-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;margin-top:8px}
  .rdy-lamp{position:relative;border:1px solid var(--line);border-radius:8px;padding:8px 10px 8px 30px;background:var(--bg);min-width:0;overflow-wrap:anywhere}
  .rdy-lamp::before{content:"";position:absolute;left:11px;top:14px;width:9px;height:9px;border-radius:50%;background:currentColor;box-shadow:0 0 9px currentColor}
  .rdy-lamp b{display:block;color:var(--text);font-weight:600}.rdy-lamp span{display:block;color:var(--dim);font-size:13px}
  .rdy-ok{color:#5fd38d}.rdy-ok::before{opacity:.55;box-shadow:none}.rdy-warn{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}.rdy-bad{color:var(--bad);border-color:var(--bad)}
  .rdy-lamp p{margin:4px 0 0;font-size:13px;color:var(--text)}
  .rdy-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.rdy-head b{font-size:18px}
  .rdy-note{font-size:12px;margin-top:8px}#ship .rdy-lamp,#ship .rdy-cut,#ship .rdy-cut div.dim{text-align:left}
  .rdy-rail{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;margin:7px 0}
  .rdy-rail .track{grid-column:1/-1;height:6px;background:var(--bg);border-radius:3px;overflow:hidden}.rdy-rail i{display:block;height:100%;background:var(--accent);border-radius:3px}
  .rdy-rail.own i{background:var(--bio)}
  .rdy-cut{border-top:1px solid var(--line);padding:7px 0}
  #ship ul.rdy-list{margin:6px 0;padding-left:18px}#ship ul.rdy-list li{margin:3px 0}`;

  function board(d) {
    const bad = d.lamps.filter(l => l.state === 'bad'), warn = d.lamps.filter(l => l.state === 'warn'), ok = d.lamps.filter(l => l.state === 'ok');
    const lamp = l => '<div class="rdy-lamp rdy-' + l.state + '"><b>' + esc(l.name) + '</b><span>' + esc(l.text) + '</span>' + (l.tip ? '<p>' + esc(l.tip) + '</p>' : '') + '</div>';
    const title = bad.length ? '<b style="color:var(--bad)">К дальнему полёту не готов</b>' : warn.length ? '<b style="color:var(--accent)">Лететь можно, но есть замечания</b>' : '<b style="color:var(--bio)">Готов к дальнему полёту</b>';
    return '<section class="card"><h2>Табло дальнего полёта</h2><div class="rdy-head">' + title + '<span class="dim">' + ok.length + ' из ' + d.lamps.length + ' в норме</span></div>' +
      (bad.length || warn.length ? '<div class="rdy-grid">' + bad.concat(warn).map(lamp).join('') + '</div>' : '') +
      '<details data-key="ok" style="margin-top:8px"><summary>В порядке: ' + ok.length + '</summary><div class="rdy-grid">' + ok.map(lamp).join('') + '</div></details>' +
      note('По записи игры об оснащении от ' + new Date(d.ship.time).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + (d.current ? '.' : '. Этот корабль в ангаре, поэтому топливо, щит и материалы не оцениваются.')) + '</section>';
  }

  function distance(r) {
    if (!r) return '<section class="card"><h2>Честная дальность</h2><div class="dim">Прыжкового двигателя нет в таблице, посчитать дальность не получилось.</div></section>';
    const now = r.from === 'now', base = now ? r.current : r.full;
    const list = [now && ['Прыжок сейчас', r.current, 1], ['С полным баком', r.full, 1], r.cargoFull != null && ['С полным баком и трюмом', r.cargoFull, 1], ['Наибольшая, бак почти пуст', r.best, 1],
      ['Усиление +25%', r.inject[0]], ['Усиление +50%', r.inject[1]], ['Усиление +100%', r.inject[2]], ['Белый карлик ×' + num(r.dwarf / base), r.dwarf], ['Нейтронная звезда ×' + num(r.neutron / base), r.neutron]].filter(Boolean);
    const top = Math.max(...list.map(x => x[1])), rail = ([name, v, own]) => '<div class="rdy-rail' + (own ? ' own' : '') + '"><span>' + name + '</span><b>' + ly(v) + '</b><div class="track"><i style="width:' + Math.max(1, v / top * 100).toFixed(1) + '%"></i></div></div>';
    return '<section class="card"><h2>Честная дальность</h2>' + list.map(rail).join('') +
      row('На полном баке без заправки', num(r.tank, 0) + ' св. лет, прыжков: ' + r.jumps) + (r.tankLaden != null ? row('То же с полным трюмом', num(r.tankLaden, 0) + ' св. лет') : '') +
      note('Игра в паспорте показывает только наибольшую дальность: ' + ly(r.game) + '. Усиления и звёзды посчитаны от дальности ' + (now ? 'с нынешним топливом и грузом' : 'с полным баком') + '. ' + (r.scoop ? '' : 'Для разгона у звезды нужен топливозаборник, а его нет. ') +
        (r.mk2 ? 'У двигателя Mk II множители выше обычных.' : '') + (r.exact ? '' : ' Расчёт расходится с записью игры больше чем на 1,5%, считайте его примерным.')) +
      (r.heavy.length ? '<h3 style="margin:14px 0 2px;font-size:15px">Сколько прибавит, если снять</h3>' + r.heavy.map(h => row(esc(h.name) + (h.count > 1 ? ' ×' + h.count : ''), '<b class="bio">+' + ly(h.gain) + '</b>')).join('') + note('Прибавка к одному прыжку с полным баком. У дополнительного бака учтена и масса топлива, но без него реже хватает на длинный участок без звёзд для заправки.') : '') + '</section>';
  }

  const CASES = { malfunction: ['Сбой реактора, осталось 40%', 'бывает, если исправность ниже 80%'], destroyed: ['Реактор разрушен, осталось 50%', 'исправность 0%'], worst: ['Разрушен и сбоит, осталось 20%', 'худший случай'] };
  function energy(e) {
    if (!e) return '';
    const move = e.plan.filter(p => p.want === 1 && p.now !== 1);
    const calm = !e.levels[0].off.length;
    return '<section class="card"><h2>Аварийная энергия</h2>' + row('Реактор даёт', mw(e.cap)) + row('Расход, орудия убраны', mw(e.quiet)) + row('Расход, орудия выпущены', '<span style="' + (e.armed > e.cap ? 'color:var(--bad)' : '') + '">' + mw(e.armed) + '</span>') +
      e.levels.map(l => '<div class="rdy-cut"><div class="row"><span>' + CASES[l.id][0] + '</span><span>' + mw(l.limit) + '</span></div><div class="dim" style="font-size:13px">' + CASES[l.id][1] + '</div>' +
        (l.on.length ? '<div class="bio">Работают: ' + l.on.join(', ') + '</div>' : '') + (l.off.length ? '<div style="color:var(--bad)">Отключатся: ' + l.off.join(', ') + '</div>' : '') + '</div>').join('') +
      '<details data-key="prio"><summary>Как расставить приоритеты</summary><div class="species">' + e.plan.map(p => row(esc(p.name[0].toUpperCase() + p.name.slice(1)) + ' <span class="dim">' + mw(p.power) + '</span>', 'приоритет ' + p.want + (p.now === p.want ? ' — так и стоит' : ', сейчас ' + p.now))).join('') +
      (e.others.length ? '<p>Остальное из приоритета 1 лучше перенести в 3 или ниже: ' + e.others.map(o => esc(o.name) + ' (' + mw(o.power) + ')').join(', ') + '.</p>' : '') +
      '<p class="dim">Группа отключается целиком, поэтому в приоритете 1 держите только нужное для бегства: вместе ' + mw(e.planSum) + ' из ' + mw(e.levels[0].limit) + '.</p></div></details>' +
      (calm && !move.length ? '<div class="ready" style="margin-top:6px">При сбое всё нужное для бегства останется включено.</div>' : '') +
      note((e.measured ? 'Расход записан игрой.' : 'Расход посчитан по таблице модулей: точный игра запишет, когда вы откроете список модулей на правой панели.') + (e.unknown ? ' Нет данных о расходе модулей: ' + e.unknown + '.' : '') + (e.assumed.length ? ' Сейчас выключены: ' + e.assumed.join(', ') + '. В расчёте аварии они считаются включёнными.' : '') + ' Другие выключенные модули не учтены. Доли 40, 50 и 20% проверены игроками, разработчики их не публиковали.') + '</section>';
  }

  function landing(l) {
    const p = l.planet, hard = p && p.gravity > 1;
    return '<section class="card"><h2>Посадка на планету</h2>' + (p ? '<div style="font-size:16px' + (hard ? ';color:var(--bad)' : '') + '"><b>' + esc(p.name) + '</b>: ' + num(p.gravity, 2) + ' g' + (hard ? ', сила тяжести опасная' : '') + '</div>' : '<div class="dim">Рядом с планетой здесь появится её сила тяжести.</div>') +
      (l.notes.length ? '<ul class="rdy-list">' + l.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '<div class="bio" style="margin-top:4px">Щит, корпус и двигатели к посадке готовы.</div>') +
      '<details data-key="memo"' + (hard ? ' open' : '') + '><summary>Памятка: высокая гравитация</summary><ul class="rdy-list"><li>Держите корабль ровно: при крене и опущенном носе он теряет подъёмную тягу и падает.</li><li>Не давите вниз: отпустите подъём, и корабль опустится сам. Короткими нажатиями вверх гасите скорость.</li>' +
      '<li>Выходите из планирования выше обычного и сразу сбрасывайте ход.</li><li>Не разгоняйтесь форсажем носом к поверхности: остановиться корабль не успеет.</li><li>Последние сто метров снижайтесь медленно и только с поднятым щитом.</li>' +
      (l.ablative ? '<li>Броня Mk II планирует со скоростью до 3500 м/с вместо 2500 и под углом до 75°: на гашение скорости остаётся меньше времени.</li>' : '') + '</ul></details>' +
      note('При силе тяжести больше 1,3 g штурман скажет сбросить вертикальную скорость, если до поверхности меньше десяти секунд.') + '</section>';
  }

  const REMEDY = '<section class="card"><details data-key="wear"><summary>Износ и ремонт в полёте</summary><ul class="rdy-list"><li>Каждый разгон у нейтронной звезды или белого карлика изнашивает прыжковый двигатель, по наблюдениям игроков примерно на 1%. У Mk II износ заметно меньше.</li>' +
    '<li>Ниже 80% у модулей начинаются сбои. Штурман предупредит заранее, при 90%, и ещё раз при 80%.</li><li>Авторемонт чинит все модули, кроме реактора. Корпус чинят станция и ремонтные дроны.</li>' +
    '<li>На время ремонта модуль отключается. Прыжковый и маневровые двигатели чините в обычном космосе или на поверхности, а потом проверьте, что они включены.</li><li>Сам блок авторемонта тоже изнашивается. Если их два, они могут чинить друг друга.</li></ul></details></section>';

  function create() {
    const el = document.createElement('div'), body = document.createElement('div');
    el.innerHTML = '<style>' + CSS + '</style>'; el.append(body);
    let shown = '', asked = 0;
    const open = new Map();
    body.addEventListener('toggle', e => { if (e.target.dataset.key) open.set(e.target.dataset.key, e.target.open); }, true);
    async function update(id) {
      const mine = ++asked;
      let d; try { d = await (await fetch('/ready' + (id ? '?id=' + id : ''))).json(); } catch { return; }
      if (mine !== asked) return;
      const html = !d.ship ? '<section class="card">' + (d.catalog ? 'Это чистая модель без оснащения. Выберите свой корабль.' : 'Данных о корабле пока нет. Запустите игру и сядьте в корабль.') + '</section>'
        : board(d) + distance(d.range) + energy(d.energy) + landing(d.landing) + REMEDY;
      if (html === shown) return;
      shown = html; body.innerHTML = html;
      for (const x of body.querySelectorAll('details[data-key]')) if (open.has(x.dataset.key)) x.open = open.get(x.dataset.key);
    }
    return { el, update };
  }
  return { create };
})();
