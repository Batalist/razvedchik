// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Какой расцветки будет растение и какую геологию искать на планете.
// Цвет одних видов задаёт материнская звезда, других — редкие материалы планеты:
// чем именно, видно из внутреннего имени записи Кодекса.

const STARS = ['O', 'B', 'A', 'F', 'G', 'K', 'M', 'L', 'T', 'Y', 'TTS', 'Ae', 'W', 'D', 'N'];
const MATERIALS = ['Antimony', 'Polonium', 'Ruthenium', 'Technetium', 'Tellurium', 'Yttrium', 'Cadmium', 'Mercury', 'Molybdenum', 'Niobium', 'Tin', 'Tungsten'];

// $Codex_Ent_Tussocks_04_F_Name; → { by: 'star', code: 'F' }
function reason(key) {
  const code = (/_([A-Za-z]+)_Name;$/.exec(key || '') || [])[1] || '';
  return STARS.includes(code) ? { by: 'star', code } : MATERIALS.includes(code) ? { by: 'material', code } : { by: '', code: '' };
}

// класс звезды из журнала → буква во внутреннем имени записи
const starCode = type => /^W/.test(type) ? 'W' : /^D/.test(type) ? 'D' : type === 'AeBe' ? 'Ae' : type === 'TTS' || type === 'N' ? type :
  (/^([OBAFGKMLTY])(_|$)/.exec(type) || [])[1] || '';

// тела системы: свои сканы важнее данных из базы
function bodiesOf(system) {
  const out = new Map();
  for (const [id, x] of (system && system.base) || []) out.set(id, { id, ...x });
  for (const [id, b] of (system && system.bodies) || []) if (b.star || b.cls || !out.has(id)) out.set(id, b.star || b.cls ? b : { ...b, ...b.ext });
  return out;
}

// звёзды, вокруг которых обращается тело, от ближайшей к дальним
function parents(bodies, body) {
  const out = [], stars = [...bodies.values()].filter(x => x.star);
  const add = s => { if (s && s.star && !out.includes(s)) out.push(s); };
  for (const p of body.parents || []) {
    const [kind, id] = Object.entries(p)[0] || [];
    if (kind === 'Star') add(bodies.get(id));
    // общий центр масс: светит самая тяжёлая звезда из пары
    if (kind === 'Null') stars.filter(s => (s.parents || []).some(q => q.Null === id)).sort((a, b) => (b.mass || 0) - (a.mass || 0)).forEach(add);
  }
  // в старых записях родителей нет: если звезда одна, сомнений тоже нет
  if (!out.length && stars.length === 1) out.push(stars[0]);
  return out;
}

// какие варианты вида возможны на этом теле
function predict(variants, bodies, body) {
  const list = variants.map(v => ({ v, ...reason(v.key) })).filter(x => x.by);
  if (!list.length) return null;
  if (list[0].by === 'star') {
    // коричневые карлики Y слишком тусклые: цвет задаёт следующая звезда
    const chain = parents(bodies, body).map(s => starCode(s.star)).filter(Boolean);
    const order = chain.filter(c => c !== 'Y').concat(chain.includes('Y') ? ['Y'] : []);
    for (const code of order) {
      const hit = list.find(x => x.code === code);
      if (hit) return { by: 'star', code, sure: true, list: [hit.v] };
    }
    return null;
  }
  const have = new Set((body.materials || []).map(m => String(m[0]).toLowerCase()));
  const hits = list.filter(x => have.has(x.code.toLowerCase()));
  return hits.length ? { by: 'material', code: hits.map(x => x.code).join(','), sure: hits.length === 1, list: hits.map(x => x.v) } : null;
}

// насколько вид свой в регионе: доля его находок в галактике, чья расцветка там отмечена.
// Многие виды растут только в своих рукавах галактики, и единичная запись ничего не значит
function share(e, region) {
  if (!e.stats) return 1;
  const total = e.variants.reduce((a, v) => a + v.count, 0);
  if (!total) return e.can.includes(region) ? 1 : 0;
  return e.variants.reduce((a, v) => a + (v.can.includes(region) ? v.count : 0), 0) / total;
}

