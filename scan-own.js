// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Личное в сканере: отложенные и скрытые системы, свои правила поиска. Хранится только на этом компьютере.
const fs = require('fs'), path = require('path');
const state = require('./state.js');
const galaxy = require('./galaxy.js');

const LIST = path.join(__dirname, 'scan-list.json'), RULES = path.join(__dirname, 'scan-rules.json');
const MAX = 300, MAX_RULES = 5;
const read = (file, empty) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) || empty; }
  catch (err) {
    // повреждённый файл сохраняем рядом, чтобы не потерять записи
    if (err.code !== 'ENOENT') try { fs.renameSync(file, file + '.bad'); } catch {}
    return empty;
  }
};
const data = read(LIST, {});
const later = new Map(Object.entries(data.later || {})), hidden = new Map(Object.entries(data.hidden || {}));
let version = 1;
const store = () => { version++; fs.writeFileSync(LIST, JSON.stringify({ later: Object.fromEntries(later), hidden: Object.fromEntries(hidden) }, null, 1)); };

/* ---------- правила ---------- */
// тип тела: название для человека, названия в Spansh, проверка по журналу игры
const TYPES = {
  hmc: ['богатая металлами', ['High metal content world'], /^High metal content/i],
  metal: ['металлическая', ['Metal-rich body'], /^Metal[- ]rich/i],
  rocky: ['каменистая', ['Rocky body'], /^Rocky body/i],
  rockyice: ['каменисто-ледяная', ['Rocky Ice world'], /^Rocky ice/i],
  icy: ['ледяная', ['Icy body'], /^Icy body/i],
  water: ['водный мир', ['Water world'], /^Water world/i],
  elw: ['землеподобная', ['Earth-like world'], /^Earth/i],
  ammonia: ['аммиачный мир', ['Ammonia world'], /^Ammonia world/i],
  giant: ['газовый гигант', ['Class I gas giant', 'Class II gas giant', 'Class III gas giant', 'Class IV gas giant', 'Class V gas giant', 'Gas giant with ammonia-based life',
    'Gas giant with water-based life', 'Helium-rich gas giant', 'Helium gas giant', 'Water giant'], /gas giant|^Water giant/i]
};
const NUMBERS = { gMin: 100, gMax: 100, tMin: 50000, tMax: 50000, lsMax: 1e7, bioMin: 20, geoMin: 50 };
const ru = n => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 2 });
// условия словами
function words(r) {
  const span = (a, b, unit) => a != null && b != null ? ru(a) + '–' + ru(b) + unit : a != null ? 'от ' + ru(a) + unit : 'до ' + ru(b) + unit;
  return [r.type && TYPES[r.type][0], r.landable && 'с посадкой', r.rings && 'с кольцами', r.terra && 'терраформируемая',
    (r.gMin != null || r.gMax != null) && 'тяжесть ' + span(r.gMin, r.gMax, ' g'), (r.tMin != null || r.tMax != null) && 'температура ' + span(r.tMin, r.tMax, ' K'),
    r.lsMax != null && 'до ' + ru(r.lsMax) + ' св. сек', r.bioMin != null && 'жизнь: сигналов от ' + ru(r.bioMin), r.geoMin != null && 'геология: сигналов от ' + ru(r.geoMin)].filter(Boolean).join(', ');
}
function clean(r) {
  if (!r || typeof r !== 'object') return null;
  const out = { id: typeof r.id === 'string' && /^[a-z0-9]{1,12}$/.test(r.id) ? r.id : Date.now().toString(36), name: String(r.name || '').replace(/[«»<>]/g, '').trim().slice(0, 40), type: Object.hasOwn(TYPES, r.type) ? r.type : '' };
  for (const k of ['landable', 'rings', 'terra']) out[k] = r[k] === true;
  for (const [k, top] of Object.entries(NUMBERS)) {
    const n = r[k] === '' || r[k] == null ? NaN : Number(String(r[k]).replace(',', '.'));
    out[k] = Number.isFinite(n) && n > 0 ? Math.min(top, n) : null;
  }
  const some = out.type || out.landable || out.rings || out.terra || Object.keys(NUMBERS).some(k => out[k] != null);
  return some ? { ...out, name: out.name || words(out).slice(0, 40) } : null;
}
// Spansh понимает диапазоны только в виде { comparison: '<=>', value: [от, до] }
function filters(r) {
  const f = {}, between = (a, b, top) => ({ comparison: '<=>', value: [a ?? 0, b ?? top] });
  if (r.type) f.subtype = { value: TYPES[r.type][1] };
  else f.type = { value: ['Planet'] };
  if (r.landable) f.is_landable = { value: true };
  if (r.rings) f.rings = [{}];
  if (r.terra) f.terraforming_state = { value: ['Terraformable'] };
  if (r.gMin != null || r.gMax != null) f.gravity = between(r.gMin, r.gMax, 1000);
  if (r.tMin != null || r.tMax != null) f.surface_temperature = between(r.tMin, r.tMax, 100000);
  if (r.lsMax != null) f.distance_to_arrival = between(0, r.lsMax, 1e7);
  const signs = [['bioMin', 'Biological'], ['geoMin', 'Geological']].filter(([k]) => r[k] != null).map(([k, name]) => ({ comparison: '<=>', count: [Math.ceil(r[k]), 999], name }));
  if (signs.length) f.signals = signs;
  return f;
}
// подходит ли тело, которое командир отсканировал сам
const fits = (r, b) => !!b.cls && (!r.type || TYPES[r.type][2].test(b.cls)) && (!r.landable || !!b.landable) && (!r.rings || !!b.rings) && (!r.terra || !!b.terraformable) &&
  (r.gMin == null || b.gravity >= r.gMin) && (r.gMax == null || b.gravity <= r.gMax) && (r.tMin == null || b.temperature >= r.tMin) && (r.tMax == null || b.temperature <= r.tMax) &&
  (r.lsMax == null || b.ls <= r.lsMax) && (r.bioMin == null || (b.bio || 0) >= r.bioMin) && (r.geoMin == null || (b.geo || 0) >= r.geoMin);
