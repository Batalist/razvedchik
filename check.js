// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Проверка прогноза на собственных находках: попадал ли найденный вид в список возможных.
const fs = require('fs'), path = require('path'), os = require('os');
const bio = require('./bio.js');
const state = require('./state.js');
const dir = process.env.ED_JOURNALS || path.join(os.homedir(), 'Saved Games', 'Frontier Developments', 'Elite Dangerous');
const found = new Map();
for (const f of fs.readdirSync(dir).filter(f => /^Journal\..*\.log$/.test(f)).sort((a, b) => fs.statSync(path.join(dir, a)).mtimeMs - fs.statSync(path.join(dir, b)).mtimeMs))
  for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    state.handle(e, false);
    if (e.event === 'ScanOrganic') found.set(e.SystemAddress + '/' + e.Body + '/' + e.Species, e);
  }
let total = 0, species = 0, genus = 0, noScan = 0;
const misses = new Map();
for (const e of found.values()) {
  const s = state.systems.get(String(e.SystemAddress)), b = s && s.bodies.get(e.Body);
  if (!b || !b.cls) { noScan++; continue; }
  const g = bio.genusOf(e.Genus), name = e.Species_Localised.split(/\s+/).pop();
  const main = [...s.bodies.values()].filter(x => x.star).sort((a, c) => a.ls - c.ls)[0];
  const p = bio.predict(b, { classes: [...s.bodies.values()].map(x => x.cls || ''), mainStar: main && main.star }, 9, []);
  total++;
  const hit = p.genera.find(x => x.genus === g);
  if (hit) genus++;
  if (hit && hit.species.some(x => x.name === name)) species++;
  else {
    const key = name + ' | ' + b.cls + ' | ' + b.atmosphere + ' | ' + Math.round(b.temperature) + ' K | ' + b.gravity.toFixed(2) + ' g | ' + b.volcanism;
    misses.set(key, (misses.get(key) || 0) + 1);
  }
}
console.log('находок', total, '· без данных о планете', noScan, '· род угадан', genus, '· вид угадан', species);
console.log([...misses.keys()].sort().join('\n'));
const v = state.view();
console.log(JSON.stringify({ system: v.system, known: v.known, verdict: v.verdict, unsold: { carto: v.unsold.carto, bodies: v.unsold.cartoBodies, organic: v.unsold.organic, samples: v.unsold.samples } }));
