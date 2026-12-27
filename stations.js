// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Где купить модуль из советов и где его доработать. Станции берутся из открытой базы Spansh только по кнопке.

// базы инженеров не переезжают, поэтому лежат здесь: [имя, база, система, до звезды св. сек, координаты, порт, пропуск]
const ENGINEERS = [
  ['Felicity Farseer', 'Farseer Inc', 'Deciat', 2043, [122.625, -0.8125, -47.28125]],
  ['Elvira Martuuk', 'Long Sight Base', 'Khun', 61, [-171.59375, 19.96875, -56.96875]],
  ['The Dweller', 'Black Hide', 'Wyrd', 9, [-11.625, 31.53125, -3.9375]],
  ['Liz Ryder', 'Demolition Unlimited', 'Eurybia', 256, [51.40625, -54.40625, -30.5]],
  ['Tod "The Blaster" McQuinn', 'Trophy Camp', 'Wolf 397', 135, [40, 79.21875, -10.40625]],
  ['Zacariah Nemo', 'Nemo Cyber Party Base', 'Yoru', 89, [97.875, -86.90625, 64.125]],
  ['Lei Cheung', "Trader's Rest", 'Laksak', 199, [-21.53125, -6.3125, 116.03125]],
  ['Hera Tani', "The Jet's Hole", 'Kuwemaki', 54, [134.65625, -226.90625, -7.8125]],
  ['Juri Ishmaak', "Pater's Memorial", 'Giryak', 444, [14.6875, 27.65625, 108.65625]],
  ['Selene Jean', "Prospector's Rest", 'Kuk', 12299, [-21.28125, 69.09375, -16.3125]],
  ['Marco Qwent', 'Qwent Research Base', 'Sirius', 4540, [6.25, -1.28125, -5.75], false, true],
  ['Broo Tarquin', "Broo's Legacy", 'Muang', 177, [17.03125, -172.78125, -3.46875]],
  ['Colonel Bris Dekker', "Dekker's Yard", 'Sol', 4698, [0, 0, 0], false, true],
  ['Didi Vatermann', 'Vatermann LLC', 'Leesti', 17, [72.75, 48.75, 68.25]],
  ['Professor Palin', 'Abel Laboratory', 'Arque', 2369, [66.5, 38.0625, 61.125], true],
  ['Lori Jameson', 'Jameson Base', 'Shinrarta Dezhra', 41, [55.71875, 17.59375, 27.15625], false, true],
  ['Tiana Fortune', "Fortune's Loss", 'Achenar', 5831, [67.5, -119.46875, 24.84375], false, true],
  ['The Sarge', 'The Beach', 'Beta-3 Tucani', 3309, [32.25, -55.1875, 23.875]],
  ['Bill Turner', 'Turner Metallics Inc', 'Alioth', 2354, [-33.65625, 72.46875, -20.65625], false, true],
  ['Etienne Dorn', "Kraken's Retreat", 'Los', 1221, [-9509.34375, -886.3125, 19820.125], true],
  ['Marsha Hicks', 'The Watchtower', 'Tir', 109, [-9532.9375, -923.4375, 19799.125], true],
  ['Mel Brandon', 'The Brig', 'Luchtaine', 1464, [-9523.3125, -914.46875, 19825.90625], true],
  ['Petra Olmanova', 'Sanctuary', 'Asura', 3191, [-9550.28125, -916.65625, 19816.1875], true],
  ['Chloe Sedesi', 'Cinder Dock', 'Shenve', 172, [351.96875, -373.46875, -711.09375], true]
];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// инженеры, нужные для списка доработок: сначала открытые, потом по расстоянию
function workshops(shopping, pos) {
  const need = new Map();
  for (const m of (shopping || {}).modules || []) for (const e of m.engineers) {
    if (!need.has(e.name)) need.set(e.name, { ...e, modules: [] });
    need.get(e.name).modules.push(m.name + ' до ' + m.to + ' ур.');
  }
  return [...need.values()].map(e => {
    const found = ENGINEERS.find(x => x[0] === e.name);
    if (!found) return null;
    const [, base, system, ls, xyz, port, permit] = found;
    return { name: e.name, status: e.status, rank: e.rank, modules: e.modules, base, system, ls, port: !!port, permit: !!permit, distance: pos ? distance(pos, xyz) : null };
  }).filter(Boolean).sort((a, b) => (b.status === 'открыт') - (a.status === 'открыт') || (a.distance || 0) - (b.distance || 0));
}

