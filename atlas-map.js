// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Рисование карты планеты: 2D, объёмный рельеф и шар. Форма знаков — по образцу военных топографических карт.
// Цвета поверхности условные (по типу планеты): настоящего рельефа игра не сообщает.
const AtlasMap = (() => {
  const rad = x => x * Math.PI / 180, deg = x => x * 180 / Math.PI;
  const wrap = lon => ((lon + 540) % 360) - 180;

  // расстояние по поверхности и азимут
  function course(a, b, R) {
    const f1 = rad(a[0]), f2 = rad(b[0]), dl = rad(b[1] - a[1]);
    const h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    const az = (deg(Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl))) + 360) % 360;
    return { d: 2 * R * Math.asin(Math.min(1, Math.sqrt(h))), az };
  }
  // метры на восток и на север от центра листа: расстояния и направления от центра верные
  function projection(c, R) {
    return {
      to(lat, lon) {
        const x = course(c, [lat, lon], R);
        return [x.d * Math.sin(rad(x.az)), x.d * Math.cos(rad(x.az))];
      },
      from(e, n) {
        const d = Math.hypot(e, n) / R, az = Math.atan2(e, n), f1 = rad(c[0]);
        if (!d) return [c[0], c[1]];
        const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(az));
        const l2 = rad(c[1]) + Math.atan2(Math.sin(az) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
        return [deg(f2), wrap(deg(l2))];
      }
    };
  }

  const metres = m => m < 1000 ? Math.round(m) + ' м' : (m / 1000).toLocaleString('ru-RU', { maximumFractionDigits: m < 100000 ? 1 : 0 }) + ' км';
  const nice = x => { const p = 10 ** Math.floor(Math.log10(x)); return (x / p >= 5 ? 5 : x / p >= 2 ? 2 : 1) * p; };

  /* ---------- условные знаки ---------- */
  const NAMES = {
    cp: 'Контрольный пункт', op: 'Наблюдательный пункт', rally: 'Пункт сбора', lz: 'Площадка посадки', base: 'Лагерь',
    obj: 'Цель', res: 'Ресурс', danger: 'Опасность', unknown: 'Неизвестный объект',
    landing: 'Посадка', bio: 'Биология', geo: 'Геология', poi: 'Находка', settlement: 'Поселение', photo: 'Снимок',
    sample: 'Образец', material: 'Материал', plant: 'Отмеченное растение'
  };
  const TERRAIN = { mount: 'Гора', hills: 'Холмы', ridge: 'Хребет', crater: 'Кратер', canyon: 'Каньон', plain: 'Равнина' };
  /* значок: форма говорит о категории, рисунок — о предмете; двойная обводка видна и на тёмном, и на светлом листе */
  const BLUE = ['#c4f0ff', '#4fc3ee'], GREEN = ['#d2ffdc', '#55d98a'], RED = ['#ffc1b8', '#ff6b61'], YELLOW = ['#fff3b0', '#ffc93d'],
    WHITE = ['#ffffff', '#c9d6e4'], ORANGE = ['#ffd9a8', '#ff932b'], VIOLET = ['#e6dcff', '#a78bf5'], ROSE = ['#ffe0f1', '#f59ac9'];
  const SHAPES = {
    own: 'M-8 -10H8Q13 -10 13 -5V5Q13 10 8 10H-8Q-13 10 -13 5V-5Q-13 -10 -8 -10Z',
    science: 'M-2 -12.4Q0 -13.5 2 -12.4L9.8 -7.6Q11.8 -6.4 11.8 -4V4Q11.8 6.4 9.8 7.6L2 12.4Q0 13.5 -2 12.4L-9.8 7.6Q-11.8 6.4 -11.8 4V-4Q-11.8 -6.4 -9.8 -7.6Z',
    danger: 'M-2 -12Q0 -14 2 -12L12 -2Q14 0 12 2L2 12Q0 14 -2 12L-12 2Q-14 0 -12 -2Z',
    unknown: 'M-7 -7C-7 -15 7 -15 7 -7C15 -7 15 7 7 7C7 15 -7 15 -7 7C-15 7 -15 -7 -7 -7Z',
    circle: 'M11.8 0A11.8 11.8 0 1 1 -11.8 0A11.8 11.8 0 1 1 11.8 0Z',
    shield: 'M-7 -12H7Q10.5 -12 10.5 -8.5V3Q10 8 0 13Q-10 8 -10.5 3V-8.5Q-10.5 -12 -7 -12Z',
    tower: 'M-2.2 -12.2Q0 -14 2.2 -12.2L13 7Q14 10 11 10H-11Q-14 10 -13 7Z'
  };
  // [форма, цвета, контуры рисунка, залитые части]
  const SIGNS = {
    landing: ['own', BLUE, 'M-8 6.5H8', 'M0 -7.5L6.5 3L0 0.8L-6.5 3Z'],
    base: ['own', BLUE, 'M-8 6H8M0 -6L-7 6M0 -6L7 6', 'M0 0L3.2 6H-3.2Z'],
    settlement: ['own', BLUE, 'M-9 6H9', 'M-7 5V2A5 5 0 0 1 3 2V5ZM4.5 5V-4H8V5Z'],
    bio: ['science', GREEN, 'M-6 8L-1 2', 'M-3 4C-8 -3 -1 -9 8 -8C9 1 3 7 -3 4Z'],
    plant: ['science', ROSE, '', 'M0 -8C3 -6 3 -3 0 -1C-3 -3 -3 -6 0 -8ZM8 0C6 3 3 3 1 0C3 -3 6 -3 8 0ZM0 8C-3 6 -3 3 0 1C3 3 3 6 0 8ZM-8 0C-6 -3 -3 -3 -1 0C-3 3 -6 3 -8 0Z'],
    geo: ['science', ORANGE, 'M-1 -4Q-4 -6 -2 -9M2 -4Q5 -6 3 -9', 'M-8.5 7L-3 -2H3L8.5 7Z'],
    res: ['science', GREEN, 'M-7 -3H7M-3 -7L-2 -3L0 8L2 -3L3 -7', 'M-4 -7H4L7 -3L0 8L-7 -3Z', true],
    danger: ['danger', RED, 'M0 -6V1.5M0 6V6.2', ''],
    unknown: ['unknown', YELLOW, 'M-3.5 -3.5C-3.5 -8 4.5 -8 4 -2.5C4 0.5 0 0 0 3.5M0 7V7.2', ''],
    poi: ['unknown', YELLOW, '', 'M0 -9Q1.6 -1.6 9 0Q1.6 1.6 0 9Q-1.6 1.6 -9 0Q-1.6 -1.6 0 -9Z'],
    cp: ['shield', BLUE, 'M-4 -7V7', 'M-4 -7H5L2.5 -3.5L5 0H-4Z'],
    op: ['tower', BLUE, 'M-6 3Q0 -4 6 3Q0 10 -6 3Z', 'M2 3A2 2 0 1 1 -2 3A2 2 0 1 1 2 3Z'],
    rally: ['circle', BLUE, 'M-7 -7L-2 -2M-2 -6V-2H-6M7 -7L2 -2M2 -6V-2H6M-7 7L-2 2M-6 2H-2V6M7 7L2 2M6 2H2V6', ''],
    lz: ['circle', WHITE, 'M-4 -5.5V5.5M4 -5.5V5.5M-4 0H4', ''],
    obj: ['circle', ORANGE, 'M6 0A6 6 0 1 1 -6 0A6 6 0 1 1 6 0ZM0 -10V-6M0 6V10M-10 0H-6M6 0H10', 'M2 0A2 2 0 1 1 -2 0A2 2 0 1 1 2 0Z'],
    photo: ['own', WHITE, 'M4 1A4 4 0 1 1 -4 1A4 4 0 1 1 4 1ZM-9 -5H-5L-3 -7H3L5 -5H9V7H-9Z', 'M1.6 1A1.6 1.6 0 1 1 -1.6 1A1.6 1.6 0 1 1 1.6 1Z']
  };

  function symbol(g, kind, x, y, s, other) {
    g.save();
    g.translate(x, y);
    g.scale(s / 24, s / 24);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const small = kind === 'sample' || kind === 'material';
    const sign = SIGNS[kind] || (kind === 'sample' ? ['circle', GREEN] : kind === 'material' ? ['science', VIOLET] : SIGNS.unknown);
    const shape = new Path2D(SHAPES[sign[0]]);
    if (small) g.scale(0.62, 0.62);
    const fill = g.createLinearGradient(-8, -12, 8, 12);
    fill.addColorStop(0, sign[1][0]); fill.addColorStop(1, sign[1][1]);
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 7; g.shadowOffsetY = 3;
    g.lineWidth = 4.6; g.strokeStyle = '#07101a'; g.stroke(shape);
    g.shadowColor = 'transparent';
    g.lineWidth = 2.4; g.strokeStyle = '#ffffff';
    if (other) g.setLineDash([3.2, 3]);
    g.stroke(shape);
    g.setLineDash([]);
    g.fillStyle = fill; g.fill(shape);
    g.strokeStyle = g.fillStyle = '#08131f';
    if (small) { g.beginPath(); g.arc(0, 0, 4.2, 0, 7); g.fill(); }
    else {
      const [, , lines, solid, outlineOnly] = sign;
      if (solid) { const p = new Path2D(solid); if (outlineOnly) { g.lineWidth = 1.9; g.stroke(p); } else g.fill(p); }
      if (lines) { g.lineWidth = outlineOnly ? 1.2 : 2.1; g.stroke(new Path2D(lines)); }
    }
    g.restore();
  }

  // оранжевая точка — у метки есть заметка командира
  function noted(g, x, y) {
    g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = '#ff9a2e'; g.fill(); g.strokeStyle = '#05080c'; g.lineWidth = 1.5; g.stroke();
  }

  /* ---------- высоты нарисованной местности ---------- */
  function toSegment(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function heights(terrain, pr) {
    const list = terrain.map(t => ({ ...t, xy: t.points.map(p => pr.to(p[0], p[1])) }));
    return (x, y) => {
      let h = 0;
      for (const t of list) {
        const [cx, cy] = t.xy[0], d = Math.hypot(x - cx, y - cy), r = t.size;
        if (t.type === 'mount') h += t.height * Math.exp(-2.8 * (d / r) ** 2);
        else if (t.type === 'hills') {
          if (d < r * 1.3) for (let i = 0; i < 7; i++) {           // семь бугров, расставленных по кругу
            const a = i * 2.4, k = i ? 0.62 : 0, q = Math.hypot(x - cx - Math.cos(a) * r * k, y - cy - Math.sin(a) * r * k);
            h += t.height * (0.55 + 0.45 * ((i * 37) % 7) / 7) * Math.exp(-((q / (r * 0.24)) ** 2));
          }
        } else if (t.type === 'crater') {
          h += (d < r ? -t.height * (1 - (d / r) ** 2) : 0) + t.height * 0.4 * Math.exp(-(((d - r) / (r * 0.18)) ** 2));
        } else if (t.type === 'ridge' || t.type === 'canyon') {
          let q = Infinity;
          for (let i = 1; i < t.xy.length; i++) q = Math.min(q, toSegment([x, y], t.xy[i - 1], t.xy[i]));
          h += t.type === 'ridge' ? t.height * Math.exp(-((q / (r / 2)) ** 2)) : -t.height * Math.exp(-((q / (r / 2)) ** 4));
        }
      }
      return h;
    };
  }

  // горизонтали: по клеткам экрана
  function contours(g, W, H, mpp, h, look) {
    const step = 6, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1, v = new Float32Array(cols * rows);
    let min = 0, max = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const z = v[j * cols + i] = h((i * step - W / 2) * mpp, (H / 2 - j * step) * mpp);
      if (z < min) min = z; if (z > max) max = z;
    }
    if (max - min < 1) return 0;
    const gap = nice((max - min) / 9);
    for (let level = Math.ceil(min / gap) * gap; level <= max; level += gap) {
      if (Math.abs(level) < gap / 2) continue;
      const main = Math.round(level / gap) % 5 === 0;
      g.beginPath();
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = v[j * cols + i] - level, b = v[j * cols + i + 1] - level, c = v[(j + 1) * cols + i + 1] - level, d = v[(j + 1) * cols + i] - level;
        const cut = [];
        const edge = (p, q, x1, y1, x2, y2) => { if (p > 0 !== q > 0) { const t = p / (p - q); cut.push([(x1 + (x2 - x1) * t) * step, (y1 + (y2 - y1) * t) * step]); } };
        edge(a, b, i, j, i + 1, j); edge(b, c, i + 1, j, i + 1, j + 1); edge(c, d, i + 1, j + 1, i, j + 1); edge(d, a, i, j + 1, i, j);
        for (let k = 0; k + 1 < cut.length; k += 2) { g.moveTo(...cut[k]); g.lineTo(...cut[k + 1]); }
      }
      g.strokeStyle = level < 0 ? look.down : look.up;
      g.lineWidth = main ? 1.8 : 0.9;
      g.stroke();
    }
    return gap;
  }

  /* ---------- вид листа ---------- */
  let ink = { text: '#f1f6fb', halo: 'rgba(5,8,12,.85)' };
  const label = (g, text, x, y, color, size = 12, align = 'center') => {
    g.font = '600 ' + size + 'px "Segoe UI", sans-serif'; g.textAlign = align; g.textBaseline = 'middle';
    g.lineWidth = 3.4; g.strokeStyle = ink.halo; g.lineJoin = 'round';
    g.strokeText(text, x, y); g.fillStyle = color || ink.text; g.fillText(text, x, y);
  };
  // оттенок, насыщенность и светлота грунта по типу планеты: приглушённые, чтобы яркие знаки не терялись
  const GROUND = [[/rocky ice/i, 220, 13, 30], [/ic[ey]/i, 204, 30, 32], [/metal.rich/i, 44, 30, 25], [/metal/i, 13, 32, 26], [/rocky/i, 28, 22, 28], [/./, 214, 18, 22]];
  function theme(cls, look) {
    const [, h, s, l] = GROUND.find(x => x[0].test(cls || '')) || GROUND[GROUND.length - 1];
    const night = {
      text: '#f1f6fb', halo: 'rgba(5,8,12,.85)', grid: 'rgba(205,225,245,.13)', seen: 'rgba(220,235,255,.13)', panel: 'rgba(5,8,12,.75)',
      up: 'rgba(235,190,135,.9)', down: 'rgba(140,195,240,.9)', note: '#ffe0b8', ship: '#8fd4ff', foot: '#ffffff', srv: '#ffc06e', you: '#ffa53d', dim: '#c3d0dd'
    };
    if (look === 'paper') return {
      paper: true, h: 42, s: 40, l: 82, land: '#e9e0c6', text: '#17222e', halo: 'rgba(255,251,240,.92)', grid: 'rgba(92,116,128,.28)', seen: 'rgba(126,164,104,.24)', panel: 'rgba(255,251,240,.88)',
      up: 'rgba(146,86,38,.9)', down: 'rgba(38,102,164,.9)', note: '#7a4517', ship: '#14659a', foot: '#2a2a2a', srv: '#a85400', you: '#b85500', dim: '#3f4d5a', blot: ['255,253,244', '150,122,72']
    };
    if (look === 'dark') return { ...night, h: 214, s: 26, l: 9, land: 'hsl(' + h + ' ' + Math.round(s * 0.7) + '% 9%)', blot: null };
    return { ...night, h, s, l, land: 'hsl(' + h + ' ' + s + '% ' + l + '%)', blot: ['255,240,220', '0,6,14'] };
  }

  // пятна грунта привязаны к координатам: при перемещении карты они движутся вместе с поверхностью
  const hash = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), ease = t => t * t * (3 - 2 * t), u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
    const mix = (a, b, t) => a + (b - a) * t, row = (j, k) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), u);
    return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
  }
  let patch = null;
  function ground(g, W, H, mpp, pr, R, look) {
    g.fillStyle = look.land; g.fillRect(0, 0, W, H);
    if (!look.blot) return;
    const step = 5, cols = Math.ceil(W / step), rows = Math.ceil(H / step), wave = 2 ** Math.round(Math.log2(mpp * 190));
    patch = patch || document.createElement('canvas'); patch.width = cols; patch.height = rows;
    const c = patch.getContext('2d'), img = c.createImageData(cols, rows);
    const light = look.blot[0].split(',').map(Number), shade = look.blot[1].split(',').map(Number);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const [lat, lon] = pr.from((i * step - W / 2) * mpp, (H / 2 - j * step) * mpp);
      const f = rad(lat), l = rad(lon), k = R / wave, x = Math.cos(f) * Math.cos(l) * k, y = Math.cos(f) * Math.sin(l) * k, z = Math.sin(f) * k;
      const v = noise(x, y, z) * 0.6 + noise(x * 2.7, y * 2.7, z * 2.7) * 0.28 + noise(x * 7.1, y * 7.1, z * 7.1) * 0.12 - 0.5;
      const at = (j * cols + i) * 4, tone = v > 0 ? light : shade;
      img.data[at] = tone[0]; img.data[at + 1] = tone[1]; img.data[at + 2] = tone[2]; img.data[at + 3] = Math.min(70, Math.abs(v) * (v > 0 ? 130 : 230));
    }
    c.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(patch, 0, 0, cols * step, rows * step);
  }

  const REACH = { ship: 700, srv: 150, foot: 40 }, JUMP = { ship: 8000, srv: 1000, foot: 1000 };
  // отрезки следа без разрывов
  function legs(track, R) {
    const out = [];
    for (let i = 1; i < track.length; i++) {
      const a = track[i - 1], b = track[i];
      if (a[2] === b[2] && course(a, b, R).d < JUMP[b[2]]) out.push([a, b, b[2]]);
    }
    return out;
  }

  function arrow(g, x, y, angle, size, color) {
    g.save(); g.translate(x, y); g.rotate(angle);
    g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.7, size * 0.7); g.lineTo(0, size * 0.3); g.lineTo(-size * 0.7, size * 0.7); g.closePath();
    g.fillStyle = color; g.strokeStyle = '#05080c'; g.lineWidth = 1.5; g.fill(); g.stroke();
    g.restore();
  }

  function route(g, pts, name, real, R, color, legsToo) {
    g.strokeStyle = 'rgba(5,8,12,.8)'; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
    g.strokeStyle = color; g.lineWidth = 2.4; g.stroke();
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay);
      if (len > 30) arrow(g, ax + (bx - ax) * 0.6, ay + (by - ay) * 0.6, Math.atan2(bx - ax, ay - by), 7, color);
      if (legsToo && len > 90) { const c = course(real[i - 1], real[i], R); label(g, Math.round(c.az) % 360 + '° · ' + metres(c.d), (ax + bx) / 2, (ay + by) / 2 - 12, undefined, 11); }
    }
    pts.forEach((p, i) => {
      if (i && i < pts.length - 1 && Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) < 14) return;
      g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.fillStyle = '#0b0f14'; g.fill(); g.strokeStyle = color; g.lineWidth = 2; g.stroke();
      g.font = '600 10px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(String(i + 1), p[0], p[1] + 0.5);
    });
    if (name) label(g, name, pts[0][0], pts[0][1] + 18, undefined, 12);
  }

  /* ---------- плоская карта ---------- */
  function flat(g, W, H, d, view, o) {
    const pr = projection([view.lat, view.lon], d.radius), mpp = view.mpp;
    const xy = p => { const [e, n] = pr.to(p[0], p[1]); return [W / 2 + e / mpp, H / 2 - n / mpp]; };
    const look = theme(d.cls, o.look); ink = look;
    ground(g, W, H, mpp, pr, d.radius, look);

    const paths = o.tracks || o.seen ? legs(d.track, d.radius) : [];
    if (o.seen) {                                   // осмотренная местность светлее, белые пятна остаются тёмными
      g.lineCap = 'round';
      for (const [a, b, mode] of paths) {
        g.strokeStyle = look.seen; g.lineWidth = Math.max(4, REACH[mode] * 2 / mpp);
        g.beginPath(); g.moveTo(...xy(a)); g.lineTo(...xy(b)); g.stroke();
      }
    }

    // километровая сетка
    const cell = nice(mpp * 90);
    g.lineWidth = 1; g.strokeStyle = look.grid;
    for (let e = -Math.ceil(W / 2 * mpp / cell) * cell; e <= W / 2 * mpp; e += cell) {
      const x = W / 2 + e / mpp; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
    }
    for (let n = -Math.ceil(H / 2 * mpp / cell) * cell; n <= H / 2 * mpp; n += cell) {
      const y = H / 2 - n / mpp; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }

    let gap = 0;
    if (o.terrain && d.terrain.length) {
      gap = contours(g, W, H, mpp, heights(d.terrain, pr), look);
      for (const t of d.terrain) {
        const pts = t.points.map(xy), [x, y] = pts[0], r = t.size / mpp;
        if (t.type === 'plain') { g.setLineDash([6, 5]); g.strokeStyle = look.up; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]); }
        if (t.type === 'crater' || t.type === 'canyon') {     // бергштрихи смотрят вниз по склону
          g.strokeStyle = look.up; g.lineWidth = 1.2; g.beginPath();
          if (t.type === 'crater') for (let a = 0; a < 6.28; a += 0.26) { g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); }
          else for (let i = 1; i < pts.length; i++) { g.moveTo(...pts[i - 1]); g.lineTo(...pts[i]); }
          g.stroke();
        }
        const at = pts.length > 1 ? pts[Math.floor(pts.length / 2)] : pts[0];
        label(g, (t.name || TERRAIN[t.type]) + (t.type === 'plain' ? '' : ' ' + (t.type === 'crater' || t.type === 'canyon' ? '−' : '') + metres(t.height)), at[0], at[1], look.note, 11);
      }
    }

    if (o.tracks) for (const [a, b, mode] of paths) {
      g.setLineDash(mode === 'ship' ? [8, 6] : mode === 'foot' ? [2, 4] : []);
      g.strokeStyle = look[mode]; g.lineWidth = 2;
      g.beginPath(); g.moveTo(...xy(a)); g.lineTo(...xy(b)); g.stroke();
    }
    g.setLineDash([]);

    for (const r of d.routes) route(g, r.points.map(xy), r.name, r.points, d.radius, r.id === o.selected ? '#ffffff' : '#ff9a2e', true);

    const hits = [];
    for (const p of d.shown) {
      const [x, y] = xy([p.lat, p.lon]);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const size = p.kind === 'sample' || p.kind === 'material' ? 17 : 24;
      if (p.id === o.selected) {                   // выбранный знак в кольце с ореолом
        g.beginPath(); g.arc(x, y, 21, 0, 7); g.strokeStyle = 'rgba(255,154,46,.35)'; g.lineWidth = 8; g.stroke();
        g.strokeStyle = look.you; g.lineWidth = 2; g.stroke();
      }
      symbol(g, p.kind, x, y, size, p.canonn);
      if (d.notes && d.notes[p.id]) noted(g, x + size / 2, y - size / 2);
      const img = p.photo && o.thumb && o.thumb(p.photo);
      if (img) {                                    // миниатюра снимка над знаком
        g.fillStyle = '#ffffff'; g.fillRect(x - 34, y - 58, 68, 44);
        g.strokeStyle = '#05080c'; g.lineWidth = 1.5; g.strokeRect(x - 34, y - 58, 68, 44);
        g.drawImage(img, x - 32, y - 56, 64, 40);
        hits.push({ x, y: y - 36, w: 68, h: 44, p });
      }
      if (p.mine && p.name) label(g, p.name, x, y + 23);
      hits.push({ x, y, p });
    }

    if (o.draft.length) {
      const pts = o.draft.map(xy);
      if (pts.length > 1) route(g, pts, '', o.draft, d.radius, o.measure ? '#5fd38d' : '#ffffff', true);
      else { g.beginPath(); g.arc(pts[0][0], pts[0][1], 6, 0, 7); g.fillStyle = '#fff'; g.fill(); }
    }
    if (d.you) {                                    // вы и луч взгляда
      const [x, y] = xy([d.you.lat, d.you.lon]), a = rad(d.you.heading || 0) - Math.PI / 2, cone = g.createRadialGradient(x, y, 4, x, y, 64);
      cone.addColorStop(0, 'rgba(255,154,46,.5)'); cone.addColorStop(1, 'rgba(255,154,46,0)');
      g.fillStyle = cone; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 64, a - 0.5, a + 0.5); g.closePath(); g.fill();
      arrow(g, x, y, rad(d.you.heading || 0), 12, '#ff9a2e'); label(g, 'вы', x, y + 22, look.you);
    }

    // масштаб и стрелка на север
    const bar = nice(mpp * 110), px = bar / mpp;
    g.fillStyle = look.panel; g.fillRect(8, H - 42, Math.max(px + 20, 160), 34);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? look.text : look.grid; g.fillRect(18 + px / 4 * i, H - 18, px / 4, 4); }
    label(g, metres(bar) + (gap ? ' · горизонтали через ' + metres(gap) : ''), 18, H - 30, undefined, 11, 'left');
    arrow(g, W - 22, 28, 0, 13, '#ffffff'); label(g, 'С', W - 22, 50);
    return { hits, from: (x, y) => pr.from((x - W / 2) * mpp, (H / 2 - y) * mpp) };
  }

  /* ---------- объёмный рельеф ---------- */
  function relief(g, W, H, d, view, o) {
    const pr = projection([view.lat, view.lon], d.radius), h = heights(d.terrain, pr);
    const N = 72, span = view.mpp * W, cell = span / N, z = [];
    let min = 0, max = 0;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const v = h(i * cell - span / 2, j * cell - span / 2);
      z.push(v); if (v < min) min = v; if (v > max) max = v;
    }
    const k = Math.min(W * 0.7, H * 0.66 / Math.sin(Math.max(0.5, o.pitch))) / span, lift = max - min > 1 ? Math.min(k * 6, H * 0.22 / (max - min) * o.lift) : 0;
    const sy = Math.sin(o.yaw), cy = Math.cos(o.yaw), sp = Math.sin(o.pitch), cp = Math.cos(o.pitch);
    const screen = (x, y, v) => {
      const u = x * cy - y * sy, w = x * sy + y * cy;
      return [W / 2 + u * k, H / 2 - w * k * sp - v * lift * cp, w * cp - v * lift * sp / k];
    };
    const look = theme(d.cls, o.look); ink = look;
    g.fillStyle = look.paper ? look.land : '#070b10'; g.fillRect(0, 0, W, H);
    const quads = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const at = (a, b) => { const v = z[b * (N + 1) + a]; return { p: screen(a * cell - span / 2, b * cell - span / 2, v), v }; };
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const slope = ((q[0].v - q[1].v) + (q[3].v - q[2].v)) * 0.5 - ((q[3].v - q[0].v) + (q[2].v - q[1].v)) * 0.35;
      quads.push({ q, depth: q[0].p[2] + q[2].p[2], light: Math.max(-1, Math.min(1, slope / cell * 1.4)), v: (q[0].v + q[2].v) / 2, line: i % 6 === 0 || j % 6 === 0 });
    }
    quads.sort((a, b) => b.depth - a.depth);
    for (const x of quads) {
      const t = max - min > 1 ? (x.v - min) / (max - min) : 0.35;
      const l = Math.max(6, Math.min(92, (look.paper ? 62 : Math.max(14, look.l - 8)) + t * 26 + x.light * 16));
      g.fillStyle = 'hsl(' + (x.v < -1 ? 208 : look.h) + ' ' + (look.s + t * 8) + '% ' + l + '%)';
      g.beginPath(); x.q.forEach((c, i) => i ? g.lineTo(c.p[0], c.p[1]) : g.moveTo(c.p[0], c.p[1])); g.closePath();
      g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 0.8; g.stroke();
      if (x.line) { g.strokeStyle = look.grid; g.stroke(); }
    }
    const put = p => { const [e, n] = pr.to(p[0], p[1]); return Math.abs(e) <= span / 2 && Math.abs(n) <= span / 2 ? screen(e, n, h(e, n)) : null; };
    if (o.tracks) for (const [a, b, mode] of legs(d.track, d.radius)) {
      const p = put(a), q = put(b);
      if (!p || !q) continue;
      g.strokeStyle = look[mode]; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
    }
    for (const r of d.routes) {                       // маршрут ложится по склонам
      const dense = [];
      for (let i = 1; i < r.points.length; i++) {
        const a = pr.to(...r.points[i - 1]), b = pr.to(...r.points[i]);
        for (let s = 0; s <= 24; s++) {
          const e = a[0] + (b[0] - a[0]) * s / 24, n = a[1] + (b[1] - a[1]) * s / 24;
          if (Math.abs(e) <= span / 2 && Math.abs(n) <= span / 2) dense.push(screen(e, n, h(e, n)));
        }
      }
      if (dense.length > 1) { g.strokeStyle = '#ff9a2e'; g.lineWidth = 2.4; g.beginPath(); dense.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    }
    const hits = [];
    const pins = d.shown.map(p => ({ p, at: put([p.lat, p.lon]) })).filter(x => x.at).sort((a, b) => b.at[2] - a.at[2]);
    for (const { p, at } of pins) {
      g.strokeStyle = look.text; g.lineWidth = 1; g.beginPath(); g.moveTo(at[0], at[1]); g.lineTo(at[0], at[1] - 20); g.stroke();
      symbol(g, p.kind, at[0], at[1] - 29, p.kind === 'sample' || p.kind === 'material' ? 15 : 21, p.canonn);
      if (d.notes && d.notes[p.id]) noted(g, at[0] + 10, at[1] - 38);
      if (p.mine && p.name) label(g, p.name, at[0], at[1] - 46);
      hits.push({ x: at[0], y: at[1] - 29, p });
    }
    for (const t of d.terrain) {
      const at = put(t.points[Math.floor(t.points.length / 2)]);
      if (at) label(g, t.name || TERRAIN[t.type], at[0], at[1] - 6, look.note, 11);
    }
    if (d.you) { const p = put([d.you.lat, d.you.lon]); if (p) { arrow(g, p[0], p[1], rad(d.you.heading || 0) + o.yaw, 11, '#ff9a2e'); label(g, 'вы', p[0], p[1] + 18, look.you); } }
    const north = -o.yaw;
    arrow(g, W - 22, 28, -north, 13, '#ffffff'); label(g, 'С', W - 22, 50);
    label(g, 'сторона листа ' + metres(span) + (lift ? ' · высоты по вашим рисункам' : ' · местность не нарисована'), 12, H - 16, look.dim, 11, 'left');
    return { hits };
  }

  /* ---------- шар ---------- */
  function globe(g, W, H, d, view, o) {
    const R = Math.min(W, H) / 2 - 18, f0 = rad(view.lat), l0 = rad(view.lon);
    const screen = (lat, lon) => {
      const f = rad(lat), l = rad(lon) - l0;
      const z = Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(l);
      return [W / 2 + R * Math.cos(f) * Math.sin(l), H / 2 - R * (Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(l)), z];
    };
    const look = theme(d.cls, o.look); ink = { text: '#f1f6fb', halo: 'rgba(5,8,12,.85)' };
    g.fillStyle = '#070b10'; g.fillRect(0, 0, W, H);
    if (d.atmosphere && !/^(no |none)/i.test(d.atmosphere)) {   // дымка у планет с атмосферой
      const air = g.createRadialGradient(W / 2, H / 2, R * 0.97, W / 2, H / 2, R + 16);
      air.addColorStop(0, 'rgba(150,205,255,.45)'); air.addColorStop(1, 'rgba(150,205,255,0)');
      g.fillStyle = air; g.beginPath(); g.arc(W / 2, H / 2, R + 16, 0, 7); g.fill();
    }
    const shade = g.createRadialGradient(W / 2 - R * 0.35, H / 2 - R * 0.4, R * 0.1, W / 2, H / 2, R);
    const lit = look.paper ? 90 : look.l + 14, far = look.paper ? 68 : Math.max(5, look.l - 14);
    shade.addColorStop(0, 'hsl(' + look.h + ' ' + look.s + '% ' + lit + '%)'); shade.addColorStop(1, 'hsl(' + look.h + ' ' + look.s + '% ' + far + '%)');
    g.fillStyle = shade; g.beginPath(); g.arc(W / 2, H / 2, R, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,154,46,.45)'; g.lineWidth = 1.2; g.stroke();
    const line = (points, color, width) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath();
      let down = false;
      for (const p of points) {
        const [x, y, z] = screen(p[0], p[1]);
        if (z < 0) { down = false; continue; }
        down ? g.lineTo(x, y) : g.moveTo(x, y); down = true;
      }
      g.stroke();
    };
    for (let lat = -60; lat <= 60; lat += 30) line(Array.from({ length: 121 }, (_, i) => [lat, i * 3 - 180]), look.paper ? 'rgba(70,95,115,' + (lat ? '.3)' : '.6)') : 'rgba(200,220,240,' + (lat ? '.16)' : '.4)'), 1);
    for (let lon = -180; lon < 180; lon += 30) line(Array.from({ length: 61 }, (_, i) => [i * 3 - 90, lon]), look.paper ? 'rgba(70,95,115,' + (lon ? '.3)' : '.6)') : 'rgba(200,220,240,' + (lon ? '.16)' : '.4)'), 1);
    if (o.tracks) for (const [a, b] of legs(d.track, d.radius)) line([a, b], '#ffb45c', 1.5);
    for (const r of d.routes) line(r.points, '#ff9a2e', 2);
    const hits = [];
    for (const p of d.shown) {
      const [x, y, z] = screen(p.lat, p.lon);
      if (z < 0) continue;
      symbol(g, p.kind, x, y, p.kind === 'sample' || p.kind === 'material' ? 11 : 17, p.canonn);
      hits.push({ x, y, p });
    }
    if (d.you) { const [x, y, z] = screen(d.you.lat, d.you.lon); if (z >= 0) arrow(g, x, y, rad(d.you.heading || 0), 10, '#ff9a2e'); }
    label(g, 'радиус ' + metres(d.radius) + ' · сетка через 30°', 12, H - 16, '#8296aa', 11, 'left');
    return { hits };
  }

  return { flat, relief, globe, symbol, course, projection, metres, NAMES, TERRAIN };
})();
if (typeof module !== 'undefined') module.exports = AtlasMap;