const saved = read(RULES, []);
let rules = (Array.isArray(saved) ? saved : []).map(clean).filter(Boolean).slice(0, MAX_RULES);

// находки по правилам в системе, где корабль; о новых штурман говорит один раз
let place = null, known = new Set(), matches = [];
function watch() {
  const s = state.bodiesHere(), fresh = place !== s.address;
  if (fresh) { place = s.address; known = new Set(); }
  const now = [];
  for (const r of rules) for (const b of s.bodies) if (fits(r, b)) now.push({ rule: r.name, id: r.id, body: state.short(s, b), key: r.id + ':' + b.id });
  const news = now.filter(x => !known.has(x.key));
  for (const x of news) known.add(x.key);
  if (now.length !== matches.length || now.some((x, i) => x.key !== matches[i].key || x.rule !== matches[i].rule)) { matches = now; version++; }
  // тела, известные до прилёта, не объявляем: о них командир уже знает
  if (!fresh && news.length) state.say('Подходит под правило «' + news[0].rule + '»: тело ' + news.map(x => x.body).slice(0, 4).join(', ') + '.', true, 'Radar');
}

/* ---------- действия со вкладки ---------- */
function action(d) {
  const name = String(d.name || '').trim().slice(0, 100), at = Date.now();
  const saveRules = () => { version++; fs.writeFileSync(RULES, JSON.stringify(rules, null, 1)); };
  const full = map => map.size >= MAX && !map.has(name) ? { error: 'В списке уже ' + MAX + ' систем, уберите лишние.' } : null;
  if (d.act === 'later' && name) {
    if (!Array.isArray(d.pos) || d.pos.length !== 3 || !d.pos.every(Number.isFinite)) return { error: 'Неизвестно, где эта система.' };
    if (full(later)) return full(later);
    hidden.delete(name); later.set(name, { pos: d.pos, text: String(d.text || '').slice(0, 300), about: d.about === true, at }); store();
  } else if (d.act === 'hide' && name) {
    if (full(hidden)) return full(hidden);
    later.delete(name); hidden.set(name, at); store();
  } else if (d.act === 'back' && name) { later.delete(name); hidden.delete(name); store(); }
  else if (d.act === 'rule') {
    const r = clean(d.rule);
    if (!r) return { error: 'Задайте хотя бы одно условие.' };
    if ((r.gMin != null && r.gMax != null && r.gMin > r.gMax) || (r.tMin != null && r.tMax != null && r.tMin > r.tMax)) return { error: 'Значение «от» больше значения «до».' };
    const i = rules.findIndex(x => x.id === r.id);
    if (i < 0 && rules.length >= MAX_RULES) return { error: 'Правил может быть не больше ' + MAX_RULES + '.' };
    if (i < 0) rules.push(r); else rules[i] = r;
    // под новое правило уже отсканированные тела показываем молча
    for (const b of state.bodiesHere().bodies) if (fits(r, b)) known.add(r.id + ':' + b.id);
    saveRules();
  } else if (d.act === 'unrule') { rules = rules.filter(x => x.id !== d.id); saveRules(); }
  else return { error: 'Не понял действие.' };
  watch();
  return { own: view() };
}
const view = () => ({ later: [...later].map(([name, x]) => ({ name, ...x, been: galaxy.visitedName(name) })).reverse(), hidden: [...hidden.keys()].reverse(),
  rules: rules.map(r => ({ ...r, words: words(r) })), matches });

module.exports = { action, view, watch, filters, fits, rules: () => rules, isHidden: name => hidden.has(name), stamp: () => version, key: () => JSON.stringify(rules),
  types: Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t[0]])) };
