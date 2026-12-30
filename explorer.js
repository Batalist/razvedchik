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
const extra = require('./codex-extra.js');
const hunt = require('./codex-hunt.js');
const ship = require('./ship.js');
const { SHIP_DATA } = require('./ship-data.js');
const engineer = require('./engineer.js');
const readiness = require('./readiness.js');
const calc = require('./ship-calc.js');
const builds = require('./builds.js');
const materials = require('./materials.js');
const diary = require('./diary.js');
const commander = require('./commander.js');
const research = require('./research.js');
const shots = require('./screenshots.js');
const portrait = require('./portrait.js');
const stations = require('./stations.js');
const plan = require('./plan.js');
const planets = require('./planets.js');
const galaxy = require('./galaxy.js');
const target = require('./target.js');
const compass = require('./compass.js');
const atlas = require('./atlas.js');
const mapx = require('./mapx.js');
const scout = require('./scout.js');

const PORT = Number(process.env.PORT) || 8766;
const DIR = process.env.ED_JOURNALS || path.join(os.homedir(), 'Saved Games', 'Frontier Developments', 'Elite Dangerous');
const settings = require('./settings.js');
const sites = require('./sites.js');
const scanner = require('./scanner.js');
const gigachat = require('./navigator/gigachat.js');
const voice = require('./navigator/voice');
const persona = require('./navigator/persona.js');
const news = require('./navigator/news.js');
const greet = require('./navigator/greet.js');
const jokes = require('./navigator/jokes.js');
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
    try { state.handle(e, live); target.arrival(e, live); ship.handle(e); codex.handle(e); galaxy.handle(e); mapx.handle(e); scout.handle(e); materials.handle(e); readiness.handle(e, live, state.say); builds.handle(e); diary.handle(e, live); commander.handle(e); research.handle(e, live); plan.handle(e, live); target.handle(e, live); compass.handle(e, live); atlas.handle(e, live); news.handle(e, live); greet.handle(e); jokes.handle(e, live); } catch (err) { console.error(e.event, err.message); }
  }
}

