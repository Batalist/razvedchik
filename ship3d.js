// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Объёмная схема корабля: гнёзда, отсеки, энергия. Это собственный рисунок, а не модель из игры.
// Оси: x — к левому борту, y — вверх, z — к носу; единицы — метры. Данные — ship-data.js, корпуса — ship-models.js.
window.Ship3D = (() => {
  const VIEWS = { 'Общий вид': [-0.65, 0.55], 'Сверху': [Math.PI, 1.5708], 'Снизу': [0, -1.5708], 'Сбоку': [-1.5708, 0], 'Спереди': [Math.PI, 0], 'С кормы': [0, 0.12] };
  const COLORS = { weapon: '#ff9a2e', utility: '#5ab4ff', core: '#5fd38d', optional: '#c59bff', cargo: '#d8c07a', empty: '#5c6b7a', bad: '#ff6b5e' };
  const MAKERS = { 'Faulcon DeLacy': [104, 121, 143], 'Core Dynamics': [105, 117, 106], 'Gutamaya': [172, 181, 194], 'Lakon': [140, 127, 103], 'Zorgon Peterson': [115, 127, 149], 'Saud Kruger': [166, 170, 181] };
  const SIZES = ['', 'Малое', 'Среднее', 'Большое', 'Огромное'], LETTERS = ['', 'М', 'С', 'Б', 'О'];
  const UP = 1, DOWN = -1;
  const WEAPON = /(Small|Medium|Large|Huge)(Mining)?Hardpoint/;
  const OPTIONAL = /^(Slot\d|Cargo\d|Military|Passenger|LimpetController|FighterBay|PlanetaryApproachSuite|FrameShiftDriveSlot)/;
  const CORE = [['Radar', 'Сенсоры'], ['LifeSupport', 'Жизнеобеспечение'], ['PowerDistributor', 'Распределитель энергии'], ['FuelTank', 'Топливный бак'],
    ['PowerPlant', 'Реактор'], ['FrameShiftDrive', 'Прыжковый двигатель'], ['MainEngines', 'Маневровые двигатели']];
  const KINDS = { cargo: 'Грузовой отсек', military: 'Военный отсек', passenger: 'Пассажирский отсек', limpetController: 'Отсек контроллера дронов', vesselHangar: 'Ангар истребителя' };
  const num = (n, digits = 2) => n.toLocaleString('ru-RU', { maximumFractionDigits: digits });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  // цвет по расходу: от зелёного через жёлтый к красному; без расхода — серый
  function heat(part) {
    if (!(part > 0)) return COLORS.empty;
    const stops = [[95, 211, 141], [255, 210, 63], [255, 107, 94]], t = Math.min(1, Math.sqrt(part)) * 2, i = Math.min(1, Math.floor(t));
    return '#' + stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (t - i)).toString(16).padStart(2, '0')).join('');
  }

  // ---- геометрия ----
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  // разбиение многоугольника на треугольники (отрезанием «ушей») по двум выбранным осям
  function ears(pts, a, b) {
    const idx = pts.map((_, i) => i), out = [];
    const area = (p, q, r) => (q[a] - p[a]) * (r[b] - p[b]) - (q[b] - p[b]) * (r[a] - p[a]);
    let total = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; total += p[a] * q[b] - q[a] * p[b]; }
    const sign = total < 0 ? -1 : 1;
    for (let guard = 0; idx.length > 3 && guard < 500; guard++) {
      let cut = 0;
      for (let i = 0; i < idx.length; i++) {
        const [i0, i1, i2] = [idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]];
        const [p, q, r] = [pts[i0], pts[i1], pts[i2]];
        if (area(p, q, r) * sign <= 1e-9) continue;
        if (idx.some(j => j !== i0 && j !== i1 && j !== i2 && area(p, q, pts[j]) * sign > 0 && area(q, r, pts[j]) * sign > 0 && area(r, p, pts[j]) * sign > 0)) continue;
        out.push([p, q, r]); idx.splice(i, 1); cut = 1; break;
      }
      if (!cut) idx.splice(0, 1);
    }
    if (idx.length === 3) out.push(idx.map(i => pts[i]));
    return out;
  }
  const profile = (list, z) => {
    if (typeof list === 'number') return list;
    if (z >= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) {
      const [z0, y0] = list[i - 1], [z1, y1] = list[i];
      if (z >= z1) return y0 + (y1 - y0) * (z - z0) / (z1 - z0);
    }
    return list[list.length - 1][1];
  };
  // многогранник: грани — списки точек; flat — по каким осям делить грань на треугольники
  function solid(out, faces, shade, scale) {
    const list = faces.map(([pts, a = 0, b = 2]) => {
      const p = pts.map(q => [q[0] * scale[0], q[1] * scale[1], q[2] * scale[2]]);
      const tris = p.length === 3 ? [p] : ears(p, a, b);
      for (const t of tris) out.tris.push({ p: t, shade, n: unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))), tone: 0.95 + 0.1 * ((out.tris.length * 0.618) % 1) });
      return { p, n: unit(cross(sub(tris[0]?.[1] || p[1], tris[0]?.[0] || p[0]), sub(tris[0]?.[2] || p[2], tris[0]?.[0] || p[0]))) };
    });
    // рёбра-изломы: только там, где соседние грани заметно расходятся
    const edges = new Map(), key = q => q.map(v => Math.round(v * 100)).join(',');
    for (const f of list) f.p.forEach((q, i) => {
      const r = f.p[(i + 1) % f.p.length], a = key(q), b = key(r);
      if (a === b) return;
      const k = a < b ? a + '|' + b : b + '|' + a;
      if (!edges.has(k)) edges.set(k, { p: [q, r], n: [] });
      edges.get(k).n.push(f.n);
    });
    for (const e of edges.values())
      if (e.n.length !== 2 || Math.abs(e.n[0][0] * e.n[1][0] + e.n[0][1] * e.n[1][1] + e.n[0][2] * e.n[1][2]) < 0.95) out.edges.push(e.p);
  }
  function part(out, s, scale) {
    if (s.k === 'B') {
      for (const side of s.x ? [1, -1] : [1]) {
        const rings = s.s.map(([z, w, top, bottom]) => {
          const h = (top - bottom) / 2, mid = bottom + h;
          return [[-0.5, 1], [0.5, 1], [1, 0.35], [1, -0.45], [0.55, -1], [-0.55, -1], [-1, -0.45], [-1, 0.35]].map(([a, b]) => [s.x * side + a * w, mid + b * h, z]);
        });
        const faces = [[rings[0], 0, 1], [rings[rings.length - 1], 0, 1]];
        for (let i = 1; i < rings.length; i++) for (let j = 0; j < 8; j++) {
          const q = [rings[i - 1][j], rings[i - 1][(j + 1) % 8], rings[i][(j + 1) % 8], rings[i][j]];
          faces.push([[q[0], q[1], q[2]]], [[q[0], q[2], q[3]]]);
        }
        solid(out, faces, s.c, scale);
      }
    } else if (s.k === 'H') {
      const half = s.outline, ring = [...half, ...half.filter(p => p[0] > 0).reverse().map(([x, z]) => [-x, z])];
      const rim = z => 0.13 * Math.min(Math.abs(profile(s.top, z)), Math.abs(profile(s.bottom, z)));
      const cz = (Math.max(...half.map(p => p[1])) + Math.min(...half.map(p => p[1]))) / 2;
      const inner = ([x, z]) => [x * s.inset, cz + (z - cz) * (0.45 + s.inset * 0.55)];
      const a = ring.map(([x, z]) => [x, s.y + rim(z), z]), b = ring.map(([x, z]) => [x, s.y - rim(z), z]);
      const top = ring.map(p => { const [x, z] = inner(p); return [x, s.y + profile(s.top, z), z]; });
      const low = ring.map(p => { const [x, z] = inner(p); return [x, s.y + profile(s.bottom, z), z]; });
      const faces = [[top], [low]];
      ring.forEach((_, i) => {
        const j = (i + 1) % ring.length;
        for (const [u, v] of [[a, b], [top, a], [b, low]]) faces.push([[u[i], u[j], v[j]]], [[u[i], v[j], v[i]]]);
      });
      solid(out, faces, s.c, scale);
    } else if (s.k === 'P') {
      const xs = s.p.map(p => p[0]), lo = Math.min(...xs), span = Math.max(...xs) - lo || 1;
      for (const side of [1, -1]) {
        const y = x => s.y + (s.y2 - s.y) * (x - lo) / span;
        const top = s.p.map(([x, z]) => [x * side, y(x) + s.th / 4, z]), low = s.p.map(([x, z]) => [x * side, y(x) - s.th / 4, z]);
        const faces = [[top], [low]];
        top.forEach((q, i) => { const j = (i + 1) % top.length; faces.push([[q, top[j], low[j]]], [[q, low[j], low[i]]]); });
        solid(out, faces, s.c, scale);
      }
    } else if (s.k === 'F') {
      for (const side of s.x ? [1, -1] : [1]) {
        const a = s.p.map(([z, y]) => [s.x * side + s.th / 2, y, z]), b = s.p.map(([z, y]) => [s.x * side - s.th / 2, y, z]);
        const faces = [[a, 2, 1], [b, 2, 1]];
        a.forEach((q, i) => { const j = (i + 1) % a.length; faces.push([[q, a[j], b[j]]], [[q, b[j], b[i]]]); });
        solid(out, faces, s.c, scale);
      }
    }
  }
  // пересечения прямой вдоль оси (0 — x, 1 — y, 2 — z) с корпусом
  function hits(tris, axis, u, v) {
    const [i, j] = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1], found = [];
    for (const { p: [a, b, c] } of tris) {
      const d = (b[j] - c[j]) * (a[i] - c[i]) + (c[i] - b[i]) * (a[j] - c[j]);
      if (Math.abs(d) < 1e-9) continue;
      const s = ((b[j] - c[j]) * (u - c[i]) + (c[i] - b[i]) * (v - c[j])) / d, t = ((c[j] - a[j]) * (u - c[i]) + (a[i] - c[i]) * (v - c[j])) / d;
      if (s >= -1e-6 && t >= -1e-6 && s + t <= 1 + 1e-6) found.push(s * a[axis] + t * b[axis] + (1 - s - t) * c[axis]);
    }
    return found;
  }
  const meshes = new Map();
  function mesh(type, data) {
    if (meshes.has(type)) return meshes.get(type);
    const [L, W, H] = data.dims, scale = [W / 2, H / 2, L / 2];
    const out = { tris: [], edges: [], engines: [], scale };
    const spec = window.SHIP_MODELS[type] || window.SHIP_MODELS.anaconda;
    for (const s of spec) if (s.k !== 'E') part(out, s, scale);
    for (const e of spec) if (e.k === 'E') for (const side of e.x ? [1, -1] : [1]) {
      const x = e.x * side * scale[0], y = e.y * scale[1], z = hits(out.tris, 2, x, y);
      out.engines.push({ at: [x, y, (z.length ? Math.min(...z) : -scale[2]) - L * 0.004], w: e.w * scale[0] * 0.8, h: e.h * scale[1] * 0.8 });
    }
    // середина по высоте и размах корпуса — для пола, подгонки масштаба и камеры
    const all = out.tris.flatMap(t => t.p), range = i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))];
    out.box = [range(0), range(1), range(2)];
    out.radius = Math.max(...all.map(p => Math.hypot(...p)));
    out.points = all;
    meshes.set(type, out);
    return out;
  }
  // точка на поверхности: сверху или снизу; если мимо корпуса, сдвигается к оси
  function surface(m, x, z, side) {
    for (let i = 0; i < 14; i++) {
      const y = hits(m.tris, 1, x, z);
      if (y.length) return [x, (side === UP ? Math.max(...y) : Math.min(...y)) + side * m.scale[1] * 0.04, z];
      x *= 0.85; z *= 0.97;
    }
    return [x, 0, z];
  }
  const halfWidth = (m, z) => {
    for (let k = 1; k > 0.02; k -= 0.02) if (hits(m.tris, 1, k * m.scale[0], z).length) return k * m.scale[0];
    return 0;
  };

  // ---- гнёзда и отсеки ----
  const where = (x, z, side) => (side === UP ? 'сверху' : 'снизу') + ' ' + (z > 0.55 ? 'на носу' : z > 0.15 ? 'спереди' : z > -0.2 ? 'в середине' : z > -0.6 ? 'сзади' : 'у кормы') +
    (x > 0.04 ? ' слева' : x < -0.04 ? ' справа' : ' по центру');
  function hardSpots(type) {
    const list = [];
    for (const item of (window.SHIP_HARD[type] || '').split(' ').filter(Boolean)) {
      const [x, z, s] = item.split(',');
      for (const side of +x ? [1, -1] : [1]) list.push([side * +x, +z, s === 'u' ? UP : DOWN]);
    }
    return list;
  }
  function slotsOf(ship) {
    const own = new Map(ship.modules.map(m => [m.Slot, m])), data = window.SHIP_DATA[ship.type];
    const info = data || fallback(ship), m = mesh(data ? ship.type : 'anaconda', info), [L, W, H] = info.dims;
    const slots = [], count = {}, spots = hardSpots(ship.type);
    const add = (id, group, label, at, more) => slots.push({ id, group, label, at, module: own.get(id) || null, ...more });
    info.hard.forEach((h, i) => {
      const [x, z, side] = spots[i] || [(i % 2 ? -1 : 1) * 0.3, 0.5 - Math.floor(i / 2) * 0.25, i % 4 < 2 ? UP : DOWN];
      count[h.size] = (count[h.size] || 0) + 1;
      const at = surface(m, x * W / 2, z * L / 2, side);
      add(h.id, 'weapon', SIZES[h.size] + ' гнездо ' + count[h.size] + (h.only === 'mining' ? ' (горное)' : '') + ' · ' + where(at[0] / W * 2, at[2] / L * 2, side), at, { side, size: h.size });
    });
    const pairs = Math.ceil(info.utility / 2), guns = slots.map(s => s.at), near = L > W ? L * 0.045 : W * 0.045;
    for (let i = 0; i < info.utility; i++) {
      const pair = Math.floor(i / 2), side = pairs > 2 && pair % 2 ? DOWN : info.utility > 2 && pairs === 2 && pair ? DOWN : UP;
      let z = (pairs === 1 ? -0.35 : 0.3 - pair * (1 / (pairs - 1)) * 0.95) * L / 2, at;
      for (let tries = 0; tries < 9; tries++, z -= L * 0.035) {
        const x = (i % 2 ? -1 : 1) * Math.max(halfWidth(m, z) * 0.7, W * 0.04);
        at = surface(m, x, z, side);
        if (!guns.some(g => Math.hypot(g[0] - at[0], g[2] - at[2]) < near && Math.sign(g[1]) === Math.sign(at[1]))) break;
      }
      guns.push(at);
      add('TinyHardpoint' + (i + 1), 'utility', 'Вспомогательное гнездо ' + (i + 1) + ' · ' + where(at[0] / W * 2, at[2] / L * 2, side), at, { side, size: 0 });
    }
    const mid = z => { const y = hits(m.tris, 1, 0, z); return y.length ? (Math.max(...y) + Math.min(...y)) / 2 : 0; };
    const base = Math.min(Math.max(L, W) * 0.034, L * 0.05);
    CORE.forEach(([id, label], i) => {
      const z = [0.66, 0.46, 0.26, 0.05, -0.17, -0.4, -0.64][i] * L / 2, size = own.has(id) ? sizeOf(own.get(id), info.core[i]) : info.core[i];
      add(id, 'core', label + ' · класс ' + info.core[i], [0, mid(z) - H * 0.07, z], { size: info.core[i], half: base * (0.55 + size * 0.06) });
    });
    const known = new Set(info.optional.map(o => o.id));
    const list = [...info.optional, ...ship.modules.filter(x => OPTIONAL.test(x.Slot) && !known.has(x.Slot)).map(x => ({ id: x.Slot, size: sizeOf(x, 1) }))];
    const rows = Math.ceil(list.length / 2), step = L * 0.66 / Math.max(1, rows - 1);
    let ordinary = 0;
    list.forEach((o, i) => {
      const row = Math.floor(i / 2), z = L * 0.34 - row * step, half = Math.min(base * (0.45 + o.size * 0.085), step * 0.62);
      const x = (i % 2 ? -1 : 1) * clamp(halfWidth(m, z) * 0.55, base * 1.5, W * 0.3);
      const name = o.only === 'planetaryApproachSuite' || o.id === 'PlanetaryApproachSuite' ? 'Посадочное оборудование' : (KINDS[o.only] || 'Отсек ' + ++ordinary) + ' · класс ' + o.size;
      add(o.id, 'optional', name, [x, mid(z) + H * 0.12, z], { size: o.size, half });
    });
    return slots;
  }
  const sizeOf = (module, otherwise) => +((/_size(\d)/.exec(module?.Item || '') || [])[1] || otherwise);
  // корабль, которого ещё нет в таблице: размеры условные, гнёзда — только занятые
  function fallback(ship) {
    const hard = ship.modules.filter(m => WEAPON.test(m.Slot));
    return { name: ship.type, maker: '', dims: [70, 50, 16], core: [3, 3, 3, 3, 3, 3, 3], hard: hard.map(m => ({ id: m.Slot, size: 1 + ['Small', 'Medium', 'Large', 'Huge'].findIndex(s => m.Slot.startsWith(s)) })),
      utility: ship.modules.filter(m => /^TinyHardpoint/.test(m.Slot)).length, optional: [] };
  }

  // ---- растровая отрисовка с буфером глубины ----
  function raster() {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    let width = 0, height = 0, image = null, pixels = null, depth = null, pick = null;
    return {
      canvas,
      reset(w, h) {
        if (w !== width || h !== height) {
          width = canvas.width = w; height = canvas.height = h;
          image = ctx.createImageData(w, h); pixels = new Uint32Array(image.data.buffer); depth = new Float32Array(w * h); pick = new Int16Array(w * h);
        }
        pixels.fill(0); depth.fill(-1e9); pick.fill(-1);
      },
      triangle(a, b, c, color, id = -1) {
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) < 1e-6) return;
        const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
        const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
        const value = 0xff000000 | (color[2] << 16) | (color[1] << 8) | color[0];
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const s = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, t = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, u = 1 - s - t;
          if (s < -0.001 || t < -0.001 || u < -0.001) continue;
          const z = s * a[2] + t * b[2] + u * c[2], at = y * width + x;
          if (z > depth[at]) { depth[at] = z; pixels[at] = value; pick[at] = id; }
        }
      },
      // ребро осветляет уже нарисованное, если не закрыто другими гранями
      line(a, b, bias, light, thick) {
        const steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1;
        for (let i = 0; i <= steps; i++) {
          const k = i / steps, px = Math.round(a[0] + (b[0] - a[0]) * k), py = Math.round(a[1] + (b[1] - a[1]) * k), z = a[2] + (b[2] - a[2]) * k;
          for (let dx = 0; dx < thick; dx++) for (let dy = 0; dy < thick; dy++) {
            const x = px + dx, y = py + dy;
            if (x < 0 || y < 0 || x >= width || y >= height) continue;
            const at = y * width + x;
            if (!pixels[at] || z + bias < depth[at]) continue;
            const v = pixels[at], mix = (c, to) => Math.round(c + (to - c) * light);
            pixels[at] = 0xff000000 | (mix((v >> 16) & 255, 235) << 16) | (mix((v >> 8) & 255, 215) << 8) | mix(v & 255, 185);
          }
        }
      },
      flush() { ctx.putImageData(image, 0, 0); },
      depthAt: (x, y) => x >= 0 && y >= 0 && x < width && y < height ? depth[Math.round(y) * width + Math.round(x)] : -1e9,
      pickAt: (x, y) => x >= 0 && y >= 0 && x < width && y < height ? pick[Math.floor(y) * width + Math.floor(x)] : -1
    };
  }
  // отсек — брусок со скошенными гранями
  function crate([x, y, z], half) {
    const w = half, h = Math.min(half, half * 0.55 + 0.2), l = half * 0.72, c = 0.7;
    const ring = zz => [[-c, 1], [c, 1], [1, c], [1, -c], [c, -1], [-c, -1], [-1, -c], [-1, c]].map(([a, b]) => [x + a * w, y + b * h, zz]);
    const a = ring(z - l), b = ring(z + l), tris = [];
    for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; tris.push([a[j], a[k], b[k]], [a[j], b[k], b[j]]); }
    for (let j = 1; j < 7; j++) tris.push([a[0], a[j], a[j + 1]], [b[0], b[j], b[j + 1]]);
    const edges = [];
    for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; edges.push([a[j], a[k]], [b[j], b[k]]); if (j % 2 === 0) edges.push([a[j], b[j]]); }
    return { tris, edges };
  }

  // ---- окно схемы ----
  function create(details) {
    const el = document.createElement('section');
    el.className = 'card'; el.hidden = true;
    el.innerHTML = '<h2>Схема корабля</h2><style>.s3d{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.s3d[hidden]{display:none}.s3d button{padding:3px 9px;font-size:13px}.s3d button.on{border-color:var(--accent);color:var(--accent)}' +
      '.s3d select{width:100%;background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:6px;padding:5px}.s3w{position:relative}.s3w canvas{width:100%;display:block;cursor:grab;touch-action:pan-y;border-radius:8px;border:1px solid var(--line);background:radial-gradient(ellipse at 50% 38%,#1a2838 0,#0c121b 55%,#06090e 100%)}' +
      '.s3w canvas:active{cursor:grabbing}.s3tip{position:absolute;pointer-events:none;max-width:250px;background:rgba(6,10,16,.94);border:1px solid var(--accent);border-radius:6px;padding:5px 8px;font-size:12px;line-height:1.35;color:#fff}' +
      '.s3head{position:absolute;left:10px;top:7px;pointer-events:none;font-size:12px;color:#9fb3c8}.s3head b{display:block;font-size:14px;color:#fff;letter-spacing:.04em}</style>' +
      '<div class="s3d"><button data-mode="out">Снаружи: гнёзда</button><button data-mode="in">Внутри: отсеки</button><button data-mode="power">Энергия</button></div>' +
      '<div class="s3d guns" hidden><button data-guns="1">Орудия выпущены</button><button data-guns="">Орудия убраны</button></div>' +
      '<div class="s3w"><canvas tabindex="0" aria-label="Схема корабля с отсеками. Стрелки поворачивают, плюс и минус меняют масштаб"></canvas><div class="s3head"></div><div class="s3tip" hidden></div></div>' +
      '<div class="s3d">' + Object.keys(VIEWS).map(v => '<button data-view="' + v + '">' + v + '</button>').join('') + '</div>' +
      '<div class="s3d"><button data-zoom="1.25" title="Крупнее (Ctrl + колёсико)">Крупнее</button><button data-zoom="0.8" title="Мельче">Мельче</button><button data-zoom="0">Сброс</button><button data-spin="1">Вращать</button></div>' +
      '<div class="legend dim" style="font-size:12px"></div><div class="s3d"><select aria-label="Выбор отсека"></select></div><div class="info species"></div><div class="power"></div><div class="note dim" style="font-size:12px;margin-top:6px"></div>';
    const canvas = el.querySelector('canvas'), select = el.querySelector('select'), info = el.querySelector('.info'), tipBox = el.querySelector('.s3tip'), ctx = canvas.getContext('2d');
    const buffer = raster();
    let [yaw, pitch] = VIEWS['Общий вид'], zoom = 1, spin = false, mode = 'out', ship = null, data = null, model = null, slots = [], picked = null, hover = null, dots = [], drag = null, signature = '', view = null;
    let power = null, current = true, guns = true, most = 1;
    const drawOf = m => m && power ? power.draw[m.Slot] || 0 : 0;
    const active = m => m && m.On !== false && (guns || !WEAPON.test(m.Slot));
    const visible = s => mode === 'power' ? true : mode === 'out' ? s.group === 'weapon' || s.group === 'utility' : s.group === 'core' || s.group === 'optional';
    const isCargo = s => s.module ? s.module.Item.includes('cargorack') : s.label.startsWith('Грузовой');
    const color = s => mode === 'power' ? heat(active(s.module) ? drawOf(s.module) / most : 0) : !s.module ? (ship.modules.length ? COLORS.empty : isCargo(s) ? COLORS.cargo : COLORS[s.group])
      : s.module.Health < 0.995 ? COLORS.bad : isCargo(s) ? COLORS.cargo : COLORS[s.group];
    const turn = ([x, y, z]) => {
      const x1 = x * Math.cos(yaw) + z * Math.sin(yaw), z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
      return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];   // третья ось — к зрителю
    };
    const project = p => { const q = turn(p), f = view.far / (view.far - q[2]); return [view.cx + q[0] * view.scale * f, view.cy - q[1] * view.scale * f, q[2]]; };
    // освещение грани: основной свет, подсветка снизу и холодный отблеск по краю
    function shade(base, normal, tone = 1) {
      let n = turn(normal);
      if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
      const key = Math.max(0, n[0] * -0.42 + n[1] * 0.68 + n[2] * 0.6), fill = Math.max(0, n[0] * 0.7 - n[1] * 0.45 + n[2] * 0.35), rim = Math.pow(1 - n[2], 3);
      return base.map((c, i) => Math.min(255, Math.round((c * (0.34 + 0.82 * key + 0.22 * fill) + rim * [30, 70, 120][i] + Math.pow(key, 14) * 40) * tone)));
    }
    const palette = () => {
      const hull = MAKERS[data.maker] || [110, 122, 140], tint = k => hull.map(c => Math.min(255, c * k));
      return [hull, tint(0.66), tint(1.22), [46, 128, 186], [188, 118, 52]];
    };

    function floor(width, height) {
      if (pitch < 0.08) return;
      const R = model.radius, y = model.box[1][0] - R * 0.14, step = [1, 2, 5, 10, 20, 25, 50].find(s => s >= R / 4) || 50, n = Math.ceil(R * 1.25 / step);
      const line = (a, b) => { const p = project(a), q = project(b); ctx.moveTo(p[0] / view.k, p[1] / view.k); ctx.lineTo(q[0] / view.k, q[1] / view.k); };
      ctx.save();
      ctx.globalAlpha = Math.min(1, pitch * 1.6);
      ctx.beginPath();
      for (let i = -n; i <= n; i++) { line([i * step, y, -n * step], [i * step, y, n * step]); line([-n * step, y, i * step], [n * step, y, i * step]); }
      ctx.strokeStyle = 'rgba(96,150,200,0.14)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#7f93a8'; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('клетка ' + step + ' м', width - 76, height - 8);
      ctx.restore();
    }

    function draw() {
      const width = canvas.clientWidth;
      if (!width || !ship) return;
      const height = Math.round(clamp(width * 0.82, 260, 460)), ratio = Math.min(2, window.devicePixelRatio || 1), k = 2;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); canvas.style.height = height + 'px'; }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      // корабль заполняет кадр в любом ракурсе; при автоповороте масштаб постоянный, чтобы картинка не «дышала»
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of model.points) { const q = turn(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      if (spin) { const r = model.points.reduce((m, p) => Math.max(m, Math.hypot(p[0], p[2])), 0); x0 = -r; x1 = r; y0 = Math.min(y0, -r * Math.sin(Math.abs(pitch))); y1 = Math.max(y1, r * Math.sin(Math.abs(pitch))); }
      const fit = Math.min(width * 0.84 / (x1 - x0), (height - 96) * 0.94 / (y1 - y0));
      view = { k, scale: fit * zoom * k, cx: (width / 2 - (x0 + x1) / 2 * fit * zoom) * k, cy: (height / 2 + 8 + (y0 + y1) / 2 * fit * zoom) * k, far: model.radius * 7 };
      floor(width, height);
      buffer.reset(Math.round(width * k), Math.round(height * k));
      const colors = palette(), solidHull = mode === 'out';
      if (solidHull) {
        for (const t of model.tris) buffer.triangle(project(t.p[0]), project(t.p[1]), project(t.p[2]), shade(colors[t.shade], t.n, t.tone));
        for (const e of model.edges) buffer.line(project(e[0]), project(e[1]), model.radius * 0.012, 0.22, 2);
      } else {
        slots.forEach((s, i) => {
          if (s.group !== 'core' && s.group !== 'optional') return;
          const box = crate(s.at, s.half), lift = s === picked ? model.radius * 4 : 0, lit = s === picked || s === hover;
          const base = rgb(color(s)).map(c => s.module || !ship.modules.length ? (lit ? c + (255 - c) * 0.35 : c) : c * (lit ? 0.9 : 0.55));
          const move = p => { const q = project(p); q[2] += lift; return q; };
          for (const t of box.tris) buffer.triangle(move(t[0]), move(t[1]), move(t[2]), shade(base, unit(cross(sub(t[1], t[0]), sub(t[2], t[0]))), 0.92), i);
          for (const e of box.edges) buffer.line(move(e[0]), move(e[1]), model.radius * 0.01, lit ? 0.9 : 0.3, 2);
        });
      }
      buffer.flush();
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(buffer.canvas, 0, 0, width, height);
      if (!solidHull) {   // полупрозрачный корпус поверх отсеков
        ctx.save();
        ctx.fillStyle = 'rgba(120,170,220,0.022)';
        for (const t of model.tris) { ctx.beginPath(); t.p.forEach((p, i) => { const q = project(p); i ? ctx.lineTo(q[0] / k, q[1] / k) : ctx.moveTo(q[0] / k, q[1] / k); }); ctx.fill(); }
        ctx.beginPath();
        for (const e of model.edges) { const a = project(e[0]), b = project(e[1]); ctx.moveTo(a[0] / k, a[1] / k); ctx.lineTo(b[0] / k, b[1] / k); }
        ctx.strokeStyle = 'rgba(130,185,235,0.24)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      }
      const tol = model.radius * 0.06, hidden = p => solidHull && buffer.depthAt(p[0], p[1]) > p[2] + tol;
      // огонь двигателей виден только сзади
      if (turn([0, 0, -1])[2] > 0.05) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const e of model.engines) {
          const p = project(e.at);
          if (hidden(p)) continue;
          const r = Math.max(4, Math.max(e.w, e.h) * view.scale / k * 1.5), g = ctx.createRadialGradient(p[0] / k, p[1] / k, 0, p[0] / k, p[1] / k, r);
          g.addColorStop(0, 'rgba(255,238,200,0.95)'); g.addColorStop(0.35, 'rgba(255,146,40,0.7)'); g.addColorStop(1, 'rgba(255,90,10,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0] / k, p[1] / k, r, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
      // пометка носа
      const nose = project([0, 0, model.box[2][1] * 1.13]);
      if (turn([0, 0, 1])[2] < 0.93) {
        ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#7f93a8';
        ctx.fillText('▲ нос', clamp(nose[0] / k, 20, width - 20), clamp(nose[1] / k, 46, height - 6));
      }
      dots = slots.filter(visible).map(s => {
        const p = project(s.at);
        return { s, x: p[0] / k, y: p[1] / k, depth: p[2], back: hidden(p) };
      }).sort((a, b) => b.back - a.back || (a.s === hover || a.s === picked) - (b.s === hover || b.s === picked) || a.depth - b.depth);
      const small = Math.min(1, width / 430) * Math.min(1.25, Math.max(1, zoom));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (mode !== 'in') for (const d of dots) {
        const s = d.s;
        if (s.group !== 'weapon' && s.group !== 'utility') continue;
        const r = (s.group === 'utility' ? 4.6 : 6.2 + s.size * 1.5) * small + (s === hover ? 1.5 : 0), full = s.module || !ship.modules.length, c = color(s);
        ctx.globalAlpha = d.back ? 0.34 : 1;
        if (full && !d.back) { ctx.shadowColor = c; ctx.shadowBlur = s === hover || s === picked ? 16 : 7; }
        ctx.beginPath();
        if (s.group === 'utility') { ctx.moveTo(d.x, d.y - r - 1); ctx.lineTo(d.x + r + 1, d.y); ctx.lineTo(d.x, d.y + r + 1); ctx.lineTo(d.x - r - 1, d.y); ctx.closePath(); }
        else ctx.arc(d.x, d.y, r, 0, 7);
        ctx.fillStyle = full ? c : '#0a1018'; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 1.6; ctx.strokeStyle = full ? '#0a1018' : d.back ? COLORS.empty : COLORS[s.group]; ctx.stroke();
        if (s.group === 'weapon' && mode === 'out') {
          ctx.font = '700 ' + Math.round(r * 1.2) + 'px system-ui, sans-serif';
          ctx.fillStyle = full ? '#10151d' : '#e8eef5'; ctx.fillText(LETTERS[s.size], d.x, d.y + 0.5);
        }
        ctx.globalAlpha = 1;
      }
      if (mode === 'power') {
        ctx.font = '700 11px system-ui, sans-serif';
        for (const d of dots) {
          if (!drawOf(d.s.module)) continue;
          const a = details.advice(d.s.module), now = d.s.module.Priority + 1;
          ctx.beginPath(); ctx.arc(d.x, d.y, 7.5, 0, 7);
          ctx.fillStyle = 'rgba(8,11,16,0.85)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = a && a.priority !== now ? '#ff9a2e' : color(d.s); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillText(now, d.x, d.y + 0.5);
        }
      }
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
      const at = dots.find(d => d.s === picked);
      if (at) {
        ctx.beginPath(); ctx.arc(at.x, at.y, 15, 0, 7); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.beginPath(); ctx.arc(at.x, at.y, 19, 0, 7); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
        const text = (picked.module ? details.name(picked.module) : 'пусто') + (mode === 'power' && drawOf(picked.module) ? ' · ' + num(drawOf(picked.module)) + ' МВт' : '');
        ctx.font = '600 13px system-ui, sans-serif';
        const w = Math.min(width - 8, ctx.measureText(text).width + 14), x = clamp(at.x - w / 2, 4, width - w - 4), y = at.y > 60 ? at.y - 43 : at.y + 23;
        ctx.fillStyle = 'rgba(6,10,16,0.92)'; ctx.fillRect(x, y, w, 21);
        ctx.fillStyle = '#fff'; ctx.fillText(text, x + 7, y + 15, w - 12);
      }
    }

    // сводка по энергии: итоги, приоритеты отключения и главные потребители
    function summary() {
      if (!current && !ship.modules.length) return '<div class="warn card">Вы ещё не летали на этом корабле, поэтому расход энергии неизвестен.</div>';
      if (!current) return '<div class="warn card">Расход энергии игра записывает только для корабля, на котором вы сейчас. Пересядьте в этот корабль и откройте список модулей.</div>';
      if (!power || !Object.keys(power.draw).length) return '<div class="warn card">Расход модулей пока не записан. Откройте в игре на правой панели корабля список модулей.</div>';
      const on = ship.modules.filter(m => m.On !== false && drawOf(m) > 0), cap = power.capacity;
      const total = list => list.reduce((a, m) => a + drawOf(m), 0);
      const all = total(on), calm = total(on.filter(m => !WEAPON.test(m.Slot)));
      const meter = (name, value) => '<div class="sbar"><div class="row"><span>' + name + '</span><span>' + num(value) + (cap ? ' из ' + num(cap) + ' МВт · ' + Math.round(value / cap * 100) + '%' : ' МВт') +
        '</span></div>' + (cap ? '<div class="track"><i style="width:' + Math.min(100, value / cap * 100) + '%;background:' + (value > cap ? 'var(--bad)' : 'var(--bio)') + '"></i></div>' : '') + '</div>';
      let html = meter('Орудия выпущены', all) + meter('Орудия убраны', calm);
      if (cap) {
        html += '<div class="dim" style="margin-top:8px">' + (all > cap ? 'Мощности реактора не хватает.' : 'Запас ' + num(cap - all) + ' МВт.') +
          ' Если реактор разрушен, остаётся половина мощности — ' + num(cap / 2) + ' МВт.</div>';
        const shown = guns ? on : on.filter(m => !WEAPON.test(m.Slot));
        let sum = 0;
        html += '<div style="margin-top:8px"><b>Приоритеты</b> <span class="dim">(орудия ' + (guns ? 'выпущены' : 'убраны') + ')</span></div>';
        for (const p of [...new Set(shown.map(m => m.Priority))].sort((a, b) => a - b)) {
          const own = total(shown.filter(m => m.Priority === p));
          sum += own;
          const state = sum > cap ? '<span style="color:var(--bad)">отключится</span>' : sum > cap / 2 ? '<span style="color:var(--accent)">только при целом реакторе</span>' : '<span style="color:var(--bio)">работает всегда</span>';
          html += '<div class="row"><span>' + (p + 1) + ' · ' + num(own) + ' МВт</span><span>' + state + '</span></div>';
        }
      }
      html += advised(on, cap);
      const groups = new Map();
      for (const m of on) {
        if (!guns && WEAPON.test(m.Slot)) continue;
        const name = details.name(m), g = groups.get(name) || { sum: 0, count: 0, slot: m.Slot };
        g.sum += drawOf(m); g.count++; groups.set(name, g);
      }
      const rows = [...groups].sort((a, b) => b[1].sum - a[1].sum), top = rows.length ? rows[0][1].sum : 1;
      html += '<div style="margin-top:8px"><b>Кто сколько берёт</b></div>' + rows.map(([name, g]) =>
        '<div class="sbar" data-slot="' + esc(g.slot) + '" style="cursor:pointer"><div class="row"><span>' + esc(name) + (g.count > 1 ? ' ×' + g.count : '') + '</span><span>' + num(g.sum) + ' МВт</span></div>' +
        '<div class="track"><i style="width:' + g.sum / top * 100 + '%;background:' + heat(g.sum / g.count / most) + '"></i></div></div>').join('');
      return html + '<div class="dim" style="font-size:12px;margin-top:6px">Расход по записи игры от ' + new Date(power.time).toLocaleDateString('ru-RU') + '; мощность реактора — по таблицам сообщества.</div>';
    }

    // советы по каждому модулю и что получится, если им последовать
    function advised(on, cap) {
      const groups = new Map();
      for (const m of on) {
        const a = details.advice(m);
        if (!a) continue;
        const name = details.name(m), id = name + '|' + m.Priority, g = groups.get(id) || { name, a, now: m.Priority + 1, count: 0, slot: m.Slot };
        g.count++; groups.set(id, g);
      }
      if (!groups.size) return '';
      let html = '<div style="margin-top:10px"><b>Подсказки по приоритетам</b> <span class="dim">(сейчас → совет)</span></div>' +
        [...groups.values()].sort((a, b) => a.a.priority - b.a.priority).map(g =>
          '<div data-slot="' + esc(g.slot) + '" style="cursor:pointer;border-top:1px solid var(--line);padding:4px 0"><div class="row"><span>' + esc(g.name) + (g.count > 1 ? ' ×' + g.count : '') +
          '</span><span style="color:' + (g.now === g.a.priority ? 'var(--bio)">' + g.now + ' ✓' : 'var(--accent)">' + g.now + ' → ' + g.a.priority) + '</span></div>' +
          '<div class="dim" style="font-size:12px">' + esc(g.a.why) + '</div></div>').join('');
      if (cap) {
        const vital = on.reduce((sum, m) => { const a = details.advice(m); return sum + (a && a.priority <= 2 ? drawOf(m) : 0); }, 0);
        html += '<div class="' + (vital <= cap / 2 ? 'ready' : 'warn card') + '" style="margin-top:6px">По советам приоритеты 1 и 2 берут ' + num(vital) + ' МВт' +
          (vital <= cap / 2 ? ' и работают даже при разрушенном реакторе.' : ' — это больше половины мощности реактора (' + num(cap / 2) + ' МВт).') + '</div>';
      }
      return html + '<div class="dim" style="font-size:12px;margin-top:4px">Это общее правило, а не требование игры. Приоритеты меняются в игре на правой панели, в списке модулей; программа их не трогает.</div>';
    }
    const sizeText = s => s.group === 'weapon' ? 'Вмещает орудие: ' + ['', 'малое', 'не крупнее среднего', 'не крупнее большого', 'любого размера'][s.size] + '.'
      : s.group === 'utility' ? 'Для щитовых усилителей, сканеров и защиты.' : s.group === 'core' ? 'Основной модуль класса не выше ' + s.size + '.'
        : s.id === 'PlanetaryApproachSuite' ? 'Только для посадочного оборудования.' : 'Вмещает модуль класса не выше ' + s.size + '.';

    function refresh() {
      const list = slots.filter(visible);
      if (picked && !visible(picked)) picked = null;
      hover = null; tipBox.hidden = true;
      select.innerHTML = '<option value="">Выберите отсек на схеме или здесь</option>' + list.map(s =>
        '<option value="' + esc(s.id) + '">' + esc(s.label + ' — ' + (s.module ? details.name(s.module) : 'пусто')) + '</option>').join('');
      select.value = picked ? picked.id : '';
      info.innerHTML = picked ? '<b>' + esc(picked.label) + '</b>' + (picked.module ? details.html(picked.module) : '<div class="dim">Пусто. ' + sizeText(picked) + '</div>') : '';
      for (const b of el.querySelectorAll('[data-mode]')) b.classList.toggle('on', b.dataset.mode === mode);
      el.querySelector('[data-spin]').classList.toggle('on', spin);
      const key = (c, text) => '<span style="white-space:nowrap;margin-right:10px"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px;background:' + c + '"></i>' + text + '</span>';
      el.querySelector('.guns').hidden = mode !== 'power';
      for (const b of el.querySelectorAll('[data-guns]')) b.classList.toggle('on', !!b.dataset.guns === guns);
      el.querySelector('.power').innerHTML = mode === 'power' ? summary() : '';
      el.querySelector('.legend').innerHTML = mode === 'power' ? key(heat(0.05), 'мало') + key(heat(0.25), 'средне') + key(heat(1), 'много') + key(COLORS.empty, 'не расходует') + '<div>Цифра — нынешний приоритет; оранжевый кружок — советую изменить.</div>'
        : (mode === 'out' ? key(COLORS.weapon, 'орудия (круги)') + key(COLORS.utility, 'вспомогательные (ромбы)') : key(COLORS.core, 'основные') + key(COLORS.cargo, 'грузовые') + key(COLORS.optional, 'прочие')) +
          (ship.modules.length ? key(COLORS.bad, 'повреждено') + key(COLORS.empty, 'пусто') : '') + (mode === 'out' ? '<div>Буквы — размер гнезда: М малое, С среднее, Б большое, О огромное. Бледные метки закрыты корпусом.</div>' : '<div>Чем крупнее брусок, тем выше класс отсека.</div>');
      draw();
    }

    function turnTo(next) {
      if (next) [yaw, pitch] = next;
      tipBox.hidden = true;
      draw();
    }
    let frame = 0, last = 0;
    function animate(time) {
      if (!spin) { frame = 0; return; }
      if (canvas.clientWidth && !drag && !hover && time - last > 30) { yaw += Math.min(60, time - last) * 0.00035; last = time; draw(); }
      frame = requestAnimationFrame(animate);
    }
    el.addEventListener('click', e => {
      const { mode: next, view: side, guns: out, zoom: factor, spin: rotate } = e.target.dataset;
      if (out !== undefined) { guns = !!out; refresh(); }
      const line = e.target.closest('[data-slot]');
      if (line) { picked = slots.find(s => s.id === line.dataset.slot) || null; refresh(); }
      if (next) { mode = next; refresh(); }
      if (side) { spin = false; el.querySelector('[data-spin]').classList.remove('on'); turnTo(VIEWS[side]); }
      if (factor !== undefined) { zoom = +factor ? clamp(zoom * factor, 0.6, 3.2) : 1; turnTo(+factor ? null : VIEWS['Общий вид']); }
      if (rotate) { spin = !spin; e.target.classList.toggle('on', spin); if (spin && !frame) frame = requestAnimationFrame(animate); }
    });
    select.addEventListener('change', () => { picked = slots.find(s => s.id === select.value) || null; refresh(); });
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoom = clamp(zoom * (e.deltaY < 0 ? 1.12 : 0.89), 0.6, 3.2); turnTo(); }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
      if (step) { e.preventDefault(); turnTo([yaw + step[0], clamp(pitch + step[1], -1.5708, 1.5708)]); }
      if (e.key === '+' || e.key === '=' || e.key === '-') { zoom = clamp(zoom * (e.key === '-' ? 0.8 : 1.25), 0.6, 3.2); turnTo(); }
    });
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); tipBox.hidden = true; });
    const nearest = e => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      // в режиме отсеков — точное попадание по бруску; иначе ближайшая метка
      if (mode !== 'out') { const i = buffer.pickAt(x * view.k, y * view.k); if (i >= 0 && mode === 'in') return slots[i]; }
      const near = dots.map(d => ({ d, far: Math.hypot(d.x - x, d.y - y) + (d.back ? 6 : 0) })).sort((a, b) => a.far - b.far)[0];
      return near && near.far < 18 ? near.d.s : mode === 'power' && buffer.pickAt(x * view.k, y * view.k) >= 0 ? slots[buffer.pickAt(x * view.k, y * view.k)] : null;
    };
    const showTip = (s, e) => {
      const r = canvas.getBoundingClientRect(), a = s.module && mode === 'power' ? details.advice(s.module) : null;
      tipBox.innerHTML = '<b>' + esc(s.label) + '</b><br>' + (s.module ? esc(details.name(s.module)) + (s.module.Health < 0.995 ? ' · исправность ' + Math.round(s.module.Health * 100) + '%' : '') : 'пусто') +
        (a ? '<br>Приоритет ' + (s.module.Priority + 1) + ', совет ' + a.priority : '');
      tipBox.hidden = false;
      const x = e.clientX - r.left, y = e.clientY - r.top;
      tipBox.style.left = clamp(x + 14, 4, r.width - tipBox.offsetWidth - 4) + 'px';
      tipBox.style.top = (y + 18 + tipBox.offsetHeight > r.height ? y - tipBox.offsetHeight - 12 : y + 18) + 'px';
    };
    canvas.addEventListener('pointermove', e => {
      if (!drag) {
        if (!view) return;
        const s = nearest(e);
        if (s !== hover) { hover = s; draw(); }
        canvas.style.cursor = s ? 'pointer' : '';
        if (s) showTip(s, e); else tipBox.hidden = true;
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.01; pitch = clamp(pitch + dy * 0.01, -1.5708, 1.5708);
      draw();
    });
    canvas.addEventListener('pointerleave', () => { tipBox.hidden = true; if (hover) { hover = null; draw(); } });
    canvas.addEventListener('pointercancel', () => { drag = null; });
    canvas.addEventListener('dblclick', () => { zoom = 1; turnTo(VIEWS['Общий вид']); });
    canvas.addEventListener('pointerup', e => {
      const click = drag && drag.moved < 6;
      drag = null;
      if (!click) return;
      picked = nearest(e);
      tipBox.hidden = true;
      refresh();
    });
    new ResizeObserver(() => draw()).observe(canvas);

    function update(next, energy, mine = true) {
      el.hidden = !next;
      if (!next) return;
      const key = JSON.stringify([next.id, next.type, next.modules, energy, mine]);
      if (key === signature) return;
      if (!ship || ship.id !== next.id) { zoom = 1; picked = null; }
      signature = key; ship = next; power = energy; current = mine;
      most = Math.max(1, ...Object.values((power || {}).draw || {}));
      const known = window.SHIP_DATA[ship.type];
      data = known || fallback(ship);
      model = mesh(known ? ship.type : 'anaconda', data);
      slots = slotsOf(ship);
      picked = picked && slots.find(s => s.id === picked.id) || null;
      el.querySelector('.s3head').innerHTML = '<b>' + esc(data.name.toUpperCase()) + '</b>' + (known ? esc(data.maker) + ' · ' + data.dims.map(v => num(v, 1)).join(' × ') + ' м' : '');
      el.querySelector('.note').textContent = 'Тяните схему, чтобы повернуть; двойной щелчок возвращает исходный вид. Это собственный упрощённый рисунок в настоящих габаритах, а не модель из игры: места гнёзд и отсеков показаны приблизительно.' +
        (known ? '' : ' Этого корабля ещё нет в таблице программы: корпус и размеры условные.');
      refresh();
    }
    return { el, update };
  }
  return { create };
})();
