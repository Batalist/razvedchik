// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Дневник экспедиции: черновик считается по журналам, а в diary.json попадает только то, что одобрил командир.
const fs = require('fs'), path = require('path');
const gigachat = require('./navigator/gigachat.js');

const FILE = path.join(__dirname, 'diary.json');
const facts = new Map();          // ключ события -> { t, kind, value, name }; повторный скан не считается дважды
const note = (key, t, kind, value = 1, name = '') => facts.set(key, { t, kind, value, name });

function handle(e) {
  const t = e.timestamp;
  switch (e.event) {
    case 'FSDJump': case 'CarrierJump': note('jump' + t, t, 'jump', e.JumpDist || 0, e.StarSystem); break;
    case 'Scan':
      if (e.WasDiscovered === false && (e.StarType || e.PlanetClass)) {
        const id = e.SystemAddress + '/' + e.BodyID;
        if (!facts.has('new' + id)) note('new' + id, t, e.StarType && !e.DistanceFromArrivalLS ? 'system' : 'body', 1, e.StarSystem);
      }
      break;
    case 'SAAScanComplete': note('map' + e.SystemAddress + '/' + e.BodyID, t, 'mapped'); break;
    case 'ScanOrganic': if (e.ScanType === 'Analyse') note('bio' + t, t, 'sample', 1, e.Species_Localised || ''); break;
    case 'SellExplorationData': case 'MultiSellExplorationData': note('carto' + t, t, 'carto', e.TotalEarnings || 0); break;
    case 'SellOrganicData': note('organic' + t, t, 'organic', (e.BioData || []).reduce((a, d) => a + (d.Value || 0) + (d.Bonus || 0), 0)); break;
    case 'Touchdown': if (e.PlayerControlled) note('land' + t, t, 'landing'); break;
  }
}

function stats(from, to) {
  const s = { jumps: 0, distance: 0, systems: 0, bodies: 0, mapped: 0, samples: 0, landings: 0, carto: 0, organic: 0, first: '', last: '', species: [] };
  const list = [...facts.values()].filter(x => x.t >= from && x.t <= to).sort((a, b) => a.t < b.t ? -1 : 1);
  const species = new Set();
  for (const x of list) {
    if (x.kind === 'jump') { s.jumps++; s.distance += x.value; if (!s.first) s.first = x.name; s.last = x.name; }
    else if (x.kind === 'system') { s.systems++; s.bodies++; }
    else if (x.kind === 'body') s.bodies++;
    else if (x.kind === 'mapped') s.mapped++;
    else if (x.kind === 'sample') { s.samples++; if (x.name) species.add(x.name); }
    else if (x.kind === 'landing') s.landings++;
    else if (x.kind === 'carto') s.carto += x.value;
    else if (x.kind === 'organic') s.organic += x.value;
  }
  s.distance = Math.round(s.distance);
  s.species = [...species];
  return s;
}

const num = n => n.toLocaleString('ru-RU');
function describe(s) {
  const lines = [
    s.jumps && 'Прыжков: ' + s.jumps + ', пройдено ' + num(s.distance) + ' св. лет (' + s.first + ' — ' + s.last + ').',
    s.systems && 'Открыто впервые систем: ' + s.systems + '.',
    s.bodies && 'Открыто впервые тел: ' + s.bodies + '.',
    s.mapped && 'Картографировано планет: ' + s.mapped + '.',
    s.landings && 'Посадок: ' + s.landings + '.',
    s.samples && 'Собрано образцов жизни: ' + s.samples + (s.species.length ? ' (' + s.species.slice(0, 8).join(', ') + ')' : '') + '.',
    s.carto + s.organic && 'Продано данных на ' + num(s.carto + s.organic) + ' кр.'
  ].filter(Boolean);
  return lines.join('\n') || 'За это время записей о полётах нет.';
}

function load() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return Array.isArray(d.entries) ? d.entries : []; }
  catch (err) { if (err.code === 'ENOENT') return []; throw err; }        // повреждённый файл не перезаписывается
}
const store = entries => fs.writeFileSync(FILE, JSON.stringify({ entries }, null, 2));

// дата по календарю игры: время UTC, год на 1286 больше нашего
const gameDate = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года';

// period: day — сегодня, week — семь дней, since — после последней записи, all — всё
function draft(period, entries) {
  const now = new Date(), to = now.toISOString().slice(0, 19) + 'Z';
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (period === 'week' ? 6 : 0));
  const last = entries.reduce((a, x) => x.to > a ? x.to : a, '');
  const from = period === 'all' ? '' : period === 'since' ? last : day.toISOString().slice(0, 19) + 'Z';
  return { from, to, title: 'Экспедиция, ' + gameDate(now), text: describe(stats(from, to)) };
}

const view = period => { const entries = load(); return { draft: draft(period, entries), entries: entries.slice().reverse() }; };

function save(data) {
  const title = String(data.title || '').trim().slice(0, 120), text = String(data.text || '').trim().slice(0, 6000);
  if (!text) return { error: 'Пустую запись сохранять не буду.' };
  const entries = load(), old = entries.find(x => x.id === data.id);
  if (data.id && !old) return { error: 'Эта запись уже удалена.' };
  if (old) Object.assign(old, { title, text, edited: new Date().toISOString() });
  else entries.push({ id: Date.now().toString(36), from: String(data.from || '').slice(0, 30), to: String(data.to || '').slice(0, 30) || new Date().toISOString(), title, text, created: new Date().toISOString() });
  store(entries);
  return { ok: true };
}
function remove(id) { store(load().filter(x => x.id !== id)); return { ok: true }; }

// краткий итог от штурмана: только подставляется в черновик, сохраняет командир
async function summary(text) {
  const write = gigachat.writer();
  if (!write) return { error: 'Для итога нужен ключ GigaChat: вставьте его в настройках.' };
  try {
    const reply = await write([
      { role: 'system', content: 'Ты штурман исследовательского корабля в игре Elite Dangerous. По фактам напиши короткий итог вылета для дневника: две-три фразы по-русски, от первого лица экипажа («мы»). Не придумывай событий, названий и цифр, которых нет в фактах. Не упоминай гибель, смерти и потери кораблей.' },
      { role: 'user', content: String(text || '').slice(0, 3000) }
    ]);
    // предложения о гибели и потерях в дневник не попадают, даже если ИИ их всё же написал
    const clean = reply.replace(/\*\*|__|^#+\s*/gm, '').split(/(?<=[.!?…])\s+/).filter(x => !/гибел|погиб|смерт|потеря/i.test(x)).join(' ');
    return { text: clean.trim().slice(0, 1000) };
  } catch (err) {
    console.error('Дневник:', err.message);
    return { error: 'GigaChat сейчас не ответил, попробуйте позже.' };
  }
}

module.exports = { handle, view, save, remove, summary, stats };
