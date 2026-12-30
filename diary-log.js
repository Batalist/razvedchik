// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Подробная запись дневника: что было за период по журналам игры. Гибель и потери кораблей в дневник не попадают.
const fs = require('fs'), path = require('path');
const ship = require('./ship.js');
const codex = require('./codex.js');
const names = require('./ship-names.js');
const { SHIP_DATA } = require('./ship-data.js');

const facts = new Map();                  // ключ события -> запись; повторное чтение журнала не считается дважды
const bodies = new Map(), systems = new Map(), markets = new Map();
const deaths = [];
let system = '', address = 0, station = '';

const put = (kind, e, data, key = '') => facts.set(kind + '|' + e.timestamp + '|' + key, { kind, t: e.timestamp, system, ...data });
const bodyName = (a, id) => bodies.get(a + '/' + id) || '';
const PLANETS = { 'Earthlike body': 'землеподобная планета', 'Water world': 'водный мир', 'Ammonia world': 'аммиачный мир' };

function notable(e) {
  const out = [];
  if (PLANETS[e.PlanetClass]) out.push(PLANETS[e.PlanetClass]);
  if (e.TerraformState) out.push('пригодна для терраформирования');
  const s = e.StarType || '';
  if (s === 'N') out.push('нейтронная звезда');
  else if (s === 'H' || s === 'SupermassiveBlackHole') out.push('чёрная дыра');
  else if (/^D/.test(s)) out.push('белый карлик');
  else if (/^W/.test(s)) out.push('звезда Вольфа — Райе');
  return out;
}

