// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Настройки «Разведчика»: значения по умолчанию, проверка и хранение в settings.json.
const fs = require('fs'), path = require('path');

const FILE = path.join(__dirname, 'settings.json'), BACKUP = path.join(__dirname, 'settings-backup.json');
// true/false — переключатель; [значение, минимум, максимум] — число; строка — цвет #rrggbb
const SPEC = {
  voice: true, speaker: [5, 0, 5], rate: [1, 0.5, 1.5], volume: [100, 0, 100],
  sayBio: true, sayScan: true, sayFuel: true, sayHull: true, sayWear: true, sayDanger: true, saySignals: true, sayPlace: true, sayCodex: true, diaryAI: true, sayHello: true, sayNews: true, sayNotes: true, newsAfter: [4, 1, 30],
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
try { apply(JSON.parse(fs.readFileSync(FILE, 'utf8').replace(/^\uFEFF/, ''))); }
catch (err) {
  // испорченный файл откладывается в сторону, а не затирается значениями по умолчанию
  if (err.code !== 'ENOENT') { console.error('Настройки: файл не читается, взяты значения по умолчанию.'); try { fs.renameSync(FILE, FILE + '.bad'); } catch {} }
}

// запись через временный файл: сбой посреди записи не портит настройки
function write(file, data) {
  fs.writeFileSync(file + '.part', JSON.stringify(data, null, 2));
  fs.renameSync(file + '.part', file);
}
// копия снимается перед сбросом, загрузкой из файла и возвратом прежних настроек
function keep() { write(BACKUP, { saved: new Date().toISOString(), values }); }
function backup() {
  try { const b = JSON.parse(fs.readFileSync(BACKUP, 'utf8')); return b && b.values && b.saved ? b : null; } catch { return null; }
}
function restore() {
  const b = backup();
  if (!b) return false;
  keep();
  const { overlayReset, ...old } = b.values;
  save(old);
  return true;
}

function save(data) {
  const before = { ...values };
  if (data.reset === true) keep();
  // сброс не трогает счётчик положения плашки
  if (data.reset === true) Object.assign(values, defaults, { overlayReset: values.overlayReset });
  else apply(data);
  // не записалось на диск — значит, не сохранено: возвращаем прежние значения и сообщаем об ошибке
  try { write(FILE, values); } catch (err) { Object.assign(values, before); throw err; }
  return values;
}

module.exports = { values, defaults, save, keep, restore, backup };
