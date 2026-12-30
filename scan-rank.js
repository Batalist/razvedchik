// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Выгода находки: чем она ценнее и чем меньше лишних прыжков до неё, тем выше место в списке.
// Один и тот же расчёт работает и на вкладке «Сканер», и у штурмана.
(root => {
  const WEIGHT = { hunt: 9, thargoid: 9, guardian: 9, elw: 8, exotic: 8, rule: 8, poi: 7, ammonia: 6, bio: 5, terra: 4, water: 3, trader: 2, broker: 2 };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // остаток маршрута: от корабля до цели; пусто, если лететь уже некуда
  function ahead(route, here, system) {
    if (!here || !route || route.length < 2) return [];
    let i = route.findIndex(x => x.name === system);
    // корабль сошёл с маршрута: возвращаться будет к ближайшей остановке
    if (i < 0) i = route.reduce((best, x, n) => dist(x.pos, here) < dist(route[best].pos, here) ? n : best, 0) - 1;
    const rest = route.slice(i + 1).map(x => x.pos);
    return rest.length ? [here, ...rest] : [];
  }

  // сколько прыжков добавит визит в p: сойти с маршрута на остановке i и вернуться на остановку j, не раньше i
  function detour(p, stops, here, range) {
    if (!range || !here) return null;
    if (stops.length < 2) return Math.ceil(dist(here, p) / range);
    // настоящий маршрут идёт прыжками короче предельных; дальше одного прыжка считаем его средним шагом
    const step = Math.min(range, dist(stops[0], stops[stops.length - 1]) / (stops.length - 1)) || range;
    let left = Infinity, best = Infinity;
    stops.forEach((s, i) => {
      const d = dist(s, p), n = d < 0.01 ? 0 : d <= range ? 1 : Math.max(2, Math.ceil(d / step - 0.05));
      left = Math.min(left, n + i);
      best = Math.min(best, left + n - i);
    });
    return Math.max(0, best);
  }

  // расстояние до линии маршрута
  function aside(p, stops) {
    let best = Infinity;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], ab = stops[i].map((v, k) => v - a[k]), len = ab.reduce((s, v) => s + v * v, 0);
      const t = len ? Math.max(0, Math.min(1, ab.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / len)) : 0;
      best = Math.min(best, dist(p, a.map((v, k) => v + ab[k] * t)));
    }
    return best;
  }

  // стоимость системы: каждое тело считаем один раз, даже если оно попало в две категории
  const value = p => {
    const bodies = new Map();
    for (const c of p.cats) if (c.value) bodies.set(c.body, Math.max(bodies.get(c.body) || 0, c.value));
    return [...bodies.values()].reduce((a, x) => a + x, 0);
  };
  const score = (p, extra) => Math.max(0, ...p.cats.map(c => c.w || WEIGHT[c.k] || 0)) + Math.min(3, value(p) / 1.5e6) - 1.2 * (extra ?? p.d / 30) - p.d / 1000 - (p.been ? 6 : 0);

  const api = { WEIGHT, dist, ahead, detour, aside, value, score };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.scanRank = api;
})(typeof window === 'object' ? window : globalThis);