function handle(e) {
  if (e.BodyID != null && e.SystemAddress && (e.BodyName || (e.event !== 'CodexEntry' && e.Body))) bodies.set(e.SystemAddress + '/' + e.BodyID, e.BodyName || e.Body);
  if (e.StarSystem && e.SystemAddress) systems.set(e.SystemAddress, e.StarSystem);
  switch (e.event) {
    case 'FSDJump': case 'CarrierJump': case 'Location':
      system = e.StarSystem; address = e.SystemAddress;
      station = e.Docked ? e.StationName_Localised || e.StationName || '' : '';
      put('visit', e, { jump: e.JumpDist || 0, arrived: e.event !== 'Location', pos: e.StarPos || null });
      break;
    case 'Docked':
      station = e.StationName_Localised || e.StationName || '';
      if (e.MarketID) markets.set(e.MarketID, { station, system: e.StarSystem });
      break;
    case 'Undocked': station = ''; break;
    case 'Scan': {
      const what = notable(e), fresh = e.WasDiscovered === false && !!(e.StarType || e.PlanetClass);
      const id = e.SystemAddress + '/' + e.BodyID;
      // повторный скан того же тела не добавляет строк
      if ((what.length || fresh) && !facts.has('scan|' + id)) facts.set('scan|' + id, { kind: 'scan', t: e.timestamp, system: e.StarSystem || system, body: e.BodyName, what, fresh });
      break;
    }
    case 'FSSAllBodiesFound': put('allfound', e, { system: e.SystemName, count: e.Count }, e.SystemAddress); break;
    case 'SAAScanComplete': put('mapped', e, { body: e.BodyName }, e.BodyName); break;
    case 'SAASignalsFound': {
      const count = type => (e.Signals || []).filter(x => x.Type === type).reduce((a, x) => a + x.Count, 0);
      put('signals', e, { body: e.BodyName, geo: count('$SAA_SignalType_Geological;'), bio: count('$SAA_SignalType_Biological;') }, e.BodyName);
      break;
    }
    case 'ScanOrganic':
      if (e.ScanType === 'Analyse') put('sample', e, { name: e.Variant_Localised || e.Species_Localised || 'неизвестный вид', body: bodyName(e.SystemAddress, e.Body), system: systems.get(e.SystemAddress) || system });
      break;
    case 'CodexEntry':
      if (/Geology_and_Anomalies/.test(e.SubCategory || '')) put('geo', e, { name: e.Name_Localised || e.Name, system: e.System, body: bodyName(e.SystemAddress, e.BodyID), isNew: !!e.IsNewEntry }, e.EntryID);
      break;
    case 'MarketBuy': case 'MarketSell': {
      const at = markets.get(e.MarketID) || { station, system };
      const sell = e.event === 'MarketSell';
      put('trade', e, { sell, name: e.Type_Localised || e.Type, count: e.Count, total: sell ? e.TotalSale : e.TotalCost,
        profit: sell && e.AvgPricePaid ? (e.SellPrice - e.AvgPricePaid) * e.Count : null, station: at.station, system: at.system }, e.Type);
      break;
    }
    case 'SellExplorationData': case 'MultiSellExplorationData': put('sold', e, { what: 'картографические данные', total: e.TotalEarnings || 0, station }); break;
    case 'SellOrganicData': put('sold', e, { what: 'данные о живых организмах', total: (e.BioData || []).reduce((a, d) => a + (d.Value || 0) + (d.Bonus || 0), 0), station }); break;
    case 'SellMicroResources': put('sold', e, { what: 'снаряжение и материалы пехотинца', total: e.Price || 0, station }); break;
    case 'BuyDrones': put('spent', e, { what: 'дроны', total: e.TotalCost || 0 }); break;
    case 'SellDrones': put('sold', e, { what: 'дроны', total: e.TotalSale || 0, station }); break;
    case 'ModuleBuy': put('spent', e, { what: 'модули', total: e.BuyPrice || 0 }, e.Slot); break;
    case 'ModuleSell': put('sold', e, { what: 'модули', total: e.SellPrice || 0, station }, e.Slot); break;
    case 'ShipyardBuy': put('spent', e, { what: 'корабли', total: e.ShipPrice || 0 }); break;
    case 'ColonisationContribution':
      for (const c of e.Contributions || []) put('delivery', e, { name: c.Name_Localised || c.Name, count: c.Amount, station }, c.Name);
      break;
    case 'HullDamage': if (e.PlayerPilot && !e.Fighter) put('incident', e, { type: 'hull', health: e.Health }, 'hull' + e.Health); break;
    case 'UnderAttack': if (e.Target === 'You') put('incident', e, { type: 'attack' }, 'attack'); break;
    case 'Interdicted': put('incident', e, { type: 'interdicted' }, 'i'); break;
    case 'EscapeInterdiction': put('incident', e, { type: 'escaped' }, 'e'); break;
    case 'HeatWarning': put('incident', e, { type: 'heat' }, 'h'); break;
    case 'HeatDamage': put('incident', e, { type: 'heatdamage' }, 'hd'); break;
    case 'ShieldState': if (!e.ShieldsUp) put('incident', e, { type: 'shield' }, 's'); break;
    case 'CockpitBreached': put('incident', e, { type: 'cockpit' }, 'c'); break;
    case 'JetConeDamage': put('incident', e, { type: 'jet' }, 'j'); break;
    case 'SystemsShutdown': put('incident', e, { type: 'shutdown' }, 'sd'); break;
    case 'RebootRepair': put('incident', e, { type: 'reboot' }, 'r'); break;
    case 'Died': deaths.push(Date.parse(e.timestamp)); break;
  }
}

const num = n => Math.round(n).toLocaleString('ru-RU');
const time = t => t.slice(8, 10) + '.' + t.slice(5, 7) + ' ' + t.slice(11, 16);
const sum = (list, field = 'total') => list.reduce((a, x) => a + (x[field] || 0), 0);
// в длинном списке остаются последние события
const limit = (lines, max = 20) => lines.length > max ? ['…раньше было ещё ' + (lines.length - max) + '.'].concat(lines.slice(-max)) : lines;
const groupBy = (list, key) => list.reduce((m, x) => { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); return m; }, new Map());
const at = (body, sys) => body ? (body.startsWith(sys) ? body : sys + ', ' + body) : sys;

