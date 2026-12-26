// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Известные места Древних (Стражей) и Таргоидов: открытые базы Spansh (на каких планетах)
// и Canonn (что именно там). Копия лежит в codex/sites.json и обновляется раз в сутки.
const fs = require('fs'), path = require('path');

const FILE = path.join(__dirname, 'codex', 'sites.json');
const GROUPS = { Guardian: 'guardian', Thargoid: 'thargoid' };
const RU = [
  [/Spire/, 'шпиль'], [/Barnacle Matrix/, 'матрица барнаклов'], [/Barnacle|Barbs/, 'барнаклы'], [/Interceptor Shipwreck/, 'обломки перехватчика'], [/Scout Shipwreck/, 'обломки разведчика'],
  [/Scavengers/, 'падальщики'], [/Banshees/, 'банши'], [/Coral|Spear Roots/, 'кораллы и корни'], [/Uplink/, 'передатчик'], [/Caustic/, 'едкий генератор'], [/Pod/, 'капсулы'], [/Thargoid Device/, 'устройство'],
  [/Beacon/, 'маяк'], [/Sentinel/, 'стражи-дроны'], [/Data Terminal/, 'терминал данных'], [/Pylon/, 'пилоны'], [/Relic Tower/, 'башни реликвий'], [/Codex/, 'записи Древних']
];
const ru = name => (RU.find(([re]) => re.test(name)) || [])[1] || name;

let data = { updated: 0, guardian: [], thargoid: [] };
try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}

const request = async (url, options) => {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(url + ' ' + res.status);
  return res;
};

async function spansh(name) {
  const out = [];
  for (let page = 0; page < 20; page++) {
    const j = await (await request('https://spansh.co.uk/api/bodies/search', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filters: { signals: [{ comparison: '<=>', count: [1, 999], name }] }, sort: [], size: 500, page }) })).json();
    out.push(...j.results);
    if (!j.results.length || out.length >= j.count) break;
  }
  return out;
}

async function update() {
  if (data.v === 2 && Date.now() - data.updated < 86400000) return;
  const found = { Guardian: new Map(), Thargoid: new Map() };
  const add = (group, id, name, pos) => {
    let s = found[group].get(id);
    if (!s) found[group].set(id, s = { id, name, pos, what: new Set(), bodies: new Set(), info: [] });
    return s;
  };
  for (const group of Object.keys(GROUPS)) {
    for (const b of await spansh(group)) {
      const s = add(group, String(b.system_id64), b.system_name, [b.system_x, b.system_y, b.system_z]);
      const short = b.name.replace(b.system_name, '').trim() || b.name;
      s.bodies.add(short);
      // подробности о планете для подсказки на карте
      s.info.push({ n: short, ls: b.distance_to_arrival, g: b.gravity, land: b.is_landable, temp: b.surface_temperature,
        count: ((b.signals || []).find(x => x.name === group) || {}).count, date: String(b.signals_updated_at || '').slice(0, 10) });
    }
    if (!found[group].size) throw new Error('пустой ответ Spansh: ' + group);
  }
  try {
    const ref = Object.values(await (await request('https://us-central1-canonn-api-236217.cloudfunctions.net/query/codex/ref')).json());
    for (const entry of ref.filter(e => GROUPS[e.hud_category] && e.dump)) {
      // строки без заголовка: система, x, y, z, код записи, адрес системы, ...
      for (const line of (await (await request(entry.dump)).text()).split('\n')) {
        const c = line.trim().split(',');
        // адрес берём строкой: числом он теряет точность
        if (c.length < 6 || !/^\d+$/.test(c[5]) || !isFinite(c[1])) continue;
        add(entry.hud_category, c[5], c[0], [Number(c[1]), Number(c[2]), Number(c[3])]).what.add(ru(entry.english_name));
      }
    }
  } catch (err) { console.error('Canonn:', err.message); }
  const next = { v: 2, updated: Date.now() };
  for (const [group, key] of Object.entries(GROUPS)) next[key] = [...found[group].values()].map(s => ({ ...s, what: [...s.what], bodies: [...s.bodies].sort() }));
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(next));
  data = next;
}

const refresh = () => update().catch(err => console.error('Каталог мест:', err.message));
refresh();
setInterval(refresh, 3600000).unref();

module.exports = { get: () => data };
