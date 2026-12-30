// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Разведка»: план по системе, маршрут впереди, итоги вылета, фильтры тел и карточки, которые подстраиваются под обстановку.
(() => {
  const stack = $('stack');
  const read = (key, spare) => { try { return JSON.parse(localStorage.getItem(key)) ?? spare; } catch { return spare; } };
  const store = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const num = (n, d = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: d });
  const word = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  const time = m => m < 60 ? m + ' мин' : Math.floor(m / 60) + ' ч' + (m % 60 ? ' ' + m % 60 + ' мин' : '');
  const span = (a, b) => Math.round(a / 1e5) === Math.round(b / 1e5) ? cr(b) : a ? cr(a) + ' – ' + cr(b) : 'до ' + cr(b);

  const style = document.createElement('style');
  style.textContent = `
    #stack{display:block}
    .fold{position:relative;background:var(--card);border:1px solid var(--line);border-radius:10px;margin-top:10px}
    .fold[hidden]{display:none}
    .fold.pinned{border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
    .fold>details>summary{list-style:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:8px 52px 8px 12px;color:var(--text);font-weight:600;border-radius:10px}
    .fold>details>summary::-webkit-details-marker{display:none}
    .fold>details>summary::before{content:'';flex:none;width:7px;height:7px;border:solid var(--dim);border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .15s ease-out}
    .fold>details[open]>summary::before{transform:rotate(45deg) translate(-2px,-2px)}
    .fold>details>summary:hover{color:var(--accent)}
    .fold>details>summary small{font-weight:400;color:var(--dim);font-size:13px;overflow-wrap:anywhere}
    .fold>details>section.card{background:none;border:0;border-radius:0;margin:0;padding:0 12px 12px}
    .fold>details>section>h2:first-child{display:none}
    .fold>.pin{position:absolute;top:6px;right:6px;width:34px;height:32px;padding:0;display:grid;place-items:center;background:none;border-color:transparent;color:var(--dim)}
    .fold>.pin:hover{color:var(--accent);border-color:var(--line)}
    .fold>.pin[aria-pressed=true]{color:var(--accent)}
    .fold>.pin[aria-pressed=true] path{fill:currentColor}
    .modes{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px;font-size:13px;color:var(--dim)}
    .modes button,.tools button{min-height:32px;font-size:13px}
    .sum{font-size:16px;line-height:1.35;margin:0 0 8px}
    .sum b{color:var(--accent)}
    .steps{list-style:none;margin:10px 0 0;padding:0}
    .steps>li{position:relative;padding:0 0 12px 34px}
    .steps>li:not(:last-child)::after{content:'';position:absolute;left:11px;top:26px;bottom:2px;width:2px;background:var(--line)}
    .steps .no{position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:13px;border:1px solid var(--dim);color:var(--dim)}
    .steps .now>.no{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:700}
    .steps .ok>.no{border-color:var(--bio);color:var(--bio)}
    .steps .ok>div:nth-child(2){color:var(--dim)}
    .steps .top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px}
    .steps .top b+span{color:var(--dim)}
    .steps .pay{white-space:nowrap}
    .steps .sub{display:flex;gap:7px;font-size:13px;margin-top:3px}
    .steps .sub i{font-style:normal;flex:none;width:14px;color:var(--dim)}
    .steps .sub.ok{color:var(--dim)}
    .steps .sub.ok i{color:var(--bio)}
    .steps .meta{color:var(--dim);font-size:13px}
    .bad{color:var(--bad)} .steps .bad{white-space:nowrap}
    .tools{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px;align-items:center}
    .tools label{margin:0;display:flex;align-items:center;gap:6px;color:var(--dim);font-size:13px}
    .tools select{background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font:inherit;font-size:13px;min-height:32px}
    .hop{border-top:1px solid var(--line);padding:8px 0;display:grid;grid-template-columns:26px minmax(0,1fr);gap:0 6px}
    .hop:first-of-type{border-top:0}
    .hop>span:first-child{color:var(--dim)}
    .hop .copy{white-space:normal;text-align:left;overflow-wrap:anywhere}
    .hop .copy::after{content:none}
    .hop .line{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center}
    .hop .small{font-size:13px;margin-top:2px}
    .facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:12px 14px;margin:2px 0 10px}
    .facts b{display:block;font-size:17px;line-height:1.25}
    .facts small{color:var(--dim);font-size:12px}
    .note{font-size:12px;color:var(--dim);margin-top:8px}
    .strip{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px 12px}
    #refuel #find{margin-bottom:8px}
    @media (prefers-reduced-motion:reduce){.fold>details>summary::before{transition:none}}
  `;
  document.head.append(style);

  /* ---------- карточки: порядок и раскрытие по обстановке ---------- */
  const TITLES = { steps: 'План по системе', way: 'Маршрут впереди', radar: 'Сбор образцов', ruler: 'Расстояния', chart: 'Цена по родам', photos: 'Как выглядят растения',
    seek: 'Что искать на планете', materials: 'Материалы', signals: 'Сигналы в системе', refuel: 'Заправка', bodyList: 'Тела системы', flightlog: 'Итоги вылета' };
  const ORDER = {
    space: ['steps', 'way', 'bodyList', 'ruler', 'signals', 'refuel', 'radar', 'seek', 'chart', 'photos', 'materials', 'flightlog'],
    planet: ['radar', 'steps', 'seek', 'photos', 'chart', 'materials', 'bodyList', 'ruler', 'signals', 'way', 'refuel', 'flightlog'],
    surface: ['radar', 'seek', 'photos', 'steps', 'chart', 'materials', 'bodyList', 'ruler', 'signals', 'way', 'refuel', 'flightlog']
  };
  const OPEN = { space: ['steps', 'way', 'bodyList'], planet: ['radar', 'steps', 'seek'], surface: ['radar', 'seek', 'photos'] };
  const NAMES = { space: 'полёт', planet: 'у планеты', surface: 'на поверхности' };
  const PIN = '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 2h5l-.7 4.5L12 9H4l2.2-2.5zM8 9v5"/></svg>';
  const look = read('scoutCards', {});
  look.pins = Array.isArray(look.pins) ? look.pins.filter(id => TITLES[id]) : [];
  look.open = look.open || {};
  if (look.mode !== 'auto' && !ORDER[look.mode]) look.mode = 'auto';

  const folds = {};
  for (const id of Object.keys(TITLES)) {
    const section = $(id), fold = document.createElement('div');
    fold.className = 'fold'; fold.dataset.card = id;
    fold.innerHTML = '<details><summary><span><span class="name">' + TITLES[id] + '</span> <small></small></span></summary></details><button class="pin" aria-pressed="false">' + PIN + '</button>';
    section.before(fold);
    fold.firstElementChild.append(section);
    folds[id] = fold;
  }
  const modes = document.createElement('div');
  modes.className = 'modes'; modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', 'Порядок карточек');
  stack.before(modes);

  let situation = 'space', applied = '', low = false;
  function arrange(force) {
    const now = look.mode === 'auto' ? situation : look.mode, key = now + low + look.pins;
    if (!force && key === applied) return;
    applied = key;
    const list = ORDER[now].slice();
    if (low) { list.splice(list.indexOf('refuel'), 1); list.splice(1, 0, 'refuel'); }
    const order = [...look.pins, ...list.filter(id => !look.pins.includes(id))];
    // перестановка только при настоящей перемене, чтобы не сбивать прокрутку и фокус
    if ([...stack.children].map(n => n.dataset.card).join() !== order.join()) stack.append(...order.map(id => folds[id]));
    const mine = look.open[now] || {};
    for (const id of order) {
      const pinned = look.pins.includes(id), button = folds[id].lastElementChild;
      folds[id].classList.toggle('pinned', pinned);
      folds[id].firstElementChild.open = mine[id] ?? (pinned || OPEN[now].includes(id) || (id === 'refuel' && low));
      button.setAttribute('aria-pressed', pinned);
      button.title = pinned ? 'Открепить карточку' : 'Закрепить карточку сверху';
      button.setAttribute('aria-label', button.title + ': ' + TITLES[id]);
    }
    modes.innerHTML = '<span>Карточки:</span>' + [['auto', 'сами' + (look.mode === 'auto' ? ' · ' + NAMES[situation] : '')], ...Object.entries(NAMES)]
      .map(([id, name]) => '<button data-mode="' + id + '" aria-pressed="' + (look.mode === id) + '"' + (look.mode === id ? ' class="on"' : '') + '>' + name + '</button>').join('') +
      (look.pins.length || Object.keys(look.open).length ? '<button data-mode="reset">Вернуть как было</button>' : '');
  }
  modes.addEventListener('click', e => {
    const mode = e.target.dataset.mode;
    if (!mode) return;
    if (mode === 'reset') { look.pins = []; look.open = {}; look.mode = 'auto'; } else look.mode = mode;
    store('scoutCards', look); arrange(true);
    modes.querySelector('.on').focus();
  });
  stack.addEventListener('click', e => {
    const pin = e.target.closest('.pin'), head = e.target.closest('summary');
    if (pin) {
      const id = pin.parentNode.dataset.card, now = look.mode === 'auto' ? situation : look.mode;
      const on = !look.pins.includes(id);
      look.pins = on ? [...look.pins, id] : look.pins.filter(x => x !== id);
      if (on && look.open[now]) delete look.open[now][id];                    // закреплённая карточка раскрывается
      store('scoutCards', look); arrange(true); pin.focus();
      folds[id].scrollIntoView({ block: 'nearest' });
    } else if (head && head.parentNode.parentNode.classList.contains('fold')) {
      const now = look.mode === 'auto' ? situation : look.mode;
      (look.open[now] = look.open[now] || {})[head.parentNode.parentNode.dataset.card] = !head.parentNode.open;
      store('scoutCards', look);
      if (head.parentNode.parentNode.dataset.card === 'way') setTimeout(loadWay);
      if (!modes.querySelector('[data-mode=reset]')) setTimeout(() => arrange(true));
    }
  });

  const hint = (id, text) => { const n = folds[id].querySelector('summary small'); if (n.textContent !== text) n.textContent = text; };
  // карточка без содержимого не показывается; уточнение из её заголовка уходит в строку сворачивания
  window.afterRender = d => {
    const title = id => ($(id).querySelector('h2') || { textContent: '' }).textContent;
    for (const id of Object.keys(TITLES)) folds[id].hidden = $(id).hidden;
    hint('chart', title('chart').split(' · ')[1] || ''); hint('photos', title('photos').split(' · ')[1] || '');
    hint('seek', d.seek ? d.seek.name + (d.seek.signals ? ' · ' + d.seek.done + ' из ' + d.seek.signals : '') : '');
    hint('radar', d.radar ? d.radar.title + ' · ' + d.radar.count + ' из 3' : '');
    hint('signals', d.signals.length ? String(d.signals.length) : '');
    hint('bodyList', d.bodies.length ? (title('bodyList').match(/\((.*)\)/) || [])[1] || '' : '');
    low = !d.away && d.fuel != null && d.fuel < 30;
    hint('refuel', low ? 'топлива ' + d.fuel + '%' : '');
    arrange();
  };

  /* ---------- план по системе ---------- */
  let order = read('scoutOrder', 'rate') === 'near' ? 'near' : 'rate', data = null, way = null, added = '';
  const mark = (ok, text) => '<div class="sub' + (ok ? ' ok' : '') + '"><i>' + (ok ? '✓' : '○') + '</i><span>' + text + '</span></div>';
  function taskHtml(x, n, now) {
    const life = x.life, map = x.map;
    return '<li class="' + (now ? 'now' : '') + '"><span class="no">' + n + '</span><div class="top"><span><b>' + esc(x.name) + '</b> <span>' + esc(kind(x)) + (x.here ? ' · вы здесь' : '') + '</span></span><span class="pay">' + span(x.low, x.high) + '</span></div>' +
      '<div class="meta">' + num(x.ls) + ' св. сек' + (x.fly >= 30 ? ' · лететь ≈ ' + time(Math.max(1, Math.round(x.fly / 60))) : '') + ' · всего ≈ ' + time(x.minutes) + ' · ≈ ' + cr(x.rate) + ' в минуту' +
      (x.gravity > 1 ? ' · <span class="bad">' + num(x.gravity, 1) + ' g</span>' : '') + '</div>' +
      (map ? mark(map.done, 'Картографировать' + (map.done ? '' : map.value ? ', + ' + cr(map.value) : ', чтобы узнать роды')) : '') +
      (life ? mark(!life.left, 'Сесть и собрать ' + (life.total - life.left ? 'ещё ' : '') + life.left + ' ' + word(life.left, 'вид', 'вида', 'видов') + (life.known ? ': ' : ', возможны: ') +
        esc(life.genera.filter(g => !g.done).map(g => g.name.toLowerCase()).join(', ')) + (life.bonus ? ' <span class="bio">награда ×5</span>' : '')) : '') + '</li>';
  }
  function planHtml(p) {
    if (!p.system) return '';
    const [honk, fss] = p.steps, tasks = p.tasks, all = p.steps.length && honk.done && fss.done;
    if (!honk) return '';
    const next = way && way.list[0];
    let n = 0, html = '<h2>План по системе</h2><p class="sum">' + (tasks.length ? 'Стоит задержаться: <b>' + span(p.low, p.high) + ' кр</b> примерно за ' + time(p.minutes) + '.' :
      !all ? 'Ценное пока не найдено: система изучена не вся.' : p.done.length ? 'Всё ценное здесь сделано, можно лететь дальше.' : 'Дорогих планет и ценной жизни здесь нет, можно лететь дальше.') + '</p>';
    if (tasks.length > 1) html += '<div class="tools" role="group" aria-label="Порядок целей">' + [['rate', 'Выгоднее за минуту'], ['near', 'Сначала ближние']].map(([id, name]) =>
      '<button data-sc="order" data-order="' + id + '" aria-pressed="' + (order === id) + '"' + (order === id ? ' class="on"' : '') + '>' + name + '</button>').join('') + '</div>';
    let now = true;
    const simple = (s, title, about) => {
      const mine = !s.done && now;
      if (mine) now = false;
      return '<li class="' + (s.done ? 'ok' : mine ? 'now' : '') + '"><span class="no">' + (s.done ? '✓' : ++n) + '</span><div>' + title + '</div>' + (about ? '<div class="meta">' + about + '</div>' : '') + '</li>';
    };
    html += '<ol class="steps">' + (all ? '' : simple(honk, 'Гудок', honk.done ? '' : 'Покажет, сколько тел в системе') +
      simple(fss, 'Сканирование системы (FSS)', fss.done ? '' : fss.count ? 'Найдено ' + fss.known + ' из ' + fss.count : 'Найдёт планеты и сигналы жизни')) +
      tasks.map(t => { const mine = now; now = false; return taskHtml(t, ++n, mine); }).join('') +
      (all && !tasks.length && next ? '<li class="now"><span class="no">→</span><div>Дальше по маршруту: <button class="copy" data-copy="' + esc(next.name) + '">' + esc(next.name) + '</button></div></li>' : '') + '</ol>';
    if (p.done.length) html += '<div class="ready">✓ Готово: ' + p.done.map(x => esc(x.name)).join(', ') + '</div>';
    html += '<div class="tools" style="margin:10px 0 0"><button data-sc="map">Показать на карте</button>' + (data.pos ? '<button data-sc="back">' + (added === p.system ? 'Добавлено в экспедицию' : 'В экспедицию: вернуться сюда') + '</button>' : '') + '</div>' +
      (tasks.length ? '<div class="note">Время приблизительное: перелёты и сбор оценены ' + (p.learned ? 'по вашим журналам' : 'по среднему темпу') + '. В план попадают планеты от ' + cr(p.limits.planet) + ' и жизнь от ' + cr(p.limits.life) + ', пороги меняются в настройках.</div>' : '');
    return html;
  }

  /* ---------- маршрут впереди ---------- */
  function wayHtml(r) {
    let html = '<h2>Маршрут впереди</h2>';
    if (!r.list.length) return html + '<div class="dim">Маршрут не проложен или вы уже на месте. Проложите его на карте галактики в игре, и здесь появятся следующие системы.</div>';
    html += '<div class="dim">' + (r.fuel ? 'Ближайшая заправка: ' + (r.fuel === 1 ? 'в следующей системе' : 'через ' + r.fuel + ' ' + word(r.fuel, 'прыжок', 'прыжка', 'прыжков')) : '<span class="bad">До конца маршрута заправочных звёзд нет</span>') + '.</div>';
    const row = (x, i) => {
      const b = x.base, rich = b ? b.rich.map(y => esc(y.name) + ' · ' + esc(kind(y).toLowerCase()) + (y.terraformable ? ', терраформируемая' : '') + ' · ≈ ' + cr(y.value)) : [];
      return '<div class="hop"><span>' + (i + 1) + '.</span><div><div class="line"><button class="copy" data-copy="' + esc(x.name) + '" title="Скопировать">' + esc(x.name) + '</button><span class="dim">' + num(x.jump, 1) + ' св. лет</span>' +
        '<span class="' + (x.scoop ? 'bio' : 'bad') + '">' + esc(x.star || '?') + (x.scoop ? ' · заправка' : ' · не заправиться') + '</span>' + (x.visits ? '<span class="tag">вы здесь были</span>' : '') + '</div>' +
        (rich.length ? '<div class="small">' + rich.join('<br>') + '</div>' : '') + (b && b.life ? '<div class="small bio">Планет с жизнью: ' + b.life + '</div>' : '') +
        (b && !rich.length && !b.life ? '<div class="small dim">' + (b.count ? 'По базе ничего ценного' : x.visits ? 'В базе нет данных' : 'В базе нет данных: возможно, вы будете первым') + '</div>' : '') +
        (i < r.ahead && !b ? '<div class="small dim">' + (x.failed ? 'База сейчас не отвечает' : 'Проверяю по базе...') + '</div>' : '') +
        (rich.length || (b && b.life) || x.visits ? '<div class="tools" style="margin:6px 0 0">' + (x.visits ? '<button data-sc="see" data-name="' + esc(x.name) + '">Показать на карте</button>' : '') +
          '<button data-sc="goal" data-name="' + esc(x.name) + '" data-pos="' + x.pos.join(',') + '">В экспедицию</button></div>' : '') + '</div></div>';
    };
    html += r.list.slice(0, r.ahead).map(row).join('');
    if (r.list.length > r.ahead) html += spoiler('way/rest', 'Остальные: ' + (r.total - r.ahead), r.list.slice(r.ahead).map((x, i) => row(x, i + r.ahead)).join('') + (r.total > r.list.length ? '<div class="dim">Показаны первые ' + r.list.length + '.</div>' : ''), 'plain');
    return html + '<div class="note">Пока карточка раскрыта, ближайшие ' + r.ahead + ' систем проверяются по открытой базе Spansh. Цены оценочные, для уже открытых планет.</div>';
  }

  /* ---------- итоги вылета ---------- */
  function logHtml(s) {
    if (!s) return '';
    const fact = (value, label) => value && value !== '0' ? '<div><b>' + value + '</b><small>' + label + '</small></div>' : '';
    const facts = fact(num(s.jumps), word(s.jumps, 'прыжок', 'прыжка', 'прыжков') + (s.distance ? ', ' + num(s.distance) + ' св. лет' : '')) + fact(num(s.bodies), 'впервые открыто тел' + (s.systems ? ', систем: ' + s.systems : '')) +
      fact(num(s.mapped), word(s.mapped, 'планета картографирована', 'планеты картографированы', 'планет картографировано')) + fact(num(s.samples), word(s.samples, 'вид собран', 'вида собрано', 'видов собрано')) +
      fact(num(s.landings), word(s.landings, 'посадка', 'посадки', 'посадок')) + (s.gathered ? fact('≈ ' + cr(s.gathered), 'данных собрано') : '') + (s.earned ? fact(cr(s.earned), 'заработано на сдаче') : '');
    return '<h2>Итоги вылета</h2><div class="dim" style="margin-bottom:8px">Начало ' + new Date(s.from).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + ', длится ' + time(s.minutes) + '</div>' +
      (facts ? '<div class="facts">' + facts + '</div>' : '<div class="dim">Пока только взлетаем.</div>') + (s.species.length ? '<div class="dim">Собрано: ' + esc(s.species.join(', ')) + '</div>' : '') +
      '<div class="tools" style="margin:10px 0 0"><button data-sc="draft">Открыть черновик для дневника</button></div><div class="note">Запись появится в дневнике только после вашего одобрения.</div>';
  }

  function paint() {
    if (!data) return;
    const p = data.plan;
    put('steps', planHtml(p));
    $('verdict').hidden = !$('steps').hidden;
    hint('steps', p.tasks.length ? 'целей: ' + p.tasks.length + ' · до ' + cr(p.high) : p.steps.length && p.steps.every(s => s.done) ? 'сделано' : '');
    put('flightlog', logHtml(data.session));
    hint('flightlog', data.session ? time(data.session.minutes) + (data.session.gathered ? ' · ≈ ' + cr(data.session.gathered) : '') : '');
    if (way) { put('way', wayHtml(way)); hint('way', way.total ? way.total + ' ' + word(way.total, 'прыжок', 'прыжка', 'прыжков') + ' · ' + num(way.distance) + ' св. лет' : 'нет'); }
    for (const id of ['steps', 'way', 'flightlog']) folds[id].hidden = $(id).hidden;
  }
  const visible = () => !document.hidden && !$('scout').hidden;
  async function load() {
    try { data = await (await fetch('/scout?order=' + order)).json(); } catch { return; }
    situation = data.situation;
    arrange(); paint();
  }
  // к базе обращаемся, только пока карточка маршрута на виду
  async function loadWay() {
    try { way = await (await fetch('/scout/route?look=' + (visible() && folds.way.firstElementChild.open ? 1 : 0))).json(); } catch { return; }
    paint();
  }
  setInterval(() => { if (visible()) load(); }, 2000);
  setInterval(() => { if (visible()) loadWay(); }, 5000);

  /* ---------- фильтры тел ---------- */
  const worthy = (b, s) => (!b.star && b.map >= s.minPlanet) || (!!b.prediction && b.prediction.max * (b.prediction.bonus ? 5 : 1) >= s.minBio);
  const TESTS = {
    rich: ['Ценные', worthy], life: ['С жизнью', b => b.bio > 0], land: ['Можно сесть', b => b.landable],
    left: ['Не закончено', (b, s) => b.base || (!b.cls && !b.star) || (!!b.cls && !b.mapped && b.map >= s.minPlanet) || b.bio > b.done]
  };
  const pick = read('scoutBodies', {});
  pick.on = Array.isArray(pick.on) ? pick.on.filter(id => TESTS[id]) : [];
  if (!['value', 'near'].includes(pick.sort)) pick.sort = 'main';
  const price = b => (b.star ? b.scan : b.map || 0) + (b.prediction ? b.prediction.max * (b.prediction.bonus ? 5 : 1) : 0);
  window.pickBodies = (list, d) => {
    put('bodyTools', list.length ? '<div class="tools">' + Object.entries(TESTS).map(([id, [name, test]]) => '<button data-sc="filter" data-id="' + id + '" aria-pressed="' + pick.on.includes(id) + '"' + (pick.on.includes(id) ? ' class="on"' : '') + '>' +
      name + ' ' + list.filter(b => test(b, d.settings)).length + '</button>').join('') + (pick.on.length ? '<button data-sc="filter" data-id="">Показать все</button>' : '') +
      '<label>Сначала <select data-sc="sort" aria-label="Порядок тел">' + [['main', 'важные'], ['value', 'дорогие'], ['near', 'ближние']].map(([id, name]) => '<option value="' + id + '"' + (pick.sort === id ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></label></div>' : '');
    const out = list.filter(b => pick.on.every(id => TESTS[id][1](b, d.settings)));
    return pick.sort === 'value' ? out.sort((a, b) => price(b) - price(a)) : pick.sort === 'near' ? out.sort((a, b) => a.ls - b.ls) : out;
  };
  $('bodyTools').addEventListener('change', e => { if (e.target.dataset.sc === 'sort') { pick.sort = e.target.value; store('scoutBodies', pick); window.redraw(); $('bodyTools').querySelector('select').focus(); } });

  /* ---------- кнопки ---------- */
  $('scout').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.copy !== undefined && stack.contains(b)) {
      try { await navigator.clipboard.writeText(d.copy); } catch { return; }
      b.textContent = 'Скопировано'; setTimeout(() => { b.textContent = d.copy; }, 1200);
    } else if (d.sc === 'order') { order = d.order; store('scoutOrder', order); await load(); const n = $('steps').querySelector('[data-order=' + order + ']'); if (n) n.focus(); }
    else if (d.sc === 'filter') {
      pick.on = !d.id ? [] : pick.on.includes(d.id) ? pick.on.filter(x => x !== d.id) : [...pick.on, d.id];
      store('scoutBodies', pick); window.redraw();
      const n = $('bodyTools').querySelector('[data-id="' + d.id + '"]') || $('bodyTools').querySelector('button'); if (n) n.focus();
    } else if (d.sc === 'map') window.showSystem(data.plan.system);
    else if (d.sc === 'see') window.showSystem(d.name);
    else if (d.sc === 'back') { try { await window.expedition.add(data.plan.system, data.pos); added = data.plan.system; paint(); } catch { b.textContent = 'Не получилось'; } }
    else if (d.sc === 'goal') { try { await window.expedition.add(d.name, d.pos.split(',').map(Number)); b.textContent = 'Добавлено'; } catch { b.textContent = 'Не получилось'; } }
    else if (d.sc === 'draft') {
      if (window.solo && window.solo !== 'diary') window.open('/?window=diary&period=session', 'razvedchik-diary', 'popup,width=700,height=900');
      else window.diaryDraft('session');
    } else if (d.sc === 'unsold') {
      if (window.solo && window.solo !== 'map') { window.open('/?window=map&open=unsold', 'razvedchik-map', 'popup,width=1100,height=900'); return; }
      showUnsold();
    }
  });
  function showUnsold() {
    document.querySelector('[data-tab=map]').click();
    document.querySelector('[data-part=map]').click();
    if ($('mxcards').hidden) document.querySelector('[data-scope=galaxy]').click();
    window.expedition.open('unsold');
  }
  const query = new URLSearchParams(location.search);
  addEventListener('load', () => {
    if (query.get('open') === 'unsold') showUnsold();
    if (window.solo === 'diary' && query.get('period') === 'session') window.diaryDraft('session');
  });
  for (const id of ['steps', 'way', 'flightlog']) $(id).addEventListener('toggle', e => { const k = e.target.dataset.key; if (k) e.target.open ? open.add(k) : open.delete(k); }, true);

  arrange(true);
  load(); loadWay();
})();
