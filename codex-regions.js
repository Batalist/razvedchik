// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Регионы галактики. Карта регионов — проект EliteDangerousRegionMap (© Ben Peddell, лицензия MIT),
// сведения о том, в каких регионах встречались записи Кодекса, — статистика Canonn.
// Оба файла скачиваются при первом запуске и хранятся в папке codex.
const fs = require('fs'), path = require('path');

const DIR = path.join(__dirname, 'codex');
const file = n => path.join(DIR, n + '.json');
const load = n => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return null; } };
const save = (n, data) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(file(n), JSON.stringify(data)); };

const MAP_URL = 'https://raw.githubusercontent.com/klightspeed/EliteDangerousRegionMap/master/RegionMapData.json';
const STATS_URL = 'https://us-central1-canonn-api-236217.cloudfunctions.net/query/biostats';
const MONTH = 30 * 86400000;

let map = load('regions'), where = load('where'), busy = false, onReady = () => {};

async function get(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(120000), headers: { 'User-Agent': 'ExplorerHelper personal tool' } });
  if (!res.ok) throw new Error('ответ ' + res.status);
  return res.json();
}

// из статистики берём только номера регионов каждой записи
const plain = s => String(s || '').replace(/[’‘]/g, "'").toLowerCase();
function reduce(stats, names) {
  const number = new Map(names.map((n, i) => [plain(n), i]));
  const list = {}, count = {};
  for (const [id, x] of Object.entries(stats))
    if (Array.isArray(x.regions)) list[id] = [...new Set(x.regions.map(r => number.get(plain(r))).filter(Boolean))];
  // сколько раз запись отмечали в галактике: по этому видно, что найти проще
  for (const [id, x] of Object.entries(stats)) if (x.count > 0) count[id] = x.count;
  return { list, count };
}

async function ensure(force) {
  if (busy) return;
  busy = true;
  try {
    if (!map) {
      const data = await get(MAP_URL);
      if (!Array.isArray(data.regions) || !Array.isArray(data.regionmap)) throw new Error('неподходящая карта регионов');
      save('regions', map = data);
      onReady();
    }
    if (force || !where || !where.count || Date.now() - where.at > MONTH) {
      const { list, count } = reduce(await get(STATS_URL), map.regions);
      if (Object.keys(list).length) { save('where', where = { at: Date.now(), list, count }); onReady(); }
    }
  } catch (err) { console.error('Регионы:', err.message); }
  busy = false;
}

// номер региона по координатам системы
function at(pos) {
  if (!map || !pos) return 0;
  const x = Math.floor((pos[0] + 49985) * 83 / 4096), z = Math.floor((pos[2] + 24105) * 83 / 4096);
  if (x < 0 || z < 0 || z >= map.regionmap.length) return 0;
  let run = 0;
  for (const [length, region] of map.regionmap[z]) {
    if (x < run + length) return region;
    run += length;
  }
  return 0;
}

module.exports = {
  ensure, at,
  grid: () => map ? map.regionmap : null,
  names: () => map ? map.regions : [],
  // регионы, где запись уже встречали игроки
  of: id => (where && where.list[id]) || [],
  count: id => (where && where.count && where.count[id]) || 0,
  onReady: fn => { onReady = fn; }
};
