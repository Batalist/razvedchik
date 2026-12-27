// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Пиктограммы Кодекса нарисованы для этой программы: линии на сетке 24×24.
(() => {
  const c = (x, y, r) => 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z';
  const ground = 'M3 21h18';
  const P = {
    // разделы и виды
    bio: 'M12 21v-9M12 12C12 7 8 5 4 5c0 5 3 7 8 7M12 14c0-4 3-7 8-7 0 5-3 7-8 7',
    geo: 'M3 20l6-10 3 4 3-7 6 13zM10 6c-1-1-1-2 0-3M14 4c-1-1 0-2 0-2',
    civ: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5M9 10h6',
    astro: c(12, 12, 5) + 'M3 16c-1-3 4-7 10-9s10-1 9 1-4 6-10 8-8 2-9 0',
    poi: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z' + c(12, 10, 2.5),
    catalog: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',
    seek: c(11, 11, 6) + 'M15.5 15.5L21 21M11 8v6M8 11h6',
    feed: c(5, 6, 1.5) + c(5, 12, 1.5) + c(5, 18, 1.5) + 'M10 6h10M10 12h10M10 18h7',
    list: 'M4 6h16M4 12h16M4 18h16',
    tiles: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    goal: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6.1L12 16.8 6.7 19.7l1.1-6.1L3.400 9.400l6-.8z',
    // условия и сведения
    planet: c(12, 12, 8) + 'M5 9c4 2 10 2 14 0M5 16c4-2 10-2 14 0',
    air: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
    temp: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8',
    range: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
    value: c(12, 12, 9) + 'M10 17V7h3.500a3 3 0 0 1 0 6H8M8 15.500h6',
    fire: 'M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 4 2 4 5 3 7 1 0 2-1 2-2 2 2 3 4 3 6 0 3-2 6-6 6z',
    sun: c(12, 12, 4) + 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    place: 'M6 21V4M6 4h12l-3 4 3 4H6',
    // растения
    Aleoida: ground + 'M12 21c-1-6-4-9-8-10 1 5 4 8 8 10M12 21c1-6 4-9 8-10-1 5-4 8-8 10M12 21c-3-7-2-13 0-17 2 4 3 10 0 17',
    Cactoida: ground + 'M10 21V6a2 2 0 0 1 4 0v15M10 14H7a2 2 0 0 1-2-2V9M14 16h3a2 2 0 0 0 2-2v-3',
    Clypeus: ground + 'M12 21v-8M4 13c0-5 4-8 8-8s8 3 8 8zM9 9h.01M14 8h.01M15 11h.01',
    Concha: 'M12 20L4 10c2-4 5-6 8-6s6 2 8 6zM12 20V4M12 20L7 6M12 20l5-14M9 20h6',
    Electricae: ground + 'M12 21v-6M13 3l-5 8h4l-1 5 5-8h-4z',
    Fonticulua: ground + 'M12 21v-9M12 12C7 12 5 9 4 5c3 0 6 1 8 4 2-3 5-4 8-4-1 4-3 7-8 7zM12 9V4',
    Frutexa: ground + 'M12 21v-9M12 16l-6-6M12 15l6-6' + c(6, 8, 2) + c(12, 9, 3) + c(18, 7, 2),
    Fumerola: ground + 'M5 21c1-5 3-7 7-7s6 2 7 7M10 11c-2-2 1-3 0-6M15 11c-2-2 1-3 0-6',
    Fungoida: ground + 'M9 21v-7M3 14c0-4 3-6 6-6s6 2 6 6zM17 21v-10M13 11c0-3 2-5 4-5s4 2 4 5z',
    Osseus: ground + 'M12 21V5M12 9c-4 0-6-2-6-5M12 9c4 0 6-2 6-5M12 15c-4 0-7-2-8-5M12 15c4 0 7-2 8-5',
    Recepta: ground + 'M12 21v-7M5 6c0 5 3 8 7 8s7-3 7-8c-4 3-10 3-14 0zM12 8V4',
    Stratum: 'M3 8c4-3 14-3 18 0-4 3-14 3-18 0zM3 13c4 3 14 3 18 0M3 18c4 3 14 3 18 0',
    Tubus: ground + 'M5 21V9h4v12M10 21V4h4v17M15 21v-9h4v9M5 9a2 1 0 0 0 4 0M10 4a2 1 0 0 0 4 0M15 12a2 1 0 0 0 4 0',
    Tussock: ground + 'M12 21c0-7 0-12 0-17M12 21C11 14 8 10 4 8M12 21c1-7 4-11 8-13M11 21c-2-5-5-7-8-7M13 21c2-5 5-7 8-7',
    Bacterium: 'M5 12c-2-5 4-9 8-7s8 2 7 7-1 9-7 8-6-3-8-8z' + c(10, 10, 1.5) + c(15, 14, 2) + 'M9 15h.01M15 9h.01',
    Radicoida: ground + 'M12 21V10M12 13c-3 0-5 2-5 8M12 13c3 0 5 2 5 8' + c(12, 7, 3),
    'Bark Mounds': ground + 'M3 21c1-7 5-11 9-11s8 4 9 11M9 13v5M13 14v4M16 16v3',
    'Brain Tree': ground + 'M12 21v-7M8 14a4 4 0 0 1-2-7 4 4 0 0 1 6-3 4 4 0 0 1 6 3 4 4 0 0 1-2 7zM12 4v10M9 8l3 2 3-2',
    Anemone: ground + 'M5 21c0-4 3-6 7-6s7 2 7 6M8 15C7 11 5 10 3 10M10 15c0-5-1-7-3-9M12 15V4M14 15c0-5 1-7 3-9M16 15c1-4 3-5 5-5',
    'Amphora Plant': 'M9 3h6M10 3v4c-4 2-5 5-4 8 1 4 3 6 6 6s5-2 6-6c1-3 0-6-4-8V3M7 12h10',
    'Sinuous Tuber': ground + 'M6 21c-3-5 5-6 2-11S9 3 11 3M13 21c-3-5 5-7 2-12s2-5 4-4',
    'Crystalline Shard': ground + 'M10 21L8 8l3-5 3 5-2 13M7 21l-4-8 3-1 3 6M14 21l3-11 4 3-4 8',
    // космические формы жизни
    Aster: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 10V3M14 12h7M12 14v7M10 12H3M14 10l4-4M14 14l4 4M10 14l-4 4M10 10L6 6',
    'Chalice Pod': 'M5 4h14c0 6-3 9-7 9S5 10 5 4zM12 13v5M8 21c0-2 2-3 4-3s4 1 4 3zM9 7h6',
    'Collared Pod': c(12, 8, 5) + 'M5 14c4 3 10 3 14 0M12 16v6M9 8h6',
    Gyre: 'M12 12c0-2 3-2 3 0 0 4-7 4-7-1 0-6 11-7 11 2 0 9-15 11-15 0C4 6 9 3 14 3',
    Mollusc: 'M4 15c0-6 4-10 9-10s8 3 8 7-3 6-6 6-5-2-5-4 2-3 3-3 3 1 2 3M4 15c0 3 3 5 7 5h6',
    Peduncle: 'M12 9v12' + c(12, 6, 3) + 'M12 15c-4 0-6-2-6-5M12 17c4 0 6-2 6-5' + c(6, 8, 2) + c(18, 10, 2),
    Quadripartite: c(8, 8, 4) + c(16, 8, 4) + c(8, 16, 4) + c(16, 16, 4),
    Rhizome: 'M3 15c4-6 6 4 10-1s5-5 8-3M7 13V7M13 14v5M17 11V5' + c(7, 5, 2) + c(17, 3.500, 1.500) + c(13, 20.500, 1.500),
    Stolon: c(6, 7, 3) + c(18, 6, 2.500) + c(16, 17, 3.500) + 'M8.500 9l5 5.500M15.500 6.500L9 7M17.500 8.500l-1 5M6 10c0 5 2 8 5 9',
    Void: 'M12 4c5 0 8 4 8 8-3-2-5-1-5 2 0 4 1 5 2 7-4-1-5-3-5-7 0 4-1 6-5 7 1-2 2-3 2-7 0-3-2-4-5-2 0-4 3-8 8-8z' + c(12, 9, 1),
    // кристаллы и облака
    'Ice Crystals': 'M12 2v20M3.500 7l17 10M3.500 17l17-10M9 4l3 3 3-3M9 20l3-3 3 3',
    'Metallic Crystals': 'M12 2l7 6-3 13H8L5 8zM5 8h14M12 2l-3 6 3 13 3-13z',
    'Silicate Crystals': 'M7 21L3 12l4-7 4 7zM13 21l-2-13 5-5 4 5-3 13zM7 5v16M16 3l-1 18',
    'Mineral Spheres': c(9, 9, 5) + c(17, 15, 4) + c(7, 18, 2.500) + 'M7 7l1-1',
    'Calcite Plates': 'M3 9l8-5 4 3-8 5zM9 15l8-5 4 3-8 5zM3 17l3-2 3 2-3 2z',
    'Lagrange Cloud': 'M7 17a4 4 0 0 1 0-8 5 5 0 0 1 10-1 4.500 4.500 0 0 1 0 9zM9 21h.01M14 20h.01M19 21h.01',
    'Storm Cloud': 'M7 15a4 4 0 0 1 0-8 5 5 0 0 1 10-1 4.500 4.500 0 0 1 0 9M13 12l-3 5h4l-2 5',
    // геология и аномалии
    Fumarole: ground + 'M4 21l5-8h6l5 8M12 10c-3-2 2-4-1-8M16 10c-2-2 1-3 0-5M8 10c-1-1 0-2 0-3',
    'Gas Vent': ground + 'M9 21l1-6h4l1 6M12 12V3M9 11C7 9 7 7 5 6M15 11c2-2 2-4 4-5',
    Geyser: ground + 'M7 21c1-3 3-4 5-4s4 1 5 4M12 17V4M12 8c-2-4-6-4-7-1M12 8c2-4 6-4 7-1M12 13c-2-2-4-2-5 0M12 13c2-2 4-2 5 0',
    'Lava Spout': ground + 'M5 21l4-7h6l4 7M12 11V4M8 11C7 7 5 6 3 8M16 11c1-4 3-5 5-3M12 4h.01',
    anomaly: 'M12 3l9 16H3zM12 9c3 1 3 6 0 6s-2-3 0-3',
    // цивилизации
    Guardian: 'M12 2l8 5v10l-8 5-8-5V7zM12 7l4 3v4l-4 3-4-3v-4zM12 2v5M4 17l4-3M20 17l-4-3',
    Thargoid: 'M12 7c3 0 5 2 5 5s-2 5-5 5-5-2-5-5 2-5 5-5zM12 2v5M12 17v5M3 7l5 3M21 7l-5 3M3 17l5-3M21 17l-5-3' + c(12, 12, 1.500),
    'Coral Tree': ground + 'M12 21V9M12 15l-5-4V5M7 11L4 9M12 12l5-4V3M17 8l3-2',
    'Thargoid Barnacle Matrix': ground + 'M4 21c0-4 1-6 3-7l-1-5 3 4c2-1 4-1 6 0l3-4-1 5c2 1 3 3 3 7' + c(12, 17, 2),
    'Toughened Spear Roots': ground + 'M6 21L9 3l2 18M13 21l5-14 1 14M11 14l2-3'
  };
  // семейства из журналов игры и похожие названия
  const ALIAS = { 'Звезды': 'sun', 'Звёзды': 'sun', 'Planets': 'planet', 'Землеподобные планеты': 'planet', 'Газовые гиганты': 'astro', 'Toughened Spear Roots': 'Toughened Spear Roots' };
  const key = name => P[name] ? name : ALIAS[name] || (/Anomaly/i.test(name) ? 'anomaly' : /Guardian/i.test(name) ? 'Guardian' : /Thargoid/i.test(name) ? 'Thargoid' : 'catalog');
  // значки типов интересных мест
  const PLACE = { 'Sights and Scenery': 'goal', 'Planetary Features': 'planet', 'Mystery and Xenology': 'anomaly', 'Tourist Beacons': 'place',
    'Notable Stellar Phenomena': 'Aster', 'Stellar Features': 'sun', Nebulae: 'Lagrange Cloud', 'Green Gas Giants': 'astro', Organic: 'bio', Community: 'civ',
    'Deep Space Outpost': 'civ', 'Inhabited System': 'civ', Historical: 'civ', Memorials: 'Coral Tree', 'Planetary Circumnavigation': 'geo', Glitches: 'anomaly' };
  const icon = (name, size = 18) => '<svg class="cxi" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="' + P[key(name)] + '"/></svg>';
  // кольцо прогресса с пиктограммой внутри
  const ring = (name, done, total, size = 34) => {
    const part = total ? Math.min(1, done / total) : 0;
    return '<span class="cxr' + (total && done >= total ? ' full' : done ? ' some' : '') + '" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16"/>' +
      (part ? '<circle class="arc" cx="18" cy="18" r="16" stroke-dasharray="' + (part * 100.5).toFixed(1) + ' 101"/>' : '') + '</svg>' + icon(name, Math.round(size * 0.58)) + '</span>';
  };
  window.cxIcons = { icon, ring, place: type => PLACE[type] || 'poi', has: name => !!P[name] };
})();
