// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Подраздел «Бортинженер» вкладки «Корабль»: проверка оснащения и разбор от GigaChat.
window.Engineer = (() => {
  const GOALS = { all: 'Универсальный', explore: 'Дальние перелёты и исследование', trade: 'Перевозка грузов', mining: 'Добыча на астероидах', combat: 'Бой', passenger: 'Пассажиры' };
  const COLOR = { 'срочно': 'var(--bad)', 'важно': 'var(--accent)', 'в порядке': 'var(--bio)' };
  const field = 'width:100%;box-sizing:border-box;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:6px;font:inherit';

  // текст для голоса: обозначения вроде 7E и сокращения в произносимом виде
  const RATING = { A: 'а', B: 'бэ', C: 'цэ', D: 'дэ', E: 'е' }, ORDINAL = ['', 'Первое', 'Второе', 'Третье', 'Четвёртое', 'Пятое', 'Шестое'];
  const speech = text => String(text)
    .replace(/(^|\n)(\d)\. /g, (all, start, n) => start + (ORDINAL[n] || n) + ': ')
    .replace(/(\d)([A-E])(?![A-Za-z])/g, (all, n, letter) => n + ' ' + RATING[letter])
    .replace(/МВт/g, 'мегаватт').replace(/ТРП/g, 'тэ эр пэ').replace(/×\s*(\d+)/g, ', $1 штуки');
  function say(texts) {
    if (window.reader) window.reader.read(texts.map(speech));
  }

  const num = n => n.toLocaleString('ru-RU');
  const line = (name, value) => '<div class="row"><span class="dim">' + name + '</span><span>' + value + '</span></div>';
  const block = 'border-top:1px solid var(--line);padding:7px 0';
  const copy = text => '<button class="copy" data-copy="' + esc(text) + '" title="Скопировать в буфер">' + esc(text) + '</button>';
  const far = d => d == null ? 'расстояние неизвестно' : d < 0.05 ? 'в этой системе' : d.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' св. лет';
  const note = text => '<div class="dim" style="font-size:12px">' + text + '</div>';
  const entry = (title, system, lines) => '<div style="border-left:2px solid var(--line);padding:2px 0 4px 8px;margin-top:6px"><div>' + copy(title) + ' <span class="dim">система</span> ' + copy(system) + '</div>' + lines.map(x => note(x)).join('') + '</div>';

  function station(s) {
    const [l, m, sm] = s.pads;
    return entry(s.name, s.system, [
      esc(far(s.distance) + ' · от звезды ' + num(Math.round(s.ls || 0)) + ' св. сек · ' + s.type + (s.planet ? ' на поверхности' : '')),
      'Площадки: больших ' + l + ', средних ' + m + ', малых ' + sm + (s.allegiance ? ' · ' + esc(s.allegiance) : '') + (s.permit ? ' · <span style="color:var(--accent)">нужен пропуск в систему</span>' : ''),
      s.services.length ? 'Услуги: ' + esc(s.services.join(', ')) : '',
      ...s.modules.map(x => esc(x.label) + (x.price ? ': ' + num(x.price) + ' кр.' : '')),
      s.updated ? 'Сведения о станции от ' + new Date(s.updated.replace(' ', 'T').replace(/\+00$/, 'Z')).toLocaleDateString('ru-RU') : ''
    ].filter(Boolean));
  }
  function places(r) {
    if (!r) return '';
    if (r.busy) return note('Ищу станции…');
    if (r.error) return '<div class="warn card">' + esc(r.error) + '</div>';
    return r.groups.map(g => (r.groups.length > 1 ? '<div style="margin-top:6px">' + esc(g.title) + '</div>' : '') +
      (g.stations.length ? g.stations.map(station).join('') : note('Подходящих станций в базе не нашлось.'))).join('') +
      note('Ближайшие к системе ' + esc(r.from) + (r.pad === 3 ? ', только с большой площадкой' : '') + '. Открытая база Spansh: наличие и цены могли измениться.');
  }
  function workshops(list, from) {
    if (!list || !list.length) return '';
    const one = e => entry(e.base, e.system, [
      '<b>' + esc(e.name) + '</b>: ' + esc(e.status) + (e.status === 'открыт' && e.rank ? ', ранг ' + e.rank : ''),
      esc(far(e.distance) + ' · от звезды ' + num(e.ls) + ' св. сек · ' + (e.port ? 'планетарный порт' : 'планетарный аванпост') + ', есть большая площадка') +
        (e.permit ? ' · <span style="color:var(--accent)">нужен пропуск в систему</span>' : ''),
      'Дорабатывает: ' + esc(e.modules.join(', '))
    ]);
    const open = list.filter(e => e.status === 'открыт'), other = list.filter(e => e.status !== 'открыт');
    return '<div style="' + block + '"><b>Где сделать доработку</b>' + note('Расстояния от системы ' + esc(from || '—') + '. Нужна высадка на планету.') +
      (open.length ? open.map(one).join('') : note('Из нужных инженеров пока никто не открыт.')) +
      (other.length ? '<details data-other style="margin-top:6px"><summary>Ещё не открыты: ' + other.length + '</summary>' + other.map(one).join('') + '</details>' : '') + '</div>';
  }
  // конкретные замены с расчётом
  function advices(a, found, works, stored) {
    const items = (a || {}).items || [];
    if (!items.length && !works) return '';
    const s = (a || {}).summary;
    return '<section class="card"><h2>Советы по энергии и оснащению</h2>' + EngineerPlan.filters() + items.map((x, i) =>
      '<div style="' + block + '"><b>' + (i + 1) + '. ' + esc(x.title) + '</b> <span class="tag">' + esc(x.tag) + '</span><div class="dim" style="font-size:13px">' + esc(x.why) + '</div>' +
      x.rows.map(([name, value]) => line(name, esc(value))).join('') +
      EngineerPlan.warehouse(x.stored, stored, copy) +
      (x.buy || x.broker ? '<div class="s3d" style="margin:6px 0 0"><button data-buy="' + i + '">' + (x.broker ? 'Где открыть' : 'Где купить') + '</button></div>' +
        '<label style="display:block;font-size:13px;margin-top:4px"><input type="checkbox" data-plan="' + i + '"' + (x.planned ? ' checked' : '') + '> В план</label>' +
        (x.broker ? note('Модуль сначала открывают у посредника за материалы, после этого покупают за кредиты в оснащении.') : '') + places(found(x.title)) : '') + '</div>').join('') +
      (s ? '<div style="' + block + '"><b>Итог замен без пунктов «по желанию»</b>' + s.rows.map(([name, value]) => line(name, esc(value))).join('') +
        (!s.known ? '' : '<div class="' + (s.fits && s.safe ? 'ready' : 'warn card') + '" style="margin-top:6px">' + (!s.fits ? 'Мощности реактора не хватит.' : s.safe
          ? 'Энергии хватает, и при разрушенном реакторе двигатели, щит и прыжок продолжат работать, если расставить приоритеты по подсказкам.'
          : 'Энергии хватает, но при разрушенном реакторе приоритеты 1 и 2 не поместятся в половину мощности.') + '</div>') + '</div>' : '') + works +
      '<div class="dim" style="font-size:12px;margin-top:6px">Расчёт по таблицам сообщества, цены без скидок. Программа в игре ничего не покупает и не меняет.</div></section>';
  }
  // чего не хватает для доработок
  function shopping(s, found) {
    if (!s) return '';
    let body;
    if (!s.modules.length) body = '<div class="ready">До уровня ' + s.target + ' по выбранной задаче дорабатывать нечего.</div>';
    else {
      const short = s.materials.filter(m => m.missing), have = s.materials.length - short.length;
      body = s.modules.map(m => '<div style="' + block + '"><b>' + esc(m.name) + (m.count > 1 ? ' ×' + m.count : '') + '</b> <span class="tag">уровень ' + m.from + ' → ' + m.to + '</span>' +
        '<div class="dim" style="font-size:13px">' + esc(m.title) + '. Инженеры: ' + m.engineers.map(e => '<span' + (e.able ? ' style="color:var(--bio)"' : '') + '>' + esc(e.name) + ' (' + esc(e.status) +
        (e.status === 'открыт' && e.rank ? ', ранг ' + e.rank : '') + ')</span>').join(', ') + '</div></div>').join('') +
        (!s.known ? '<div class="warn card">Списка материалов в записях игры пока нет: он появится после входа в игру.</div>' : '') +
        '<div style="' + block + '"><b>Не хватает: ' + short.length + ' из ' + s.materials.length + '</b>' + short.map(m =>
          '<div class="row"><span>' + esc(m.name) + ' <span class="dim">· ' + esc(m.kind) + ', редкость ' + m.rarity + '</span></span><span>' + num(m.have) + ' из ' + num(m.need) + '</span></div>' + EngineerPlan.trade(m)).join('') +
        [...new Set(short.map(m => m.kind))].map(kind => '<div class="dim" style="font-size:12px;margin-top:4px">' + esc(kind[0].toUpperCase() + kind.slice(1)) + ' добывают: ' + esc(short.find(m => m.kind === kind).where) + '.</div>').join('') +
        [...new Set(short.map(m => m.type))].filter(Boolean).map(type => '<div class="s3d" style="margin:6px 0 0"><button data-trader="' + type + '">Где торговцы: ' + ({ Raw: 'сырьё', Manufactured: 'детали', Encoded: 'данные' })[type] + '</button></div>' + places(found(type))).join('') +
        (have ? '<details data-have style="margin-top:6px"><summary>Уже собрано: ' + have + '</summary>' + s.materials.filter(m => !m.missing).map(m =>
          '<div class="row"><span>' + esc(m.name) + '</span><span>' + num(m.have) + ' из ' + num(m.need) + '</span></div>').join('') + '</details>' : '') + '</div>';
    }
    return '<section class="card"><h2>Список материалов для доработок</h2>' + body +
      '<div class="dim" style="font-size:12px;margin-top:6px">Оценка: на уровень 1 — одна попытка, на уровень 5 — пять. Обычно этого хватает с небольшим запасом. Модули Стражей и уже доработанные по другому чертежу не учитываются.</div></section>';
  }

  function create() {
    const el = document.createElement('div');
    el.innerHTML = '<section class="card"><h2>Бортинженер</h2>' +
      '<label class="dim" style="font-size:13px">Для чего нужен корабль<select data-goal style="' + field + ';margin-top:3px">' +
      Object.entries(GOALS).map(([value, name]) => '<option value="' + value + '">' + name + '</option>').join('') + '</select></label>' +
      '<label class="dim" style="font-size:13px;display:block;margin-top:8px">Дорабатывать до уровня<select data-target style="' + field + ';margin-top:3px">' +
      [5, 4, 3, 2, 1].map(n => '<option>' + n + '</option>').join('') + '</select></label>' +
      '<textarea data-question rows="2" maxlength="300" placeholder="Вопрос бортинженеру (необязательно): например, как увеличить прыжок?" aria-label="Вопрос бортинженеру" style="' + field + ';margin-top:8px;resize:vertical"></textarea>' +
      '<div class="s3d" style="margin-top:8px"><button data-ask>Разобрать с ИИ</button><button data-say-answer hidden>Озвучить ответ</button></div>' +
      '<label style="display:block;font-size:13px;margin-top:6px"><input type="checkbox" data-auto> Озвучивать ответ сразу</label>' +
      '<div data-answer role="status" aria-live="polite"></div>' +
      '<div class="dim" style="font-size:12px;margin-top:6px">По кнопке в GigaChat отправляются модель корабля, его модули, результат проверки и ваш вопрос. ИИ выбирает порядок и даёт краткую оценку, а действия берутся из проверки по данным игры; оценка и ответ на вопрос могут быть неточными. Программа в игре ничего не покупает и не меняет.</div></section>' +
      '<div data-checks></div><section class="card" data-export hidden><h2>Сборка корабля</h2><div class="s3d" style="margin:0"><button data-slef>Скопировать для EDSY</button></div>' +
      '<div class="dim" style="font-size:12px;margin-top:6px">Откройте edsy.org, нажмите Import и вставьте. Копируется запись игры о корабле со всеми модулями и доработками.</div></section>';
    const target = el.querySelector('[data-target]');
    target.value = localStorage.getItem('engineerTarget') || '5';
    if (!target.value) target.value = '5';
    const goal = el.querySelector('[data-goal]'), question = el.querySelector('[data-question]'), button = el.querySelector('[data-ask]');
    const answer = el.querySelector('[data-answer]'), list = el.querySelector('[data-checks]');
    const aloud = el.querySelector('[data-say-answer]'), auto = el.querySelector('[data-auto]');
    auto.checked = localStorage.getItem('engineerAloud') !== '0';
    let found = [], advice = [], built = null, builtFor = '';
    const exporting = el.querySelector('[data-export]');
    const places_ = new Map();                       // корабль, задача и совет -> найденные станции
    goal.value = localStorage.getItem('engineerGoal') || 'all';
    if (!goal.value) goal.value = 'all';

    const replies = new Map();                       // корабль и задача -> последний ответ ИИ
    let id = '', ready = false, signature = '', loaded = '', busy = '';
    const key = () => id + '|' + goal.value;
    const fit = ship => JSON.stringify([ship.type, ship.hull, ship.modules.map(m => [m.Slot, m.Item, m.On, m.Health, m.Engineering && m.Engineering.Level])]);

    function reply() {
      button.disabled = !ready || !!busy;
      button.textContent = busy ? 'Бортинженер изучает корабль...' : replies.has(key()) ? 'Разобрать заново' : 'Разобрать с ИИ';
      const r = replies.get(key());
      aloud.hidden = !(ready && r && r.text);
      answer.innerHTML = !r ? '' : r.error ? '<div class="warn card">' + esc(r.error) + '</div>' :
        '<div style="white-space:pre-wrap;border-top:1px solid var(--line);margin-top:8px;padding-top:8px;line-height:1.45">' + esc(r.text) + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:4px">Разбор с участием GigaChat, ' + r.time + (r.signature !== signature ? '. С тех пор оснащение изменилось, запросите разбор заново.' : '') + '</div>';
    }

    // запас материалов меняется во время игры, поэтому проверка запрашивается каждый раз, а перерисовка — только при изменениях
    async function check() {
      exporting.hidden = !ready;
      if (!ready) { list.innerHTML = loaded = ''; found = []; return; }
      const wanted = key() + signature + target.value;
      try {
        const d = await (await fetch('/engineer?goal=' + goal.value + '&target=' + target.value + (id ? '&id=' + id : ''))).json();
        if (wanted !== key() + signature + target.value) return;
        found = d.checks;
        advice = (d.advice || {}).items || [];
        const next = '<section class="card"><h2>Проверка по данным игры</h2><div class="s3d" style="margin:0 0 6px"><button data-say-checks>Озвучить проверку</button></div>' + d.checks.map(c =>
          '<div style="border-top:1px solid var(--line);padding:7px 0"><span class="tag" style="color:' + (COLOR[c.tag] || 'inherit') + '">' + esc(c.tag) + '</span> <b>' + esc(c.title) +
          '</b><div class="dim" style="font-size:13px">' + esc(c.text) + '</div></div>').join('') + '</section>' + advices(d.advice, title => places_.get(key() + '|' + title), workshops(d.workshops, d.from), (d.plan || {}).stored) +
          (d.plan ? EngineerPlan.plan(d.plan, builtFor === key() ? built : null, copy, far, { goal: goal.value, target: target.value }, GOALS) : '<div class="warn card">Файл plan.json повреждён, он не изменён.</div>') +
          shopping(d.shopping, type => places_.get(key() + '|trader ' + type));
        if (next === loaded) return;
        const opened = list.querySelector('[data-have]')?.open, others = list.querySelector('[data-other]')?.open, shown = list.querySelector('[data-keep]')?.open;
        list.innerHTML = loaded = next;
        if (opened && list.querySelector('[data-have]')) list.querySelector('[data-have]').open = true;
        if (others && list.querySelector('[data-other]')) list.querySelector('[data-other]').open = true;
        if (shown && list.querySelector('[data-keep]')) list.querySelector('[data-keep]').open = true;
      } catch {}
    }

    goal.addEventListener('change', () => { localStorage.setItem('engineerGoal', goal.value); reply(); check(); });
    target.addEventListener('change', () => { localStorage.setItem('engineerTarget', target.value); check(); });
    button.addEventListener('click', async () => {
      const asked = key(), at = signature;
      busy = asked; replies.delete(asked); reply();
      let r;
      try {
        const res = await fetch('/engineer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, goal: goal.value, question: question.value }) });
        r = await res.json();
      } catch { r = { error: 'Нет связи с программой.' }; }
      busy = '';
      replies.set(asked, { ...r, signature: at, time: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) });
      reply();
      // сразу читается только ответ о том корабле и задаче, что ещё на экране
      if (auto.checked && r.text && asked === key() && el.offsetParent) say([r.text]);
    });
    aloud.addEventListener('click', () => { const r = replies.get(key()); if (r && r.text) say([r.text]); });
    auto.addEventListener('change', () => localStorage.setItem('engineerAloud', auto.checked ? '1' : '0'));
    const post = async (address, body) => {
      try {
        const res = await fetch(address, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, goal: goal.value, ...body }) });
        return await res.json();
      } catch { return { error: 'Нет связи с программой.' }; }
    };
    async function look(name, body) {
      const asked = key() + '|' + name;
      if ((places_.get(asked) || {}).busy) return;
      places_.set(asked, { busy: true }); check();
      places_.set(asked, await post('/stations', { ...body, opts: EngineerPlan.options() }));
      check();
    }
    list.addEventListener('click', async e => {
      const { copy: text, buy: n, trader, drop } = e.target.dataset;
      if (text !== undefined) {
        const b = e.target;
        try { await navigator.clipboard.writeText(text); b.textContent = 'Скопировано'; }
        catch { b.textContent = 'Не скопировалось'; }
        setTimeout(() => { b.textContent = text; }, 1200);
      }
      if (n !== undefined && advice[n]) look(advice[n].title, { item: advice[n].title });
      if (trader) look('trader ' + trader, { trader });
      if (e.target.dataset.retarget !== undefined) { built = null; await post('/plan', { materials: true, target: target.value }); check(); }
      if (drop) { built = null; await post('/plan', { drop }); check(); }
      if (e.target.dataset.route !== undefined && !(built && built.busy && builtFor === key())) {
        const asked = key();
        built = { busy: true }; builtFor = asked; check();
        const way = await post('/route', { opts: EngineerPlan.options() });
        if (builtFor === asked) built = way;
        check();
      }
    });
    list.addEventListener('change', async e => {
      const { plan: n, filter } = e.target.dataset;
      if (e.target.dataset.mats !== undefined) { built = null; await post('/plan', { materials: e.target.checked, target: target.value }); check(); }
      if (filter) { EngineerPlan.setFilter(e.target); places_.clear(); built = null; check(); }
      if (n !== undefined && advice[n]) {
        built = null;
        const r = await post('/plan', { item: advice[n].title, on: e.target.checked });
        if (r.error) answer.innerHTML = '<div class="warn card">' + esc(r.error) + '</div>';
        check();
      }
    });
    el.querySelector('[data-slef]').addEventListener('click', async e => {
      const b = e.target;
      try {
        const data = await (await fetch('/slef' + (id ? '?id=' + id : ''))).json();
        if (data.error) throw new Error(data.error);
        await navigator.clipboard.writeText(JSON.stringify(data));
        b.textContent = 'Скопировано';
      } catch { b.textContent = 'Не скопировалось'; }
      setTimeout(() => { b.textContent = 'Скопировать для EDSY'; }, 1500);
    });
    list.addEventListener('click', e => { if (e.target.dataset.sayChecks !== undefined) say(found.map(c => c.title + '. ' + c.text)); });

    return {
      el,
      // chosen — значение списка кораблей: пусто для нынешнего
      update(d, chosen) {
        const next = d.ship && !d.catalog && d.ship.modules.length ? fit(d.ship) : '';
        const changed = chosen !== id || next !== signature;
        id = chosen; signature = next; ready = !!next;
        if (!ready) {
          button.disabled = true; button.textContent = 'Разобрать с ИИ'; aloud.hidden = true; exporting.hidden = true; loaded = ''; list.innerHTML = ''; found = [];
          answer.innerHTML = '<div class="dim" style="margin-top:8px">' + (d.catalog ? 'Это пустая модель. Выберите сверху свой корабль из списка «Ваш флот».' : 'Данных об оснащении пока нет. Запустите игру и сядьте в корабль.') + '</div>';
          return;
        }
        if (changed) reply();
        check();
      }
    };
  }
  return { create };
})();
