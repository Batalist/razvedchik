// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Снимает иллюстрации для справки с запущенной программы: node help/shots.js
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL0 = 'http://127.0.0.1:' + (process.env.PORT || 8766);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// снимки игроков в картинки справки не попадают, а пока грузятся, ещё и сдвигают страницу
const HIDE = "document.querySelector('#photos').style.display='none';";
const press = text => `[...document.querySelectorAll('#ship button')].find(b => b.textContent.startsWith('${text}')).click();`;
const pick = text => `{ const s = document.querySelector('#ship select[aria-label="Выбор корабля"]'); s.value = [...s.options].find(o => o.textContent.includes('${text}')).value; s.dispatchEvent(new Event('change')); }`;
// node help/shots.js ship engineer — снять только названные
// [имя файла, вкладка, что сделать перед снимком, CSS-селектор первого и последнего блока в кадре]
const SHOTS = [
  ['start', 'Разведка', '', 'header', '#chart'],
  ['seek', 'Разведка', HIDE, '#seek', '#seek'],
  ['materials', 'Разведка', HIDE + "document.querySelector('#materials summary')?.click()", '#materials', '#materials'],
  ['bodies', 'Разведка', '', '#bodiesTitle', '#bodies'],
  ['codex', 'Кодекс', '', '#codex', '#codex'],
  ['map', 'Карта', '', '#map', '#map'],
  ['scanner', 'Сканер', '', '#scanner section:nth-of-type(1)', '#scanner section:nth-of-type(1)'],
  ['route', 'Сканер', '', '#route-card', '#scanner section:nth-of-type(3)'],
  ['voice', 'Сканер', '', '#scanner section:nth-of-type(3)', '#scanner section:nth-of-type(3)'],
  ['ship', 'Корабль', '', '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['shipinfo', 'Корабль', '', '#ship section:has(.sbar)', '#ship section:has(.sbar)'],
  ['holds', 'Корабль', press('Внутри'), '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['catalog', 'Корабль', pick('Anaconda') + press('Снаружи'), '#ship section:has(canvas)', '#ship section:has(canvas)'],
  ['engineer', 'Корабль', pick('сейчас') + press('Бортинженер'), '#ship section:has([data-ask])', '#ship [data-checks] section'],
  ['looks', 'Настройки', '', '.looks', '.looks'],
  ['settings', 'Настройки', '', '#settings section:nth-of-type(1)', '#settings section:nth-of-type(3)'],
  ['key', 'Настройки', '', '#gstate', '#gmodel']
];

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rz-shots-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9335', '--user-data-dir=' + profile, 'about:blank']);
  try {
    let tab;
    for (let i = 0; i < 40 && !tab; i++) { await sleep(500); try { tab = (await (await fetch('http://127.0.0.1:9335/json')).json()).find(x => x.type === 'page'); } catch {} }
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    let id = 0; const wait = {};
    ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) wait[m.id](m); };
    const cdp = (method, params) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const run = async expression => (await cdp('Runtime.evaluate', { expression, returnByValue: true })).result.result.value;
    await cdp('Page.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 520, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: URL0 });
    await sleep(4000);
    let current = '';
    const only = process.argv.slice(2);
    for (const [name, title, before, from, to] of SHOTS) {
      if (only.length && !only.includes(name)) continue;
      if (title !== current) {
        current = title;
        await run(`[...document.querySelectorAll('#tabs button')].find(b => b.textContent === '${title}').click()`);
        await sleep(title === 'Разведка' ? 1000 : 4000);
      }
      if (before) { await run(before); await sleep(1500); }
      const clip = await run(`(() => {
        const a = document.querySelector('${from}'), b = document.querySelector('${to}');
        if (!a || !b) return null;
        const top = (a.closest('section') && '${from}'.startsWith('#') && a.tagName === 'H2' ? a.closest('section') : a).getBoundingClientRect().top;
        const end = (b.closest('section') || b).getBoundingClientRect().bottom;
        return { x: 0, y: Math.max(0, top + scrollY - 6), width: innerWidth, height: Math.min(820, end - top + 12), scale: 1 };
      })()`);
      if (!clip || clip.height < 40) { console.log('пропущено:', name); continue; }
      const png = (await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip })).result.data;
      fs.writeFileSync(path.join(__dirname, name + '.png'), Buffer.from(png, 'base64'));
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
