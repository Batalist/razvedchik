// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Сведения о командире из журналов игры. Ничего не сохраняет и никуда не отправляет.

// события, от которых нужна только последняя запись
const KEEP = ['LoadGame', 'Rank', 'Progress', 'Reputation', 'Statistics', 'EngineerProgress', 'Materials',
  'StoredShips', 'Loadout', 'CarrierStats'];
let fid = '', name = '', last = {}, place = {}, honours = fresh();
// текущие эскадрилья и держава: меняются по мере вступления, повышения и выхода
let squadron = null, power = null;
// награды копятся по всем журналам: повышения, общественные цели, записи кодекса
function fresh() { return { promotions: [], goals: new Map(), codex: new Set(), regions: new Set(), vouchers: 0 }; }

// где поставлены личные рекорды: сумма сделки или выплаты → система, и все посещённые системы
let systems = new Map(), sums = { trade: new Map(), payout: new Map(), bounty: new Map() };
function forget() { systems = new Map(); sums = { trade: new Map(), payout: new Map(), bounty: new Map() }; }
// обычные стартовые системы: игра считает «дальше всего» от той, где начат командир
const STARTS = [[-43.1875, -5.28125, 56.15625], [-42.4375, -3.15625, 59.65625], [55.71875, 17.59375, 27.15625]];

function remember(e) {
  if (e.StarPos) systems.set(e.StarSystem, e.StarPos);
  const kind = { MarketSell: ['trade', e.TotalSale], MarketBuy: ['trade', e.TotalCost], SellExplorationData: ['payout', e.TotalEarnings],
    MultiSellExplorationData: ['payout', e.TotalEarnings], Bounty: ['bounty', e.TotalReward] }[e.event];
  if (kind && kind[1] && place.system) sums[kind[0]].set(kind[1], place.system);
}

// система называется только при точном совпадении с цифрой игры
function recordPlaces() {
  const st = last.Statistics || {}, far = (st.Exploration || {}).Greatest_Distance_From_Start, out = {
    trade: sums.trade.get((st.Trading || {}).Highest_Single_Transaction), payout: sums.payout.get((st.Exploration || {}).Highest_Payout),
    bounty: sums.bounty.get((st.Combat || {}).Highest_Single_Reward) };
  if (far) for (const [name, p] of systems) if (STARTS.some(s => Math.abs(Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) - far) < 0.01)) { out.distance = name; break; }
  return out;
}

function membership(e) {
  switch (e.event) {
    // при входе игра заново пишет эскадрилью и державу, если они есть
    case 'LoadGame': squadron = null; power = null; break;
    case 'SquadronStartup': squadron = { name: e.SquadronName, rank: e.CurrentRank }; break;
    case 'JoinedSquadron': case 'SquadronCreated': squadron = { name: e.SquadronName }; break;
    case 'SquadronPromotion': case 'SquadronDemotion': squadron = { name: e.SquadronName, rank: e.NewRank }; break;
    case 'LeftSquadron': case 'KickedFromSquadron': case 'DisbandedSquadron':
      if (squadron && squadron.name === e.SquadronName) squadron = null;
      break;
    case 'Powerplay': power = { name: e.Power, rank: e.Rank, merits: e.Merits, pledged: e.TimePledged }; break;
    case 'PowerplayJoin': power = { name: e.Power }; break;
    case 'PowerplayDefect': power = { name: e.ToPower }; break;
    case 'PowerplayLeave': power = null; break;
    case 'PowerplayRank': power = { ...power, name: e.Power, rank: e.Rank }; break;
    case 'PowerplayMerits': power = { ...power, name: e.Power, merits: e.TotalMerits }; break;
  }
}

function award(e) {
  if (e.event === 'CodexEntry') {
    honours.codex.add(e.EntryID); honours.regions.add(e.Region);
    honours.vouchers += e.VoucherAmount || 0;
  } else if (e.event === 'CommunityGoal') {
    for (const g of e.CurrentGoals || []) honours.goals.set(g.CGID, { ...honours.goals.get(g.CGID), title: g.Title, band: g.PlayerPercentileBand, top: g.PlayerInTopRank, contribution: g.PlayerContribution });
  } else if (e.event === 'CommunityGoalReward') {
    honours.goals.set(e.CGID, { ...honours.goals.get(e.CGID), title: e.Name, reward: e.Reward });
  }
}