function status() {
  try {
    const file = path.join(DIR, 'Status.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const fresh = !!data.Flags || !!data.Flags2 ? Date.now() - fs.statSync(file).mtimeMs < 3600000 : false;
    state.tick(data, fresh);
    atlas.tick(data, fresh);
    target.status(data, fresh);
    readiness.tick(data, fresh, state.gravity(), state.say);
  } catch {}                                        // игра как раз переписывает файл
}

research.onNews(text => state.say(text, true));
plan.onNews(text => state.say(text, true));
diary.onSay(text => state.say(text, true, 'Notes'));
// что ещё выменять по плану: считается по нынешнему запасу, поэтому сделанные обмены сразу уходят из списка
function materialPlan(found, m) {
  const s = engineer.report(found.ship, found.power, Object.hasOwn(engineer.GOALS, m.goal) ? m.goal : 'all', m.target).shopping;
  const need = new Set(s.materials.map(x => x.code));
  return { goal: m.goal, target: m.target, known: s.known, done: m.done.filter(x => need.has(x.code)),
    list: s.materials.filter(x => x.missing).map(x => ({ name: x.name, type: x.type, missing: x.missing, trade: x.trade || [], rest: x.trade ? x.rest : x.missing })) };
}
const traderKinds = p => [...new Set(p.list.filter(x => x.trade.length).map(x => x.type))];
plan.onTrades(id => {
  try {
    const found = shipFor(id), m = found && plan.view(found.ship).materials;
    return m ? traderKinds(materialPlan(found, m)) : [];
  } catch { return []; }
});
// к предупреждению о гравитации добавляется состояние самого корабля
state.onLanding(() => { const d = shipNow(null); return d.ship && d.current ? readiness.landing(d.ship, state.here.statusFresh ? state.here.status : null) : []; });
for (const f of journals()) read(f, false);
status();
setInterval(() => {
  try {
    status();
    for (const f of journals().slice(-2)) read(f, true);
    fuel.watch(DIR);
    readiness.cargo(DIR);
    planets.watch();
    scanner.watch(DIR);
    extra.watch();
    hunt.watch();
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
    if (['/codex/goal', '/codex/near', '/codex/route'].includes(url.pathname)) {
      req.on('end', async () => {
        try {
          const data = JSON.parse(body) || {};
          json(res, url.pathname === '/codex/route' ? await hunt.route(String(data.mode), extra.goals()) : url.pathname === '/codex/goal' ? extra.setGoal(String(data.id), data.on === true) : await extra.near(String(data.id)));
        } catch (err) { console.error(err.message); send(res, 400, 'text/plain', 'нет'); }
      });
      return;
    }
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
  if (req.method === 'POST' && url.pathname === '/mapx/plan') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      try { json(res, mapx.change(JSON.parse(body) || {})); }
      catch (err) { console.error('Экспедиция:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/compass') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 20000) req.destroy(); });
    req.on('end', () => {
      try { json(res, compass.action(DIR, JSON.parse(body) || {})); }
      catch (err) { console.error('Компас:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/atlas') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { size += d.length; if (size > 60000) return req.destroy(); chunks.push(d); });
    req.on('end', () => {
      try { json(res, atlas.action(JSON.parse(Buffer.concat(chunks).toString('utf8')) || {})); }
      catch (err) { console.error('Атлас:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/settings') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    let body = '';
    req.on('data', d => { body += d; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      let s; try { s = JSON.parse(body) || {}; } catch { return send(res, 400, 'text/plain', 'нет'); }
      const before = persona.voice(), look = config.avatarStyle + ':' + config.persona;
      try { settings.save(s); } catch (err) { console.error('Настройки:', err.message); return send(res, 500, 'text/plain', 'не записано'); }
      state.setSettings(config);
      const after = persona.voice();
      if (JSON.stringify(after) !== JSON.stringify(before)) { voice.clear(); voice.retry(); if (after.speaker) voice.start(); }
      // выбранный штурман представляется
      if (look !== config.avatarStyle + ':' + config.persona && config.voice) state.say(persona.current().hello, true);
      json(res, config);
    });
    return;
  }
  // настройки, что были до сброса или загрузки из файла
  if (req.method === 'POST' && url.pathname === '/settings/restore') {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    req.resume();
    try {
      if (!settings.restore()) return send(res, 409, 'text/plain', 'нет копии');
      state.setSettings(config);
      voice.clear(); voice.retry(); if (persona.voice().speaker) voice.start();
      return json(res, config);
    } catch (err) { console.error('Настройки:', err.message); return send(res, 500, 'text/plain', 'не записано'); }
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
        settings.keep();
        settings.save(values);
        state.setSettings(config);
        json(res, { values: config, marks: galaxy.importMarks(file.marks) });
      } catch (err) { console.error(err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  if (req.method === 'POST' && url.pathname === '/hello') {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    req.resume();
    return greet.greet() ? json(res, {}) : send(res, 409, 'text/plain', 'нет');
  }
  if (req.method === 'POST' && (url.pathname === '/settings/test' || url.pathname === '/settings/overlay')) {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    req.resume();
    if (url.pathname === '/settings/test') state.say(persona.current().hello, true);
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
  if (req.method === 'POST' && (url.pathname.startsWith('/ai/') || url.pathname.startsWith('/scan/'))) {
    if (!origins.includes(req.headers.origin)) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 3000) req.destroy(); });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}; } catch {}
      if (url.pathname === '/scan/now') scanner.watch(DIR, true);
      if (url.pathname === '/scan/route') return json(res, scanner.along(DIR));
      if (url.pathname === '/scan/own') {
        try { return json(res, scanner.own(body)); }
        catch (err) { console.error('Сканер:', err.message); return json(res, { error: 'Не удалось сохранить.' }); }
      }
      if (url.pathname.startsWith('/ai/')) news.touch();
      if (url.pathname === '/ai/ask') {
        // «запиши…» — это заметка в дневник, а не вопрос штурману
        let said = '';
        try { said = diary.spokenNote(body.text, state.here); } catch (err) { console.error('Заметка:', err.message); said = 'Не получилось записать заметку.'; }
        if (said) { scanner.note(said); state.say(said, true); }
        else scanner.ask(body.text).catch(err => console.error(err.message));
      }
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
        const file = text && await voice.synth(text, persona.voice());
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
  // сохранённые сборки: записываются только по кнопке
  if (req.method === 'POST' && url.pathname === '/builds') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 3000) req.destroy(); });
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}, d = shipNow(body.ship), mine = d.catalog ? null : d.ship;
        if (body.op === 'save') builds.save(body.id ? String(body.id) : null, body.name, mine);
        else if (body.op === 'rename') builds.rename(String(body.id), body.name);
        else if (body.op === 'drop') builds.drop(String(body.id));
        else return send(res, 400, 'text/plain', 'нет');
        json(res, builds.view(mine, state.here.pos));
      } catch (err) { json(res, { error: /[а-я]/i.test(err.message) ? err.message : 'Не получилось: проверьте файл builds.json.' }); }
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
  // дневник: записи появляются и меняются только по действиям командира
  if (req.method === 'POST' && url.pathname.startsWith('/diary/')) {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > (url.pathname === '/diary/photo' ? 4.2e6 : 200000)) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {};
        const ops = { '/diary/photo': diary.addPhoto, '/diary/mark': diary.mark, '/diary/restore': diary.restore, '/diary/purge': diary.purge, '/diary/unnote': diary.unnote, '/diary/trip': diary.nameTrip, '/diary/style': diary.style };
        if (Object.hasOwn(ops, url.pathname)) return json(res, await ops[url.pathname](body));
        if (url.pathname === '/diary/note') return json(res, diary.addNote(body, state.here));
        if (url.pathname === '/diary/save') return json(res, diary.save(body));
        if (url.pathname === '/diary/delete') return json(res, diary.remove(String(body.id)));
        if (url.pathname === '/diary/extra') return json(res, await diary.extra(body));
        send(res, 404, 'text/plain', 'нет');
      } catch (err) { console.error('Дневник:', err.message); json(res, { error: 'Не получилось: проверьте файл diary.json.' }); }
    });
    return;
  }
  // снимки для исследований: картинка крупнее обычного запроса
  if (req.method === 'POST' && url.pathname.startsWith('/research/')) {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 7e6) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {};
        if (url.pathname === '/research/lastshot') {
          const file = await shots.latest();
          if (!file) return send(res, 404, 'text/plain', 'нет');
          res.writeHead(200, { 'Content-Type': file.type, 'Cache-Control': 'no-store' });
          return res.end(fs.readFileSync(file.path));
        }
        const image = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(body.image || '');
        const thumb = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,80000}$/.test(body.thumb || '') ? body.thumb : '';
        if (url.pathname !== '/research/shot' || !image || !thumb) return json(res, { error: 'Не получилось прочитать снимок.' });
        json(res, research.ask(String(body.id), body.text, place(), { type: image[1], image: Buffer.from(image[2], 'base64'), thumb }));
      } catch (err) { console.error('Снимок:', err.message); json(res, { error: 'Не получилось прочитать снимок.' }); }
    });
    return;
  }
  // станции, маршрут и план: в Spansh уходят только координаты и названия модулей, по кнопке
  if (req.method === 'POST' && ['/stations', '/route', '/plan'].includes(url.pathname)) {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 3000) req.destroy(); });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {};
        const found = shipFor(body.id), goal = Object.hasOwn(engineer.GOALS, body.goal) ? body.goal : 'all';
        if (!found) return json(res, { error: 'Данных об оснащении этого корабля нет.' });
        const items = engineer.report(found.ship, found.power, goal, 5).advice?.items || [];
        const item = items.find(x => x.title === body.item);
        if (url.pathname === '/plan') {
          const target = Math.max(1, Math.min(5, Math.round(Number(body.target)) || 5));
          if (typeof body.materials === 'boolean') plan.setMaterials(found.ship, body.materials, goal, target);
          else if (body.drop) plan.remove(found.ship, String(body.drop));
          else if (item) plan.toggle(found.ship, item, !!body.on);
          return json(res, {});
        }
        if (!state.here.pos) return json(res, { error: 'Пока неизвестно, где вы находитесь. Запустите игру.' });
        const pad = (SHIP_DATA[found.ship.type] || {}).pad, o = body.opts || {};
        const opts = { planet: o.planet !== false, permit: o.permit !== false, ls: Number(o.ls) || 0, days: Number(o.days) || 0 };
        const from = state.here.system;
        if (url.pathname === '/route') {
          let { parts, broker, size, materials: mats } = plan.pending(found.ship);
          if (!size && !mats) {                              // плана нет — берётся всё из советов, кроме лежащего на складе
            parts = items.flatMap(x => x.buy || (x.unlock ? [x.unlock] : [])).filter(p => plan.warehouse([p.id]).length < p.qty);
            broker = (items.find(x => x.broker) || {}).broker || null;
          }
          const way = { ...await stations.route(parts, state.here.pos, pad, opts, broker, mats ? traderKinds(materialPlan(found, mats)) : []), from };
          plan.saveRoute(found.ship, way);
          return json(res, way);
        }
        let groups;
        if (['Raw', 'Manufactured', 'Encoded'].includes(body.trader)) groups = await stations.traders(body.trader, state.here.pos, pad, opts);
        else if (item && item.broker) groups = await stations.broker(item.broker, state.here.pos, pad, opts);
        else if (item && item.buy) groups = await stations.buy(item.buy, state.here.pos, pad, opts);
        else return json(res, { error: 'Этот совет уже не актуален.' });
        json(res, { groups, from, pad });
      } catch (err) { console.error('Станции:', err.message); json(res, { error: url.pathname === '/plan' ? 'Не получилось: проверьте файл plan.json.' : 'База станций Spansh сейчас недоступна. Попробуйте чуть позже.' }); }
    });
    return;
  }
  // портрет командира хранится только на этом компьютере
  if (req.method === 'POST' && url.pathname === '/portrait') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 700000) req.destroy(); });
    req.on('end', () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) || {};
        if (body.remove === true) portrait.remove(commander.id());
        else if (!portrait.save(commander.id(), body.image)) return send(res, 400, 'text/plain', 'нет');
        json(res, {});
      } catch (err) { console.error('Портрет:', err.message); send(res, 400, 'text/plain', 'нет'); }
    });
    return;
  }
  // исследования: вопросы уходят в GigaChat только по действию командира
  if (req.method === 'POST' && url.pathname === '/research') {
    if (!origins.includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 403, 'text/plain', 'нет');
    const chunks = [];
    let size = 0;
    req.on('data', d => { chunks.push(d); size += d.length; if (size > 40000) req.destroy(); });
    req.on('end', async () => {
      try {
        json(res, await research.act(JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}, place()));
      } catch (err) { console.error('Исследования:', err.message); json(res, { error: 'Не получилось: проверьте файл research.json.' }); }
    });
    return;
  }
  if (req.method !== 'GET') return send(res, 405, 'text/plain', 'нет');
  const shot = /^\/help\/(start|seek|materials|bodies|codex|map|scanner|route|voice|ship|shipinfo|holds|catalog|ready|builds|swap|storage|engineer|looks|settings|key|planet|research)\.png$/.exec(url.pathname);
  if (shot) {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(path.join(__dirname, 'help', shot[1] + '.png')));
  }
  if (url.pathname === '/help-text.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'help-text.js')));
  if (url.pathname === '/help-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'help-ui.js')));
  if (url.pathname === '/') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'index.html')));
  if (url.pathname === '/codex-icons.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'codex-icons.js')));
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
  if (url.pathname === '/settings') return json(res, { values: config, defaults: settings.defaults, backup: settings.backup()?.saved || '', plate: Date.now() - plateSeen < 6000, game: state.here.statusFresh ? state.here.system || 'есть связь' : '', voice: voice.status(persona.voice()), dir: DIR, journals: journals().length, codex: codex.stamp().updated, sites: sites.get().updated });
  if (url.pathname === '/settings/export') return json(res, { app: 'razvedchik', version: 1, saved: new Date().toISOString(), settings: config, marks: galaxy.allMarks() });
  if (url.pathname === '/settings-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'settings-ui.js')));
  if (url.pathname === '/compass') return json(res, compass.view(DIR, Date.now(), url.searchParams.has('full')));
  if (url.pathname === '/atlas') return json(res, atlas.list());
  if (url.pathname === '/atlas/marks') return json(res, atlas.marks());
  if (url.pathname === '/atlas/latest') return json(res, atlas.latest());
  if (url.pathname === '/atlas/photos') return json(res, atlas.shots());
  if (url.pathname === '/atlas/body') { const v = atlas.view(url.searchParams.get('key') || ''); return v ? json(res, v) : send(res, 404, 'text/plain', 'нет'); }
  if (url.pathname === '/atlas/external') { const key = url.searchParams.get('key') || ''; return atlas.view(key) ? atlas.external(key).then(x => json(res, x)).catch(err => { console.error(err.message); send(res, 502, 'text/plain', 'нет'); }) : send(res, 404, 'text/plain', 'нет'); }
  if (url.pathname === '/atlas/photo') {
    const p = atlas.photo(url.searchParams.get('id') || '');
    if (!p) return send(res, 404, 'text/plain', 'нет');
    res.writeHead(200, { 'Content-Type': p.type, 'Cache-Control': 'private, max-age=3600' });
    return res.end(p.data);
  }
  if (url.pathname === '/planet-ui.js') return send(res, 200, 'text/javascript', fs.readFileSync(path.join(__dirname, 'planet-ui.js')));
  if (url.pathname === '/scout') return json(res, scout.view(url.searchParams.get('order')));
  if (url.pathname === '/scout/route') return json(res, scout.route(DIR, url.searchParams.get('look') === '1'));
  if (url.pathname.startsWith('/mapx/')) {
    try {
      if (url.pathname === '/mapx/todo') return json(res, mapx.todo());
      if (url.pathname === '/mapx/unsold') return json(res, mapx.unsold());
      if (url.pathname === '/mapx/plan') return json(res, mapx.expedition());
      if (url.pathname === '/mapx/regions') return json(res, mapx.regionList());
      if (url.pathname === '/mapx/region') return json(res, mapx.regionMissing(Number(url.searchParams.get('no'))));
      if (url.pathname === '/mapx/history') return json(res, mapx.history(url.searchParams.get('id') || ''));
    } catch (err) { console.error('Карта:', err.message); return send(res, 500, 'text/plain', 'нет'); }
  }
  if (url.pathname === '/map') return json(res, galaxy.galaxy(DIR, codex.places()));
  if (url.pathname === '/map/version') return json(res, galaxy.stamp(DIR));
  if (url.pathname === '/map/system') {
    return void galaxy.system(url.searchParams.get('id') || '').then(d => json(res, d || {}), err => { console.error(err.message); json(res, {}); });
  }
  if (url.pathname === '/engineer') {
    const found = shipFor(url.searchParams.get('id')), goal = url.searchParams.get('goal');
    const target = Math.max(1, Math.min(5, Math.round(Number(url.searchParams.get('target')) || 5)));
    if (!found) return json(res, { checks: [] });
    const report = engineer.report(found.ship, found.power, Object.hasOwn(engineer.GOALS, goal) ? goal : 'all', target);
    let mine = null;
    try {
      mine = plan.view(found.ship);
      if (mine.materials) mine.materials = materialPlan(found, mine.materials);
      for (const x of (report.advice || {}).items || []) {
        const parts = x.buy || (x.unlock ? [x.unlock] : []);
        x.stored = plan.warehouse(parts.map(p => p.id));
        x.planned = parts.length > 0 && mine.items.some(i => i.key === plan.keyOf(parts));
      }
    } catch (err) { console.error('План:', err.message); }
    return json(res, { ...report, plan: mine, workshops: stations.workshops(report.shopping, state.here.pos), from: state.here.system });
  }
  if (url.pathname === '/slef') return json(res, ship.slef(url.searchParams.get('id')) || { error: 'Записи об этом корабле нет.' });
  if (url.pathname === '/diary/image') {
    const image = diary.photo(url.searchParams.get('id'));
    if (!image) return send(res, 404, 'text/plain', 'нет');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' });
    return res.end(image);
  }
  if (url.pathname === '/diary' || url.pathname === '/diary/draft') {
    const g = k => url.searchParams.get(k) || '';
    try { return json(res, url.pathname === '/diary' ? diary.view(state.here) : diary.preview(g('period'), g('from'), g('to'), atlas.shots())); }
    catch (err) { console.error('Дневник:', err.message); return json(res, { error: 'Файл diary.json повреждён, он не изменён.' }); }
  }
  if (url.pathname === '/research') {
    try { const id = url.searchParams.get('id'); return json(res, id ? research.item(id) : research.list()); }
    catch (err) { console.error('Исследования:', err.message); return json(res, { error: 'Файл research.json повреждён, он не изменён.' }); }
  }
  if (url.pathname === '/commander') return json(res, { ...commander.view(diary.stats('', 'z')), portrait: portrait.stamp(commander.id()) });
  if (url.pathname === '/portrait') {
    const image = portrait.read(commander.id());
    if (!image) return send(res, 404, 'text/plain', 'нет');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
    return res.end(image);
  }
  if (url.pathname === '/ready') return json(res, readiness.view(shipNow(url.searchParams.get('id')), state.here, state.planet()));
  if (url.pathname === '/builds') { const d = shipNow(url.searchParams.get('id')); return json(res, builds.view(d.catalog ? null : d.ship, state.here.pos)); }
  if (url.pathname === '/builds/slef') { try { return json(res, builds.slef(url.searchParams.get('id')) || { error: 'Такой сборки нет.' }); } catch { return json(res, { error: 'Файл builds.json не читается.' }); } }
  if (url.pathname === '/storage') { const d = shipNow(url.searchParams.get('id')); return json(res, builds.storage(state.here.pos, d.catalog ? null : d.ship)); }
  if (url.pathname === '/swap') {
    const d = shipNow(url.searchParams.get('id'));
    if (!d.ship || d.catalog || !d.ship.modules.length) return json(res, { ship: null });
    let set = {};
    try { set = JSON.parse(url.searchParams.get('set') || '{}'); } catch {}
    const x = calc.swap(d.ship, (d.power || {}).draw, set, url.searchParams.get('slot')), kept = builds.stored();
    for (const o of x.options) { const s = kept[o.item.split('*')[0]]; if (s) o.stored = s; }
    return json(res, { ship: { id: d.ship.id, type: d.ship.type, name: d.ship.name }, ...x });
  }
  if (url.pathname === '/ship') {
    const d = shipNow(url.searchParams.get('id')), e = d.ship && !d.catalog && d.ship.modules.length ? calc.energy(d.ship, (d.power || {}).draw) : null;
    return json(res, { ...d, wants: e ? Object.fromEntries(e.plan.map(p => [p.slot, p.want])) : {} });
  }
  if (['/ship-data.js', '/ship-models.js', '/ship3d.js', '/ship-names.js', '/ship-ready-ui.js', '/ship-build-ui.js', '/engineer-ui.js', '/engineer-plan-ui.js', '/ship-ui.js', '/diary-ui.js', '/diary-view.js', '/portrait-ui.js', '/commander-ui.js', '/research-ui.js', '/menu-ui.js', '/hyphen.js', '/atlas-map.js', '/atlas-ui.js', '/mapx-ui.js', '/scout-ui.js', '/codex-hunt-ui.js', '/scan-rank.js'].includes(url.pathname)) return send(res, 200, 'text/javascript; charset=utf-8', fs.readFileSync(path.join(__dirname, url.pathname.slice(1))));
  if (url.pathname === '/codex') return json(res, codex.index());
  if (url.pathname === '/codex/seek') return json(res, extra.seek());
  if (url.pathname === '/codex/progress') return json(res, hunt.progress());
  if (url.pathname === '/codex/spots') return json(res, hunt.spots(url.searchParams.get('id') || ''));
  if (url.pathname === '/codex/feed') return json(res, codex.history());
  if (url.pathname === '/codex/version') return json(res, codex.stamp());
  if (url.pathname === '/codex/entry') return json(res, codex.detail(url.searchParams.get('id') || '') || {});
  if (url.pathname === '/data') {
    const v = state.view();
    // фото из того же списка, что и в «Кодексе»
    const groups = (v.seek ? v.seek.genera : []).concat(...v.bodies.map(b => b.prediction ? b.prediction.genera : []));
    for (const g of groups) for (const s of g.species) s.photo = codex.photo(g.genus, s.name);
    return json(res, { ...v, warnings: v.warnings.concat(fuel.warnings()), voice: config.voice, route: fuel.view() });
  }
  // страница для OBS только читает: очередь подсказок и голос остаются у плашки
  if (url.pathname === '/obs') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'obs.html')));
  if (url.pathname === '/obs/state') return json(res, { lines: state.lines().concat(fuel.warnings(), fuelLine()), size: config.overlaySize, opacity: config.overlayOpacity,
    avatar: config.avatar, style: config.avatarStyle, talk: scanner.talk().mode, target: target.lines(), mark: target.mark(), targetStyle: { color: config.targetColor, poi: config.targetPoiColor, bg: config.targetBg, opacity: config.targetOpacity } });
  if (url.pathname === '/overlay') {
    plateSeen = Date.now();
    const after = Number(url.searchParams.get('after') ?? -1);
    const news = state.since(after);
    // плашка сообщает, говорит ли сейчас голос
    if (url.searchParams.has('speaking')) scanner.speaking(url.searchParams.get('speaking') === '1');
    // нейроголос отдаёт готовые файлы, а пока он недоступен, текст читает голос Windows
    let say = config.voice ? news.say : [];
    if (say.length && voice.push(say, persona.voice(config.rate))) say = [];
    if (!config.voice) voice.clear();
    return json(res, { seq: news.seq, say, play: voice.take(), lines: state.lines().concat(fuel.warnings(), fuelLine()), voice: config.voice, rate: config.rate, volume: config.volume, cut: false,
      show: config.overlay, size: config.overlaySize, opacity: config.overlayOpacity, reset: config.overlayReset,
      avatar: config.avatar, style: config.avatarStyle, talk: scanner.talk().mode,
      target: target.lines(), mark: target.mark(), targetShow: config.targetPlate, targetStyle: { color: config.targetColor, poi: config.targetPoiColor, bg: config.targetBg, opacity: config.targetOpacity } });
  }
  send(res, 404, 'text/plain', 'нет');
});

