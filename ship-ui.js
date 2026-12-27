// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Корабль»: паспорт, состояние и установленное оборудование.
(() => {
  const tabs = document.getElementById('tabs');
  const button = document.createElement('button');
  button.dataset.tab = 'ship'; button.textContent = 'Корабль';
  tabs.insertBefore(button, tabs.querySelector('[data-tab=settings]'));
  const box = document.createElement('div');
  box.id = 'ship'; box.hidden = true;
  document.getElementById('codex').after(box);

  const SHIPS = Object.fromEntries(Object.entries(SHIP_DATA).map(([type, s]) => [type, s.name]));

  const { describe, BLUEPRINT } = ShipNames;

  const num = (n, digits = 1) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
  const percent = n => Math.round(n * 100) + '%';
  const row = (name, value) => '<div class="row"><span class="dim">' + name + '</span><span>' + value + '</span></div>';
  const bar = (name, part, text, low) => '<div class="sbar"><div class="row"><span>' + name + '</span><span>' + text + '</span></div><div class="track"><i style="width:' +
    Math.round(Math.max(0, Math.min(1, part)) * 100) + '%;background:' + (low ? 'var(--bad)' : 'var(--bio)') + '"></i></div></div>';

  const GROUPS = [
    ['Оружие', m => /^(Small|Medium|Large|Huge)Hardpoint/.test(m.Slot)],
    ['Вспомогательные гнёзда', m => /^TinyHardpoint/.test(m.Slot)],
    ['Основные модули', m => /^(Armour|PowerPlant|MainEngines|FrameShiftDrive|LifeSupport|PowerDistributor|Radar|FuelTank)$/.test(m.Slot)],
    ['Дополнительные отсеки', m => /^(Slot\d|Cargo\d|Military|PlanetaryApproachSuite|FrameShiftDriveSlot)/.test(m.Slot) || (m.Slot === 'CargoHatch' && m.Health < 1)]
  ];

  // советуемый приоритет отключения: чем больше номер, тем раньше модуль отключится при нехватке энергии
  const ADVICE = [
    [/^int_engine/, 1, 'Без двигателей не уйти от нападения.'],
    [/^int_hyperdrive/, 1, 'Нужен, чтобы прыгнуть и спастись.'],
    [/^int_(guardian)?powerdistributor/, 1, 'Питает форсаж и двигатели.'],
    [/^int_shieldgenerator/, 1, 'Главная защита корабля.'],
    [/^int_lifesupport/, 2, 'Без него при разбитом кокпите пойдёт запас кислорода.'],
    [/^int_sensors/, 2, 'Нужны, чтобы видеть цели, но для бегства менее важны.'],
    [/^int_(guardianfsdbooster|shieldcellbank|guardianshieldreinforcement)/, 2, 'Помогает уйти и выжить.'],
    [/^hpt_(plasmapointdefence|heatsinklauncher|chafflauncher|electroniccountermeasure|shieldbooster)/, 2, 'Защитный модуль: пригодится при отходе.'],
    [/^int_repairer/, 3, 'Ремонт можно включить вручную, когда понадобится.'],
    [/_(fixed|gimbal|turret)_(small|medium|large|huge)/, 3, 'При нехватке энергии лучше потерять орудия, чем двигатели и щит.'],
    [/^int_(fuelscoop|dockingcomputer|supercruiseassist|dronecontrol|multidronecontrol|refinery|fighterbay|buggybay|fsdinterdictor)|^hpt_(crimescanner|cargoscanner|cloudscanner|mrascanner|xenoscanner)/, 4, 'Для боя и бегства не нужен.'],
    [/^modularcargobaydoor/, 5, 'Отключать первым: нужен только чтобы выбрасывать и подбирать груз.']
  ];
  function advice(m) {
    const found = draws[m.Slot] > 0 && ADVICE.find(([test]) => test.test(m.Item));
    return found ? { priority: found[1], why: found[2] } : null;
  }

  let draws = {};
  function hint(m) {
    const a = advice(m);
    if (!a) return '';
    const now = m.Priority + 1;
    return '<div style="margin:4px 0;color:' + (now === a.priority ? 'var(--bio)' : 'var(--accent)') + '">Совет: приоритет ' + a.priority +
      (now === a.priority ? ' — так и стоит. ' : ', сейчас ' + now + '. ') + esc(a.why) + '</div>';
  }
  function details(m, count = 1) {
    const d = describe(m), g = m.Engineering;
    return (d.about ? '<div>' + esc(d.about) + '</div>' : '') + row('Исправность', percent(m.Health)) +
      row('Питание', (m.On === false ? 'выключен' : 'включён') + ', приоритет ' + (m.Priority + 1)) +
      (draws[m.Slot] > 0 ? row(count > 1 ? 'Расход каждого' : 'Расход энергии', num(draws[m.Slot], 2) + ' МВт') : '') + hint(m) +
      (m.Value ? row(count > 1 ? 'Стоимость каждого' : 'Стоимость', cr(m.Value)) : '') +
      row('Инженерная доработка', g ? esc((BLUEPRINT[g.BlueprintName] || g.BlueprintName) + ', уровень ' + g.Level + (g.ExperimentalEffect_Localised ? ', ' + g.ExperimentalEffect_Localised : '')) : 'нет');
  }
  const label = m => { const d = describe(m); return d.name + (d.tags.length ? ' · ' + d.tags.join(', ') : ''); };
  const schema = Ship3D.create({ name: label, advice, html: m => '<div>' + esc(label(m)) + '</div>' + details(m) });
  const head = document.createElement('div'), rest = document.createElement('div');
  // выбор корабля: нынешний или любой из тех, что встречались в журналах
  const picker = document.createElement('section');
  picker.className = 'card'; picker.hidden = true;
  picker.innerHTML = '<h2>Корабль</h2><select aria-label="Выбор корабля" style="width:100%;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px"></select>';
  const choose = picker.querySelector('select');
  // два подраздела: обзор корабля и бортинженер
  const parts = document.createElement('div');
  parts.className = 's3d'; parts.style.margin = '10px 0';
  parts.innerHTML = '<button data-part="view">Обзор</button><button data-part="engineer">Бортинженер</button>';
  const overview = document.createElement('div'), workshop = document.createElement('div');
  const engineer = Engineer.create(), tips = document.createElement('div');
  overview.append(head, schema.el, rest);
  workshop.append(engineer.el, tips);
  box.append(picker, parts, overview, workshop);
  function part(name) {
    overview.hidden = name === 'engineer'; workshop.hidden = !overview.hidden;
    for (const b of parts.children) b.classList.toggle('on', b.dataset.part === name);
    localStorage.setItem('shipPart', name);
  }
  parts.addEventListener('click', e => { if (e.target.dataset.part) part(e.target.dataset.part); });
  part(localStorage.getItem('shipPart') === 'engineer' ? 'engineer' : 'view');
  const load = async () => (await fetch('/ship' + (choose.value ? '?id=' + choose.value : ''))).json();
  let listed = '';
  function ships(list = []) {
    picker.hidden = list.length < 2;
    const option = s => '<option value="' + (s.current ? '' : s.id) + '">' + esc((SHIPS[s.type] || s.type) + (s.name.trim() ? ' «' + s.name.trim() + '»' : '') + (s.current ? ' — сейчас' : '')) + '</option>';
    const group = (title, items) => items.length ? '<optgroup label="' + title + ' (' + items.length + ')">' + items.map(option).join('') + '</optgroup>' : '';
    const options = group('Ваш флот', list.filter(s => !s.catalog)) + group('Все корабли игры', list.filter(s => s.catalog).sort((a, b) => (SHIPS[a.type] || a.type).localeCompare(SHIPS[b.type] || b.type)));
    if (options === listed) return;
    const value = choose.value;
    listed = options; choose.innerHTML = options; choose.value = value;
    if (choose.selectedIndex < 0) choose.value = '';
  }
  choose.addEventListener('change', () => load().then(paint).catch(() => {}));

  const open = new Set();
  // одинаковые модули в одинаковом состоянии показываются одной строкой
  function equipment(title, list) {
    const same = new Map();
    for (const m of list) {
      const key = [draws[m.Slot], m.Item, m.On, m.Priority, Math.round(m.Health * 100), JSON.stringify(m.Engineering || null)].join('|');
      if (!same.has(key)) same.set(key, { m, count: 0 });
      same.get(key).count++;
    }
    return '<section class="card"><h2>' + title + ' (' + list.length + ')</h2>' + [...same].map(([key, { m, count }]) => {
      const d = describe(m), g = m.Engineering;
      const flags = (m.On === false ? '<span class="tag">выключен</span>' : '') + (m.Health < 1 ? '<span class="tag" style="color:var(--bad)">исправность ' + percent(m.Health) + '</span>' : '') +
        (g ? '<span class="tag bio">доработка ' + g.Level + '</span>' : '');
      return '<div class="item"><details data-key="' + esc(key) + '"' + (open.has(key) ? ' open' : '') + '><summary class="plain"><b>' + esc(d.name) + '</b>' + (count > 1 ? ' ×' + count : '') +
        (d.tags.length ? ' <span class="dim">· ' + esc(d.tags.join(', ')) + '</span>' : '') + flags + '</summary><div class="species">' +
        details(m, count) + '</div></details></div>';
    }).join('') + '</section>';
  }

  function html(d) {
    const s = d.ship;
    if (d.catalog) {
      const c = SHIP_DATA[s.type], pads = ['', 'малая', 'средняя', 'большая'], sizes = ['', 'малых', 'средних', 'больших', 'огромных'];
      const guns = [4, 3, 2, 1].map(n => { const k = c.hard.filter(h => h.size === n).length; return k ? k + ' ' + sizes[n] : ''; }).filter(Boolean).join(', ');
      const rows = [['Производитель', c.maker], ['Посадочная площадка', pads[c.pad]], ['Длина × ширина × высота', c.dims.map(v => num(v, 1)).join(' × ') + ' м'], ['Масса корпуса', num(c.mass, 0) + ' т'],
        ['Щит / броня, базовые', c.shield + ' / ' + c.armour], ['Скорость / с форсажем', c.speed + ' / ' + c.boost + ' м/с'], ['Орудийные гнёзда', guns], ['Вспомогательные гнёзда', String(c.utility)],
        ['Груз обычными стойками, наибольший', num(c.cargo, 0) + ' т'], ['Экипаж', String(c.crew)]];
      return ['<section class="card"><h2>Паспорт модели</h2><div style="font-size:18px"><b>' + esc(c.name) + '</b></div>' + rows.map(([name, value]) => row(name, esc(value))).join('') +
        '<div class="dim" style="font-size:12px;margin-top:6px">Чистая модель: все гнёзда и отсеки пустые. Открытые данные: <a href="https://github.com/Elite-Dangerous-Almanac/Almanac-Core" target="_blank" rel="noopener">Almanac-Core</a>, ' +
        '<a href="https://inara.cz/elite/ships/" target="_blank" rel="noopener">Inara</a>, <a href="https://elite-dangerous.fandom.com/" target="_blank" rel="noopener">Elite Dangerous Wiki</a>.</div></section>', ''];
    }
    if (!s) return ['<section class="card">Данных о корабле пока нет. Запустите игру и сядьте в корабль.</section>', ''];
    const damaged = s.modules.filter(m => m.Health < 0.995);
    const date = new Date(s.time).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    return ['<section class="card"><h2>Паспорт</h2><div style="font-size:18px"><b>' + esc(s.name || SHIPS[s.type] || s.type) + '</b>' + (s.ident ? ' <span class="tag">' + esc(s.ident) + '</span>' : '') +
      '</div><div class="dim">' + esc(SHIPS[s.type] || s.type) + '</div>' +
      row('Дальность прыжка, наибольшая', num(s.jump) + ' св. лет') + row('Грузовой отсек', num(s.cargoCapacity, 0) + ' т') +
      row('Топливный бак', num(s.fuelCapacity) + ' т' + (s.reserve ? ' + резерв ' + num(s.reserve, 2) : '')) + row('Масса без груза и топлива', num(s.mass, 0) + ' т') +
      (s.hullValue ? row('Стоимость корпуса', cr(s.hullValue)) : '') + row('Стоимость модулей', cr(s.modulesValue)) + row('Страховка при гибели', cr(s.rebuy)) +
      '<div class="dim" style="font-size:12px;margin-top:6px">По записи игры от ' + date + '.</div></section>' +
      '<section class="card"><h2>Состояние</h2>' + bar('Корпус', s.hull, percent(s.hull), s.hull < 0.7) +
      (d.fuel == null || !s.fuelCapacity ? row('Топливо', 'нет данных') : bar('Топливо', d.fuel / s.fuelCapacity, num(d.fuel) + ' из ' + num(s.fuelCapacity) + ' т', d.fuel / s.fuelCapacity < 0.3)) +
      (d.cargo == null || !s.cargoCapacity ? row('Груз', 'нет данных') : bar('Груз', d.cargo / s.cargoCapacity, num(d.cargo, 0) + ' из ' + num(s.cargoCapacity, 0) + ' т', false)) +
      (damaged.length || s.hull < 0.995 ? '<div class="warn card">Нужен ремонт: ' + [s.hull < 0.995 && 'корпус', ...damaged.map(m => esc(describe(m).name) + ' ' + percent(m.Health))].filter(Boolean).join(', ') + '.</div>'
        : '<div class="ready" style="margin-top:6px">Ремонт не нужен.</div>') +
      (d.current === false ? '<div class="dim" style="font-size:12px;margin-top:6px">Этот корабль сейчас в ангаре: показано то, что было записано, когда вы летали на нём в последний раз.</div>' : d.live ? '' : '<div class="dim" style="font-size:12px;margin-top:6px">Игра сейчас не передаёт данные, топливо и груз показаны по последней записи.</div>') + '</section>',
      GROUPS.map(([title, test]) => { const list = s.modules.filter(test); return list.length ? equipment(title, list) : ''; }).join('') +
      '<p class="dim" style="font-size:13px">Нажмите на модуль, чтобы увидеть описание. Пустые отсеки в этом списке не показаны.</p>'];
  }

  // советы по энергии и оснащению; пока только для Panther Clipper
  function advices(a) {
    if (!a || !a.items.length) return '';
    const s = a.summary;
    return '<section class="card"><h2>Советы по энергии и оснащению</h2>' + a.items.map((x, i) =>
      '<div style="border-top:1px solid var(--line);padding:7px 0"><b>' + (i + 1) + '. ' + esc(x.title) + '</b> <span class="tag">' + esc(x.tag) + '</span><div class="dim" style="font-size:13px">' + esc(x.why) + '</div>' +
      x.rows.map(([name, value]) => row(name, esc(value))).join('') + '</div>').join('') +
      (s ? '<div style="border-top:1px solid var(--line);padding-top:7px"><b>Итог замен без пунктов «по желанию»</b>' + s.rows.map(([name, value]) => row(name, esc(value))).join('') +
        '<div class="' + (s.fits && s.safe ? 'ready' : 'warn card') + '" style="margin-top:6px">' + (!s.fits ? 'Мощности реактора не хватит.' : s.safe
          ? 'Энергии хватает, и при разрушенном реакторе двигатели, щит и прыжок продолжат работать, если расставить приоритеты по подсказкам.'
          : 'Энергии хватает, но при разрушенном реакторе приоритеты 1 и 2 не поместятся в половину мощности.') + '</div></div>' : '') +
      '<div class="dim" style="font-size:12px;margin-top:6px">Расчёт по таблицам сообщества, цены без скидок. Программа в игре ничего не покупает и не меняет.</div></section>';
  }

  let shown = ['', ''], told = '';
  function paint(d) {
    ships(d.fleet);
    draws = (d.power || {}).draw || {};
    const next = html(d);
    const extra = advices(d.advice);
    if (extra !== told) tips.innerHTML = told = extra;
    if (next[0] !== shown[0]) head.innerHTML = next[0];
    if (next[1] !== shown[1]) rest.innerHTML = next[1];
    shown = next;
    schema.update(d.ship, d.power, d.current !== false);
    engineer.update(d, choose.value);
  }

  async function watch() {
    if (!box.hidden) {
      try {
        paint(await load());
      } catch {}
    }
    setTimeout(watch, 2000);
  }
  box.addEventListener('toggle', e => { const k = e.target.dataset.key; if (k) e.target.open ? open.add(k) : open.delete(k); }, true);
  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'ship';
    box.hidden = !mine;
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'scanner', 'settings', 'help']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    load().then(paint).catch(() => {});
  });
  watch();
})();
