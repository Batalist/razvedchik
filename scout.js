// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Вкладка «Разведка»: план по системе с оценкой времени, маршрут впереди, итоги вылета и обстановка вокруг командира.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const values = require('./values.js');
const galaxy = require('./galaxy.js');
const planets = require('./planets.js');
const diary = require('./diary.js');
const { values: config } = require('./settings.js');

/* ---------- темп командира: сколько времени занимают сбор и посадка ---------- */
const PACE = { sample: 250, land: 170, map: 150 };      // секунды; первые два уточняются по журналам
const seen = { sample: [], land: [] };
let started = null, near = null, at = { address: '', body: null };
const median = list => list.slice().sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)];
const learn = (kind, seconds) => { if (seconds > 20 && seconds < 1800) { seen[kind].push(seconds); if (seen[kind].length > 200) seen[kind].shift(); } };
const pace = kind => (seen[kind] || []).length >= 10 ? median(seen[kind]) : PACE[kind];

function handle(e) {
  const t = Date.parse(e.timestamp) / 1000;
  switch (e.event) {
    case 'LoadGame': started = near = null; break;
    case 'Location': case 'FSDJump': case 'CarrierJump': at = { address: String(e.SystemAddress), body: e.event === 'Location' ? e.BodyID ?? null : null }; near = null; break;
    case 'ApproachBody': near = { t, body: e.BodyID }; at = { address: String(e.SystemAddress), body: e.BodyID }; break;
    case 'SAAScanComplete': case 'SupercruiseExit': if (e.BodyID != null) at = { address: String(e.SystemAddress), body: e.BodyID }; break;
    case 'Touchdown': if (near) learn('land', t - near.t); near = null; break;
    case 'ScanOrganic':
      if (e.ScanType === 'Log') started = { t, species: e.Species };
      if (e.ScanType === 'Analyse') { if (started && started.species === e.Species) learn('sample', t - started.t); started = null; }
      break;
  }
}

/* ---------- план по системе ---------- */
// время перелёта в суперкрейсере: кривая подобрана по полётам из журналов, поэтому ответ приблизительный
const flight = ls => ls < 1 ? 0 : 60 + 45 * Math.log(1 + ls / 50);
// расстояние между телами: луны одной планеты рядом, остальное считается от своей звезды под прямым углом
function gap(s, a, b) {
  if (!a) return b.ls || 0;
  if (a.id === b.id) return 0;
  const parts = x => { const m = /^([A-Z]+)?\s*(\d+)?/.exec(state.short(s, x)) || []; return [m[1] || '', m[2] || '']; };
  const [sa, pa] = parts(a), [sb, pb] = parts(b);
  if (sa === sb && pa && pa === pb) return 10;
  let base = 0;
  if (sa === sb && sa.length === 1) for (const x of s.bodies.values()) if (x.star && state.short(s, x) === sa) base = x.ls || 0;
  return Math.hypot((a.ls || 0) - base, (b.ls || 0) - base);
}

function task(s, b) {
  if (b.star) return null;
  const mapValue = b.cls ? state.worth(b, true) : 0;
  const p = state.prediction(s, b), k = p && p.bonus ? 5 : 1;
  const rich = mapValue >= config.minPlanet;
  const alive = !!p && p.genera.length > 0 && p.max * k >= config.minBio;
  if (!rich && !alive) return null;
  const out = { id: b.id, name: state.short(s, b), cls: b.cls, ls: Math.round(b.ls || (b.ext || {}).ls || 0), gravity: b.gravity || 0, here: b.id === state.here.bodyId, low: 0, high: 0, work: 0 };
  // карта нужна ради денег или чтобы узнать роды до посадки
  if (rich || (alive && !p.known)) {
    const gain = b.mapped ? 0 : Math.max(0, mapValue - state.worth(b, false));
    out.map = { done: !!b.mapped, value: rich ? gain : 0, forLife: !rich };
    if (!b.mapped) { out.low += out.map.value; out.high += out.map.value; out.work += pace('map'); }
  }
  if (alive) {
    const left = Math.max(0, b.bio - b.done.size), rest = p.genera.filter(g => !b.done.has(g.genus));
    const sum = (list, best) => list.map(g => best ? g.max : g.min).sort((x, y) => best ? y - x : x - y).slice(0, left).reduce((a, x) => a + x, 0) * k;
    out.life = { total: b.bio, left, low: sum(rest, false), high: sum(rest, true), bonus: k > 1, known: p.known,
      genera: p.genera.map(g => ({ name: g.name, done: b.done.has(g.genus) })) };
    if (left) { out.low += out.life.low; out.high += out.life.high; out.work += pace('land') + left * pace('sample'); }
  }
  out.done = (!out.map || out.map.done || (out.map.forLife && out.life && !out.life.left)) && (!out.life || !out.life.left);
  return out;
}

function plan(order) {
  const h = state.here, s = state.systems.get(h.address);
  if (!s) return { system: h.system, steps: [], tasks: [], done: [], order };
  const known = [...s.bodies.values()].filter(b => b.star || b.cls).length;
  const honk = s.count > 0 || s.all, full = s.all || (s.count > 0 && known >= s.count);
  const steps = [{ key: 'honk', done: honk }, { key: 'fss', done: full, known, count: s.count }];
  const list = [...s.bodies.values()].map(b => task(s, b)).filter(Boolean);
  const left = list.filter(x => !x.done), tasks = [];
  let from = s.bodies.get(at.address === h.address ? h.bodyId ?? at.body : h.bodyId) || null, time = 0;
  // каждый раз выбирается лучшая цель от нынешнего места: начатая планета всегда первая
  while (left.length) {
    for (const x of left) {
      x.fly = Math.round(flight(gap(s, from, s.bodies.get(x.id))));
      x.minutes = Math.max(1, Math.round((x.fly + x.work) / 60));
      x.rate = Math.round((x.low + x.high) / 2 / x.minutes);
    }
    left.sort((a, b) => (b.here && !tasks.length) - (a.here && !tasks.length) || (order === 'near' ? a.fly - b.fly : b.rate - a.rate) || a.ls - b.ls);
    const next = left.shift();
    tasks.push(next); time += next.minutes; from = s.bodies.get(next.id);
  }
  const sum = key => tasks.reduce((a, x) => a + x[key], 0);
  return { system: h.system, steps, tasks, done: list.filter(x => x.done), order, low: sum('low'), high: sum('high'), minutes: time,
    learned: seen.sample.length >= 10, limits: { planet: config.minPlanet, life: config.minBio } };
}