const TYPE = { 'Sights and Scenery': 'Виды и пейзажи', 'Planetary Features': 'Особенности планет', 'Mystery and Xenology': 'Тайны и ксенология',
    'Tourist Beacons': 'Туристические маяки', 'Notable Stellar Phenomena': 'Звёздные феномены', Community: 'Сообщество', 'Stellar Features': 'Особенности звёзд',
    'Deep Space Outpost': 'Дальний форпост', 'Inhabited System': 'Обитаемая система', Historical: 'Историческое место', Nebulae: 'Туманности', Memorials: 'Мемориалы',
    'Green Gas Giants': 'Зелёные газовые гиганты', 'Planetary Circumnavigation': 'Кругосветный маршрут', Organic: 'Жизнь', Glitches: 'Аномалии игры' };

function places(list) {
  const catalog = groupBy(codex.places().filter(p => p.system), p => String(p.system).toLowerCase());
  const seen = new Set(), out = [];
  for (const v of list) {
    const key = String(v.system).toLowerCase();
    if (seen.has(key) || !catalog.has(key)) continue;
    seen.add(key);
    for (const p of catalog.get(key)) out.push(time(v.t) + ' · ' + v.system + ': «' + p.name.replace(/â€™/g, '’') + '»' + (p.type ? ', ' + (TYPE[p.type] || p.type) : '') + '.');
  }
  return out;
}

function incidents(list) {
  // всё, что происходило вокруг гибели корабля, в дневник не переносится
  const safe = list.filter(x => !deaths.some(d => Date.parse(x.t) > d - 600000 && Date.parse(x.t) < d + 60000));
  const episodes = [];
  for (const x of safe) {
    const last = episodes[episodes.length - 1];
    if (last && last.system === x.system && Date.parse(x.t) - last.end < 600000) { last.list.push(x); last.end = Date.parse(x.t); }
    else episodes.push({ t: x.t, end: Date.parse(x.t), system: x.system, list: [x] });
  }
  const TEXT = { attack: 'атака на корабль', interdicted: 'перехват в суперкрейсерском полёте', escaped: 'ушли от перехвата', heat: 'перегрев', heatdamage: 'урон от перегрева',
    shield: 'щит отключался', cockpit: 'разгерметизация кабины', jet: 'урон в струе звезды', shutdown: 'отключение систем', reboot: 'перезагрузка систем' };
  return episodes.map(ep => {
    const count = groupBy(ep.list, x => x.type);
    const parts = [...count].filter(([type]) => type !== 'hull').map(([type, l]) => TEXT[type] + (l.length > 1 && type !== 'attack' ? ' (' + l.length + ' раза)' : ''));
    if (count.has('hull')) parts.push('корпус снижался до ' + Math.round(Math.min(...count.get('hull').map(x => x.health)) * 100) + '%');
    return time(ep.t) + ' · ' + ep.system + ': ' + parts.join(', ') + '.';
  });
}

function shipState() {
  const v = ship.view({ statusFresh: false }, null, null), s = v.ship;
  if (!s) return [];
  const model = (SHIP_DATA[s.type] || {}).name || s.type;
  const broken = s.modules.filter(m => m.Health != null && m.Health < 0.995).map(m => names.describe(m).name + ' ' + Math.round(m.Health * 100) + '%');
  return [
    model + (s.name ? ' «' + s.name + '»' : '') + (s.ident ? ' (' + s.ident + ')' : '') + '.',
    'Корпус: ' + Math.round(s.hull * 100) + '%. ' + (broken.length ? 'Повреждены модули: ' + broken.slice(0, 8).join(', ') + '.' : 'Модули исправны.'),
    [v.fuel != null && s.fuelCapacity && 'Топливо: ' + num(v.fuel) + ' из ' + num(s.fuelCapacity) + ' т.',
      s.cargoCapacity && 'Груз: ' + num(v.cargo || 0) + ' из ' + num(s.cargoCapacity) + ' т.',
      s.jump && 'Дальность прыжка: ' + s.jump.toFixed(1).replace('.', ',') + ' св. лет.'].filter(Boolean).join(' ')
  ].filter(Boolean);
}

