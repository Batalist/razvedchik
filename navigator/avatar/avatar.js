// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Шесть обликов штурмана. Один рисунок и для страницы, и для кадров плашки (render.js).
// t — доля круга 0..1; всё движение периодично, поэтому кадры склеиваются без шва.
const Avatar = (() => {
  const TAU = Math.PI * 2;
  const STYLES = [
    { name: 'Океан', trait: 'задумчивый и чуткий' },
    { name: 'Монолит', trait: 'невозмутимый и вежливый' },
    { name: 'Позитрон', trait: 'логичный и заботливый' },
    { name: 'Спираль', trait: 'вдохновенная и светлая' },
    { name: 'Киберпризрак', trait: 'ироничная и дерзкая' },
    { name: 'Триада', trait: 'осторожный стратег' }
  ];
  const sin = (t, k, p = 0) => Math.sin(TAU * t * k + p);
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // громкость речи: неровная, но повторяется по кругу
  const voice = t => Math.min(1, Math.abs(sin(t, 7) * 0.55 + sin(t, 11, 1.3) * 0.35 + sin(t, 17, 2.1) * 0.25));

  function glow(c, x, y, r, color, alpha = 1) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function line(c, points, color, width, close) {
    c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    if (close) c.closePath();
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  const dot = (c, x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

  // Все рисунки сделаны в поле 200×200 с центром в нуле.
  const draw = [
    /* Океан: живая переливающаяся капля, волны идут по поверхности от голоса */
    (c, t, mode, v) => {
      const amp = mode === 'speaking' ? 3 + 11 * v : mode === 'thinking' ? 6 : 3.5;
      const speed = mode === 'thinking' ? 3 : 1;
      glow(c, 0, 0, 98, '120,80,220', 0.45);
      const shape = (r, shift, k) => {
        const pts = [];
        for (let i = 0; i < 120; i++) {
          const a = i / 120 * TAU;
          const d = r + amp * k * (Math.sin(3 * a + TAU * t * speed + shift) * 0.55 + Math.sin(5 * a - TAU * t * 2 * speed + shift * 2) * 0.3 + Math.sin(8 * a + TAU * t * 3 + shift) * (mode === 'speaking' ? 0.3 * v : 0.08));
          pts.push([Math.cos(a) * d, Math.sin(a) * d]);
        }
        c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
        return pts;
      };
      if (mode === 'listening') for (let i = 0; i < 3; i++) {
        const k = (t * 3 + i / 3) % 1;
        c.strokeStyle = 'rgba(110,240,220,' + (k * 0.8) + ')'; c.lineWidth = 1.6;
        c.beginPath(); c.arc(0, 0, 96 - 30 * k, 0, TAU); c.stroke();
      }
      shape(62, 0, 1);
      const body = c.createRadialGradient(-22, -26, 4, 0, 0, 78);
      body.addColorStop(0, '#ffe3c4'); body.addColorStop(0.22, '#ff8f7a'); body.addColorStop(0.55, '#a2459e'); body.addColorStop(0.85, '#2a2470'); body.addColorStop(1, '#0c1236');
      c.fillStyle = body; c.fill();
      c.save(); c.clip(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const a = TAU * t * (i % 2 ? 1 : -1) * speed + i * 1.3;
        glow(c, Math.cos(a) * (18 + i * 7), Math.sin(a * 1 + i) * (14 + i * 6), 30 - i * 2, ['70,230,220', '255,120,160', '120,110,255', '255,190,110', '60,160,255'][i], 0.34);
      }
      for (let i = 0; i < 6; i++) {
        const pts = [];
        for (let x = -70; x <= 70; x += 5) pts.push([x, -46 + i * 18 + Math.sin(x / 17 + TAU * t * speed + i) * (3 + amp * 0.45) + x * x / 420 * (i - 2.5) / 3]);
        line(c, pts, 'rgba(200,240,255,.16)', 1.1);
      }
      c.restore();
      shape(62, 0, 1); c.strokeStyle = 'rgba(160,235,255,.75)'; c.lineWidth = 1.4; c.stroke();
      shape(71, 1.8, 1.2); c.strokeStyle = 'rgba(255,150,190,.3)'; c.lineWidth = 1; c.stroke();
      glow(c, -23, -29, 17, '255,255,255', 0.75);
    },

    /* Монолит: парящий тёмный кристалл в кольце осколков, речь — полосы света внутри */
    (c, t, mode, v) => {
      glow(c, 0, -4, 98, '70,120,220', 0.22 + 0.12 * (mode === 'speaking' ? v : 0.3 + 0.3 * sin(t, 1)));
      const y = 3 * sin(t, 1);
      // осколки на наклонной орбите: дальние рисуются до кристалла, ближние — после
      const shards = front => {
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * TAU + t * TAU / 3;
          if ((Math.sin(a) > 0) !== front) continue;
          const x = Math.cos(a) * 76, py = y + 12 + Math.sin(a) * 20 + Math.cos(a) * 12;
          const s = (i % 3 === 0 ? 6 : 3.5) * (front ? 1.15 : 0.75);
          c.fillStyle = i % 3 === 0 ? 'rgba(175,160,255,.9)' : 'rgba(130,205,255,.75)';
          c.beginPath(); c.moveTo(x, py - s); c.lineTo(x + s * 0.55, py); c.lineTo(x, py + s); c.lineTo(x - s * 0.55, py); c.closePath(); c.fill();
        }
      };
      // при обходе по кругу i % 3 повторяется каждую треть оборота, поэтому цикл без шва
      shards(false);
      if (mode === 'thinking') for (let i = 0; i < 46; i++) {
        const k = (t * 3 + rnd(i)) % 1, a = rnd(i + 90) * TAU;
        line(c, [[Math.cos(a) * (20 + 80 * k), Math.sin(a) * (20 + 80 * k)], [Math.cos(a) * (28 + 96 * k), Math.sin(a) * (28 + 96 * k)]], 'hsla(' + (190 + rnd(i) * 150) + ',95%,72%,' + k + ')', 1.6);
      }
      const top = [0, y - 82], tl = [-32, y - 40], tr = [30, y - 46], br = [34, y + 30], bl = [-28, y + 36], end = [3, y + 76], ridge = [-4, y - 26], low = [2, y + 22];
      const facet = (points, color) => {
        c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
        c.fillStyle = color; c.fill();
      };
      facet([top, tl, ridge], '#1a2745'); facet([top, ridge, tr], '#27395f');
      facet([tl, bl, low, ridge], '#070b17'); facet([ridge, low, br, tr], '#101a31');
      facet([bl, end, low], '#131f3b'); facet([low, end, br], '#0a1020');
      const body = () => { c.beginPath(); [top, tr, br, end, bl, tl].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
      c.save(); body(); c.clip(); c.globalCompositeOperation = 'lighter';
      if (mode === 'speaking') for (let i = 0; i < 21; i++) {
        const k = Math.exp(-Math.pow((i - 10) / 6, 2)), len = 28 * k * (0.15 + v * (0.35 + 0.65 * Math.abs(sin(t, 5 + i % 4, i * 1.7))));
        line(c, [[-len, y - 42 + i * 4], [len, y - 42 + i * 4]], 'rgba(150,220,255,' + (0.35 + 0.65 * k) + ')', 1.8);
      } else {
        const scan = mode === 'listening' ? y + 48 * sin(t, 2) : y + 56 * sin(t, 1);
        glow(c, 0, scan, 36, '120,170,255', mode === 'listening' ? 0.75 : 0.4);
        line(c, [[-36, scan], [36, scan]], 'rgba(200,235,255,.8)', 1.2);
      }
      c.restore();
      for (const edge of [[top, ridge], [ridge, tl], [ridge, tr], [ridge, low], [low, bl], [low, br], [low, end]]) line(c, edge, 'rgba(150,195,255,.45)', 0.8);
      body(); c.strokeStyle = 'rgba(170,215,255,.9)'; c.lineWidth = 1.3; c.stroke();
      glow(c, 0, y - 80, 18, '215,230,255', 0.8);
      shards(true);
      c.save(); c.translate(0, 88); c.scale(1, 0.18); glow(c, 0, 0, 56 + 14 * (mode === 'speaking' ? v : 0), '90,160,255', 0.55); c.restore();
    },

    /* Позитрон: фарфоровый андроид, под куполом вспыхивает позитронный мозг */
    (c, t, mode, v) => {
      glow(c, 0, -5, 96, '80,170,255', 0.25);
      // плечи и шея
      c.fillStyle = '#263449'; c.beginPath(); c.moveTo(-64, 94); c.quadraticCurveTo(-52, 66, -18, 62); c.lineTo(18, 62); c.quadraticCurveTo(52, 66, 64, 94); c.fill();
      line(c, [[-64, 94], [-44, 72], [-18, 63]], 'rgba(170,215,255,.6)', 1.2); line(c, [[64, 94], [44, 72], [18, 63]], 'rgba(170,215,255,.6)', 1.2);
      for (let i = 0; i < 3; i++) line(c, [[-13, 52 + i * 5], [13, 52 + i * 5]], '#8fa3bd', 3);
      // купол с мозгом
      const dome = () => { c.beginPath(); c.moveTo(-48, -20); c.bezierCurveTo(-50, -98, 50, -98, 48, -20); c.closePath(); };
      dome(); c.fillStyle = 'rgba(20,45,80,.85)'; c.fill();
      c.save(); dome(); c.clip();
      const nodes = [];
      for (let i = 0; i < 26; i++) nodes.push([(rnd(i * 3) - 0.5) * 84, -74 + rnd(i * 3 + 1) * 50]);
      const rate = mode === 'thinking' ? 6 : mode === 'speaking' ? 3 : 1;
      nodes.forEach((a, i) => nodes.forEach((b, j) => {
        if (j <= i || Math.hypot(a[0] - b[0], a[1] - b[1]) > 25) return;
        line(c, [a, b], 'rgba(110,190,255,.28)', 0.8);
        const k = (t * rate + rnd(i * 31 + j)) % 1;
        if (rnd(i + j * 7) < (mode === 'thinking' ? 0.75 : 0.3)) glow(c, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 4.5, '255,205,110', 1);
      }));
      nodes.forEach((n, i) => dot(c, n[0], n[1], 1.4 + Math.max(0, sin(t, rate, i)) * 1.3, '#bfe6ff'));
      c.restore();
      dome(); c.strokeStyle = 'rgba(190,230,255,.85)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -40, 37, Math.PI * 1.12, Math.PI * 1.36); c.stroke();
      // лицевая пластина
      c.beginPath(); c.moveTo(-48, -20); c.lineTo(48, -20); c.bezierCurveTo(46, 24, 30, 52, 0, 55); c.bezierCurveTo(-30, 52, -46, 24, -48, -20); c.closePath();
      const skin = c.createLinearGradient(-45, -20, 40, 55);
      skin.addColorStop(0, '#f4f7fb'); skin.addColorStop(0.6, '#b9c6d9'); skin.addColorStop(1, '#6f819c');
      c.fillStyle = skin; c.fill();
      line(c, [[-48, -20], [48, -20]], '#d9a441', 3);
      line(c, [[0, -18], [0, 8], [-5, 13]], 'rgba(60,80,110,.55)', 1.2);
      for (const s of [-1, 1]) {
        dot(c, s * 49, -6, 9, '#3a4b66'); dot(c, s * 49, -6, 4, mode === 'listening' && sin(t, 4) > 0 ? '#ffd27a' : '#79d4ff');
        line(c, [[s * 30, 16], [s * 34, 26], [s * 24, 42]], 'rgba(60,80,110,.4)', 1);
        const blink = (t > 0.46 && t < 0.5) ? 0.15 : 1;
        c.save(); c.translate(s * 20, -2); c.scale(1, blink);
        dot(c, 0, 0, 10.5, '#17233a');
        glow(c, 0, 0, 15, '255,180,70', 0.55);
        dot(c, mode === 'thinking' ? 2.5 * sin(t, 2) : 0, mode === 'thinking' ? -2 : 0, 5, '#ffc45c');
        dot(c, -1.5, -1.8, 1.6, '#fff6dd');
        c.restore();
      }
      c.fillStyle = '#17233a'; c.beginPath(); c.moveTo(-21, 22); c.lineTo(21, 22); c.lineTo(15, 41); c.lineTo(-15, 41); c.closePath(); c.fill();
      for (let i = 0; i < 9; i++) {
        const h = mode === 'speaking' ? 2 + 14 * v * (0.4 + 0.6 * Math.abs(sin(t, 6 + i % 3, i))) * (1 - Math.abs(i - 4) / 7) : 1.8;
        line(c, [[-14 + i * 3.5, 31.5 - h / 2], [-14 + i * 3.5, 31.5 + h / 2]], '#ffc45c', 2);
      }
    },

    /* Спираль: галактика с золотым ядром и орбитальными кольцами связи */
    (c, t, mode, v) => {
      const flare = mode === 'speaking' ? v : mode === 'listening' ? 0.35 + 0.35 * sin(t, 3) : 0.25;
      glow(c, 0, 0, 98, '90,100,230', 0.35);
      c.save(); c.rotate(-0.42);
      for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 130; i++) {
        const k = i / 130, id = arm * 200 + i;
        // спираль симметрична на треть оборота, поэтому треть за круг даёт бесшовный повтор
        const a = arm * TAU / 3 + k * 5.2 + t * TAU / 3 * (mode === 'thinking' ? 2 : 1) + (rnd(id) - 0.5) * 0.55;
        const r = 9 + k * 80 + (rnd(id + 7) - 0.5) * 11;
        const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.46;
        dot(c, x, y, 0.6 + 1.9 * rnd(i + 3) * (1 - k * 0.5), 'hsla(' + (k < 0.38 ? 40 - 20 * k : 205 + 70 * k + 25 * rnd(id + 5)) + ',95%,' + (68 + 20 * rnd(i)) + '%,' + (1 - k * 0.55) + ')');
      }
      for (let ring = 0; ring < 3; ring++) {
        const rx = 58 + ring * 16, ry = rx * (0.34 + ring * 0.05), tilt = [0.9, -0.75, 0.12][ring];
        c.save(); c.rotate(tilt);
        c.strokeStyle = 'rgba(255,214,140,' + (0.28 + 0.3 * flare) + ')'; c.lineWidth = 0.9;
        c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke();
        const a = TAU * t * (ring + 1) * (ring % 2 ? -1 : 1) + ring * 2;
        glow(c, Math.cos(a) * rx, Math.sin(a) * ry, 9, '255,226,160', 0.9);
        dot(c, Math.cos(a) * rx, Math.sin(a) * ry, 2.4, '#fff5da');
        c.restore();
      }
      c.restore();
      glow(c, 0, 0, 30 + 24 * flare, '255,190,90', 0.95);
      glow(c, 0, 0, 13 + 8 * flare, '255,248,220', 1);
      if (mode === 'speaking') for (let i = 0; i < 2; i++) {
        const k = (t * 5 + i / 2) % 1;
        c.strokeStyle = 'rgba(255,220,150,' + ((1 - k) * v) + ')'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(0, 0, 20 + 62 * k, (20 + 62 * k) * 0.55, -0.42, 0, TAU); c.stroke();
      }
    },

    /* Киберпризрак: каркасная голова из киберпространства, строки развёртки и помехи */
    (c, t, mode, v) => {
      glow(c, 0, 0, 96, '0,220,255', 0.2);
      const turn = 0.55 * sin(t, 1) + (mode === 'thinking' ? 0.5 * sin(t, 3) : 0);
      const jaw = mode === 'speaking' ? 11 * v : 0;
      const point = (lat, lon) => {
        // lat от -1 (подбородок) до 1 (темя)
        const y = -lat * 68;
        let r = 52 * Math.sqrt(Math.max(0, 1 - lat * lat * (lat > 0 ? 1 : 0.82)));
        if (lat < -0.15) r *= 1 + (lat + 0.15) * 0.32;
        const a = lon + turn, z = Math.cos(a) * r, x = Math.sin(a) * r * 0.92;
        const s = 1 + z / 420;
        return [x * s, (y + (lat < -0.42 && Math.cos(lon) > 0.2 ? jaw : 0)) * s - 4, z];
      };
      const color = z => z > 0 ? 'rgba(80,240,255,' + (0.35 + z / 90) + ')' : 'rgba(255,70,200,.2)';
      for (let i = 0; i <= 13; i++) for (let j = 0; j < 28; j++) {
        const lat = -0.95 + i * 0.146, a = point(lat, j / 28 * TAU), b = point(lat, (j + 1) / 28 * TAU);
        line(c, [a, b], color((a[2] + b[2]) / 2), 0.8);
      }
      for (let j = 0; j < 18; j++) for (let i = 0; i < 16; i++) {
        const a = point(-0.95 + i * 0.122, j / 18 * TAU), b = point(-0.95 + (i + 1) * 0.122, j / 18 * TAU);
        line(c, [a, b], color((a[2] + b[2]) / 2), 0.55);
      }
      for (const s of [-1, 1]) {
        const eye = [-0.3, -0.1, 0.1, 0.3].map((d, i) => point(0.1 + (i === 1 || i === 2 ? 0.05 : 0), s * 0.45 + d));
        if (eye[1][2] > 0 && !(t > 0.7 && t < 0.735)) {
          line(c, eye, '#ff4fd0', 3.2);
          glow(c, (eye[1][0] + eye[2][0]) / 2, eye[1][1], 13, '255,80,210', mode === 'listening' ? 0.9 : 0.6);
        }
      }
      const lip = (lat) => [-0.36, -0.18, 0, 0.18, 0.36].map(d => point(lat, d));
      const upper = lip(-0.4), lower = lip(-0.47);
      if (upper[2][2] > 0) { line(c, upper, '#ff4fd0', 2); line(c, lower, '#ff4fd0', 2); }
      // помехи: полоски сдвигаются в сторону
      const slice = Math.floor(t * 24);
      if (rnd(slice) > 0.72) {
        const y = -60 + rnd(slice + 1) * 115, dx = (rnd(slice + 2) - 0.5) * 24;
        line(c, [[-52 + dx, y], [30 + dx, y]], 'rgba(255,70,200,.75)', 2.5);
        line(c, [[-30 - dx, y + 5], [54 - dx, y + 5]], 'rgba(80,240,255,.75)', 1.5);
      }
      for (let y = -78; y <= 72; y += 6) { const w = 60 * Math.sqrt(1 - (y / 88) ** 2); line(c, [[-w, y + (t * 48) % 6], [w, y + (t * 48) % 6]], 'rgba(80,240,255,.09)', 1); }
      const scan = -84 + 170 * ((t * 2) % 1);
      line(c, [[-60, scan], [60, scan]], 'rgba(190,255,255,' + (mode === 'listening' ? 0.85 : 0.35) + ')', 1.6);
      for (let i = 0; i < 18; i++) {
        const k = (t * 2 + rnd(i + 40)) % 1, x = (i < 9 ? -92 + i * 4 : 58 + (i - 9) * 4);
        c.fillStyle = 'rgba(80,240,255,' + (0.6 * Math.sin(k * Math.PI)) + ')';
        c.fillRect(x, -70 + 140 * k, 2, 6);
      }
    },

    /* Триада: три солнца ходят по «восьмёрке» — настоящему решению задачи трёх тел */
    (c, t, mode, v) => {
      glow(c, 0, 0, 96, '40,70,150', 0.45);
      // сетка пространства прогибается под телами
      const speed = mode === 'thinking' ? 2 : 1;
      const at = k => { const a = TAU * k; const d = 1 + Math.sin(a) ** 2; return [70 * Math.cos(a) / d, 100 * Math.sin(a) * Math.cos(a) / d]; };
      const bodies = [0, 1, 2].map(i => at((t * speed + i / 3) % 1));
      const bend = (x, y) => {
        let dx = 0, dy = 0;
        for (const b of bodies) { const d = Math.hypot(b[0] - x, b[1] - y), f = Math.min(0.45, 190 / (d * d + 260)); dx += (b[0] - x) * f; dy += (b[1] - y) * f; }
        return [x + dx, y + dy];
      };
      for (let g = -72; g <= 72; g += 18) {
        const a = [], b = [];
        for (let s = -84; s <= 84; s += 7) if (Math.hypot(g, s) < 92) { a.push(bend(g, s)); b.push(bend(s, g)); }
        line(c, a, 'rgba(110,160,255,.22)', 0.8); line(c, b, 'rgba(110,160,255,.22)', 0.8);
      }
      const path = []; for (let i = 0; i <= 90; i++) path.push(at(i / 90));
      line(c, path, 'rgba(180,200,255,.18)', 0.8);
      const colors = ['255,150,70', '90,210,255', '210,120,255'];
      bodies.forEach((b, i) => {
        for (let k = 26; k > 0; k--) {
          const p = at((t * speed + i / 3 - k * 0.0085 + 1) % 1);
          dot(c, p[0], p[1], 6.5 * (1 - k / 28), 'rgba(' + colors[i] + ',' + (0.55 * (1 - k / 27)) + ')');
        }
        const loud = mode === 'speaking' ? v * (0.5 + 0.5 * Math.abs(sin(t, 5, i * 2.1))) : mode === 'listening' ? 0.3 + 0.3 * sin(t, 3, i * 2) : 0.15;
        glow(c, b[0], b[1], 20 + 18 * loud, colors[i], 0.85);
        dot(c, b[0], b[1], 8 + 5 * loud, 'rgb(' + colors[i] + ')');
        dot(c, b[0] - 2, b[1] - 2, 3.5 + 2 * loud, '#fff');
      });
      if (mode === 'speaking') {
        const pts = [];
        for (let x = -70; x <= 70; x += 3) pts.push([x, 72 + Math.sin(x / 5 + TAU * t * 6) * 11 * v * Math.cos(x / 46)]);
        line(c, pts, 'rgba(230,240,255,.85)', 1.6);
      }
    }
  ];

  // ctx — холст size×size; фон прозрачный с мягким тёмным диском, чтобы фигура читалась поверх игры
  function paint(c, size, style, mode, t) {
    c.save();
    c.clearRect(0, 0, size, size);
    c.translate(size / 2, size / 2);
    c.scale(size / 200, size / 200);
    glow(c, 0, 0, 100, '3,7,18', 0.85);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const m = mode || 'idle';
    (draw[style] || draw[0])(c, ((t % 1) + 1) % 1, m, m === 'speaking' ? voice(((t % 1) + 1) % 1) : 0);
    c.restore();
  }

  return { STYLES, paint };
})();
