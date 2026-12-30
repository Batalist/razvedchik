// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Поиск на планете: точки спирали или полос вокруг места старта. Компас ведёт по ним, осмотренное пропускается.
const rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;
const CEILING = 3000;             // с корабля выше этой высоты мелочи на поверхности не видно

// точка на расстоянии d по курсу b
function shift([lat, lon], b, d, radius) {
  const f = rad(lat), a = d / radius, t = rad(b);
  const g = Math.asin(Math.max(-1, Math.min(1, Math.sin(f) * Math.cos(a) + Math.cos(f) * Math.sin(a) * Math.cos(t))));
  const l = rad(lon) + Math.atan2(Math.sin(t) * Math.sin(a) * Math.cos(f), Math.cos(a) - Math.sin(f) * Math.sin(g));
  return [deg(g), ((deg(l) + 540) % 360) - 180];
}

// шаги поиска в метрах: корабль, ТРП, пешком. Чаще, чем игра обновляет координаты, вести нельзя
const steps = (mode, grain) => [1, 1.5, 2.5].map(k => {
  const m = k * Math.max({ ship: 1500, srv: 250, foot: 80 }[mode], grain * 2.5);
  return m < 1000 ? Math.round(m / 10) * 10 : Math.round(m / 100) * 100;
});

function build(s) {
  const out = [], w = s.width, max = w * s.turns;
  if (s.shape === 'strips') {
    const n = Math.round(1.8 * s.turns);                 // первая полоса идёт туда, куда смотрел командир
    for (let k = 0; k <= n; k++) for (let j = 0; j <= n; j++) {
      const along = (k % 2 ? n - j : j) * w, side = k * w;
      if (k || j) out.push(shift(s.center, s.heading + deg(Math.atan2(side, along)), Math.hypot(along, side), s.radius));
    }
    return out;
  }
  for (let a = Math.PI * 1.2, r; (r = w * a / (2 * Math.PI)) <= max; a += w / Math.hypot(r, w / (2 * Math.PI))) {
    out.push(shift(s.center, s.heading + deg(a - Math.PI * 1.2), r, s.radius));
  }
  return out;
}
let memo = { key: '', points: [] };
function points(s) {
  const key = [s.shape, s.width, s.turns, s.heading, s.radius, ...s.center].join();
  if (memo.key !== key) memo = { key, points: build(s) };
  return memo.points;
}

const reach = (s, grain) => Math.max(s.width * 0.35, grain);
// следующая неосмотренная точка: сначала дальше по пути, затем пропущенные раньше
function next(s) {
  const n = points(s).length, done = new Set(s.done);
  for (let k = 1; k <= n; k++) if (!done.has((s.i + k + n) % n)) return (s.i + k + n) % n;
  return -1;
}
// отмечает точки рядом; возвращает, изменилось ли что-то
function look(s, pos, grain, route) {
  const done = new Set(s.done), r = reach(s, grain), before = done.size;
  points(s).forEach((p, i) => { if (!done.has(i) && route(pos.lat, pos.lon, p[0], p[1], s.radius).distance <= r) done.add(i); });
  s.done = [...done];
  return done.size > before;
}
// места, где командир уже был раньше; пролёт на корабле не считается осмотром для поиска на ТРП и пешком
function recall(s, track, grain) {
  const done = new Set(s.done), r = reach(s, grain), k = rad(1) * s.radius;
  const list = (track || []).filter(t => s.mode === 'ship' || t[2] !== 'ship');
  points(s).forEach((p, i) => {
    const c = Math.cos(rad(p[0]));
    if (list.some(t => Math.abs(t[0] - p[0]) * k <= r && Math.hypot((t[0] - p[0]) * k, (((t[1] - p[1] + 540) % 360) - 180) * k * c) <= r)) done.add(i);
  });
  s.done = [...done];
}

// схема для окна программы: метры от места старта, восток и север
function chart(s, pos, marks, route) {
  const xy = (lat, lon) => { const r = route(s.center[0], s.center[1], lat, lon, s.radius); return [Math.round(r.distance * Math.sin(rad(r.bearing))), Math.round(r.distance * Math.cos(rad(r.bearing)))]; };
  return { points: points(s).map(p => xy(p[0], p[1])), done: s.done, i: s.i, you: pos ? [...xy(pos.lat, pos.lon), pos.heading] : null,
    marks: marks.map(m => [...xy(m.lat, m.lon), m.kind]) };
}

module.exports = { CEILING, steps, points, next, look, recall, chart, shift };
