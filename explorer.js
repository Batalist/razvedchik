// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// «Разведчик»: помощник исследователя. Только читает файлы игры и ничего в ней не нажимает.
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const { spawn } = require('child_process');
const state = require('./state.js');
const fuel = require('./fuel.js');
const codex = require('./codex.js');
const ship = require('./ship.js');
const engineer = require('./engineer.js');
const planets = require('./planets.js');
const galaxy = require('./galaxy.js');

const PORT = Number(process.env.PORT) || 8766;
const DIR = process.env.ED_JOURNALS || path.join(os.homedir(), 'Saved Games', 'Frontier Developments', 'Elite Dangerous');
const settings = require('./settings.js');
const sites = require('./sites.js');
const scanner = require('./scanner.js');
const gigachat = require('./navigator/gigachat.js');
const voice = require('./navigator/voice');
const config = settings.values;
state.setSettings(config);

const journals = () => {
  try {
    return fs.readdirSync(DIR).filter(f => /^Journal\..*\.log$/.test(f)).map(f => path.join(DIR, f))
      .map(f => [f, fs.statSync(f).mtimeMs]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  } catch { return []; }
};

const offsets = new Map();
function read(file, live) {
  const from = offsets.get(file) || 0, size = fs.statSync(file).size;
  if (size <= from) return;
  const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(size - from);
  fs.readSync(fd, buf, 0, buf.length, from);
  fs.closeSync(fd);
  const end = buf.lastIndexOf(10);                 // только дописанные строки
  if (end < 0) return;
  offsets.set(file, from + end + 1);
  for (const line of buf.toString('utf8', 0, end).split('\n')) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    try { state.handle(e, live); ship.handle(e); codex.handle(e); galaxy.handle(e); } catch (err) { console.error(e.event, err.message); }
  }
}

