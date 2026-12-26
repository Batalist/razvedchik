// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Прогноз биологии по условиям на планете. Условия и цены взяты из Elite Dangerous Wiki
// («Exobiology Sample Values and Details») и сверены с находками из журналов командира.

// код рода в журнале: [русское название, дистанция между образцами]
const GENERA = {
  Aleoids: ['Алеоиды', 150], Bacterial: ['Бактерии', 500], Cactoid: ['Кактусоиды', 300], Clypeus: ['Клипеусы', 150],
  Conchas: ['Моллюски', 150], Electricae: ['Электрицея', 1000], Fonticulus: ['Фонтикулы', 500], Shrubs: ['Кустарники', 150],
  Fumerolas: ['Дымники', 100], Fungoids: ['Фунгоиды', 300], Osseus: ['Оссии', 800], Recepta: ['Рецептоиды', 150],
  Stratum: ['Стратумы', 500], Tubus: ['Тубусы', 800], Tussocks: ['Дерновины', 200], Tube: ['Трубчатые клубни', 100],
  Brancae: ['Мозговые деревья', 100]
};
// где род обычно встречается — по наблюдениям игроков, не по данным игры
const TERRAIN = {
  Aleoids: 'ровная местность',
  Bacterial: 'равнины вне кратеров: плоские цветные пятна, удобно высматривать с высоты',
  Cactoid: 'каменистые холмы',
  Clypeus: 'ровная местность, часто рядом с дерновинами',
  Conchas: 'холмы и скалы, подножия уступов',
  Electricae: 'равнины',
  Fonticulus: 'ровные участки вне кратеров и каменистая местность',
  Shrubs: 'горы и холмы, реже равнины; летите низко',
  Fumerolas: 'камни на ровных участках у геологических источников',
  Fungoids: 'горы и холмы, ровные участки склонов; мелкие, летите низко',
  Osseus: 'каменистые участки равнин, легко спутать с камнями',
  Stratum: 'равнины',
  Tubus: 'равнины, иногда каменистая местность',
  Tussocks: 'равнины и пологие склоны; мелкая трава, летите очень низко'
};
// роды, которые растут на похожей местности, удобно собирать за одну высадку
const HILLS = ['Cactoid', 'Conchas', 'Shrubs', 'Fungoids'];
const zoneOf = genus => HILLS.includes(genus) ? 'hills' : TERRAIN[genus] ? 'flat' : 'other';
const genusOf = id => {
  const m = /Codex_Ent_([A-Za-z]+?)(?:_\d+)?(?:_Genus)?_Name/.exec(id || '') || [];
  return GENERA[m[1]] ? m[1] : /Tube|Tuber/.test(id) ? 'Tube' : /Seed|Brain/.test(id) ? 'Brancae' : '';
};

const CO2 = ['CarbonDioxide', 'CarbonDioxideRich'], SO2 = ['SulphurDioxide'], NH3 = ['Ammonia'], H2O = ['Water', 'WaterRich'],
  NE = ['Neon', 'NeonRich'], CH4 = ['Methane', 'MethaneRich'], AR = ['Argon', 'ArgonRich'], N2 = ['Nitrogen'], O2 = ['Oxygen'], HE = ['Helium'];
const R = 'Rocky body', H = 'High metal content body', M = 'Metal rich body', RI = 'Rocky ice body', I = 'Icy body';

const list = [];
// cond: p — типы планет, a — атмосферы ([] значит без атмосферы), t — [мин, макс] К, v — вулканизм, ls — мин. расстояние
const add = (genus, name, value, cond) => list.push({ genus, name, value, ...cond });
const RH = [R, H];

add('Aleoids', 'Arcus', 7252500, { p: RH, a: CO2, t: [175, 180] });
add('Aleoids', 'Coronamus', 6284600, { p: RH, a: CO2, t: [180, 190] });
add('Aleoids', 'Gravis', 12934900, { p: RH, a: CO2, t: [190, 196] });
add('Aleoids', 'Laminiae', 3385200, { p: RH, a: NH3 });
add('Aleoids', 'Spica', 3385200, { p: RH, a: NH3 });

const bacterium = (name, value, a, v) => add('Bacterial', name, value, { a, v, anyGravity: true });
bacterium('Nebulus', 5289900, HE);
bacterium('Acies', 1000000, NE);
bacterium('Omentum', 4638900, NE, /nitrogen|ammonia/);
bacterium('Scopulum', 4934500, NE, /carbon|methane/);
bacterium('Verrata', 3897000, NE, /water/);
bacterium('Bullaris', 1152500, CH4);
bacterium('Vesicula', 1000000, AR);
bacterium('Informem', 8418000, N2);
bacterium('Volu', 7774700, O2);
bacterium('Alcyoneum', 1658500, NH3);
bacterium('Aurasus', 1000000, CO2);
bacterium('Cerbrus', 1689800, [...H2O, ...SO2]);
bacterium('Tela', 1949000, [...HE, ...NE, ...CH4, ...AR, ...N2, ...O2, ...NH3, ...CO2, ...H2O, ...SO2], /^$|helium|iron|silicate/);

