// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Дополнения Кодекса: что искать в этой системе, цели командира, подсказки штурмана
// и поиск ближайших мест в Spansh (туда уходят координаты текущей системы и название находки).
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const codex = require('./codex.js');

const FILE = path.join(__dirname, 'codex-goals.json');
const MAX_GOALS = 5;
let goals = [];
try { const list = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (Array.isArray(list)) goals = list.slice(0, MAX_GOALS).map(String); } catch {}

function setGoal(id, on) {
  const known = codex.entries().some(e => e.id === id);
  if (on && known && !goals.includes(id)) {
    if (goals.length >= MAX_GOALS) return { goals, error: 'Целей может быть не больше ' + MAX_GOALS + '. Снимите одну из прежних.' };
    goals.push(id);
  } else if (!on) goals = goals.filter(x => x !== id);
  try { fs.writeFileSync(FILE, JSON.stringify(goals)); } catch (err) { console.error('Цели:', err.message); }
  codex.changed();
  return { goals };
}

// виды, предсказанные на телах текущей системы, которых ещё нет в Кодексе этого региона
function here() {
  const region = codex.region();
  if (!region) return [];
  const bio = new Map();
  const all = codex.entries();
  for (const e of all) if (e.group === 'bio') bio.set(e.family + '|' + e.en.split(' ').pop(), e);
  const out = [], v = state.view();
  for (const b of v.bodies) {
    const p = b.prediction;
    if (!p || b.done >= b.bio) continue;
    for (const g of p.genera) for (const s of g.species) {
      const e = bio.get(codex.pageOf(g.genus) + '|' + s.name);
      if (!e) continue;
      const fresh = !e.regions.includes(region), goal = goals.includes(e.id);
      if (fresh || goal) out.push({ id: e.id, bodyId: b.id, body: b.name, title: e.ru || e.en, family: e.family, genus: g.name,
        value: s.value, fresh, goal, sure: !!p.known });
    }
  }
  // цели, замеченные в этой системе раньше
  for (const e of all) if (goals.includes(e.id) && !out.some(x => x.id === e.id) && e.systems.includes(v.system))
    out.push({ id: e.id, bodyId: null, body: '', title: e.ru || e.en, family: e.family, genus: '', value: e.value, fresh: !e.regions.includes(region), goal: true, sure: true });
  return out.sort((a, b) => b.goal - a.goal || b.value - a.value);
}

function seek() {
  return { system: state.here.system, region: codex.region(), goals, here: here().slice(0, 40) };
}

// строка для плашки цели
function onBody(name) {
  const list = here().filter(x => x.body === name && x.bodyId != null);
  if (!list.length) return '';
  const goal = list.filter(x => x.goal).map(x => x.title);
  const fresh = [...new Set(list.filter(x => x.fresh).map(x => x.genus))];
  return [goal.length && 'Ваша цель: ' + goal.slice(0, 2).join(', '),
    fresh.length && 'Возможно новое для Кодекса: ' + fresh.slice(0, 3).join(', ')].filter(Boolean).join(' · ');
}

// штурман: один раз на каждое тело, после того как данные о системе перестали меняться
const told = new Set();
let started = false, pending = '', since = 0;
function watch(now = Date.now()) {
  if (!state.here.statusFresh) return;
  const list = here();
  const key = x => state.here.address + '|' + (x.bodyId ?? '') + '|' + (x.goal ? x.id : '');
  // то, что уже было известно при запуске программы, не повторяем
  if (!started) { started = true; list.forEach(x => told.add(key(x))); return; }
  const next = list.filter(x => !told.has(key(x)));
  if (!next.length) { pending = ''; return; }
  const mark = [...new Set(next.map(key))].sort().join(';');
  if (mark !== pending) { pending = mark; since = now; return; }
  if (now - since < 8000) return;
  next.forEach(x => told.add(key(x)));
  pending = '';
  const where = x => x.body ? 'на теле ' + x.body : 'в этой системе';
  const goal = next.filter(x => x.goal).slice(0, 2).map(x => 'Ваша цель ' + x.title + ' может быть ' + where(x) + '.');
  const bodies = new Map();
  for (const x of next) if (x.fresh && !x.goal) {
    if (!bodies.has(where(x))) bodies.set(where(x), new Set());
    bodies.get(where(x)).add(x.genus);
  }
  const fresh = [...bodies].slice(0, 3).map(([place, genera]) => place + ': ' + [...genera].slice(0, 3).join(', '));
  const text = goal.concat(fresh.length ? 'Возможны новые записи Кодекса: ' + fresh.join('; ') + '.' : []).join(' ');
  state.say(text, true, 'Codex');
}

/* ---------- ближайшие места по данным Spansh ---------- */
const cache = new Map();
async function near(id) {
  const e = codex.entries().find(x => x.id === id), pos = state.here.pos;
  if (!e || e.group === 'astro') return { error: 'Для этой записи поиск не предусмотрен.' };
  if (!pos) return { error: 'Пока неизвестно, где вы. Запустите игру или сделайте прыжок.' };
  const key = id + '|' + pos.join(',');
  const old = cache.get(key);
  if (old && Date.now() - old.at < 600000) return old.data;
  try {
    const res = await fetch('https://spansh.co.uk/api/bodies/search', { method: 'POST', signal: AbortSignal.timeout(60000),
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ExplorerHelper personal tool' },
      body: JSON.stringify({ filters: { landmarks: [{ subtype: [e.en] }] }, sort: [{ distance: { direction: 'asc' } }], size: 8, page: 0,
        reference_coords: { x: pos[0], y: pos[1], z: pos[2] } }) });
    if (!res.ok) throw new Error('ответ ' + res.status);
    const found = (await res.json()).results || [];
    const data = { from: state.here.system, list: found.map(b => ({ system: b.system_name, body: b.name,
      distance: Math.round(b.distance), ls: Math.round(b.distance_to_arrival || 0) })) };
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 50) cache.delete(cache.keys().next().value);
    return data;
  } catch (err) {
    console.error('Поиск ближайшего:', err.message);
    return { error: 'Spansh сейчас не отвечает, попробуйте позже.' };
  }
}

module.exports = { setGoal, seek, onBody, watch, near };