function handle(e) {
  if (e.event === 'Commander' || e.event === 'LoadGame') {
    // в журналах другого командира данные прежнего не смешиваются
    if (e.FID && e.FID !== fid) { fid = e.FID; last = {}; place = {}; honours = fresh(); squadron = null; power = null; forget(); }
    name = e.Name || e.Commander || name;
  }
  if (e.event === 'EngineerProgress' && !e.Engineers) {
    // изменение по одному инженеру дополняет общий список
    const list = (last.EngineerProgress || {}).Engineers || [];
    const old = list.find(x => x.Engineer === e.Engineer);
    if (old) Object.assign(old, e); else list.push({ ...e });
    last.EngineerProgress = { Engineers: list };
    return;
  }
  if (KEEP.includes(e.event)) last[e.event] = e;
  award(e);
  membership(e);
  remember(e);
  switch (e.event) {
    case 'Promotion':
      for (const k of Object.keys(e)) if (k !== 'timestamp' && k !== 'event') {
        honours.promotions.push({ at: e.timestamp, ladder: k, rank: e[k] });
        if (last.Rank) last.Rank = { ...last.Rank, [k]: e[k] };
        if (last.Progress) last.Progress = { ...last.Progress, [k]: 0 };
      }
      break;
    case 'Location': case 'FSDJump': case 'CarrierJump': place = { system: e.StarSystem, station: e.Docked ? e.StationName : '' }; break;
    case 'Docked': place = { system: e.StarSystem, station: e.StationName }; break;
    case 'Undocked': place.station = ''; break;
    case 'ShipyardSwap': case 'ShipyardNew': if (last.Loadout) last.Loadout = null; break;
  }
}

function view(first) {
  const load = last.LoadGame || {}, ship = last.Loadout || {}, stored = last.StoredShips;
  const materials = {};
  for (const k of ['Raw', 'Manufactured', 'Encoded']) {
    const list = (last.Materials || {})[k] || [];
    materials[k] = { kinds: list.length, count: list.reduce((a, m) => a + m.Count, 0) };
  }
  const shipId = ship.ShipID ?? load.ShipID;
  return {
    name, place,
    session: { at: load.timestamp, credits: load.Credits, loan: load.Loan, mode: load.GameMode, odyssey: load.Odyssey, version: load.gameversion },
    ship: {
      type: ship.Ship || load.Ship, localised: load.Ship_Localised, name: ship.ShipName || load.ShipName, ident: ship.ShipIdent || load.ShipIdent,
      jump: ship.MaxJumpRange, cargo: ship.CargoCapacity, value: (ship.HullValue || 0) + (ship.ModulesValue || 0)
    },
    fleet: stored && {
      at: stored.timestamp,
      ships: [...(stored.ShipsHere || []).map(s => ({ ...s, StarSystem: stored.StarSystem })), ...(stored.ShipsRemote || [])]
        .filter(s => s.ShipID !== shipId)
        .map(s => ({ type: s.ShipType, localised: s.ShipType_Localised, name: s.Name, system: s.StarSystem, value: s.Value }))
        .sort((a, b) => b.value - a.value)
    },
    rank: last.Rank, progress: last.Progress, reputation: last.Reputation,
    engineers: (last.EngineerProgress || {}).Engineers || [],
    materials: last.Materials ? materials : null,
    statistics: last.Statistics || null,
    power, squadron, carrier: last.CarrierStats || null,
    awards: {
      promotions: honours.promotions.slice().reverse(),
      goals: [...honours.goals.values()],
      codex: { entries: honours.codex.size, regions: honours.regions.size, vouchers: honours.vouchers }
    },
    records: recordPlaces(),
    first
  };
}

module.exports = { handle, view, id: () => fid };