function researchNotes(from, to) {
  let items = [];
  try { items = JSON.parse(fs.readFileSync(path.join(__dirname, 'research.json'), 'utf8')).items || []; } catch {}
  const within = t => t && t >= from && t <= to + '\uffff';
  return items.map(x => {
    const asked = (x.messages || []).filter(m => m.role === 'user' && within(m.t)).length;
    const notes = (x.notes || []).filter(n => within(n.t));
    const arrived = (x.places || []).filter(p => within(p.arrived)).map(p => p.name);
    if (!asked && !notes.length && !arrived.length && !within(x.created)) return '';
    return 'Исследование «' + x.title + '»: ' + [within(x.created) && 'начато', asked && 'вопросов: ' + asked, notes.length && 'записей в досье: ' + notes.length,
      arrived.length && 'посетили: ' + arrived.join(', ')].filter(Boolean).join(', ') + '.' + notes.slice(-2).map(n => '\n  — ' + String(n.text).replace(/\s+/g, ' ').slice(0, 200)).join('');
  }).filter(Boolean);
}

function route(list) {
  const visits = list.filter(x => x.kind === 'visit');
  const jumps = visits.filter(x => x.arrived);
  if (!visits.length) return [];
  const chain = [];
  for (const v of visits) if (chain[chain.length - 1] !== v.system) chain.push(v.system);
  return [
    jumps.length && 'Прыжков: ' + jumps.length + ', пройдено ' + num(sum(jumps, 'jump')) + ' св. лет.',
    chain.length > 14 ? 'Путь: ' + chain.slice(0, 6).join(' → ') + ' → … → ' + chain.slice(-6).join(' → ') + ' (всего отрезков: ' + (chain.length - 1) + ').' : 'Путь: ' + chain.join(' → ') + '.'
  ].filter(Boolean);
}

function trade(of) {
  const lines = [];
  const deals = of('trade');
  for (const [, l] of groupBy(deals, x => [x.sell, x.name, x.station, x.system, x.t.slice(0, 10)].join('|'))) {
    const x = l[0], profit = x.sell && l.every(v => v.profit != null) ? sum(l, 'profit') : null;
    lines.push(time(x.t) + ' · ' + (x.sell ? 'продано' : 'куплено') + ': ' + x.name + ', ' + num(sum(l, 'count')) + ' т за ' + num(sum(l)) + ' кр' +
      (profit != null ? (profit >= 0 ? ', прибыль ' : ', убыток ') + num(Math.abs(profit)) + ' кр' : '') + (x.station ? ' (' + x.station + ', ' + x.system + ')' : '') + '.');
  }
  const out = limit(lines, 25);
  for (const [, l] of groupBy(of('delivery'), x => x.station + '|' + x.system))
    out.push(time(l[0].t) + ' · доставлено на стройку' + (l[0].station ? ' ' + l[0].station : '') + ' (' + l[0].system + '): ' +
      [...groupBy(l, x => x.name)].map(([name, v]) => name + ' ' + num(sum(v, 'count')) + ' т').slice(0, 12).join(', ') + '.');
  for (const [what, l] of groupBy(of('sold'), x => x.what)) out.push('Продано — ' + what + ': ' + num(sum(l)) + ' кр.');
  for (const [what, l] of groupBy(of('spent'), x => x.what)) out.push('Потрачено — ' + what + ': ' + num(sum(l)) + ' кр.');
  if (deals.length) {
    const sold = deals.filter(x => x.sell), profit = sum(sold, 'profit');
    const bought = deals.filter(x => !x.sell);
    out.push('Итого по товарам: ' + [bought.length && 'куплено на ' + num(sum(bought)) + ' кр', sold.length && 'продано на ' + num(sum(sold)) + ' кр',
      sold.length && 'разница с ценой закупки ' + (profit < 0 ? '−' : '+') + num(Math.abs(profit)) + ' кр'].filter(Boolean).join(', ') + '.');
  }
  return out;
}