add('Cactoid', 'Cortexum', 3667600, { p: RH, a: CO2 });
add('Cactoid', 'Lapis', 2483600, { p: RH, a: NH3 });
add('Cactoid', 'Peperatis', 2483600, { p: RH, a: NH3 });
add('Cactoid', 'Pullulanta', 3667600, { p: RH, a: CO2, t: [180, 196] });
add('Cactoid', 'Vermis', 16202800, { p: RH, a: [...H2O, ...SO2] });

add('Clypeus', 'Lacrimam', 8418000, { p: RH, a: [...CO2, ...H2O], t: [190, 999] });
add('Clypeus', 'Margaritus', 11873200, { p: RH, a: [...CO2, ...H2O], t: [190, 999] });
add('Clypeus', 'Speculumi', 16202800, { p: RH, a: [...CO2, ...H2O], t: [190, 999], ls: 2500 });

add('Conchas', 'Aureolas', 7774700, { p: RH, a: NH3 });
add('Conchas', 'Biconcavis', 19010800, { p: RH, a: N2 });
add('Conchas', 'Labiata', 2352400, { p: RH, a: CO2, t: [0, 190] });
add('Conchas', 'Renibus', 4572400, { p: RH, a: [...H2O, ...CO2], t: [180, 196] });

add('Electricae', 'Pluma', 6284600, { p: [I], a: [...HE, ...NE, ...AR], stars: /^(A|D|N)/ });
add('Electricae', 'Radialem', 6284600, { p: [I], a: [...HE, ...NE, ...AR] });

const ice = [I, RI];
add('Fonticulus', 'Campestris', 1000000, { p: ice, a: ['Argon'] });
add('Fonticulus', 'Digitos', 1804100, { p: ice, a: CH4 });
add('Fonticulus', 'Fluctus', 20000000, { p: ice, a: O2 });
add('Fonticulus', 'Lapida', 3111000, { p: ice, a: N2 });
add('Fonticulus', 'Segmentatus', 19010800, { p: ice, a: NE });
add('Fonticulus', 'Upupam', 5727600, { p: ice, a: ['ArgonRich'] });

add('Shrubs', 'Acus', 7774700, { p: [R], a: CO2, t: [0, 196] });
add('Shrubs', 'Collum', 1639800, { p: [R], a: SO2 });
add('Shrubs', 'Fera', 1632500, { p: [R], a: CO2, t: [0, 196] });
add('Shrubs', 'Flabellum', 1808900, { p: [R], a: NH3 });
add('Shrubs', 'Flammasis', 10326000, { p: [R], a: NH3 });
add('Shrubs', 'Metallicum', 1632500, { p: [H], a: [...NH3, ...CO2], t: [0, 196] });
add('Shrubs', 'Sponsae', 5988000, { p: [R], a: H2O });

add('Fumerolas', 'Aquatis', 6284600, { p: ice, v: /water/ });
add('Fumerolas', 'Carbosis', 6284600, { p: ice, v: /methane|carbon/ });
add('Fumerolas', 'Extremus', 16202800, { p: RH, v: /silicate|iron|rocky/ });
add('Fumerolas', 'Nitris', 7500900, { p: ice, v: /nitrogen|ammonia/ });

const RHI = [R, H, RI];
add('Fungoids', 'Bullarum', 3703200, { p: RHI, a: AR });
add('Fungoids', 'Gelata', 3330300, { p: RHI, a: [...CO2, ...H2O], t: [180, 196], tFor: CO2 });
add('Fungoids', 'Setisis', 1670100, { p: RHI, a: [...NH3, ...CH4] });
add('Fungoids', 'Stabitis', 2680300, { p: RHI, a: [...CO2, ...H2O], t: [180, 196], tFor: CO2 });

add('Osseus', 'Cornibus', 1483000, { p: RH, a: CO2, t: [180, 196] });
add('Osseus', 'Discus', 12934900, { p: RH, a: H2O });
add('Osseus', 'Fractus', 4027800, { p: RH, a: CO2, t: [180, 190] });
add('Osseus', 'Pellebantus', 9739000, { p: RH, a: CO2, t: [190, 196] });
add('Osseus', 'Pumice', 3156300, { p: [RI], a: [...CH4, ...AR, ...N2] });
add('Osseus', 'Spiralis', 2404700, { p: RH, a: NH3 });

add('Recepta', 'Conditivus', 14313700, { p: ice, a: SO2 });
add('Recepta', 'Deltahedronix', 16202800, { p: RH, a: [...SO2, ...CO2] });
add('Recepta', 'Umbrux', 12934900, { p: [R, H, I, RI], a: SO2 });