/* ---------- обстановка: какие карточки сейчас важнее ---------- */
function situation() {
  const h = state.here, st = h.statusFresh && h.status, f = st ? st.Flags || 0 : 0, f2 = st ? st.Flags2 || 0 : 0;
  if (f & 1) return 'space';                                                // стоим на станции
  if (f & 2 || f & 0x04000000 || f2 & 0x10) return 'surface';               // корабль сел, вездеход или пешком на планете
  const s = state.systems.get(h.address), b = s && s.bodies.get(h.bodyId);
  return f & 0x00200000 || (b && !b.star && (b.landable || b.bio)) ? 'planet' : 'space';
}

/* ---------- маршрут впереди ---------- */
const base = new Map();      // адрес системы -> { at, bodies } из базы Spansh
let asking = false;
const AHEAD = 5;             // столько ближайших систем проверяется по базе

function navRoute(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'NavRoute.json'), 'utf8')).Route || []; } catch { return []; }
}
async function ask(list) {
  if (asking) return;
  asking = true;
  try {
    for (const id of list) {
      const old = base.get(id);
      if (old && Date.now() - old.at < (old.bodies ? 86400000 : 300000)) continue;
      let bodies = null;
      try {
        const res = await fetch('https://spansh.co.uk/api/dump/' + id, { signal: AbortSignal.timeout(20000) });
        if (!res.ok && res.status !== 404) throw new Error('ответ ' + res.status);
        bodies = summary(res.ok ? ((await res.json()).system || {}).bodies || [] : []);
      } catch (err) { console.error('Маршрут, Spansh:', err.message); }
      if (base.size > 300) base.clear();
      base.set(id, { at: Date.now(), bodies });
      if (!bodies) break;                                                     // база недоступна: остальное позже
      await new Promise(r => setTimeout(r, 700));
    }
  } finally { asking = false; }
}
// что в системе стоит внимания, по данным игроков
function summary(list) {
  const rich = [];
  let life = 0, count = 0;
  for (const [id, b] of planets.baseBodies(list)) {
    count++;
    const x = list.find(y => y.bodyId === id);
    const bio = Object.entries(((x.signals || {}).signals) || {}).filter(([k]) => /Biological/.test(k)).reduce((a, [, n]) => a + n, 0);
    if (bio) life++;
    const value = b.star || !b.cls ? 0 : values.planet(b.cls, x.earthMasses, b.terraformable, { first: false, firstMap: false, mapped: true, efficient: true });
    if (value >= config.minPlanet) rich.push({ name: String(b.name || ''), cls: b.cls, terraformable: b.terraformable, ls: Math.round(b.ls), value });
  }
  return { count, life, rich: rich.sort((a, b) => b.value - a.value) };
}
function route(dir, look) {
  const all = navRoute(dir), i = all.findIndex(r => String(r.SystemAddress) === state.here.address);
  if (i < 0 || i === all.length - 1) return { total: 0, list: [], ahead: AHEAD };
  const rest = all.slice(i + 1);
  if (look) ask(rest.slice(0, AHEAD).map(r => String(r.SystemAddress))).catch(err => console.error(err.message));
  let from = all[i].StarPos, total = 0;
  const list = rest.map(r => {
    const jump = Math.hypot(...r.StarPos.map((x, n) => x - from[n]));
    from = r.StarPos; total += jump;
    const id = String(r.SystemAddress), mine = galaxy.all().get(id), known = base.get(id), info = known && known.bodies;
    return { name: r.StarSystem, pos: r.StarPos, star: r.StarClass, scoop: state.scoopable(r.StarClass || ''), jump: Math.round(jump * 10) / 10,
      visits: mine ? mine.visits : 0, checked: !!info, failed: !!known && !info,
      base: info ? { ...info, rich: info.rich.slice(0, 3).map(b => ({ ...b, name: b.name.replace(r.StarSystem, '').trim() || 'главная' })) } : null };
  });
  return { total: rest.length, distance: Math.round(total), fuel: list.findIndex(x => x.scoop) + 1, list: list.slice(0, 30), ahead: AHEAD, busy: asking };
}

/* ---------- итоги вылета ---------- */
function session() {
  const { from, to } = diary.session();
  if (!from) return null;
  const s = diary.stats(from, to), g = state.gains(from);
  return { from, to, minutes: Math.round((Date.parse(to) - Date.parse(from)) / 60000), jumps: s.jumps, distance: s.distance, systems: s.systems, bodies: s.bodies,
    mapped: s.mapped, samples: s.samples, landings: s.landings, species: s.species, earned: s.carto + s.organic, gathered: g.carto + g.life, carto: g.carto, life: g.life };
}

const view = order => {
  const s = galaxy.all().get(state.here.address);
  return { situation: situation(), plan: plan(order === 'near' ? 'near' : 'rate'), session: session(), pos: s && s.pos };
};

module.exports = { handle, view, route, plan, situation, flight, summary };
