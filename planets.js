// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Условия на планете из открытой базы Spansh — на случай, когда своего скана в журналах нет.
const state = require('./state.js');

const CLASS = { 'Rocky body': 'Rocky body', 'High metal content world': 'High metal content body', 'Metal-rich body': 'Metal rich body',
  'Rocky Ice world': 'Rocky ice body', 'Icy body': 'Icy body' };
// «Thin Carbon dioxide-rich» -> «CarbonDioxideRich», как в журнале игры
const atmosphere = text => !text || /^no /i.test(text) ? '' :
  text.replace(/^(hot )?(thin |thick )?/i, '').split(/[\s-]+/).map(w => w[0].toUpperCase() + w.slice(1)).join('');

function convert(x) {
  if (!CLASS[x.subType]) return null;
  return { cls: CLASS[x.subType], atmosphere: atmosphere(x.atmosphereType), temperature: x.surfaceTemperature || 0, gravity: x.gravity || 0,
    volcanism: !x.volcanismType || /^no /i.test(x.volcanismType) ? '' : x.volcanismType.toLowerCase(),
    ls: x.distanceToArrival || 0, landable: !!x.isLandable };
}

const asked = new Map();   // адрес системы -> когда можно спросить снова
let busy = false;

// спрашиваем, только если в текущей системе есть жизнь на планете без скана
async function watch() {
  const address = state.here.address, s = state.systems.get(address);
  if (busy || !s || !/^\d+$/.test(address) || Date.now() < (asked.get(address) || 0)) return;
  const unknown = [...s.bodies.values()].filter(b => b.bio && !b.cls && !b.ext);
  if (!unknown.length) return;
  busy = true;
  try {
    const res = await fetch('https://spansh.co.uk/api/dump/' + address, { signal: AbortSignal.timeout(25000) });
    if (!res.ok && res.status !== 404) throw new Error('ответ ' + res.status);
    const list = res.ok ? ((await res.json()).system || {}).bodies || [] : [];
    for (const b of unknown) {
      const x = list.find(y => y.bodyId === b.id);
      if (x) b.ext = convert(x);
    }
    asked.set(address, Date.now() + 3600000);
  } catch (err) {
    console.error('Spansh:', err.message);
    asked.set(address, Date.now() + 120000);
  } finally { busy = false; }
}

module.exports = { watch, convert, atmosphere };