function status() {
  try {
    const file = path.join(DIR, 'Status.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    state.tick(data, !!data.Flags || !!data.Flags2 ? Date.now() - fs.statSync(file).mtimeMs < 3600000 : false);
  } catch {}                                        // игра как раз переписывает файл
}

for (const f of journals()) read(f, false);
status();
setInterval(() => {
  try {
    status();
    for (const f of journals().slice(-2)) read(f, true);
    fuel.watch(DIR);
    planets.watch();
    scanner.watch(DIR);
  } catch (err) { console.error(err.message); }
}, 700);

const send = (res, code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
const json = (res, data) => send(res, 200, 'application/json', JSON.stringify(data));
const origins = [`http://127.0.0.1:${PORT}`, `http://localhost:${PORT}`];

const server = http.createServer((req, res) => {
  if (!origins.includes('http://' + req.headers.host)) return send(res, 403, 'text/plain', 'нет');
  const url = new URL(req.url, origins[0]);
  if (req.method === 'POST' && url.pathname === '/fuel') {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    req.resume();
    fuel.search(DIR, false).catch(err => console.error(err.message));
    return json(res, {});
  }
  if (req.method === 'POST' && url.pathname.startsWith('/codex/')) {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    if (url.pathname === '/codex/update') { req.resume(); codex.update(); return json(res, {}); }
    if (url.pathname === '/codex/places') { req.resume(); codex.updatePlaces(); return json(res, {}); }
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', async () => {
      try { json(res, await codex.translate(String(JSON.parse(body).id)) || {}); }
      catch (err) { console.error(err.message); json(res, {}); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/map/mark') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4000) req.destroy(); });
    req.on('end', () => {
      try { const m = JSON.parse(body); json(res, galaxy.mark(m.name, m.note)); }
      catch (err) { console.error(err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/settings') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      let s; try { s = JSON.parse(body) || {}; } catch { return send(res, 400, 'text/plain', 'нет'); }
      const before = config.speaker;
      settings.save(s);
      state.setSettings(config);
      if (config.speaker !== before) { voice.clear(); voice.retry(); if (config.speaker) voice.start(); }
      json(res, config);
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/settings/import') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 2e6) req.destroy(); });
    req.on('end', () => {
      try {
        const file = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!file || file.app !== 'razvedchik' || !file.settings) return send(res, 400, 'text/plain', 'нет');
        // счётчик положения плашки и команда сброса из файла не берутся
        const { overlayReset, reset, ...values } = file.settings;
        settings.save(values);
        state.setSettings(config);
        json(res, { values: config, marks: galaxy.importMarks(file.marks) });
      } catch (err) { console.error(err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && (url.pathname === '/settings/test' || url.pathname === '/settings/overlay')) {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    req.resume();
    if (url.pathname === '/settings/test') state.say('Проверка голоса. Разведчик на связи.', true);
    else startOverlay();
    return json(res, {});
  }
  // ключ GigaChat: принимается и проверяется, но обратно в браузер не отдаётся
  if (req.method === 'POST' && url.pathname.startsWith('/gigachat/')) {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body) || {};
        if (url.pathname === '/gigachat/remove') { gigachat.removeKey(); return json(res, gigachat.info()); }
        if (url.pathname === '/gigachat/model') { gigachat.setModel(data.model); return json(res, gigachat.info()); }
        if (url.pathname === '/gigachat/key' && !gigachat.setKey(data.key)) return send(res, 400, 'text/plain', 'нет');
        json(res, await gigachat.check());
      } catch (err) { console.error('GigaChat:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && (url.pathname.startsWith('/ai/') || url.pathname === '/scan/now')) {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 3000) req.destroy(); });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}; } catch {}
      if (url.pathname === '/scan/now') scanner.watch(DIR, true);
      if (url.pathname === '/ai/ask') scanner.ask(body.text).catch(err => console.error(err.message));
      if (url.pathname === '/ai/listen') scanner.listen(body.on === true);
      json(res, {});
    });
    return;
  }
  // чтение справки голосом штурмана: в ответ приходит WAV
  if (req.method === 'POST' && url.pathname === '/help/say') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 4000) req.destroy(); });
    req.on('end', async () => {
      try {
        const text = String(JSON.parse(Buffer.concat(chunks).toString('utf8')).text || '').slice(0, 1000);
        const file = text && await voice.synth(text, config.speaker);
        if (file === undefined) return send(res, 503, 'text/plain', 'голос загружается');
        if (!file) return send(res, 409, 'text/plain', 'нет нейроголоса');
        const wav = fs.readFileSync(file);
        fs.rm(file, { force: true }, () => {});
        res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' });
        res.end(wav);
      } catch (err) { console.error('Справка:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  // разбор оснащения бортинженером: обращение к GigaChat только по кнопке
  if (req.method === 'POST' && url.pathname === '/engineer') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 3000) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {};
        const found = shipFor(body.id), goal = Object.hasOwn(engineer.GOALS, body.goal) ? body.goal : 'all';
        if (!found) return json(res, { error: 'Данных об оснащении этого корабля нет.' });
        json(res, await engineer.ask(found.ship, found.power, goal, String(body.question || '').replace(/\s+/g, ' ').trim().slice(0, 300)));
      } catch (err) { console.error('Бортинженер:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method !== 'GET') return send(res, 405, 'text/plain', 'нет');
  const shot = /^\/help\/(start|seek|materials|bodies|codex|map|scanner|route|voice|ship|shipinfo|holds|catalog|engineer|looks|settings|key)\.png$/.exec(url.pathname);
  if (shot) {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(path.join(__dirname, 'help', shot[1] + '.png')));
  }
  if (url.pathname === '/help-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'help-ui.js')));
  if (url.pathname === '/') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'index.html')));
  if (url.pathname === '/codex-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'codex-ui.js')));
  if (url.pathname === '/galaxy-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'galaxy-ui.js')));
  if (url.pathname === '/license') return send(res, 200, 'text/plain; charset=utf-8', fs.readFileSync(path.join(__dirname, 'LICENSE')));
  if (url.pathname === '/support') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'support.html')));
  if (url.pathname === '/about') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'about.html')));
  if (url.pathname === '/avatar.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'navigator', 'avatar', 'avatar.js')));
  if (url.pathname === '/scanner-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'scanner-ui.js')));
  if (url.pathname === '/scan') return json(res, scanner.view(DIR, Number(url.searchParams.get('v') ?? -1)));
  if (url.pathname === '/gigachat') return json(res, gigachat.info());
  if (url.pathname === '/ai/state') return json(res, scanner.talk());
  if (url.pathname === '/settings') return json(res, { values: config, voice: voice.status(config.speaker), dir: DIR, journals: journals().length, codex: codex.stamp().updated, sites: sites.get().updated });
  if (url.pathname === '/settings/export') return json(res, { app: 'razvedchik', version: 1, saved: new Date().toISOString(), settings: config, marks: galaxy.allMarks() });
  if (url.pathname === '/settings-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'settings-ui.js')));
  if (url.pathname === '/map') return json(res, galaxy.galaxy(DIR, codex.places()));
  if (url.pathname === '/map/version') return json(res, galaxy.stamp(DIR));
  if (url.pathname === '/map/system') {
    return void galaxy.system(url.searchParams.get('id') || '').then(d => json(res, d || {}), err => { console.error(err.message); json(res, {}); });
  }
  if (url.pathname === '/engineer') {
    const found = shipFor(url.searchParams.get('id')), goal = url.searchParams.get('goal');
    return json(res, { checks: found ? engineer.analyse(found.ship, found.power, Object.hasOwn(engineer.GOALS, goal) ? goal : 'all') : [] });
  }
  if (url.pathname === '/ship') return json(res, ship.view(state.here, path.join(DIR, 'ModulesInfo.json'), url.searchParams.get('id')));
  if (['/ship-data.js', '/ship-models.js', '/ship3d.js', '/ship-names.js', '/engineer-ui.js', '/ship-ui.js'].includes(url.pathname)) return send(res, 200, 'text/javascript; charset=utf-8', fs.readFileSync(path.join(__dirname, url.pathname.slice(1))));
  if (url.pathname === '/codex') return json(res, codex.index());
  if (url.pathname === '/codex/version') return json(res, codex.stamp());
  if (url.pathname === '/codex/entry') return json(res, codex.detail(url.searchParams.get('id') || '') || {});
  if (url.pathname === '/data') {
    const v = state.view();
    // фото из того же списка, что и в «Кодексе»
    const groups = (v.seek ? v.seek.genera : []).concat(...v.bodies.map(b => b.prediction ? b.prediction.genera : []));
    for (const g of groups) for (const s of g.species) s.photo = codex.photo(g.genus, s.name);
    return json(res, { ...v, warnings: v.warnings.concat(fuel.warnings()), voice: config.voice, route: fuel.view() });
  }
  if (url.pathname === '/overlay') {
    const after = Number(url.searchParams.get('after') ?? -1);
    const news = state.since(after);
    // плашка сообщает, говорит ли сейчас голос
    if (url.searchParams.has('speaking')) scanner.speaking(url.searchParams.get('speaking') === '1');
    // нейроголос отдаёт готовые файлы, а пока он недоступен, текст читает голос Windows
    let say = config.voice ? news.say : [];
    if (say.length && voice.push(say, config.speaker)) say = [];
    if (!config.voice) voice.clear();
    return json(res, { seq: news.seq, say, play: voice.take(), lines: state.lines().concat(fuel.warnings(), fuelLine()), voice: config.voice, rate: config.rate, volume: config.volume, cut: false,
      show: config.overlay, size: config.overlaySize, opacity: config.overlayOpacity, reset: config.overlayReset,
      avatar: config.avatar, style: config.avatarStyle, talk: scanner.talk().mode });
  }
  send(res, 404, 'text/plain', 'нет');
});

// свой корабль с оснащением; пустые модели из списка всех кораблей не разбираются
function shipFor(id) {
  const d = ship.view(state.here, path.join(DIR, 'ModulesInfo.json'), id == null || id === '' ? null : String(id));
  return d.ship && !d.catalog && d.ship.modules.length ? { ship: d.ship, power: d.power } : null;
}

// строка для плашки: куда прыгать за топливом
function fuelLine() {
  const r = fuel.view(), best = r && r.options && r.options[0];
  return best && best.path && best.path.length && !r.local ? ['Заправка: ' + best.path[0] + (best.path.length > 1 ? ' → ' + best.name : '')] : [];
}

// вторая плашка не появится: overlay.ps1 сам это проверяет
function startOverlay() {
  spawn('powershell', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', path.join(__dirname, 'overlay.ps1'), '-Port', String(PORT)],
    { stdio: 'ignore', windowsHide: true });
}
function openWindow() {
  startOverlay();
  spawn('cmd', ['/c', 'start', '""', 'msedge', `--app=${origins[0]}`, '--window-size=480,900'], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}

server.on('error', err => {
  if (err.code === 'EADDRINUSE') { console.log('Разведчик уже запущен.'); if (process.argv.includes('--open')) openWindow(); setTimeout(() => process.exit(), 500); }
  else throw err;
});
server.listen(PORT, '127.0.0.1', () => {
  if (config.speaker) voice.start();
  codex.start();
  console.log('Разведчик: ' + origins[0]);
  if (process.argv.includes('--open')) openWindow();
});
