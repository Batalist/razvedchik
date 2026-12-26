// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Стоимость картографических данных по общепринятым формулам сообщества (тема MattG на форуме Frontier).
const Q = 0.56591828;

function star(type, mass, first) {
  const k = /^(N|H|SupermassiveBlackHole)$/.test(type) ? 22628 : /^D/.test(type) ? 14057 : 1200;
  return Math.round((k + (mass || 0) * k / 66.25) * (first ? 2.6 : 1));
}

function factor(cls, terraformable) {
  let k = 300, t = terraformable ? 93328 : 0;
  if (cls === 'Metal rich body') { k = 21790; t = terraformable ? 105678 : 0; }
  else if (cls === 'Ammonia world') { k = 96932; t = 0; }
  else if (cls === 'Sudarsky class I gas giant') { k = 1656; t = 0; }
  else if (cls === 'Sudarsky class II gas giant') { k = 9654; t = 0; }
  else if (cls === 'High metal content body') { k = 9654; t = terraformable ? 100677 : 0; }
  else if (cls === 'Water world') { k = 64831; t = terraformable ? 116295 : 0; }
  else if (cls === 'Earthlike body') { k = 64831; t = 116295; }
  return k + t;
}

// first — система тела ещё не открыта, firstMap — тело ещё не картографировано
function planet(cls, mass, terraformable, { first, firstMap, mapped, efficient = true }) {
  const k = factor(cls, terraformable);
  let v = k + k * Q * Math.pow(mass || 0, 0.2);
  if (mapped) {
    v *= first && firstMap ? 3.699622554 : firstMap ? 8.0956 : 10 / 3;
    v += Math.max(v * 0.3, 555);
    if (efficient) v *= 1.25;
  }
  return Math.round(Math.max(500, v) * (first ? 2.6 : 1));
}

module.exports = { star, planet };
