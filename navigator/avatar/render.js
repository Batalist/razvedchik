// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Готовит для плашки листы кадров из avatar.js. Запускать после изменения рисунков: node render.js [лист_для_просмотра.png]
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SIZE = 200, COLS = 8, FRAMES = 40;   // те же числа в overlay.ps1
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ex-render-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=' + profile, 'about:blank']);
  try {
    let tab;
    for (let i = 0; i < 40 && !tab; i++) { await sleep(500); try { tab = (await (await fetch('http://127.0.0.1:9334/json')).json()).find(x => x.type === 'page'); } catch {} }
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    let id = 0; const wait = {};
    ws.onmessage = e => { const m = JSON.parse(e.data); if (wait[m.id]) wait[m.id](m); };
    const run = async expression => {
      const m = await new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); });
      if (m.result.exceptionDetails) throw new Error(m.result.exceptionDetails.exception.description);
      return m.result.result.value;
    };
    await run(fs.readFileSync(path.join(__dirname, 'avatar.js'), 'utf8') + ';window.Avatar=Avatar;' +
      `window.sheet = (cells, cols, size, bg) => {
        const out = document.createElement('canvas'), one = document.createElement('canvas');
        out.width = cols * size; out.height = Math.ceil(cells.length / cols) * size; one.width = one.height = size;
        const o = out.getContext('2d'), c = one.getContext('2d');
        if (bg) { o.fillStyle = bg; o.fillRect(0, 0, out.width, out.height); }
        cells.forEach(([style, mode, t], i) => { Avatar.paint(c, size, style, mode, t); o.drawImage(one, i % cols * size, Math.floor(i / cols) * size); });
        return out.toDataURL('image/png').split(',')[1];
      };1`);
    const save = async (file, cells, cols, size, bg) => fs.writeFileSync(file, Buffer.from(await run(`sheet(${JSON.stringify(cells)},${cols},${size},${JSON.stringify(bg || '')})`), 'base64'));

    if (process.argv[2]) {
      // по строке на облик: ждёт, слушает, думает, говорит
      const cells = [];
      for (let s = 0; s < 6; s++) cells.push([s, 'idle', 0.13], [s, 'listening', 0.31], [s, 'thinking', 0.57], [s, 'speaking', 0.18]);
      await save(process.argv[2], cells, 4, 300, '#1b2230');
    } else {
      const dir = path.join(__dirname, 'sprites');
      fs.mkdirSync(dir, { recursive: true });
      for (let s = 0; s < 6; s++) for (const mode of ['listening', 'thinking', 'speaking']) {
        const cells = [];
        for (let f = 0; f < FRAMES; f++) cells.push([s, mode, f / FRAMES]);
        await save(path.join(dir, s + '-' + mode + '.png'), cells, COLS, SIZE);
      }
      const files = fs.readdirSync(dir);
      console.log('листов', files.length, 'МБ', (files.reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0) / 1e6).toFixed(1));
    }
    ws.close();
  } finally {
    edge.kill();
    await sleep(1000);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  }
})().catch(err => { console.error(err.message); process.exit(1); });
