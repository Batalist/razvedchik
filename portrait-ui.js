// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Окно выбора портрета: берёт снимок из игры или файл и вырезает рамкой лицо командира.
const Portrait = (() => {
  const WIDTH = 360, HEIGHT = 480;                 // рамка 3:4
  const box = document.createElement('section');
  box.className = 'card'; box.hidden = true;
  box.innerHTML = '<h2>Портрет командира</h2>' +
    '<div class="dim" style="font-size:13px">Откройте в игре Кодекс, где виден портрет вашего командира, и нажмите F10. Затем возьмите этот снимок и обведите лицо рамкой.</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-do="last">Последний снимок игры (F10)</button><button data-do="pick">Выбрать файл</button></div>' +
    '<input type="file" accept="image/png,image/jpeg,image/bmp" hidden>' +
    '<div data-note role="status" style="font-size:13px;margin-top:6px"></div>' +
    '<div data-crop hidden><canvas tabindex="0" aria-label="Снимок с рамкой. Стрелки двигают рамку, плюс и минус меняют размер" style="display:block;max-width:100%;margin-top:8px;border-radius:6px;cursor:move;touch-action:none"></canvas>' +
    '<label class="dim" style="display:flex;align-items:center;gap:8px;margin-top:8px">Размер рамки<input type="range" min="8" max="100" style="flex:1;accent-color:var(--accent)"></label></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button data-do="save" class="on" hidden>Сохранить портрет</button><button data-do="close">Отмена</button></div>';
  const $ = s => box.querySelector(s);
  const input = $('input[type=file]'), canvas = $('canvas'), size = $('input[type=range]'), note = $('[data-note]');
  const save = $('[data-do=save]');
  let image = null, frame = null, done = () => {};

  const say = text => { note.textContent = text; };
  // высота рамки в пикселях снимка: доля от самой большой, что помещается
  const full = () => Math.min(image.height, image.width * HEIGHT / WIDTH);
  function place(cx, cy) {
    const h = full() * size.value / 100, w = h * WIDTH / HEIGHT;
    frame = { w, h, x: Math.max(0, Math.min(image.width - w, cx - w / 2)), y: Math.max(0, Math.min(image.height - h, cy - h / 2)) };
    draw();
  }
  const center = () => [frame.x + frame.w / 2, frame.y + frame.h / 2];
  function draw() {
    const g = canvas.getContext('2d'), k = canvas.width / image.width;
    g.drawImage(image, 0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.beginPath();
    g.rect(0, 0, canvas.width, canvas.height);
    g.rect(frame.x * k, frame.y * k, frame.w * k, frame.h * k);
    g.fill('evenodd');
    g.strokeStyle = getComputedStyle(box).getPropertyValue('--accent');
    g.lineWidth = 3;
    g.strokeRect(frame.x * k, frame.y * k, frame.w * k, frame.h * k);
  }

  async function show(blob) {
    try { image = await createImageBitmap(blob); }
    catch { return say('Не получилось открыть этот файл. Подходят PNG, JPG и BMP.'); }
    canvas.width = Math.min(1280, image.width);
    canvas.height = Math.round(canvas.width * image.height / image.width);
    size.value = 60;
    $('[data-crop]').hidden = save.hidden = false;
    say('Перетащите рамку на лицо и подберите размер.');
    place(image.width / 2, image.height / 2);
  }

  async function last() {
    say('Ищу снимок…');
    try {
      const r = await fetch('/research/lastshot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (!r.ok) return say('Снимков игры не нашлось. Нажмите в игре F10 или выберите файл.');
      await show(await r.blob());
    } catch { say('Нет связи с программой.'); }
  }

  async function send(data) {
    const r = await fetch('/portrait', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    if (!r.ok) throw new Error(r.status);
  }

  function close() {
    box.hidden = true; image = null; input.value = ''; say('');
    $('[data-crop]').hidden = save.hidden = true;
  }

  box.addEventListener('click', async e => {
    const act = e.target.dataset.do;
    if (act === 'last') last();
    if (act === 'pick') input.click();
    if (act === 'close') close();
    if (act === 'save') {
      const out = document.createElement('canvas');
      out.width = WIDTH; out.height = HEIGHT;
      const g = out.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, WIDTH, HEIGHT);
      try { await send({ image: out.toDataURL('image/jpeg', 0.9) }); close(); done(); }
      catch { say('Не получилось сохранить портрет.'); }
    }
  });
  input.addEventListener('change', () => { if (input.files[0]) show(input.files[0]); });
  size.addEventListener('input', () => place(...center()));

  const point = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * image.width / r.width, (e.clientY - r.top) * image.height / r.height];
  };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); place(...point(e)); });
  canvas.addEventListener('pointermove', e => { if (canvas.hasPointerCapture(e.pointerId)) place(...point(e)); });
  canvas.addEventListener('keydown', e => {
    const step = image.width / 100, move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    const zoom = { '+': 2, '=': 2, '-': -2 }[e.key];
    if (!move && !zoom) return;
    e.preventDefault();
    const [x, y] = center();
    if (zoom) size.value = Number(size.value) + zoom;
    place(x + (move ? move[0] : 0), y + (move ? move[1] : 0));
  });

  return {
    box,
    open(saved) { done = saved; box.hidden = false; box.scrollIntoView({ block: 'nearest' }); $('[data-do=last]').focus(); },
    async remove(saved) {
      if (!confirm('Убрать портрет командира? Снимок в папке игры останется.')) return;
      try { await send({ remove: true }); saved(); } catch {}
    }
  };
})();
