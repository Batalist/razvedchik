// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Топливо ТРП. Игра пишет его в FuelReservoir, а FuelMain в ТРП всегда равен нулю.
const materials = require('./materials.js');

// Ёмкость бака в тоннах. Для «Скорпиона» опубликовано 0,3 т, но игра показывает и 0,44 т, поэтому процент для него не считается.
const TYPES = { testbuggy: ['ТРП «Скарабей»', 0.5], combat_multicrew_srv_01: ['ТРП «Скорпион»', 0], mev_rhino: ['ТРП Rhino', 0.8] };
const IN_SRV = 0x04000000, LOW_FUEL = 0x00080000;
const ids = new Map();            // номер ТРП -> модель
let type = '';

function handle(e) {
  if (e.event === 'LaunchSRV') { type = String(e.SRVType || '').toLowerCase(); ids.set(e.ID, type); }
  else if (e.event === 'Embark' && e.SRV) type = ids.get(e.ID) || '';
  else if (e.event === 'LoadGame' && TYPES[String(e.Ship || '').toLowerCase()]) { type = e.Ship.toLowerCase(); ids.set(e.ShipID, type); }
}

// null, если командир не в ТРП
function view(status, fresh) {
  if (!fresh || !status || !(status.Flags & IN_SRV) || !status.Fuel) return null;
  const [name, size] = TYPES[type] || ['ТРП', 0], tons = status.Fuel.FuelReservoir || 0;
  const percent = size && tons <= size * 1.02 ? Math.min(100, Math.round(tons / size * 100)) : null;
  const s = materials.count('sulphur'), p = materials.count('phosphorus');
  return { name, tons: Math.round(tons * 100) / 100, percent, low: !!(status.Flags & LOW_FUEL) || (percent != null && percent < 25), refills: s == null ? null : Math.min(s, p) };
}

const amount = v => v.percent != null ? v.percent + '%' : v.tons.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' т';
const advice = v => 'В баке ТРП мало топлива: ' + amount(v) + '. ' + (v.refills === 0 ? 'На синтез не хватает серы или фосфора: соберите их или возвращайтесь на корабль.' :
  'Сделайте синтез «Заправка ТРП»: нужны 1 сера и 1 фосфор.' + (v.refills ? ' Запаса хватит, заправок: ' + v.refills + '.' : ''));

module.exports = { handle, view, amount, advice };
