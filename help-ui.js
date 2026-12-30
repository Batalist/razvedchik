// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Помощь»: темы, поиск, справка о текущей вкладке и озвучка голосом штурмана. Тексты лежат в help-text.js.
(() => {
  const { groups, topics, tasks, parts, tabs: OF_TAB } = window.HELP;
  const byId = Object.fromEntries(topics.map(t => [t.id, t]));
  const tabs = document.getElementById('tabs');
  tabs.insertAdjacentHTML('beforeend', '<button data-tab="help">Помощь</button>');
  document.head.insertAdjacentHTML('beforeend', `<style>
    body:has(#help:not([hidden])) main{max-width:980px}
    #help [hidden]{display:none!important}
    #help{line-height:1.55}
    #help .hp-frame{display:grid;grid-template-columns:minmax(0,1fr);gap:0 20px;margin-top:10px}
    #help .hp-side{min-width:0}
    #hpfind{width:100%;border-radius:8px;padding:8px 10px}
    #hpfind::placeholder{color:var(--dim);opacity:1}
    #hpall{width:100%;min-height:38px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-radius:8px;text-align:left}
    #hpall svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;transition:transform .15s}
    #hpall[aria-expanded=true] svg{transform:rotate(180deg)}
    #hpnav{display:none;margin-top:6px}
    #hpnav.open{display:block}
    #hpnav h3{font-size:13px;font-weight:600;color:var(--text);margin:14px 0 2px;padding:0 10px}
    #hpnav button{display:block;width:100%;min-height:32px;padding:5px 10px;text-align:left;line-height:1.35;background:none;border-color:transparent;border-radius:8px;color:var(--dim)}
    #hpnav button:hover{color:var(--text);background:var(--card)}
    #hpnav button[aria-current]{background:color-mix(in srgb,var(--accent) 14%,var(--card));color:var(--accent);font-weight:600}
    @media (min-width:820px){
      #help .hp-frame{grid-template-columns:220px minmax(0,1fr)}
      #help .hp-side{position:sticky;top:84px;align-self:start;display:flex;flex-direction:column;max-height:calc(100vh - 100px)}
      #hpall{display:none}
      #hpnav{display:block;overflow-y:auto;min-height:0;scrollbar-width:thin}
      #help .hp-body>section,#help .hp-body>section>.card{margin-top:0}
    }
    #help .hp-body{min-width:0}
    #help .hp-topic{padding:18px 20px 20px}
    #help h2{font-size:22px;line-height:1.25;text-transform:none;letter-spacing:0;color:var(--text);margin:0;text-wrap:balance}
    #help .hp-topic h3{font-size:16px;line-height:1.3;margin:24px 0 6px;color:var(--text)}
    #help .hp-topic :is(p,li),#help .hp-topic details{max-width:68ch;overflow-wrap:break-word;text-wrap:pretty}
    #help .hp-topic p{margin:12px 0}
    #help .hp-lead{font-size:16px}
    #help :is(ul,ol){margin:10px 0;padding-left:22px}
    #help li{margin:6px 0;padding-left:4px}
    #help li::marker{color:var(--dim)}
    #help ol>li::marker{color:var(--accent);font-weight:600}
    #help .hp-acts{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}
    #help .hp-acts button,#help .hp-fix button{min-height:36px;border-radius:8px}
    #help .hp-main{background:var(--accent);border-color:var(--accent);color:#14100a;font-weight:600}
    #help .hp-warn{padding:10px 14px;border-radius:8px;background:color-mix(in srgb,var(--accent) 12%,var(--card))}
    #help .hp-topic details{border-top:1px solid var(--line);margin:0}
    #help .hp-topic details:last-of-type{border-bottom:1px solid var(--line)}
    #help .hp-topic :not(details)+details{margin-top:18px}
    #help summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;color:var(--text);font-weight:600;list-style:none}
    #help summary::-webkit-details-marker{display:none}
    #help summary::after{content:'';flex:none;width:8px;height:8px;margin:0 6px 4px 0;border:solid var(--dim);border-width:0 1.8px 1.8px 0;transform:rotate(45deg);transition:transform .15s}
    #help details[open]>summary::after{transform:translateY(4px) rotate(225deg)}
    #help summary:hover{color:var(--accent)}
    #help details>:nth-child(2){margin-top:2px}
    #help figure{margin:16px 0;width:fit-content;max-width:100%}
    #help figure button{display:block;padding:0;border-radius:8px;overflow:hidden;cursor:zoom-in;background:none;max-width:100%}
    #help figure img{display:block;max-width:100%;max-height:440px}
    #help figcaption{font-size:13px;color:var(--dim);margin-top:6px;max-width:60ch}
    #help .hp-signs{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:8px 20px}
    #help .hp-signs li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:center;margin:0;padding:0}
    #help .hp-signs svg{width:24px;height:24px;fill:none;stroke-width:1.7;justify-self:center}
    #help .hp-signs b{justify-self:center;font:20px/1 "Segoe UI Symbol","Segoe UI",sans-serif;color:#6fb7ff}
    #help .hp-fix{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 16px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}
    #help .hp-fix:first-child{border-top:0}
    #help .hp-fix b{font-weight:600}
    #help .hp-fix p{margin:2px 0 0;grid-column:1}
    #help .hp-fix button{grid-column:2;grid-row:1/3}
    #help .hp-tasks{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:0 24px;margin-top:6px}
    #help .hp-tasks button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:8px 2px;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0}
    #help .hp-tasks button::after{content:'';flex:none;width:7px;height:7px;margin-right:4px;border:solid var(--dim);border-width:1.8px 1.8px 0 0;transform:rotate(45deg)}
    #help .hp-tasks button:hover{color:var(--accent)}
    #help .hp-hello{display:flex;gap:18px;align-items:center}
    #help .hp-hello canvas{width:104px;height:104px;flex:none;border-radius:12px;background:radial-gradient(circle,#1b2740,#070b14 75%)}
    #help .hp-hello p{margin:6px 0 0}
    #help .hp-link{display:inline;padding:0;border:0;background:none;color:var(--accent);text-align:left;text-decoration:underline;text-underline-offset:3px}
    #help .hp-next{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;margin-top:10px}
    #help .hp-next button{min-height:42px;border-radius:8px;max-width:100%;text-align:left}
    #help .hp-next button:last-child:not(:first-child){text-align:right}
    #help .hp-next .hp-only{margin-left:auto}
    #help .hp-found{display:block;width:100%;padding:12px 2px;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;line-height:1.5}
    #help .hp-found:last-child{border-bottom:0}
    #help .hp-found b{color:var(--accent)}
    #help .hp-found span{display:block;color:var(--text);max-width:72ch}
    #help .hp-found small{font-size:13px;color:var(--dim)}
    #help mark{background:color-mix(in srgb,var(--accent) 30%,transparent);color:inherit;border-radius:3px}
    #help .hp-foot{color:var(--dim);font-size:13px;margin:14px 2px}
    #help .hp-note:empty{display:none}
    #help .hp-note{color:var(--dim);font-size:13px;margin:6px 0 0}
    #help .hp-reading{background:rgba(255,154,46,.14);border-radius:4px;box-shadow:0 0 0 4px rgba(255,154,46,.14)}
    #help .hp-flash{animation:hpflash 2s ease-out}
    @keyframes hpflash{0%,50%{background:color-mix(in srgb,var(--accent) 22%,transparent)}}
    #hpbig{padding:0;border:1px solid var(--line);border-radius:10px;background:var(--bg);max-width:96vw;max-height:96vh;overflow:auto;cursor:zoom-out}
    #hpbig img{display:block;max-width:100%}
    #hpbig::backdrop{background:rgba(4,7,11,.86)}
    #hstop{position:fixed;right:12px;bottom:12px;z-index:50;border-color:var(--accent);color:var(--accent)}
    @media (max-width:560px){
      #help .hp-topic{padding:14px 14px 16px}
      #help .hp-fix{grid-template-columns:minmax(0,1fr)}
      #help .hp-fix button{grid-column:1;grid-row:auto;justify-self:start;margin-top:8px}
      #help .hp-hello canvas{width:76px;height:76px}
    }
    @media (prefers-reduced-motion:reduce){#help *,#help *::after{transition:none!important;animation:none!important}}
  </style>`);

  // значки те же, что в самой программе, остальные нарисованы для справки
  const draw = (d, color, size = 24) => '<svg viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" style="stroke:' + color + (size === 16 ? ';stroke-width:1.3' : '') + '">' + d + '</svg>';
  const line = d => '<path d="' + d + '"/>';
  const dot = color => draw('<circle cx="12" cy="12" r="6" fill="' + color + '"/>', color);
  const SIGN = {
    leaf: draw(line(LEAF), 'var(--bio)', 16), land: draw(line('M8 2v8M4.5 7L8 10.5 11.5 7M3 14h10'), 'var(--text)', 16),
    orange: draw('<rect x="3" y="7" width="18" height="10" rx="5"/>', 'var(--accent)'),
    gems: draw(line('M6 8l3 4-3 4-3-4zM13 8l3 4-3 4-3-4zM20 8l3 4-3 4-3-4z'), 'var(--accent)'),
    green: dot('var(--bio)'), red: dot('var(--bad)'), orangeDot: dot('var(--accent)'),
    dashed: draw('<circle cx="12" cy="12" r="7" stroke-dasharray="3 3.3"/>', 'var(--accent)'), grey: draw('<circle cx="12" cy="12" r="7"/>', 'var(--dim)'),
    yellow: draw('<path d="M12 5l7 7-7 7-7-7z" fill="#ffd84d"/>', '#ffd84d'), square: draw('<rect x="6" y="6" width="12" height="12"/>', '#fff'),
    ring: draw('<circle cx="12" cy="12" r="6"/>', 'var(--dim)'), dashed2: draw('<rect x="4" y="6" width="16" height="12" rx="3" stroke-dasharray="3 3"/>', 'var(--text)'),
    sprout: draw(line('M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7M12 14c0-4 3-7 8-7 0 5-3 7-8 7'), 'var(--bio)'),
    volcano: draw(line('M3 20l6-10h6l6 10zM10 6c-1-1-1-2 0-3M14 6c-1-1-1-2 0-3'), 'var(--accent)'), turn: draw(line('M7 20V10a5 5 0 0 1 10 0v6M13.500 13l3.500 3.500 3.500-3.500'), 'var(--accent)')
  };

  // в тексте оживают ссылки на другие темы, сайты и команда, которую надо скопировать
  const rich = s => esc(s)
    .replace(/(тем[аеу]) «([^»]+)»/g, (all, word, name) => { const t = topics.find(x => x.title === name); return t ? word + ' <button type="button" class="hp-link" data-topic="' + t.id + '">«' + name + '»</button>' : all; })
    .replace(/(developers\.sber\.ru|python\.org|edsy\.org)/g, '<a href="https://$1" target="_blank" rel="noopener">$1</a>')
    .replace('pip install torch', '<button type="button" class="copy" data-name="pip install torch" title="Скопировать">pip install torch</button>');
  const button = ([name, to], cls = '') => '<button type="button"' + (cls && ' class="' + cls + '"') + ' data-to="' + to + '">' + esc(name) + '</button>';
  const list = (tag, items) => '<' + tag + '>' + items.map(t => '<li data-say>' + rich(t) + '</li>').join('') + '</' + tag + '>';
  const block = b => typeof b === 'string' ? '<p data-say>' + rich(b) + '</p>'
    : b.h ? '<h3 data-say>' + esc(b.h) + '</h3>'
    : b.warn ? '<p class="hp-warn" data-say>' + rich(b.warn) + '</p>'
    : b.img ? '<figure><button type="button" data-big="' + b.img[0] + '" aria-label="Увеличить картинку"><img src="/help/' + b.img[0] + '.png" alt="' + esc(b.img[1]) + '" loading="lazy"></button><figcaption>' + esc(b.img[1]) + '</figcaption></figure>'
    : b.more ? '<details><summary data-say>' + esc(b.more[0]) + '</summary>' + b.more.slice(1).map(block).join('') + '</details>'
    : b.signs ? '<ul class="hp-signs">' + b.signs.map(([k, t]) => '<li>' + (SIGN[k] || '<b aria-hidden="true">' + k + '</b>') + '<span data-say>' + esc(t) + '</span></li>').join('') + '</ul>'
    : b.fix ? '<div>' + b.fix.map(([what, how, name, to]) => '<div class="hp-fix"><b data-say>' + esc(what) + '</b><p data-say>' + rich(how) + '</p>' + (to ? button([name, to]) : '') + '</div>').join('') + '</div>'
    : b.ol ? list('ol', b.ol) : list('ul', b.ul);

  const step = (i, d) => { const t = topics[i + d]; return t ? '<button type="button"' + (d > 0 && !i ? ' class="hp-only"' : '') + ' data-topic="' + t.id + '">' + (d < 0 ? '← ' : '') + esc(t.title) + (d > 0 ? ' →' : '') + '</button>' : ''; };
  const about = '<p class="hp-foot"><a href="/about" target="_blank">О программе, источниках и лицензиях</a> · <a href="/license" target="_blank">Текст лицензии</a> · © 2026 Malina Dmitry</p>';
  const goto = (id, name) => '<button type="button" data-topic="' + id + '">' + esc(name || byId[id].title) + '</button>';

  const home = '<section data-page="home"><div class="card hp-topic"><div class="hp-hello"><canvas width="220" height="220" aria-label="Штурман"></canvas><div><h2>Чем помочь?</h2>' +
    '<p>Выберите, что хотите сделать, или найдите ответ через поиск. На любой вкладке справку о ней открывает клавиша F1.</p></div></div>' +
    '<div class="hp-acts"><button type="button" class="hp-main" data-topic="first">Я здесь впервые</button><button type="button" data-topic="trouble">Что-то не работает</button><button type="button" data-topic="news">Что нового</button></div>' +
    '<h3>Что вы хотите сделать?</h3><div class="hp-tasks">' + tasks.map(([name, id]) => goto(id, name)).join('') + '</div>' +
    '<h3>Настроить под себя</h3><div class="hp-tasks">' + goto('pilot', 'Выбрать штурмана и его характер') + goto('gigachat', 'Подключить ключ GigaChat') + goto('plates', 'Переместить или скрыть плашку') + goto('update', 'Обновить программу и не потерять данные') + '</div>' +
    '<h3>Слушать, а не читать</h3><p>Любую тему может прочитать штурман тем голосом, что выбран в настройках.</p><div class="hp-acts"><button type="button" data-read="*">Озвучить всю справку</button></div><p class="hp-note" role="status"></p></div>' + about + '</section>';

  const box = document.createElement('div');
  box.id = 'help';
  box.hidden = true;
  box.innerHTML = '<div class="hp-frame"><div class="hp-side"><input type="search" id="hpfind" placeholder="Найти в справке" aria-label="Найти в справке">' +
    '<button type="button" id="hpall" aria-expanded="false" aria-controls="hpnav"><span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg></button>' +
    '<nav id="hpnav" aria-label="Темы справки"><button type="button" data-topic="home">Главная справки</button>' +
    Object.entries(groups).map(([k, name]) => '<h3>' + esc(name) + '</h3>' + topics.filter(t => t.group === k).map(t => goto(t.id)).join('')).join('') + '</nav></div><div class="hp-body">' +
    '<section class="card hp-topic" id="hpres" hidden><h2></h2><div></div></section>' + home +
    topics.map((t, i) => '<section data-page="' + t.id + '" hidden><article class="card hp-topic"><h2 data-say tabindex="-1">' + esc(t.title) + '</h2><p class="hp-lead" data-say>' + rich(t.lead) + '</p>' +
      '<div class="hp-acts">' + (t.open || []).map((o, n) => button(o, n ? '' : 'hp-main')).join('') + '<button type="button" data-read="' + t.id + '">Озвучить тему</button></div><p class="hp-note" role="status"></p>' +
      t.blocks.map(block).join('') + '</article><div class="hp-next">' + step(i, -1) + step(i, 1) + '</div></section>').join('') + '</div></div>';
  document.getElementById('codex').after(box);
  document.body.insertAdjacentHTML('beforeend', '<button id="hstop" hidden>Остановить чтение</button><dialog id="hpbig" aria-label="Увеличенная картинка"><img alt=""></dialog>');

  const stop = document.getElementById('hstop'), big = document.getElementById('hpbig');
  const find = box.querySelector('#hpfind'), nav = box.querySelector('#hpnav'), all = box.querySelector('#hpall'), res = box.querySelector('#hpres');
  const page = id => box.querySelector('[data-page="' + id + '"]');
  const face = box.querySelector('canvas'), ink = face.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ——— темы
  let topic = localStorage.getItem('helpTopic');
  if (!byId[topic]) topic = 'home';
  const fold = open => { nav.classList.toggle('open', open); all.setAttribute('aria-expanded', open); };
  function show(id, top = true) {
    topic = byId[id] ? id : 'home';
    localStorage.setItem('helpTopic', topic);
    find.value = '';
    res.hidden = true;
    for (const s of box.querySelectorAll('[data-page]')) s.hidden = s.dataset.page !== topic;
    for (const b of nav.querySelectorAll('button')) b.dataset.topic === topic ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    all.firstElementChild.textContent = topic === 'home' ? 'Все темы' : byId[topic].title;
    fold(false);
    if (box.hidden) return;
    const on = nav.querySelector('[aria-current]');
    if (on.offsetParent && nav.scrollHeight > nav.clientHeight) {
      const r = on.getBoundingClientRect(), n = nav.getBoundingClientRect();
      if (r.top < n.top || r.bottom > n.bottom) nav.scrollTop += r.top - n.top - n.height / 2;
    }
    if (top) scrollTo(0, 0);
    wake();
  }

  // ——— поиск: каждое слово ищется с начала, поэтому «посадку» находит «посадка»
  const clean = s => s.replaceAll('\u00AD', '');
  const plain = s => clean(s).toLowerCase().replaceAll('ё', 'е');
  const stem = w => w.length > 5 ? w.slice(0, -2) : w;
  const has = (text, w) => plain(text).split(/[^a-zа-я0-9]+/).some(x => x.startsWith(w));
  function paint(text, words) {
    return clean(text).split(/([^A-Za-zА-Яа-яЁё0-9]+)/).map(x => x && words.some(w => plain(x).startsWith(w)) ? '<mark>' + esc(x) + '</mark>' : esc(x)).join('');
  }
  function snippet(text, words) {
    text = clean(text);
    if (text.length < 190) return paint(text, words);
    const at = Math.max(0, plain(text).search(new RegExp('(?<![a-zа-я0-9])(' + words.join('|') + ')')));
    const from = at < 70 ? 0 : text.indexOf(' ', at - 60) + 1, to = from + 180 >= text.length ? text.length : text.lastIndexOf(' ', from + 180);
    return (from ? '…' : '') + paint(text.slice(from, to), words) + (to < text.length ? '…' : '');
  }
  const SMALL = new Set('а без в во для до же за и из или к как какой какие ко ли мне мой моя на не нет о об от по почему при с со у что чтобы где это я когда если можно нужно'.split(' '));
  function search() {
    if (!find.value.trim()) return show(topic);
    // служебные слова в вопросе ничего не решают
    const typed = plain(find.value).split(/[^a-zа-я0-9]+/).filter(Boolean), main = typed.filter(w => !SMALL.has(w));
    const words = (main.length ? main : typed).map(stem);
    fold(false);
    let found = [];
    for (const t of topics) {
      const says = [...page(t.id).querySelectorAll('[data-say]')], texts = says.map(n => n.textContent);
      const whole = t.title + ' ' + t.words + ' ' + texts.join(' ');
      const known = words.filter(w => has(whole, w)).length;
      if (!known) continue;
      const count = x => words.filter(w => has(x, w)).length;
      // лучший кусок темы: больше всего слов запроса, заголовок сам себе примером не служит
      let best = -1, most = 0;
      texts.forEach((x, i) => { const c = i ? count(x) : 0; if (c > most) { most = c; best = i; } });
      found.push({ t, known, at: best, text: best > 0 ? texts[best] : t.lead, score: count(t.title) * 10 + count(t.words) * 4 + most * 3 });
    }
    // если темы со всеми словами нет, остаются те, где слов запроса больше всего
    const top = Math.max(0, ...found.map(f => f.known));
    found = found.filter(f => f.known === top).sort((a, b) => b.score - a.score);
    for (const s of box.querySelectorAll('[data-page]')) s.hidden = true;
    for (const b of nav.querySelectorAll('[aria-current]')) b.removeAttribute('aria-current');
    res.hidden = false;
    res.firstElementChild.textContent = found.length ? 'Нашлось тем: ' + found.length : 'Ничего не нашлось';
    res.lastElementChild.innerHTML = found.length
      ? found.map(f => '<button type="button" class="hp-found" data-topic="' + f.t.id + '" data-at="' + f.at + '"><b>' + paint(f.t.title, words) + '</b> <small>' + esc(groups[f.t.group]) + '</small><span>' + snippet(f.text, words) + '</span></button>').join('')
      : '<p>Попробуйте другое слово, например «топливо», «ключ» или «микрофон».</p><div class="hp-acts"><button type="button" data-topic="trouble">Если что-то не работает</button><button type="button" data-topic="home">Все задачи</button></div>';
  }
  find.addEventListener('input', () => { search(); scrollTo(0, 0); });
  find.addEventListener('keydown', e => {
    if (e.key === 'Escape') { find.value = ''; show(topic); }
    if (e.key === 'Enter') res.querySelector('.hp-found')?.click();
  });
  // из найденного — сразу к нужному месту, даже если оно было свёрнуто
  function reveal(id, at) {
    show(id);
    const n = at > 0 && page(id).querySelectorAll('[data-say]')[at];
    if (!n) return;
    const d = n.closest('details');
    if (d) d.open = true;
    if (at > 1) n.scrollIntoView({ block: 'center' });
    n.classList.add('hp-flash');
    setTimeout(() => n.classList.remove('hp-flash'), 2100);
  }

  // ——— переходы: адрес вида вкладка/подраздел/ещё
  function go(to) {
    // в отдельном окне справки вкладок нет: раздел открывается в главном окне
    if (window.solo) { localStorage.setItem('helpGo', to + ' ' + Date.now()); return note('Раздел открыт в главном окне «Разведчика».'); }
    const [tab, ...rest] = to.split('/');
    if (tab === 'settings') return window.openSettings(...rest);
    tabs.querySelector('[data-tab="' + tab + '"]').click();
    for (const [i, name] of rest.entries()) document.querySelector('#' + (tab === 'map' ? 'map' : tab) + ' [data-' + (i ? 'sub' : 'part') + '="' + name + '"]')?.click();
    scrollTo(0, 0);
  }
  addEventListener('storage', e => { if (e.key === 'helpGo' && e.newValue && !window.solo) go(e.newValue.split(' ')[0]); });

  // справка о том, что сейчас на экране
  function here() {
    const tab = window.solo || tabs.querySelector('.on')?.dataset.tab;
    if (tab === 'help') return 'home';
    return parts.find(([s]) => [...document.querySelectorAll(s)].some(n => n.offsetParent))?.[1] || OF_TAB[tab] || 'home';
  }
  window.openHelp = (id = here()) => {
    if (window.solo && window.solo !== 'help') { localStorage.setItem('helpTopic', id); return void window.open('/?window=help', 'razvedchik-help', 'popup,width=900,height=900'); }
    if (box.hidden) tabs.querySelector('[data-tab="help"]').click();
    show(id);
  };
  addEventListener('keydown', e => { if (e.key === 'F1') { e.preventDefault(); window.openHelp(); } });

  // ——— чтение вслух
  let run = 0, cancel = null;   // run растёт при каждом запуске и остановке — старое чтение само прекращается
  const note = text => { for (const n of box.querySelectorAll('.hp-note')) n.textContent = text; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const audio = new Audio();

  function halt() {
    run++;
    audio.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (cancel) cancel();
    window.helpSpeaking = false;
    stop.hidden = true;
    for (const n of box.querySelectorAll('.hp-reading')) n.classList.remove('hp-reading');
  }

  // WAV от нейроголоса; null — читать должен голос браузера
  async function fetchVoice(text, mine) {
    for (let i = 0; i < 30 && mine === run; i++) {
      try {
        const r = await fetch('/help/say', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
        if (r.ok) return URL.createObjectURL(await r.blob());
        if (r.status !== 503) return null;
      } catch { return null; }
      note('Нейроголос загружается...');
      await sleep(2000);
    }
    return null;
  }

  // ждёт конца фразы или остановки
  const until = begin => new Promise(resolve => { cancel = resolve; begin(resolve); });

  function playWav(url, prefs) {
    return until(done => {
      audio.src = url;
      audio.volume = Math.min(1, Math.max(0, (prefs.volume ?? 100) / 100));
      audio.playbackRate = prefs.rate || 1;
      audio.onended = audio.onerror = done;
      audio.play().catch(e => {
        if (e.name === 'NotAllowedError') { halt(); note('Браузер не дал включить звук. Нажмите кнопку ещё раз.'); }
        done();
      });
    });
  }

  function playBrowser(text, prefs) {
    if (!window.speechSynthesis) { note('В этом браузере нет голоса.'); return Promise.resolve(); }
    return until(done => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      u.voice = speechSynthesis.getVoices().find(v => /^ru/i.test(v.lang)) || null;
      u.rate = prefs.rate || 1;
      u.volume = (prefs.volume ?? 100) / 100;
      u.onend = u.onerror = done;
      speechSynthesis.speak(u);
    });
  }

  async function read(items) {
    halt();
    const mine = run;
    window.helpSpeaking = true;   // чтобы штурман не слушал сам себя
    stop.hidden = false;
    note('Готовлю голос...');
    let prefs = {};
    try { prefs = (await (await fetch('/settings')).json()).values; } catch {}
    const text = item => item.text.trim().replace(/([^.!?:;])$/, '$1.');
    let next = null, last = null;
    for (let i = 0; i < items.length && mine === run; i++) {
      const { node, id } = items[i];
      const url = await (next || fetchVoice(text(items[i]), mine));
      if (mine !== run) return;
      // следующий абзац готовится, пока звучит этот
      next = i + 1 < items.length ? fetchVoice(text(items[i + 1]), mine) : null;
      // страница листается сама, только пока на экране та тема, которую читают
      if (node && !box.hidden) {
        if (last && id !== last && topic === last && res.hidden) show(id);
        const d = node.closest('details');
        if (d) d.open = true;
        if (topic === id && res.hidden) node.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
      }
      last = id;
      node?.classList.add('hp-reading');
      note(url ? 'Читает штурман.' : 'Читает голос браузера.');
      if (url) { await playWav(url, prefs); URL.revokeObjectURL(url); }
      else await playBrowser(text(items[i]), prefs);
      node?.classList.remove('hp-reading');
    }
    if (mine !== run) return;
    halt();
    note('Чтение окончено.');
  }

  // длинные описания делятся по предложениям: сервер принимает фразу не длиннее 1000 знаков
  function split(text, limit = 700) {
    const out = [''];
    for (let part of String(text).replaceAll('\u00AD', '').split(/(?<=[.!?;])\s+|\n+/)) {
      while (part.length > limit) {
        const space = part.lastIndexOf(' ', limit), cut = space > 0 ? space : limit;
        out.push(part.slice(0, cut));
        part = part.slice(cut).trim();
      }
      if (out.at(-1).length + part.length >= limit) out.push('');
      out[out.length - 1] = (out.at(-1) + ' ' + part).trim();
    }
    return out.filter(Boolean);
  }
  window.reader = { read: texts => read(texts.flatMap(t => split(t)).map(text => ({ text }))) };
  const said = id => [...page(id).querySelectorAll('[data-say]')].flatMap(node => split(node.textContent).map(text => ({ node, id, text })));

  box.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t === all) fold(all.getAttribute('aria-expanded') !== 'true');
    else if (t.dataset.at !== undefined) reveal(t.dataset.topic, +t.dataset.at);
    else if (t.dataset.topic) { const inside = !nav.contains(t); show(t.dataset.topic); if (inside) page(topic).querySelector('h2').focus({ preventScroll: true }); }
    else if (t.dataset.to) go(t.dataset.to);
    else if (t.dataset.big) { const i = t.firstElementChild; big.firstElementChild.src = i.src; big.firstElementChild.alt = i.alt; big.showModal(); }
    else if (t.dataset.read === '*') { show(topics[0].id); read(topics.flatMap(x => said(x.id))); }
    else if (t.dataset.read) read(said(t.dataset.read));
  });
  big.addEventListener('click', () => big.close());
  stop.onclick = () => { halt(); note('Чтение остановлено.'); };

  // штурман на главной странице справки
  let raf = 0;
  function frame(now) {
    if (box.hidden || topic !== 'home') { raf = 0; return; }
    if (typeof Avatar !== 'undefined') Avatar.paint(ink, face.width, (window.prefs || {}).avatarStyle || 0, window.helpSpeaking ? 'speaking' : '', calm.matches ? 0.18 : now / 3000);
    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  tabs.addEventListener('click', e => {
    const name = e.target.dataset.tab;
    if (!name) return;
    const mine = name === 'help';
    box.hidden = !mine;
    if (!mine) return;
    for (const b of tabs.children) b.classList.toggle('on', b === e.target);
    for (const id of ['scout', 'codex', 'map', 'scanner', 'settings']) { const n = document.getElementById(id); if (n) n.hidden = true; }
    document.body.classList.remove('wide');
    show(topic);
  });
})();
