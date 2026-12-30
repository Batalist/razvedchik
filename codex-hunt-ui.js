// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Кодекс: расцветки, сравнение видов, сводка по регионам, коллекции, маршрут охоты и свои находки.
(() => {
  const { icon, ring } = window.cxIcons;
  // название цвета и образец для кружка
  const PAINT = { Emerald: ['изумруд', '#1fae6b'], Lime: ['лайм', '#a6e22e'], Green: ['зелёный', '#3f9b45'], Turquoise: ['бирюза', '#2fd3c4'], Grey: ['серый', '#8d959c'],
    Amethyst: ['аметист', '#9b6bd6'], Teal: ['сине-зелёный', '#13808a'], Indigo: ['индиго', '#4a48b8'], Red: ['красный', '#d8433b'], Mauve: ['лиловый', '#b784a7'],
    Yellow: ['жёлтый', '#f0d43a'], Orange: ['оранжевый', '#f08a24'], Cyan: ['голубой', '#4fd8f2'], Cobalt: ['кобальт', '#2d5fd0'], Aquamarine: ['аквамарин', '#7fe6c9'],
    Sage: ['шалфей', '#9aa982'], Ocher: ['охра', '#c4862f'], Gold: ['золотой', '#e0b03a'], White: ['белый', '#f1f4f6'], Maroon: ['бордовый', '#7d2536'],
    Magenta: ['пурпурный', '#d544b4'], Blue: ['синий', '#3f7fe8'], Peach: ['персиковый', '#f6b48c'], Mulberry: ['тутовый', '#8c3f6e'] };
  const COLOR = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, v[0]]));
  const dot = name => PAINT[name] ? '<i class="paint" style="background:' + PAINT[name][1] + '"></i>' : '';
  const STAR = { TTS: 'звезда типа Т Тельца', Ae: 'звезда Хербига', W: 'звезда Вольфа — Райе', D: 'белый карлик', N: 'нейтронная звезда' };
  const METAL = { Antimony: 'сурьма', Polonium: 'полоний', Ruthenium: 'рутений', Technetium: 'технеций', Tellurium: 'теллур', Yttrium: 'иттрий',
    Cadmium: 'кадмий', Mercury: 'ртуть', Molybdenum: 'молибден', Niobium: 'ниобий', Tin: 'олово', Tungsten: 'вольфрам' };
  const cause = x => x.by === 'star' ? STAR[x.code] || 'звезда ' + x.code : x.by === 'material' ? x.code.split(',').map(c => METAL[c] || c).join(' или ') : '';
  const LEVEL = ['', 'бронза', 'серебро', 'золото'];
  const card = (title, body, attr = '') => '<section class="card"' + attr + '><h2>' + title + '</h2>' + body + '</section>';
  const num = n => n.toLocaleString('ru-RU');
  const plural = (n, one, few, many) => { const a = n % 100, b = n % 10; return n + ' ' + (a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many); };
  const FEATURE = { bio: 'виды', colours: 'расцветки', geo: 'геология' };

  document.head.insertAdjacentHTML('beforeend', `<style>
  .paint { display:inline-block; width:11px; height:11px; border-radius:50%; margin-right:5px; vertical-align:-1px; box-shadow:0 0 0 1px rgba(255,255,255,.25); flex:none; }
  .tints { display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:5px; margin:6px 0; }
  .tints > span { display:grid; grid-template-columns:auto 1fr auto; align-items:center; padding:5px 8px; border:1px solid var(--line); border-radius:6px; font-size:13px; line-height:1.25; }
  .tints small { display:block; color:var(--dim); font-size:12px; }
  .tints .got { border-color:var(--bio); } .tints .got .cxi { color:var(--bio); }
  .tints .away { border-style:dashed; border-color:var(--accent); } .tints .away .cxi { color:var(--accent); }
  .tints .never { opacity:.75; }
  #codex .item .row .tline { display:block; text-align:left; white-space:normal; font-size:13px; color:var(--dim); line-height:1.35; margin-top:2px; }
  #codex .tline b { color:var(--text); font-weight:600; }
  .new.first { color:var(--bio); border-color:var(--bio); }
  .cmp { display:grid; grid-template-columns:repeat(auto-fill,minmax(155px,1fr)); gap:8px; margin:8px 0; }
  .cmp > div { border:1px solid var(--line); border-radius:8px; overflow:hidden; background:var(--card); }
  .cmp > .me { border-color:var(--accent); }
  #codex .cmp .pic { display:grid; place-items:center; aspect-ratio:16/10; background:var(--bg); color:var(--dim); overflow:hidden; }
  #codex .cmp .pic img { width:100%; height:100%; max-height:none; margin:0; border-radius:0; object-fit:cover; }
  .cmp .cap { padding:7px 9px; font-size:13px; line-height:1.35; }
  .cmp .cap b { display:block; font-size:14px; margin-bottom:3px; }
  .cmp dl { margin:0; display:grid; gap:3px; } .cmp dt { color:var(--dim); font-size:12px; } .cmp dd { margin:0; overflow-wrap:anywhere; }
  .cmp dd.diff { color:var(--accent); }
  .modes { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:6px; margin:8px 0; }
  .modes button { min-height:38px; }
  .hstop { display:grid; grid-template-columns:26px 1fr auto; gap:9px; padding:9px 0; border-top:1px solid var(--line); }
  .hstop .n { display:grid; place-items:center; width:26px; height:26px; border-radius:50%; border:1px solid var(--accent); color:var(--accent); font-size:13px; }
  .hstop .far { text-align:right; white-space:nowrap; font-size:13px; }
  .hstop .what { font-size:13px; line-height:1.4; margin-top:3px; overflow-wrap:anywhere; }
  .hstop .what .cxi { color:var(--bio); }
  .regs { display:grid; gap:0; }
  .reg { display:grid; grid-template-columns:minmax(0,1.3fr) repeat(3,70px) minmax(0,1.7fr); gap:6px 12px; align-items:center; padding:8px 0; border-top:1px solid var(--line); font-size:13px; }
  .reg.top { color:var(--dim); font-size:12px; border-top:0; padding:2px 0; }
  .reg.here .rn b { color:var(--accent); }
  .reg .rn button { padding:0; border:0; background:none; color:inherit; font:inherit; font-size:14px; text-align:left; cursor:pointer; }
  .reg .rn button:hover { text-decoration:underline; }
  .meter { display:block; height:4px; border-radius:2px; background:var(--line); margin-top:4px; overflow:hidden; }
  .meter i { display:block; height:100%; background:var(--accent); } .meter i.full { background:var(--bio); }
  .reg .lab { display:none; color:var(--dim); font-size:12px; }
  @media (max-width:700px) { .reg { grid-template-columns:repeat(3,1fr); } .reg.top { display:none; } .reg .rn, .reg .ez { grid-column:1/-1; } .reg .lab { display:inline; } }
  .colls { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:8px; margin-top:6px; }
  .coll { --m:var(--line); display:grid; grid-template-columns:auto 1fr; gap:3px 10px; align-items:center; border:1px solid var(--m); border-radius:10px; padding:10px; }
  .coll.l1 { --m:#b9794a; } .coll.l2 { --m:#aebac6; } .coll.l3 { --m:#e6bd4a; }
  .coll .medal { grid-row:1/3; color:var(--dim); }
  .coll .medal .cxr { color:var(--m); } .coll.l0 .medal .cxr { color:var(--dim); } .coll .medal .cxr .arc { stroke:var(--m); } .coll.l0 .medal .cxr .arc { stroke:var(--accent); }
  .coll b { font-size:14px; line-height:1.25; }
  .coll .lv { color:var(--m); font-size:13px; } .coll.l0 .lv { color:var(--dim); }
  .coll p { grid-column:1/-1; margin:2px 0 0; color:var(--dim); font-size:12px; line-height:1.35; }
  .spot { display:grid; grid-template-columns:1fr auto; gap:6px 10px; padding:8px 0; border-top:1px dashed var(--line); align-items:center; }
  .spot .shots { grid-column:1/-1; display:grid; grid-template-columns:repeat(auto-fill,minmax(130px,1fr)); gap:6px; }
  #codex .spot .shots img { width:100%; aspect-ratio:16/10; max-height:none; object-fit:cover; margin:0; border-radius:6px; cursor:zoom-in; }
  #codex .spot .shots a.big { grid-column:1/-1; } #codex .spot .shots a.big img { aspect-ratio:auto; object-fit:contain; cursor:zoom-out; }
  </style>`);

  /* расцветки в карточке: причина цвета и состояние */
  function tints(e, region) {
    const list = e.variants.filter(v => v.name);
    if (!list.length) return '';
    const state = v => (region ? v.regions.includes(region) : v.found) ? ['got', 'catalog', region ? 'открыт в этом регионе' : 'открыт'] :
      v.found ? ['away', 'poi', 'открыт в другом регионе'] : region && e.stats && !v.can.includes(region) ? ['never', 'seek', 'в регионе ещё не записан'] : ['', 'seek', 'ещё не открыт'];
    const order = { got: 0, away: 1, '': 2, never: 3 };
    return '<div><b>Расцветки</b> <span class="dim">' + list.filter(v => state(v)[0] === 'got').length + ' из ' + list.length + '</span></div><div class="tints">' +
      list.map(v => [v, state(v)]).sort((a, b) => order[a[1][0]] - order[b[1][0]]).map(([v, [cls, ic, text]]) =>
        '<span class="' + cls + '" title="' + text + '">' + dot(v.name) + '<span>' + esc(COLOR[v.name] || v.name) + '<small>' + [cause(v), text].filter(Boolean).join(' · ') + '</small></span>' + icon(ic, 15) + '</span>').join('') + '</div>';
  }

  /* строка о расцветке для тела в текущей системе */
  function tintLine(x) {
    if (x.geo) return '<span class="tline">' + (x.fresh ? 'возможно, подходит вулканизм' : 'уже открыто в регионе') + '</span>';
    const c = x.colour;
    if (!c) return '';
    const names = c.list.map(v => dot(v.name) + (v.have ? esc(COLOR[v.name] || v.name) : '<b>' + esc(COLOR[v.name] || v.name) + '</b>') + (v.have ? ' (есть)' : '')).join(', ');
    return '<span class="tline">' + (c.sure ? 'Ожидаемый цвет: ' : 'Возможные цвета: ') + names + ' · ' + esc(cause(c)) + '</span>';
  }
  const badge = x => (x.goal ? '<span class="new">цель</span> ' : '') + (!x.geo && x.fresh ? '<span class="new">новый вид</span> ' : '') + (!x.geo && !x.fresh && x.colour?.fresh ? '<span class="new">' + (x.colour.sure ? 'новый цвет' : 'возможен новый цвет') + '</span> ' : '') +
    (x.colour?.first ? '<span class="new first" title="В статистике Canonn для этого региона такой расцветки нет">можно стать первым</span> ' : '') + (x.sure || x.geo ? '' : '<span class="dim">прогноз</span>');

  /* сравнение похожих видов */
  const LABEL = { планета: 'Планета', атмосфера: 'Атмосфера', вулканизм: 'Вулканизм' };
  function facts(e) {
    const out = {};
    for (const part of (e.cond || '').split('; ')) {
      const m = /^([а-яё]+): (.*)$/.exec(part);
      if (m && LABEL[m[1]]) out[LABEL[m[1]]] = m[2];
      else if (/^образцы через/.test(part)) out['Между образцами'] = part.replace(/^образцы через /, '');
      else if (/ K$/.test(part)) out['Температура'] = part;
      else if (part) out['Расстояние'] = part;
    }
    return out;
  }
  const words = s => new Set((s || '').split(', ').filter(Boolean));
  function compare(e, all, full, picture) {
    const mine = facts(e);
    const close = x => { const f = facts(x); return ['Планета', 'Атмосфера', 'Вулканизм'].reduce((a, k) => a + [...words(f[k])].filter(w => words(mine[k]).has(w)).length, 0); };
    const kin = all.filter(x => x.family === e.family && x.group === e.group && x.id !== e.id).sort((a, b) => close(b) - close(a) || a.en.localeCompare(b.en));
    if (!kin.length) return '<div class="dim">У этого вида нет близких родственников.</div>';
    const shown = full ? kin : kin.slice(0, 5);
    const keys = [...new Set([e, ...shown].flatMap(x => Object.keys(facts(x))))];
    const box = x => {
      const f = facts(x), me = x === e;
      const row = (k, v, own) => '<div><dt>' + k + '</dt><dd' + (!me && v !== own ? ' class="diff"' : '') + '>' + esc(v || 'любая') + '</dd></div>';
      return '<div' + (me ? ' class="me"' : '') + '><span class="pic">' + (picture(x.image) ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + picture(x.image) + '">' : icon(x.family, 40)) + '</span><div class="cap"><b>' +
        esc(x.ru || x.en) + '</b><dl>' + (x.value || e.value ? row('Цена', x.value ? cr(x.value) : 'нет', e.value ? cr(e.value) : 'нет') : '') + keys.map(k => row(k, f[k], mine[k])).join('') + '</dl></div></div>';
    };
    return '<div class="dim">Отличия от открытого вида выделены цветом. Первыми стоят те, что растут в похожих условиях.</div><div class="cmp">' + [e, ...shown].map(box).join('') + '</div>' +
      (kin.length > shown.length ? '<button data-kin="all">Показать все (' + kin.length + ')</button>' : '');
  }

  /* свои находки: места и снимки */
  function spots(data) {
    if (!data) return '<div class="dim">Ищу в журналах...</div>';
    if (!data.list.length) return '';
    return '<div style="margin-top:8px"><b>Ваши находки</b></div>' + data.list.map(s => '<div class="spot"><span>' + dot(s.colour) + esc(s.body || s.system) + (s.here ? ' <span class="new">вы здесь</span>' : '') +
      '<br><span class="dim">' + [s.colour && (COLOR[s.colour] || s.colour), s.lat.toFixed(2) + ', ' + s.lon.toFixed(2), new Date(s.at).toLocaleDateString('ru-RU')].filter(Boolean).map(esc).join(' · ') + '</span></span>' +
      '<button data-lead="' + esc(JSON.stringify({ lat: s.lat, lon: s.lon, body: s.body, here: s.here })) + '">' + icon('place', 15) + ' Вести к месту</button>' +
      (s.photos.length ? '<span class="shots">' + s.photos.map(p => '<a data-shot="1"><img alt="Ваш снимок рядом с находкой" loading="lazy" src="/atlas/photo?id=' + encodeURIComponent(p) + '"></a>').join('') + '</span>' : '') + '</div>').join('') +
      (data.more ? '<div class="dim">И ещё мест: ' + data.more + '. Все находки видны в картографии планет.</div>' : '');
  }

  /* маршрут охоты */
  const MODES = { goals: 'К моим целям', species: 'За новыми видами', colours: 'За новыми цветами', geo: 'За геологией' };
  function route(r) {
    let html = '<div class="dim">Подберу до десяти систем, где другие пилоты уже находили то, чего вам не хватает. Поиск идёт в базе Spansh: туда уходят координаты текущей системы и названия находок.</div>' +
      '<div class="modes">' + Object.entries(MODES).map(([k, t]) => '<button data-route="' + k + '"' + (r.mode === k ? ' class="on"' : '') + (r.wait ? ' disabled' : '') + '>' + t + '</button>').join('') + '</div>';
    if (r.wait) return html + '<div role="status">Подбираю системы, это может занять до минуты...</div>';
    if (r.error) return html + '<div role="status">' + esc(r.error) + '</div>';
    const d = r.data;
    if (!d) return html;
    if (!d.stops.length) return html + '<div>В базе Spansh подходящих мест не нашлось.</div>';
    html += '<div><b>' + plural(d.stops.length, 'остановка', 'остановки', 'остановок') + ', ' + num(d.total) + ' св. лет' + (d.jumps ? ', около ' + plural(d.jumps, 'прыжка', 'прыжков', 'прыжков') : '') + '</b> <span class="dim">от системы ' + esc(d.from) +
      ' · найдётся ' + d.covered + ' из ' + d.wanted + '</span></div>';
    html += d.stops.map((s, i) => '<div class="hstop"><span class="n">' + (i + 1) + '</span><span><button class="copy" data-name="' + esc(s.name) + '">' + esc(s.name) + '</button>' +
      s.bodies.map(b => '<div class="what"><span class="dim">Тело ' + esc(b.name) + ', ' + num(b.ls) + ' св. сек:</span> ' + b.items.map(t => icon(t.family, 14) + ' ' + esc(t.title) +
        (t.colours.length ? ' (' + [...new Set(t.colours)].map(c => dot(c) + esc(COLOR[c] || c)).join(', ') + ')' : '') + (t.value ? ' <span class="dim">' + cr(t.value) + '</span>' : '')).join('; ') + '</div>').join('') +
      '</span><span class="far">' + num(s.distance) + ' св. лет' + (s.jumps ? '<br><span class="dim">' + plural(s.jumps, 'прыжок', 'прыжка', 'прыжков') + '</span>' : '') + '</span></div>').join('');
    html += '<div class="acts"><button data-plan="1"' + (r.added ? ' disabled' : '') + '>' + icon('goal', 15) + (r.added ? ' Добавлено в экспедицию' : ' Добавить в экспедицию') + '</button></div>';
    if (r.added) html += '<div class="dim">Маршрут ждёт на Карте, в подразделе «Экспедиция».</div>';
    if (d.left.length) html += '<div class="dim">Не вошло в маршрут: ' + esc(d.left.slice(0, 6).join(', ')) + (d.left.length > 6 ? ' и другое' : '') + '.</div>';
    return html + '<div class="dim">Эти находки уже кто-то сделал, поэтому надбавки за первое открытие за них обычно не будет.</div>';
  }

  /* расцветки, которых нет в статистике региона */
  function pioneers(all, region, open) {
    const list = [];
    for (const e of all) if (e.native.includes(region)) {
      const free = e.variants.filter(v => v.name && v.by && v.count && !v.can.includes(region) && !v.regions.includes(region)).sort((a, b) => b.count - a.count);
      if (free.length) list.push({ e, free });
    }
    if (!list.length) return '';
    list.sort((a, b) => b.free[0].count - a.free[0].count);
    return '<div class="dim">Эти виды в регионе обычны, а такие расцветки в базе Canonn для него пока не отмечены. Первыми стоят частые в галактике. База неполная, поэтому первенство не гарантировано.</div>' +
      list.slice(0, open ? 60 : 6).map(({ e, free }) => '<div class="item" data-id="' + esc(e.id) + '"><div class="row head"><span class="lead"><span class="st">' + icon(e.family, 17) + '</span><span>' + esc(e.ru || e.en) +
        '<span class="tline">' + free.slice(0, 4).map(v => dot(v.name) + '<b>' + esc(COLOR[v.name] || v.name) + '</b> (' + esc(cause(v)) + ')').join(', ') + (free.length > 4 ? ' и ещё ' + (free.length - 4) : '') + '</span></span></span><span>' + (e.value ? cr(e.value) : '') + '</span></div></div>').join('') +
      (list.length > 6 ? '<button data-more="pioneers">' + (open ? 'Свернуть' : 'Показать все (' + Math.min(60, list.length) + ')') + '</button>' : '');
  }

  /* прогресс: коллекции и регионы */
  function progress(p, family, open) {
    if (!p) return '<p class="dim">Считаю...</p>';
    const coll = c => '<div class="coll l' + c.level + '"><span class="medal">' + ring(c.icon, c.done, c.total, 42) + '</span><b>' + esc(c.kind === 'family' ? family[c.title] || c.title : c.title) + '</b><span class="lv">' +
      (LEVEL[c.level] ? LEVEL[c.level] + ' · ' : '') + c.done + ' из ' + c.total + '</span><p>' + esc(c.hint) + (c.next ? ' До ступени «' + c.next.name + '» осталось ' + c.next.left + '.' : '') + '</p></div>';
    const grid = kind => p.collections.filter(c => c.kind === kind).sort((a, b) => b.level - a.level || b.done / b.total - a.done / a.total).map(coll).join('');
    const names = p.regions.find(r => r.no === p.here);
    const medals = [3, 2, 1].map(l => [LEVEL[l], p.collections.filter(c => c.level === l).length]).filter(x => x[1]).map(x => x[0] + ': ' + x[1]).join(' · ');
    let html = card('Коллекции', '<div class="dim">Бронза — 25 процентов, серебро — 60, золото — всё целиком.' + (medals ? ' У вас ' + medals + '.' : '') + '</div>' +
      (names ? '<div style="margin-top:8px"><b>' + esc(names.name) + '</b> <span class="dim">регион, где вы сейчас</span></div><div class="colls">' + grid('region') + '</div>' : '') +
      '<div style="margin-top:10px"><b>Вся галактика</b></div><div class="colls">' + grid('all') + '</div>' +
      '<div style="margin-top:10px"><b>Расцветки семейств</b></div><div class="colls">' + grid('family') + '</div>');
    const cell = (key, [a, b]) => '<span><span class="lab">' + FEATURE[key] + ' </span>' + a + ' из ' + b + '<span class="meter"><i' + (b && a >= b ? ' class="full"' : '') + ' style="width:' + (b ? a / b * 100 : 0).toFixed(1) + '%"></i></span></span>';
    const line = r => '<div class="reg' + (r.no === p.here ? ' here' : '') + '"><span class="rn"><button data-region="' + r.no + '" title="Открыть в каталоге"><b>' + esc(r.name) + '</b></button>' + (r.no === p.here ? ' <span class="dim">вы здесь</span>' : '') + '</span>' +
      cell('bio', r.bio) + cell('colours', r.colours) + cell('geo', r.geo) + '<span class="ez">' + (r.easy.length ? '<span class="lab">проще найти: </span>' + r.easy.map(x => esc(x.title)).join(', ') : 'всё известное открыто') + '</span></div>';
    const mine = p.regions.filter(r => r.total || r.no === p.here).sort((a, b) => (b.no === p.here) - (a.no === p.here) || b.total - a.total), rest = p.regions.filter(r => !mine.includes(r));
    html += card('Регионы галактики', '<div class="dim">Сколько из известного в регионе вы уже записали. Справа — недостающие виды, обычные для этого региона.</div><div class="regs"><div class="reg top"><span>Регион</span><span>Виды</span><span>Расцветки</span><span>Геология</span><span>Проще найти</span></div>' +
      mine.concat(open ? rest : []).map(line).join('') + '</div>' + (rest.length ? '<button data-more="regions">' + (open ? 'Скрыть регионы без записей' : 'Регионы без ваших записей (' + rest.length + ')') + '</button>' : ''));
    return html;
  }

  window.cxHunt = { COLOR, tints, tintLine, badge, compare, spots, route, pioneers, progress };
})();
