// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Настройки «Разведчика»: значения по умолчанию, проверка и хранение в settings.json.
const fs = require('fs'), path = require('path');

const FILE = path.join(__dirname, 'settings.json');
// true/false — переключатель; [значение, минимум, максимум] — число; строка — цвет #rrggbb
const SPEC = {
  voice: true, speaker: [5, 0, 5], rate: [1, 0.5, 1.5], volume: [100, 0, 100],
  sayBio: true, sayScan: true, sayFuel: true, sayHull: true, sayDanger: true, saySignals: true, sayPlace: true, sayCodex: true, diaryAI: true, sayHello: true, sayNews: true, newsAfter: [4, 1, 30],
  overlay: true, overlaySize: [17, 12, 30], overlayOpacity: [70, 0, 100], overlayReset: [0, 0, 1e9],
  targetPlate: true, sayTarget: true,
  targetColor: '#ffffff', targetPoiColor: '#4d8dff', targetBg: '#000000', targetOpacity: [70, 0, 100],
  minPlanet: [500000, 0, 1e9], minBio: [7000000, 0, 1e9],
  autoFuel: [30, 0, 80], farJumps: [3, 1, 50],
  tips: true, tipDelay: [120, 0, 2000],
  scanRadius: [50, 0, 200], scanEvery: [2, 0, 60], sayRadar: true, jokes: true, jokeEvery: [4, 1, 30], persona: true, avatar: true, avatarStyle: [0, 0, 5]
};
const defaults = Object.fromEntries(Object.entries(SPEC).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
const values = { ...defaults };

// принимает только известные ключи с подходящими значениями
function apply(data) {
  for (const [k, spec] of Object.entries(SPEC)) {
    const v = data[k];
    if (Array.isArray(spec)) { if (Number.isFinite(v)) values[k] = Math.max(spec[1], Math.min(spec[2], v)); }
    else if (typeof spec === 'string') { if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) values[k] = v; }
    else if (typeof v === 'boolean') values[k] = v;
  }
}
try { apply(JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch {}

function save(data) {
  // сброс не трогает счётчик положения плашки
  if (data.reset === true) Object.assign(values, defaults, { overlayReset: values.overlayReset });
  else apply(data);
  try { fs.writeFileSync(FILE, JSON.stringify(values, null, 2)); } catch (err) { console.error('Настройки:', err.message); }
  return values;
}

module.exports = { values, defaults, save };
