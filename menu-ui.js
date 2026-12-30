// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Верхнее меню со значками и открепление вкладки в отдельное окно. Подключается последним: все вкладки уже созданы.
(() => {
  const tabs = document.getElementById('tabs');
  const solo = window.solo;
  // значки — собственные рисунки в одной толщине линии
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
  const circle = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0';
  const ICONS = {
    scout: circle(12, 12, 9) + circle(12, 12, 4.5) + 'M12 12l6.4-6.4',
    codex: 'M5 18V6a2 2 0 0 1 2-2h12v16H7a2 2 0 0 1-2-2a2 2 0 0 1 2-2h12M9 8h6',
    map: 'M9 4L3 6v14l6-2l6 2l6-2V4l-6 2zM9 4v14M15 6v14',
    scanner: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4' + circle(12, 12, 3),
    ship: 'M12 3l3.5 9l5.5 5v2.5L14 18h-4l-7 1.5V17l5.5-5zM12 9v4',
    diary: 'M17 14v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7M8 9h4M8 13h2M17.5 3.5l3 3L14 13l-3.5.5L11 10z',
    settings: 'M4 7h9M17 7h3M4 17h3M11 17h9' + circle(15, 7, 2) + circle(9, 17, 2),
    help: circle(12, 12, 9) + 'M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17h.01',
    window: 'M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'
  };

  const style = document.createElement('style');
  style.textContent = `
    :root{color-scheme:dark;scrollbar-color:var(--line) var(--bg)}
    ::selection{background:var(--accent);color:var(--bg)}
    :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    header{align-items:center}
    header h1{margin-right:auto;white-space:nowrap}
    header #system{min-width:0;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    svg{stroke-linecap:round;stroke-linejoin:round}
    #tabs svg,#detach svg{fill:none;stroke:currentColor;stroke-width:1.6;flex:none}
    #tabs{display:grid;grid-template-columns:repeat(4,minmax(max-content,1fr));gap:4px;position:sticky;top:0;z-index:10;margin:10px -12px 0;padding:6px 12px;background:var(--bg);border-bottom:1px solid var(--line)}
    #tabs button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;min-width:0;padding:6px 1px 8px;position:relative;text-align:center;
      background:var(--card);border:1px solid transparent;border-radius:12px;color:var(--dim);font-size:12px;line-height:1.2;transition:background-color .15s ease-out,color .15s ease-out}
    #tabs button *{pointer-events:none}
    #tabs svg{width:22px;height:22px}
    #tabs button:hover{background:#1c2836;color:var(--text)}
    #tabs button.on{background:color-mix(in srgb,var(--accent) 16%,var(--card));border-color:var(--accent);color:var(--accent);font-weight:600}
    #tabs button.on::after{content:'';position:absolute;bottom:3px;left:50%;width:22px;height:3px;margin-left:-11px;border-radius:2px;background:var(--accent)}
    #detach{display:flex;align-items:center;gap:6px;min-height:34px;border-radius:8px;white-space:nowrap;font-size:13px;color:var(--dim)}
    #askhelp{display:flex;align-items:center;justify-content:center;width:34px;min-height:34px;padding:0;border-radius:8px;color:var(--dim);flex:none}
    #askhelp[hidden]{display:none}
    #askhelp svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6}
    #detach:hover,#askhelp:hover{color:var(--accent)}
    #detach svg{width:18px;height:18px}
    #detach-note{margin-top:6px;font-size:13px;color:var(--accent)}
    #detach-note:empty{display:none}
    @media (min-width:700px){#tabs{grid-template-columns:repeat(8,minmax(max-content,1fr))}}
    @media (max-height:560px){#tabs{position:static}}
    @media (prefers-reduced-motion:reduce){#tabs button{transition:none}}
  `;
  document.head.append(style);

  for (const b of tabs.children) b.insertAdjacentHTML('afterbegin', svg(ICONS[b.dataset.tab] || ICONS.scout));
  tabs.setAttribute('aria-label', 'Разделы');
  const current = () => tabs.querySelector('.on') || tabs.firstElementChild;

  if (solo) {
    const tab = [...tabs.children].find(b => b.dataset.tab === solo);
    if (!tab) return;
    tab.click();
    tabs.hidden = true;
    tabs.style.display = 'none';
    document.title = 'Разведчик — ' + tab.textContent;
    // место и размер окна запоминаются для следующего открытия
    const remember = () => localStorage.setItem('window-' + solo, JSON.stringify({ x: screenX, y: screenY, w: innerWidth, h: innerHeight }));
    addEventListener('pagehide', remember);
    addEventListener('resize', remember);
    let last = '';
    setInterval(() => {
      const now = screenX + ',' + screenY;
      if (now !== last) { last = now; remember(); }
      // пока здесь читают вслух, главное окно не должно слушать микрофон
      if (window.helpSpeaking) localStorage.setItem('soloSpeaking', Date.now());
    }, 500);
    return;
  }

  const header = document.querySelector('header');
  const button = document.createElement('button'), note = document.createElement('div');
  button.id = 'detach';
  button.innerHTML = svg(ICONS.window) + '<span>В окно</span>';
  note.id = 'detach-note';
  note.setAttribute('role', 'status');
  const ask = document.createElement('button');
  ask.id = 'askhelp';
  ask.innerHTML = svg(ICONS.help);
  ask.title = 'Справка об этой вкладке (F1)';
  ask.setAttribute('aria-label', ask.title);
  ask.addEventListener('click', () => window.openHelp());
  header.append(ask, button);
  header.after(note);

  // отметка текущего раздела для экранных дикторов и подсказка кнопки
  function mark() {
    const on = current();
    ask.hidden = on.dataset.tab === 'help';
    for (const b of tabs.children) b === on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
    button.title = 'Открыть вкладку «' + on.textContent + '» отдельным окном, например для второго монитора';
    button.setAttribute('aria-label', button.title);
  }
  tabs.addEventListener('click', e => { if (e.target.dataset.tab) { note.textContent = ''; mark(); } });
  // стрелки, Home и End переключают разделы с клавиатуры
  tabs.addEventListener('keydown', e => {
    const list = [...tabs.children], i = list.indexOf(e.target);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (i < 0 || next === undefined) return;
    e.preventDefault();
    const b = list[(next + list.length) % list.length];
    b.focus(); b.click();
  });
  mark();

  button.addEventListener('click', async () => {
    const name = current().dataset.tab;
    let place = null;
    try { place = JSON.parse(localStorage.getItem('window-' + name)); } catch {}
    const size = place || { w: name === 'map' ? 1100 : 520, h: 900 };
    let features = 'popup,width=' + size.w + ',height=' + size.h;
    if (place) {
      // чтобы вернуть окно на другой монитор, браузеру нужно разрешение на управление окнами
      const outside = place.x < screen.availLeft || place.x >= screen.availLeft + screen.availWidth ||
        place.y < screen.availTop || place.y >= screen.availTop + screen.availHeight;
      if (outside && window.getScreenDetails) { try { await window.getScreenDetails(); } catch {} }
      features += ',left=' + place.x + ',top=' + place.y;
    }
    const opened = window.open('/?window=' + name, 'razvedchik-' + name, features);
    if (opened) opened.focus();
    note.textContent = opened ? '' : 'Окно не открылось. Нажмите ещё раз или разрешите всплывающие окна.';
  });
})();