function exploration(of) {
  const out = [];
  const scans = of('scan'), fresh = scans.filter(x => x.fresh);
  if (fresh.length) out.push('Открыто впервые тел: ' + fresh.length + ' в системах: ' + [...new Set(fresh.map(x => x.system))].slice(0, 10).join(', ') + '.');
  out.push(...limit(scans.filter(x => x.what.length).map(x => time(x.t) + ' · ' + x.body + ': ' + x.what.join(', ') + (x.fresh ? ' (первооткрытие)' : '') + '.')));
  const full = of('allfound');
  if (full.length) out.push('Полностью просканировано систем: ' + full.length + ' (' + [...new Set(full.map(x => x.system))].slice(0, 10).join(', ') + (full.length > 10 ? ' и другие' : '') + ').');
  const mapped = of('mapped');
  if (mapped.length) out.push('Картографировано поверхностей: ' + mapped.length + '.', ...limit(mapped.map(x => '  ' + time(x.t) + ' · ' + at(x.body, x.system))));
  return out;
}

// события по порядку; список пересобирается, только когда появились новые
let sorted = [], sortedSize = 0;
function between(from, to) {
  if (sortedSize !== facts.size) { sorted = [...facts.values()].sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0); sortedSize = facts.size; }
  const find = (t, after) => { let a = 0, b = sorted.length; while (a < b) { const m = (a + b) >> 1; if (after ? sorted[m].t <= t : sorted[m].t < t) a = m + 1; else b = m; } return a; };
  return sorted.slice(find(from, false), find(to, true));
}

// разделы записи за период; notes — заметки командира, сделанные на ходу
function compose(from, to, notes = []) {
  const list = between(from, to), mine = notes.map(n => time(n.t) + ' · ' + [n.body || n.system, n.text].filter(Boolean).join(': '));
  // состояние корабля известно только сейчас: в записи о давних полётах его нет
  const recent = Date.now() - Date.parse(to) < 86400000;
  const by = groupBy(list, x => x.kind), of = kind => by.get(kind) || [];
  if (!list.length) return [section('МОИ ЗАМЕТКИ', mine), section('ИССЛЕДОВАНИЯ', researchNotes(from, to))].filter(Boolean).join('\n\n') || 'За это время записей о полётах нет.';
  const visits = of('visit');
  const bio = limit(of('sample').map(x => time(x.t) + ' · ' + x.name + ' — ' + at(x.body, x.system) + '.'), 30);
  const lifeSignals = of('signals').filter(x => x.bio);
  if (lifeSignals.length) bio.push('Планет с сигналами жизни по карте поверхности: ' + lifeSignals.length + '.');
  const geo = limit(of('geo').map(x => time(x.t) + ' · ' + x.name + ' — ' + at(x.body, x.system) + (x.isNew ? ' (новая запись Кодекса)' : '') + '.'), 25);
  geo.push(...limit(of('signals').filter(x => x.geo).map(x => time(x.t) + ' · ' + at(x.body, x.system) + ': геологических сигналов ' + x.geo + '.'), 15));
  const poi = places(visits);
  return [
    section('МАРШРУТ', route(list)),
    section('МОИ ЗАМЕТКИ', mine),
    section('ИНТЕРЕСНЫЕ МЕСТА НА ПУТИ', poi.length ? limit(poi) : visits.length ? ['Систем из каталога интересных мест на пути не было.'] : []),
    section('ИССЛЕДОВАНИЯ', exploration(of).concat(researchNotes(from, to))),
    section('БИОЛОГИЯ', bio),
    section('ГЕОЛОГИЯ И АНОМАЛИИ', geo),
    section('ТОРГОВЛЯ', trade(of)),
    section('ИНЦИДЕНТЫ', (l => l.length ? limit(l, 15) : ['Без происшествий.'])(incidents(of('incident')))),
    section('СОСТОЯНИЕ КОРАБЛЯ', recent ? shipState() : [])
  ].filter(Boolean).join('\n\n');
}
const section = (title, lines) => lines.length ? title + '\n' + lines.join('\n') : '';

module.exports = { handle, compose, between, bodyName, size: () => facts.size };