// стоящие на месте станции: без кораблей-носителей и строек
const TYPES = {
  'Coriolis Starport': 'станция «Кориолис»', 'Orbis Starport': 'станция «Орбис»', 'Ocellus Starport': 'станция «Оцеллус»', 'Dodec Starport': 'станция «Додек»',
  'Outpost': 'аванпост', 'Planetary Port': 'планетарный порт', 'Planetary Outpost': 'планетарный аванпост', 'Asteroid base': 'база в астероиде',
  'Mega ship': 'мегакорабль', 'Settlement': 'поселение', 'Surface Settlement': 'поселение', 'Dockable Planet Station': 'планетарная станция'
};
const SERVICES = [['Repair', 'ремонт'], ['Refuel', 'заправка'], ['Restock', 'боезапас'], ['Shipyard', 'верфь'], ['Material Trader', 'торговец материалами'], ['Technology Broker', 'технический посредник']];
const POWERS = { Empire: 'Империя', Federation: 'Федерация', Alliance: 'Альянс', Independent: 'независимая' };

const cache = new Map();
async function search(filters, pos, size = 100) {
  const body = JSON.stringify({ filters, sort: [{ distance: { direction: 'asc' } }], size, page: 0, reference_coords: { x: pos[0], y: pos[1], z: pos[2] } });
  const old = cache.get(body);
  if (old && Date.now() - old.at < 600000) return old.list;
  const res = await fetch('https://spansh.co.uk/api/stations/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error('Spansh ' + res.status);
  const list = (await res.json()).results || [];
  if (cache.size > 40) cache.clear();
  cache.set(body, { at: Date.now(), list });
  return list;
}

const describe = (s, modules) => ({
  name: s.name, system: s.system_name, distance: s.distance, ls: s.distance_to_arrival, type: TYPES[s.type] || s.type, planet: !!s.is_planetary,
  pads: [s.large_pads || 0, s.medium_pads || 0, s.small_pads || 0],
  services: SERVICES.filter(([name]) => (s.services || []).some(x => x.name === name)).map(x => x[1]),
  allegiance: POWERS[s.allegiance] || s.allegiance || '', permit: !!s.system_needs_permit,
  updated: s.outfitting_updated_at || s.updated_at || '', modules,
  market: s.market_id, trader: s.material_trader || '', xyz: [s.system_x, s.system_y, s.system_z]
});

// pad — размер площадки корабля: 1 малая, 2 средняя, 3 большая
const filtersFor = pad => ({ type: { value: Object.keys(TYPES) }, ...(pad === 3 ? { has_large_pad: { value: true } } : {}) });
const fits = pad => s => pad !== 2 || (s.large_pads || 0) + (s.medium_pads || 0) > 0;
const when = s => Date.parse(String(s.outfitting_updated_at || s.updated_at || '').replace(' ', 'T').replace(/\+00$/, 'Z'));
// фильтры командира: планетарные базы, пропуск, расстояние от звезды, давность сведений
const suits = (pad, o = {}) => s => fits(pad)(s) && (o.planet !== false || !s.is_planetary) && (o.permit !== false || !s.system_needs_permit) &&
  (!o.ls || (s.distance_to_arrival || 0) <= o.ls) && (!o.days || Date.now() - when(s) <= o.days * 86400000);
const sold = (s, id) => (s.modules || []).find(m => String(m.ed_symbol).toLowerCase() === id);
const query = w => ({ name: [w.name], class: [String(w.class)], rating: [w.rating] });

async function sellers(wanted, pos, pad, o) {
  const found = await search({ ...filtersFor(pad), modules: wanted.map(query) }, pos);
  const out = [];
  for (const s of found.filter(suits(pad, o))) {
    // совпадение проверяется по коду модуля: под тем же названием продаются и другие варианты
    const has = wanted.map(w => sold(s, w.id));
    if (has.every(Boolean)) out.push(describe(s, has.map((m, i) => ({ label: wanted[i].label, price: m.price }))));
    if (out.length === 5) break;
  }
  return out;
}

// buy — список модулей из совета: если всё сразу нигде не продаётся, каждый ищется отдельно
async function buy(list, pos, pad, o) {
  const together = await sellers(list, pos, pad, o);
  if (together.length || list.length < 2) return [{ title: list.map(m => m.label).join(' и '), stations: together }];
  return Promise.all(list.map(async m => ({ title: m.label, stations: await sellers([m], pos, pad, o) })));
}

const nearest = async (filter, title, pos, pad, o) => [{ title, stations: (await search({ ...filtersFor(pad), ...filter }, pos)).filter(suits(pad, o)).slice(0, 5).map(s => describe(s, [])) }];
const broker = (kind, pos, pad, o) => nearest({ technology_broker: { value: [kind] } }, 'Технический посредник Стражей', pos, pad, o);
const TRADERS = { Raw: 'сырья', Manufactured: 'деталей', Encoded: 'данных' };
const traders = (kind, pos, pad, o) => nearest({ material_trader: { value: [kind] } }, 'Торговцы ' + TRADERS[kind], pos, pad, o);

// маршрут покупок: одна станция со всем, а если такой нет, как можно меньше остановок
async function route(list, pos, pad, o, unlock, kinds = []) {
  const wanted = [...new Map(list.map(m => [m.id, m])).values()];
  const qty = id => list.filter(m => m.id === id).reduce((n, m) => n + (m.left || m.qty || 1), 0);
  const stop = (s, parts, from) => {
    const d = describe(s, []);
    return { ...d, leg: distance(from, d.xyz), buy: parts.map(p => ({ id: p.id, label: p.label, qty: qty(p.id), price: (sold(s, p.id) || {}).price })) };
  };
  const stops = [];
  let at = pos, spare = [], whole = false;
  if (unlock) {
    const [g] = await broker(unlock, pos, pad, o);
    if (g.stations[0]) { const b = g.stations[0]; stops.push({ ...b, leg: b.distance, broker: true, buy: [] }); at = b.xyz; }
  }
  let left = wanted;
  if (wanted.length) {
    const all = (await search({ ...filtersFor(pad), modules: wanted.map(query) }, at)).filter(suits(pad, o)).filter(s => wanted.every(w => sold(s, w.id)));
    if (all.length) {
      stops.push(stop(all[0], wanted, at));
      spare = all.slice(1, 3).map(s => describe(s, []));
      left = []; whole = true;
    } else {
      const found = await Promise.all(wanted.map(w => search({ ...filtersFor(pad), modules: [query(w)] }, pos)));
      const pool = [...new Map(found.flat().filter(suits(pad, o)).map(s => [s.market_id || s.system_name + s.name, s])).values()];
      while (left.length) {
        const best = pool.map(s => ({ s, has: left.filter(w => sold(s, w.id)), far: distance(at, [s.system_x, s.system_y, s.system_z]) }))
          .filter(x => x.has.length).sort((a, b) => b.has.length - a.has.length || a.far - b.far)[0];
        if (!best) break;
        stops.push(stop(best.s, best.has, at));
        at = [best.s.system_x, best.s.system_y, best.s.system_z];
        left = left.filter(w => !best.has.includes(w));
      }
    }
  }
  // торговцы материалами: по возможности на станции, куда и так лететь
  const unmet = [];
  for (const kind of kinds) {
    const same = stops.find(s => s.trader === kind);
    if (same) { (same.trade = same.trade || []).push(kind); continue; }
    const from = stops.length ? stops[stops.length - 1].xyz : pos;
    const [g] = await traders(kind, from, pad, o);
    const next = g.stations[0];
    if (next) stops.push({ ...next, leg: next.distance, buy: [], trade: [kind] });
    else unmet.push('торговец ' + TRADERS[kind]);
  }
  return { stops, spare, whole, missing: left.map(m => m.label).concat(unmet) };
}

module.exports = { workshops, buy, broker, traders, route, ENGINEERS };
