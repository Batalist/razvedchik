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

  function create() {
    const el = document.createElement('div');
    el.innerHTML = '<section class="card"><h2>Бортинженер</h2>' +
      '<label class="dim" style="font-size:13px">Для чего нужен корабль<select data-goal style="' + field + ';margin-top:3px">' +
      Object.entries(GOALS).map(([value, name]) => '<option value="' + value + '">' + name + '</option>').join('') + '</select></label>' +
      '<textarea data-question rows="2" maxlength="300" placeholder="Вопрос бортинженеру (необязательно): например, как увеличить прыжок?" aria-label="Вопрос бортинженеру" style="' + field + ';margin-top:8px;resize:vertical"></textarea>' +
      '<div class="s3d" style="margin-top:8px"><button data-ask>Разобрать с ИИ</button><button data-say-answer hidden>Озвучить ответ</button></div>' +
      '<label style="display:block;font-size:13px;margin-top:6px"><input type="checkbox" data-auto> Озвучивать ответ сразу</label>' +
      '<div data-answer role="status" aria-live="polite"></div>' +
      '<div class="dim" style="font-size:12px;margin-top:6px">По кнопке в GigaChat отправляются модель корабля, его модули, результат проверки и ваш вопрос. ИИ выбирает порядок и даёт краткую оценку, а действия берутся из проверки по данным игры; оценка и ответ на вопрос могут быть неточными. Программа в игре ничего не покупает и не меняет.</div></section>' +
      '<div data-checks></div>';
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

    async function check() {
      const wanted = key() + signature;
      if (wanted === loaded) return;
      loaded = wanted;
      if (!ready) { list.innerHTML = ''; found = []; return; }
      try {
        const d = await (await fetch('/engineer?goal=' + goal.value + (id ? '&id=' + id : ''))).json();
        if (wanted !== key() + signature) return;
        found = d.checks;
        list.innerHTML = '<section class="card"><h2>Проверка по данным игры</h2><div class="s3d" style="margin:0 0 6px"><button data-say-checks>Озвучить проверку</button></div>' + d.checks.map(c =>
          '<div style="border-top:1px solid var(--line);padding:7px 0"><span class="tag" style="color:' + (COLOR[c.tag] || 'inherit') + '">' + esc(c.tag) + '</span> <b>' + esc(c.title) +
          '</b><div class="dim" style="font-size:13px">' + esc(c.text) + '</div></div>').join('') + '</section>';
      } catch { loaded = ''; }
    }

    goal.addEventListener('change', () => { localStorage.setItem('engineerGoal', goal.value); reply(); check(); });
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