add('Stratum', 'Araneamus', 2448900, { p: [R], a: SO2, t: [165, 999] });
add('Stratum', 'Cucumisis', 16202800, { p: [R], a: [...SO2, ...CO2], t: [190, 999] });
add('Stratum', 'Excutitus', 2448900, { p: [R], a: [...SO2, ...CO2], t: [165, 190] });
add('Stratum', 'Frigus', 2637500, { p: [R], a: [...SO2, ...CO2], t: [190, 999] });
add('Stratum', 'Laminamus', 2788300, { p: [R], a: NH3, t: [165, 999] });
add('Stratum', 'Limaxus', 1362000, { p: [R], a: [...SO2, ...CO2], t: [165, 190] });
add('Stratum', 'Paleas', 1362000, { p: [R], a: [...NH3, ...H2O, ...CO2], t: [165, 999], tFor: [...NH3, ...CO2] });
add('Stratum', 'Tectonicas', 19010800, { p: [H], t: [165, 999], anyAtmosphere: true });

add('Tubus', 'Cavas', 11873200, { p: [R], a: CO2, t: [160, 196] });
add('Tubus', 'Compagibus', 7774700, { p: [R], a: CO2, t: [160, 190] });
add('Tubus', 'Conifer', 2415500, { p: [R], a: CO2, t: [160, 190] });
add('Tubus', 'Rosarium', 2637500, { p: [R], a: NH3, t: [160, 999] });
add('Tubus', 'Sororibus', 5727600, { p: [H], a: [...NH3, ...CO2], t: [160, 190] });

const tussock = (name, value, a, t, p = [R]) => add('Tussocks', name, value, { p, a, t });
tussock('Albata', 3252500, CO2, [175, 180]);
tussock('Capillum', 7025800, [...CH4, ...AR]);
tussock('Caputus', 3472400, CO2, [180, 190]);
tussock('Catena', 1766600, NH3);
tussock('Cultro', 1766600, NH3, undefined, RH);
tussock('Divisa', 1766600, NH3);
tussock('Ignis', 1849000, CO2, [160, 170]);
tussock('Pennata', 5853800, CO2, [145, 155]);
tussock('Pennatis', 1000000, CO2, [0, 196]);
tussock('Propagito', 1000000, CO2, [0, 196]);
tussock('Serrati', 4447100, CO2, [170, 175]);
tussock('Stigmasis', 19010800, SO2);
tussock('Triticum', 7774700, CO2, [190, 196]);
tussock('Ventusa', 3277700, CO2, [155, 160]);
tussock('Virgam', 14313700, H2O, undefined, RH);

const life = /Earthlike|Ammonia world|water based life|ammonia based life|Water giant/i;
add('Tube', 'клубни', 1514500, { p: [R, H, M], v: /./, airless: true });
add('Brancae', 'деревья', 1593700, { p: [R, H, M, RI], airless: true, needsLife: true, t: [200, 500] });

// body: тело из журнала; system: { classes: [классы планет], mainStar }
function fits(s, body, system) {
  const atm = body.atmosphere;                       // '' — без атмосферы
  if (!body.landable) return false;
  if (s.p && !s.p.includes(body.cls)) return false;
  if (s.a) { if (!s.a.includes(atm)) return false; }
  else if (s.anyAtmosphere) { if (!atm) return false; }
  else if (s.airless && atm) return false;
  if (s.v && !s.v.test(body.volcanism)) return false;
  if (atm && !s.anyGravity && body.gravity > 0.28) return false;
  if (s.t && (!s.tFor || s.tFor.includes(atm)) && (body.temperature < s.t[0] - 1 || body.temperature > s.t[1] + 1)) return false;
  if (s.ls && body.ls < s.ls) return false;
  if (s.needsLife && !system.classes.some(c => life.test(c))) return false;
  if (s.stars && system.mainStar && !s.stars.test(system.mainStar)) return false;
  return true;
}

// signals — сколько биосигналов на теле, genuses — роды после картографирования (коды)
function predict(body, system, signals, found) {
  // роды подтверждены, только если известны все; после одного замера без карты остальные ещё возможны
  const genuses = found.length && found.length >= (signals || 0) ? found : [];
  const by = new Map();
  for (const s of list) {
    if (genuses.length ? !genuses.includes(s.genus) : !fits(s, body, system)) continue;
    if (genuses.length && !fits(s, body, system)) continue;
    if (!by.has(s.genus)) by.set(s.genus, []);
    by.get(s.genus).push(s);
  }
  // род виден сканером, но условия не совпали ни с одним видом — показываем все его виды
  for (const g of genuses) if (!by.has(g)) by.set(g, list.filter(s => s.genus === g));
  for (const g of found) if (!by.has(g)) by.set(g, list.filter(s => s.genus === g));
  const out = [...by].filter(([, v]) => v.length).map(([genus, v]) => ({
    genus, name: GENERA[genus][0], range: GENERA[genus][1],
    species: v.map(s => ({ name: s.name, value: s.value })).sort((a, b) => b.value - a.value),
    min: Math.min(...v.map(s => s.value)), max: Math.max(...v.map(s => s.value))
  })).sort((a, b) => b.max - a.max);
  const count = Math.min(signals || out.length, out.length);
  const sum = values => values.slice(0, count).reduce((a, b) => a + b, 0);
  return { genera: out, known: genuses.length > 0,
    min: sum(out.map(g => g.min).sort((a, b) => a - b)), max: sum(out.map(g => g.max).sort((a, b) => b - a)) };
}

module.exports = { zoneOf, GENERA, TERRAIN, list, genusOf, predict, fits };