/* ---------- геология ---------- */
// тип планеты и вулканизм, при которых встречаются фумаролы, гейзеры, выходы газа и лавы;
// сверено по выборке планет из базы Spansh, поэтому это подсказка, а не обещание
const DRY = /^(Rocky body|High metal|Metal rich)/i, MIX = /^Rocky ice/i, ICE = /^Icy/i;
const GEOLOGY = [
  ['Sulphur Dioxide Fumarole', /rocky magma|metallic magma/, [DRY]],
  ['Water Fumarole', /water/, [DRY]], ['Water Geyser', /water/, [DRY]],
  ['Carbon Dioxide Fumarole', /carbon dioxide/, [MIX]],
  ['Silicate Vapour Fumarole', /silicate/, [DRY]],
  ['Sulphur Dioxide Ice Fumarole', /metallic magma/, [MIX]],
  ['Water Ice Fumarole', /water/, [ICE, MIX]], ['Water Ice Geyser', /water/, [ICE, MIX]],
  ['Carbon Dioxide Ice Fumarole', /carbon dioxide/, [ICE, MIX]], ['Carbon Dioxide Ice Geyser', /carbon dioxide/, [ICE, MIX]],
  ['Ammonia Ice Fumarole', /ammonia/, [ICE]], ['Ammonia Ice Geyser', /ammonia/, [ICE]],
  ['Methane Ice Fumarole', /methane/, [ICE]], ['Methane Ice Geyser', /methane/, [ICE]],
  ['Nitrogen Ice Fumarole', /nitrogen/, [ICE]], ['Nitrogen Ice Geyser', /nitrogen/, [ICE]],
  ['Silicate Vapour Ice Fumarole', /silicate|rocky magma/, [MIX]],
  ['Silicate Magma Lava Spout', /silicate|rocky magma/, [DRY, MIX]],
  ['Iron Magma Lava Spout', /metallic magma/, [DRY, MIX]],
  ['Sulphur Dioxide Gas Vent', /rocky magma|metallic magma/, [DRY, MIX]],
  ['Water Gas Vent', /water/, [DRY, MIX]],
  ['Carbon Dioxide Gas Vent', /carbon dioxide/, [MIX]],
  ['Silicate Vapour Gas Vent', /silicate|rocky magma/, [DRY, MIX]]
];
const SURFACE = new Set(GEOLOGY.map(g => g[0]));
const geology = body => {
  const v = String(body.volcanism || '').toLowerCase();
  return v ? GEOLOGY.filter(([, magma, kinds]) => magma.test(v) && kinds.some(k => k.test(body.cls || ''))).map(g => g[0]) : [];
};

// понятное русское название, пока в журнале нет игрового
const SUBSTANCE = { 'Sulphur Dioxide': 'диоксид серы', Water: 'вода', 'Carbon Dioxide': 'углекислый газ', 'Silicate Vapour': 'пары силикатов', Ammonia: 'аммиак',
  Methane: 'метан', Nitrogen: 'азот', 'Silicate Magma': 'силикатная магма', 'Iron Magma': 'железная магма' };
const KIND = { Fumarole: 'Фумарола', 'Ice Fumarole': 'Ледяная фумарола', Geyser: 'Гейзер', 'Ice Geyser': 'Ледяной гейзер', 'Gas Vent': 'Газовый выход', 'Lava Spout': 'Лавовый фонтан' };
function geoName(en) {
  if (!SURFACE.has(en)) return '';
  const what = Object.keys(SUBSTANCE).find(s => en.startsWith(s + ' '));
  return KIND[en.slice(what.length + 1)] + ': ' + SUBSTANCE[what];
}
const GEO_FAMILY = { Fumarole: 'фумаролы', Geyser: 'гейзеры', 'Gas Vent': 'газовые выходы', 'Lava Spout': 'лавовые фонтаны' };

module.exports = { reason, starCode, bodiesOf, parents, predict, share, geology, geoName, SURFACE, GEO_FAMILY };