// где командир и на чём летит: для исследований
function place() {
  const view = commander.view({});
  return { system: state.here.system, pos: state.here.pos, jump: state.here.jump, ship: view.ship.localised || view.ship.type };
}

// нынешний корабль, любой из ангара по номеру или пустая модель
const shipNow = id => ship.view(state.here, path.join(DIR, 'ModulesInfo.json'), id == null || id === '' ? null : String(id));
// свой корабль с оснащением; пустые модели из списка всех кораблей не разбираются
function shipFor(id) {
  const d = shipNow(id);
  return d.ship && !d.catalog && d.ship.modules.length ? { ship: d.ship, power: d.power } : null;
}

// строка для плашки: куда прыгать за топливом
function fuelLine() {
  const r = state.away() ? null : fuel.view(), best = r && r.options && r.options[0];
  return best && best.path && best.path.length && !r.local ? ['Заправка: ' + best.path[0] + (best.path.length > 1 ? ' → ' + best.name : '')] : [];
}

// когда плашка последний раз спрашивала данные: так видно, что она запущена
let plateSeen = 0;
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
  if (persona.voice().speaker) voice.start();
  news.onTold = scanner.note;
  news.start();
  greet.onSaid = scanner.note;
  greet.start();
  jokes.start();
  codex.start();
  research.start();
  console.log('Разведчик: ' + origins[0]);
  if (process.argv.includes('--open')) openWindow();
});
