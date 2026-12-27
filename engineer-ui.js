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
  // конкретные замены с расчётом
  function advices(a) {
    if (!a || !a.items.length) return '';
    const s = a.summary;
    return '<section class="card"><h2>Советы по энергии и оснащению</h2>' + a.items.map((x, i) =>
      '<div style="' + block + '"><b>' + (i + 1) + '. ' + esc(x.title) + '</b> <span class="tag">' + esc(x.tag) + '</span><div class="dim" style="font-size:13px">' + esc(x.why) + '</div>' +
      x.rows.map(([name, value]) => line(name, esc(value))).join('') + '</div>').join('') +
      (s ? '<div style="' + block + '"><b>Итог замен без пунктов «по желанию»</b>' + s.rows.map(([name, value]) => line(name, esc(value))).join('') +
        (!s.known ? '' : '<div class="' + (s.fits && s.safe ? 'ready' : 'warn card') + '" style="margin-top:6px">' + (!s.fits ? 'Мощности реактора не хватит.' : s.safe
          ? 'Энергии хватает, и при разрушенном реакторе двигатели, щит и прыжок продолжат работать, если расставить приоритеты по подсказкам.'
          : 'Энергии хватает, но при разрушенном реакторе приоритеты 1 и 2 не поместятся в половину мощности.') + '</div>') + '</div>' : '') +
      '<div class="dim" style="font-size:12px;margin-top:6px">Расчёт по таблицам сообщества, цены без скидок. Программа в игре ничего не покупает и не меняет.</div></section>';
  }
  // чего не хватает для доработок
  function shopping(s) {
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
          '<div class="row"><span>' + esc(m.name) + ' <span class="dim">· ' + esc(m.kind) + ', редкость ' + m.rarity + '</span></span><span>' + num(m.have) + ' из ' + num(m.need) + '</span></div>').join('') +
        [...new Set(short.map(m => m.kind))].map(kind => '<div class="dim" style="font-size:12px;margin-top:4px">' + esc(kind[0].toUpperCase() + kind.slice(1)) + ' добывают: ' + esc(short.find(m => m.kind === kind).where) + '. Излишки можно обменять у торговца материалами.</div>').join('') +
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
      '<div data-checks></div>';
    const target = el.querySelector('[data-target]');
    target.value = localStorage.getItem('engineerTarget') || '5';
    if (!target.value) target.value = '5';
    const goal = el.querySelector('[data-goal]'), question = el.querySelector('[data-question]'), button = el.querySelector('[data-ask]');
    const answer = el.querySelector('[data-answer]'), list = el.querySelector('[data-checks]');
    const aloud = el.querySelector('[data-say-answer]'), auto = el.querySelector('[data-auto]');
    auto.checked = localStorage.getItem('engineerAloud') !== '0';
    let found = [];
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
      if (!ready) { list.innerHTML = loaded = ''; found = []; return; }
      const wanted = key() + signature + target.value;
      try {
        const d = await (await fetch('/engineer?goal=' + goal.value + '&target=' + target.value + (id ? '&id=' + id : ''))).json();
        if (wanted !== key() + signature + target.value) return;
        found = d.checks;
        const next = '<section class="card"><h2>Проверка по данным игры</h2><div class="s3d" style="margin:0 0 6px"><button data-say-checks>Озвучить проверку</button></div>' + d.checks.map(c =>
          '<div style="border-top:1px solid var(--line);padding:7px 0"><span class="tag" style="color:' + (COLOR[c.tag] || 'inherit') + '">' + esc(c.tag) + '</span> <b>' + esc(c.title) +
          '</b><div class="dim" style="font-size:13px">' + esc(c.text) + '</div></div>').join('') + '</section>' + advices(d.advice) + shopping(d.shopping);
        if (next === loaded) return;
        const opened = list.querySelector('[data-have]')?.open;
        list.innerHTML = loaded = next;
        if (opened && list.querySelector('[data-have]')) list.querySelector('[data-have]').open = true;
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
    list.addEventListener('click', e => { if (e.target.dataset.sayChecks !== undefined) say(found.map(c => c.title + '. ' + c.text)); });

    return {
      el,
      // chosen — значение списка кораблей: пусто для нынешнего
      update(d, chosen) {
        const next = d.ship && !d.catalog && d.ship.modules.length ? fit(d.ship) : '';
        const changed = chosen !== id || next !== signature;
        id = chosen; signature = next; ready = !!next;
        if (!ready) {
          button.disabled = true; button.textContent = 'Разобрать с ИИ'; aloud.hidden = true; loaded = ''; list.innerHTML = ''; found = [];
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
