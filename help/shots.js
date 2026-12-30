// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Снимает иллюстрации для справки и README с запущенной программы: node help/shots.js
// На снимках видны системы вокруг корабля, поэтому перед публикацией лучше снимать с копии журналов (ED_JOURNALS).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL0 = 'http://127.0.0.1:' + (process.env.PORT || 8766);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// снимки игроков в картинки справки не попадают, а пока грузятся, ещё и сдвигают страницу
const HIDE = "document.querySelector('#photos').style.display='none';";
// карточка «Разведки» раскрывается, даже если сейчас она свёрнута в строку
const fold = id => `document.querySelector('#stack .fold:has(#${id}) details').open = true;`;
const press = text => `[...document.querySelectorAll('#ship button')].find(b => b.textContent.startsWith('${text}')).click();`;
const pick = text => `{ const s = document.querySelector('#ship select[aria-label="Выбор корабля"]'); s.value = [...s.options].find(o => o.textContent.includes('${text}')).value; s.dispatchEvent(new Event('change')); }`;
// виды «Кодекса» и «Карты» для README
const DOCS = '../docs/screenshots';
const codexTab = text => `[...document.querySelectorAll('#cxTabs button')].find(b => b.textContent.startsWith('${text}')).click();`;
const mapMode = (scope, view) => `document.querySelector('#map [data-part="map"]').click(); document.querySelector('#map [data-scope="${scope}"]').click(); document.querySelector('#map [data-view="${view}"]').click();`;
const click = css => `document.querySelector('${css}').click();`;
const mapButton = text => `[...document.querySelectorAll('#map button')].find(b => b.offsetParent && b.textContent.startsWith('${text}')).click();`;
const later = (code, ms) => `(async () => { await new Promise(r => setTimeout(r, ${ms})); ${code} })();`;
// раскрытая карточка находки; описание и перевод подгружаются не сразу, поэтому их ждём
const CARD = codexTab('Биология') + `(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const family = () => [...document.querySelectorAll('#cxList .family')].find(f => f.textContent.includes('Бактерии'));
  if (family().textContent.includes('▸')) family().click();
  await wait(800);
  [...document.querySelectorAll('#cxList .item')].find(i => i.textContent.includes('Alcyoneum')).querySelector('.head').click();
  for (let i = 0; i < 60; i++) {
    await wait(500);
    const d = document.querySelector('#cxList .detail');
    if (d && d.querySelector('p') && !d.textContent.includes('Перевожу') && !d.textContent.includes('Загружаю')) break;
  }
})()`;
// node help/shots.js ship engineer — снять только названные
// [имя файла, вкладка, что сделать перед снимком, CSS-селектор первого и последнего блока в кадре]
const SHOTS = [
  ['start', 'Разведка', '', '#warnings', '#chart'],
  ['seek', 'Разведка', fold('seek') + HIDE, '#stack .fold:has(#seek)', '#stack .fold:has(#seek)'],
  ['materials', 'Разведка', fold('materials') + HIDE + "document.querySelector('#materials summary')?.click()", '#stack .fold:has(#materials)', '#stack .fold:has(#materials)'],
  ['bodies', 'Разведка', fold('bodies'), '#stack .fold:has(#bodies)', '#stack .fold:has(#bodies)'],
  ['codex', 'Кодекс', '', '#codex', '#codex'],
  ['codex-geology', 'Кодекс', codexTab('Геология'), '#codex', '#codex', DOCS],
  ['codex-civilizations', 'Кодекс', codexTab('Цивилизации'), '#codex', '#codex', DOCS],
  ['codex-stars', 'Кодекс', codexTab('Звёзды'), '#codex', '#codex', DOCS],
  ['codex-places', 'Кодекс', codexTab('Интересные'), '#codex', '#codex', DOCS],
  ['codex-card', 'Кодекс', CARD, '#cxList .item:has(.detail)', '#cxList .item:has(.detail)', DOCS],
  ['codex-seek', 'Кодекс', click('#codex [data-view="seek"]'), '#codex', '#codex', DOCS],
  ['codex-progress', 'Кодекс', click('#codex [data-view="progress"]'), '#codex', '#codex', DOCS],
  ['map', 'Карта', mapMode('galaxy', '2d') + mapButton('Показать всё'), '#map', '#mlegend'],
  ['map-3d', 'Карта', mapMode('galaxy', '3d'), '#map', '#mlegend', DOCS],
  ['map-system', 'Карта', mapMode('system', '2d'), '#map', '#mlegend', DOCS],
  ['expedition', 'Карта', mapMode('galaxy', '2d') + `for (const d of document.querySelectorAll('#mxcards details')) d.open = d.textContent.trim().startsWith('Экспедиция');`, '#mxcards', '#mxcards', DOCS],
  // нужна сохранённая точка на планете, у которой стоит командир
  ['planet', 'Карта', click('#map [data-part="planet"]') + click('#map [data-sub="compass"]') + later(click('#clist [data-go]'), 2000), '#map section:has(~ section #cstart)', '#map section:has(#cstart)', DOCS],
  // первая планета в списке: её следы и находки
  ['atlas', 'Карта', click('#map [data-part="planet"]') + click('#map [data-sub="atlas"]') + later(`const k=[...document.querySelectorAll('#map [data-key]')]; (k.find(b => b.textContent.includes(' км')) || k[0]).click();`, 1500), '#abody section:has(canvas)', '#abody section:has(canvas)', DOCS],
  ['scanner', 'Сканер', '', '#scanner section:nth-of-type(1)', '#scanner section:nth-of-type(1)'],
  ['scan-found', 'Сканер', '', '#sfound', '#sfound', DOCS],
  ['route', 'Сканер', '', '#route-card', '#route-card'],
  ['voice', 'Сканер', '', '#scanner section:has(#q)', '#scanner section:has(#q)'],
  ['ship', 'Корабль', '', '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['shipinfo', 'Корабль', '', '#ship section:has(.sbar)', '#ship section:has(.sbar)'],
  ['holds', 'Корабль', press('Внутри'), '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['catalog', 'Корабль', pick('Anaconda') + press('Снаружи'), '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['engineer', 'Корабль', pick('сейчас') + press('Бортинженер'), '#ship section:has([data-ask])', '#ship [data-checks] section'],
  ['diary', 'Дневник', click('#diary [data-part="records"]'), '#dr', '#dr', DOCS],
  ['state', 'Настройки', "openSettings('status')", '#setlist', '#setlist', DOCS],
  ['plates', 'Настройки', "openSettings('screen')", '#settings [data-part="screen"] .card', '#settings [data-part="screen"] .card:nth-of-type(2)', DOCS],
  ['looks', 'Настройки', "openSettings('pilot')", '.looks', '.looks'],
  ['settings', 'Настройки', "openSettings('voice')", '#settings [data-part="voice"] .card', '#settings [data-part="voice"] .card:nth-of-type(4)'],
  ['key', 'Настройки', "openSettings('pilot', 'gkey')", '#gstate', '#gmodel'],
  // обзор самой справки нужен только для README и лежит рядом с остальными его снимками
  ['help', 'Помощь', "openHelp('home')", '#help [data-page="home"] .card', '#help [data-page="home"] .card', DOCS]
];

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rz-shots-'));
  const edge = spawn(EDGE, ['--headless=new', '--hide-scrollbars', '--remote-debugging-port=9335', '--user-data-dir=' + profile, 'about:blank']);
  try {
    let tab;
    for (let i = 0; i < 40 && !tab; i++) { await sleep(500); try { tab = (await (await fetch('http://127.0.0.1:9335/json')).json()).find(x => x.type === 'page'); } catch {} }
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    let id = 0; const wait = {};
    ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) wait[m.id](m); };
    const cdp = (method, params) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const run = async expression => (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.result.value;
    await cdp('Page.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 520, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: URL0 });
    await sleep(4000);
    // название текущей системы командира в картинки не попадает
    await run(`{ const s = document.createElement('style'); s.textContent = '#system{visibility:hidden} #cxList .detail img{display:none} [data-shot-hide]{display:none!important}'; document.head.append(s); }`);
    let current = '';
    const only = process.argv.slice(2);
    for (const [name, title, before, from, to, dir = '.'] of SHOTS) {
      if (only.length && !only.includes(name)) continue;
      if (title !== current) {
        current = title;
        await run(`[...document.querySelectorAll('#tabs button')].find(b => b.textContent === '${title}').click()`);
        await sleep(title === 'Разведка' ? 1000 : 4000);
      }
      // блоки, спрятанные для прошлого снимка, возвращаются на место
      await run(`document.querySelectorAll('[data-shot-hide]').forEach(e => e.removeAttribute('data-shot-hide'))`);
      if (before) { await run(before); await sleep(name === 'atlas' ? 7000 : 1500); }
      // шапка и меню всегда остаются в кадре: всё между меню и нужным блоком прячется
      const measure = `(() => {
        const a = document.querySelector('${from}'), b = document.querySelector('${to}');
        if (!a || !b) return null;
        const first = a.tagName === 'H2' ? a.closest('section') : a, last = b.closest('.item') || b.closest('section') || b;
        const tabs = document.getElementById('tabs');
        for (let node = first; node.parentElement && !node.parentElement.contains(tabs); node = node.parentElement)
          for (let prev = node.previousElementSibling; prev; prev = prev.previousElementSibling)
            if (!prev.querySelector('[data-part]')) prev.setAttribute('data-shot-hide', '');
        scrollTo(0, 0);
        const top = first.getBoundingClientRect().top, end = last.getBoundingClientRect().bottom;
        return { x: 0, y: 0, width: innerWidth, height: Math.ceil(Math.min(top + ${title === 'Карта' ? 960 : 820}, end + 8)), content: end - top, scale: 1 };
      })()`;
      // первый замер прячет лишнее, второй берётся после того, как страница перестроится
      await run(measure);
      await sleep(1500);
      const clip = await run(measure);
      if (!clip || clip.content < 28) { console.log('пропущено:', name); continue; }
      delete clip.content;
      const png = (await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })).result.data;
      // SHOTS_OUT позволяет сложить пробные снимки в другую папку, не трогая картинки проекта
      fs.writeFileSync(path.join(process.env.SHOTS_OUT || path.join(__dirname, dir), name + '.png'), Buffer.from(png, 'base64'));
      console.log(name, Math.round(clip.height));
    }
    ws.close();
  } finally {
    edge.kill();
    await sleep(1000);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  }
  process.exit(0);
})().catch(err => { console.error(err.message); process.exit(1); });
