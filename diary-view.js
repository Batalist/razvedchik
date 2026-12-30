// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Как запись дневника выглядит: оформление текста, карта маршрута, перенос в Inara, файлы и текст для чата.
window.DiaryView = (() => {
  const num = n => Math.round(n).toLocaleString('ru-RU');
  const many = (n, one, few, lots) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? lots : b === 1 ? one : b > 1 && b < 5 ? few : lots; };
  // дата по календарю игры: время UTC, год на 1286 больше нашего
  const gameDate = v => { const d = new Date(v); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + ' ' + (d.getUTCFullYear() + 1286) + ' года'; };
  // название системы в заголовке не рвётся на дефисе
  const heading = s => esc(s || 'Без названия').replace(/-/g, '\u2011');
  const inaraSystem = name => 'https://inara.cz/elite/starsystem/?search=' + encodeURIComponent(name);

  /* ---------- разбор текста ---------- */
  const capital = s => s && s === s.toUpperCase() && s.length <= 80 && (s.match(/[А-ЯЁ]/g) || []).length > 2;
  // «НОВОСТИ GALNET» спокойнее читается как «Новости GalNet»
  const calm = s => (s[0] + s.slice(1).toLowerCase()).replace(/galnet/gi, 'GalNet').replace(/inara/gi, 'Inara');
  function parse(text) {
    const out = [];
    let last = null;
    const add = (type, line) => { if (last && last.type === type) last.lines.push(line); else out.push(last = { type, lines: [line] }); };
    for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
      const line = raw.trim();
      let m;
      if (!line) last = null;
      else if ((m = /^#{1,3}\s+(.+)$/.exec(line))) { out.push({ type: 'head', lines: [m[1]] }); last = null; }
      else if (capital(line)) { out.push({ type: 'head', lines: [calm(line)] }); last = null; }
      else if ((m = /^(?:[—–\-•*])\s+(.+)$/.exec(line))) add('list', m[1]);
      else if ((m = /^(\d\d\.\d\d(?:\.\d{2,4})? \d\d:\d\d) · (.+)$/.exec(line))) add('time', [m[1], m[2]]);
      else if (/^Путь: .+ → /.test(line)) {
        // у длинного пути середина опущена, а число систем стоит в скобках
        const total = /\s*\(всего отрезков: (\d+)\)\.?$/.exec(line);
        out.push({ type: 'way', total: total ? +total[1] : 0, lines: line.slice(6, total ? total.index : undefined).replace(/\.$/, '').split(' → ').map(s => s.trim()) }); last = null;
      }
      else add('text', line);
    }
    return out;
  }
  // названия систем, которые в этой записи можно сделать ссылками
  function systems(text, card) {
    const names = new Set();
    for (const b of parse(text)) if (b.type === 'way') for (const s of b.lines) if (!/^[.…]+$/.test(s)) names.add(s);
    if (card) { for (const p of card.path) names.add(p[2]); for (const b of card.best) names.add(b.system); }
    return [...names].filter(s => s && s.length > 2 && s.length < 60);
  }
  const quote = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // link(имя) возвращает разметку ссылки; имена внутри других слов не трогаются
  function inline(names, link) {
    const find = names.length ? new RegExp('(?<![\\wА-Яа-яЁё])(' + names.map(esc).sort((a, b) => b.length - a.length).map(quote).join('|') + ')(?![\\wА-Яа-яЁё-])', 'g') : null;
    return s => {
      let v = esc(s);
      if (find) v = v.replace(find, m => link(m));
      return v.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    };
  }

  // запись внутри программы: названия систем открывают карту
  function html(text, card) {
    const f = inline(systems(text, card), m => '<button type="button" class="dv-sys" data-system="' + m + '" title="Показать на карте">' + m + '</button>');
    return parse(text).map(b => b.type === 'head' ? '<h3>' + f(b.lines[0]) + '</h3>'
      : b.type === 'list' ? '<ul>' + b.lines.map(x => '<li>' + f(x) + '</li>').join('') + '</ul>'
      : b.type === 'time' ? '<ol class="dv-time">' + b.lines.map(x => '<li><time>' + esc(x[0]) + '</time><span>' + f(x[1]) + '</span></li>').join('') + '</ol>'
      : b.type === 'way' ? (b.lines.length > 6
        ? '<details class="dv-way"><summary>' + esc(b.lines[0]) + ' → ' + esc(b.lines[b.lines.length - 1]) + '<small>весь путь: ' + num(b.total || b.lines.length) + ' ' + many(b.total || b.lines.length, 'система', 'системы', 'систем') + '</small></summary><p>' + b.lines.map(f).join(' → ') + '</p></details>'
        : '<p>Путь: ' + b.lines.map(f).join(' → ') + '</p>')
      : '<p>' + b.lines.map(f).join('<br>') + '</p>').join('');
  }
  // простая разметка для чужих редакторов: только заголовки, абзацы, списки и ссылки
  function simple(text, card) {
    const f = inline(systems(text, card), m => '<a href="' + esc(inaraSystem(m.replace(/&#39;/g, "'").replace(/&amp;/g, '&'))) + '">' + m + '</a>');
    return parse(text).map(b => b.type === 'head' ? '<h3>' + f(b.lines[0]) + '</h3>'
      : b.type === 'list' ? '<ul>' + b.lines.map(x => '<li>' + f(x) + '</li>').join('') + '</ul>'
      : b.type === 'time' ? '<ul>' + b.lines.map(x => '<li>' + esc(x[0]) + ' · ' + f(x[1]) + '</li>').join('') + '</ul>'
      : b.type === 'way' ? '<p>Путь: ' + b.lines.map(f).join(' → ') + '</p>'
      : '<p>' + b.lines.map(f).join('<br>') + '</p>').join('');
  }
  const markdown = text => parse(text).map(b => b.type === 'head' ? '## ' + b.lines[0]
    : b.type === 'list' ? b.lines.map(x => '- ' + x).join('\n')
    : b.type === 'time' ? b.lines.map(x => '- ' + x[0] + ' · ' + x[1]).join('\n')
    : b.type === 'way' ? 'Путь: ' + b.lines.join(' → ') : b.lines.join('  \n')).join('\n\n');

  /* ---------- цифры и карта ---------- */
  function numbers(c) {
    if (!c) return [];
    return [[c.jumps, many(c.jumps, 'прыжок', 'прыжка', 'прыжков')], [c.ly, 'св. лет'], [c.fresh, many(c.fresh, 'первооткрытие', 'первооткрытия', 'первооткрытий')], [c.mapped, many(c.mapped, 'карта поверхности', 'карты поверхности', 'карт поверхности')],
      [c.samples, many(c.samples, 'образец', 'образца', 'образцов')], [c.landings, many(c.landings, 'посадка', 'посадки', 'посадок')], [c.earned, 'кредитов за данные']].filter(x => x[0]).map(([n, label]) => [num(n), label]);
  }
  // вид на галактику сверху: x вправо, z вверх, как на карте игры
  function map(card, big) {
    const path = card ? card.path : [];
    if (path.length < 2) return '';
    const all = path.concat(card.marks), xs = all.map(p => p[0]), zs = all.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), W = 600, pad = big ? 26 : 34;
    const H = Math.max(big ? 200 : 260, Math.min(big ? 380 : 420, (z1 - z0) / (x1 - x0 || 1) * (W - 2 * pad) + 2 * pad));
    const k = Math.min((W - 2 * pad) / (x1 - x0 || 1), (H - 2 * pad) / (z1 - z0 || 1));
    const at = p => [(W / 2 + (p[0] - (x0 + x1) / 2) * k).toFixed(1), (H / 2 - (p[1] - (z0 + z1) / 2) * k).toFixed(1)];
    const r = big ? 1 : 1.9, color = { bio: '--bio', star: '--dv-star', world: '--dv-world' };
    // сетка с круглым шагом: по ней виден размах пути
    const raw = 110 / k, unit = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(x => x * unit).find(x => x >= raw) || raw;
    let grid = '';
    for (let x = W / 2 % (step * k); x < W; x += step * k) grid += 'M' + x.toFixed(1) + ' 0V' + H.toFixed(0);
    for (let y = H / 2 % (step * k); y < H; y += step * k) grid += 'M0 ' + y.toFixed(1) + 'H' + W;
    const dot = (p, size, style, label) => { const [x, y] = at(p); return '<circle cx="' + x + '" cy="' + y + '" r="' + size * r + '" style="' + style + '"><title>' + esc(label) + '</title></circle>'; };
    const svg = '<svg viewBox="0 0 ' + W + ' ' + H.toFixed(0) + '" role="img" aria-label="' + esc('Маршрут сверху: ' + card.first + ' → ' + card.last) + '"><path d="' + grid + '" style="stroke:var(--line);stroke-width:1;opacity:.55;fill:none"/>' +
      '<polyline points="' + path.map(p => at(p).join(',')).join(' ') + '" style="fill:none;stroke:var(--accent);stroke-width:' + 1.8 * r + ';stroke-linejoin:round;opacity:.75"/>' +
      (path.length <= 60 ? path.slice(1, -1).map(p => dot(p, 2.2, 'fill:var(--accent)', p[2])).join('') : '') +
      card.marks.map(m => dot(m, 4.2, 'fill:var(' + (color[m[3]] || '--dv-world') + ');stroke:var(--bg);stroke-width:1.5', m[2])).join('') +
      dot(path[0], 5, 'fill:var(--bg);stroke:var(--accent);stroke-width:' + 2 * r, 'Начало: ' + card.first) + dot(path[path.length - 1], 5.5, 'fill:var(--accent);stroke:var(--bg);stroke-width:1.5', 'Конец: ' + card.last) + '</svg>';
    if (!big) return svg;
    const has = kind => card.marks.some(m => m[3] === kind), key = (style, label) => '<span><i style="' + style + '"></i>' + label + '</span>';
    return '<figure class="dv-map">' + svg + '<figcaption>' + key('border:2px solid var(--accent)', 'начало') + key('background:var(--accent)', 'конец') + (has('world') ? key('background:var(--dv-world)', 'планеты') : '') + (has('star') ? key('background:var(--dv-star)', 'звёзды') : '') +
      (has('bio') ? key('background:var(--bio)', 'биология') : '') + '<span class="dv-scale">клетка — ' + (step < 10 ? step.toLocaleString('ru-RU') : num(step)) + ' св. лет</span></figcaption></figure>';
  }

  /* ---------- буфер обмена ---------- */
  function select(node) {
    const s = getSelection(), r = document.createRange();
    r.selectNodeContents(node); s.removeAllRanges(); s.addRange(r);
    const ok = document.execCommand('copy');
    s.removeAllRanges();
    return ok;
  }
  // запасной способ нужен, если браузер не дал доступ к буферу
  async function copy(text, rich) {
    try {
      if (!rich) await navigator.clipboard.writeText(text);
      else await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([rich], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      return true;
    } catch {}
    const n = document.createElement('div');
    n.style.cssText = 'position:fixed;left:-9999px;top:0;white-space:' + (rich ? 'normal' : 'pre-wrap');
    if (rich) n.innerHTML = rich; else n.textContent = text;
    document.body.append(n);
    const ok = select(n);
    n.remove();
    return ok;
  }
  const inara = x => copy(plain(x), simple(x.text, x.card));
  // тот же текст без знаков разметки
  const plain = x => parse(x.text).map(b => b.type === 'time' ? b.lines.map(l => l[0] + ' · ' + l[1]).join('\n') : b.type === 'way' ? 'Путь: ' + b.lines.join(' → ') : b.type === 'list' ? b.lines.map(l => '— ' + l).join('\n') : b.type === 'head' ? b.lines[0] : b.lines.join('\n')).join('\n\n').replace(/\*\*(.+?)\*\*/g, '$1');

  // короткое сообщение для чата: не длиннее 2000 знаков
  function discord(x) {
    const c = x.card, out = ['**' + (x.title || 'Запись') + '**', gameDate(x.created)];
    if (c) {
      if (c.jumps) out.push('Маршрут: ' + c.first + ' → ' + c.last);
      const n = numbers(c).slice(0, 5).map(v => v[0] + ' ' + v[1]).join(' · ');
      if (n) out.push(n);
      if (c.best.length) out.push('', '**Находки**', ...c.best.map(b => '- ' + b.name + ': ' + b.what + (b.fresh ? ' (первооткрытие)' : '')));
    }
    // к цифрам добавляется рассказ, если он в записи есть
    const story = parse(x.text.replace(/\n*(?:НОВОСТИ GALNET|КОММЕНТАРИЙ ШТУРМАНА)\n[\s\S]*$/, '')).filter(b => b.type === 'text' && b.lines.join(' ').length > 140 && !/^(Прыжков|Открыто|Полностью|Картограф|Топливо|Корпус)/.test(b.lines[0])).map(b => b.lines.join(' '));
    const link = x.inara ? '\n\nЦеликом: ' + x.inara.url : '';
    let text = out.join('\n');
    for (const p of story) if ((text + p + link).length < 1500) text += '\n\n' + p;
    return (text + link).slice(0, 2000);
  }

  /* ---------- файлы ---------- */
  function save(name, body, type) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: type + ';charset=utf-8' }));
    link.download = name.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }
  const asData = async url => {
    const r = await fetch(url);
    if (!r.ok) return '';
    const blob = await r.blob();
    return new Promise(done => { const f = new FileReader(); f.onload = () => done(f.result); f.onerror = () => done(''); f.readAsDataURL(blob); });
  };
  const day = () => new Date().toLocaleDateString('sv-SE');
  const nameOf = (list, tail) => (list.length === 1 ? list[0].title || 'Запись' : 'Дневник Разведчика ' + day()) + tail;
  // txt понятен Блокноту и Word: старые записи сверху
  const txt = list => save(nameOf(list, '.txt'), '\ufeff' + list.slice().reverse().map(x => (x.title || 'Без названия') + '\n' + gameDate(x.created) + '\n\n' + plain(x)).join('\n\n' + '-'.repeat(40) + '\n\n').replace(/\n/g, '\r\n') + '\r\n', 'text/plain');
  const md = list => save(nameOf(list, '.md'), list.slice().reverse().map(x => '# ' + (x.title || 'Без названия') + '\n\n' + gameDate(x.created) + '\n\n' + markdown(x.text)).join('\n\n---\n\n') + '\n', 'text/markdown');

  const PAGE = ':root{--bg:#0b0f14;--card:#141b23;--line:#243140;--text:#dbe6f0;--dim:#9aadc0;--accent:#ff9a2e;--bio:#5fd38d;--dv-star:#8fc7ff;--dv-world:#ffe08a}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.6 "Segoe UI",system-ui,sans-serif}main{max-width:820px;margin:0 auto;padding:32px 20px 48px}article+article{margin-top:56px;border-top:1px solid var(--line);padding-top:40px}h1{font-size:clamp(24px,5vw,36px);line-height:1.2;margin:0 0 6px;text-wrap:balance}h3{color:var(--accent);font-size:19px;margin:28px 0 6px}p{margin:0 0 12px;overflow-wrap:anywhere}li{overflow-wrap:anywhere}a{color:var(--accent)}.date{color:var(--dim)}.nums{display:flex;flex-wrap:wrap;gap:8px 28px;margin:20px 0}.nums b{display:block;font-size:24px;line-height:1.2}.nums span{color:var(--dim);font-size:14px}figure{margin:20px 0}svg{display:block;width:100%;height:auto;background:var(--card);border-radius:12px}figcaption{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--dim);font-size:14px;margin-top:6px}figcaption i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;box-sizing:border-box}img{display:block;width:100%;border-radius:12px}footer{margin-top:48px;color:var(--dim);font-size:14px}@media print{:root{--bg:#fff;--card:#f3f5f7;--line:#ccd3da;--text:#111;--dim:#555;--accent:#b35c00;--bio:#1c7a45;--dv-star:#2b6cb0;--dv-world:#a87c00}article{break-before:page}article:first-of-type{break-before:auto}figure{break-inside:avoid}}';
  // одна страница со всем внутри: картинки и карта зашиты в файл, интернет не нужен
  async function page(list) {
    const parts = [];
    for (const x of list) {
      const shots = [];
      for (const p of x.photos || []) { const data = await asData('/diary/image?id=' + encodeURIComponent(p.id)); if (data) shots.push('<figure><img src="' + data + '" alt="' + esc(p.place || 'Снимок из игры') + '">' + (p.place ? '<figcaption>' + esc(p.place) + '</figcaption>' : '') + '</figure>'); }
      parts.push('<article><h1>' + heading(x.title) + '</h1><div class="date">' + gameDate(x.created) + '</div>' + (x.card ? '<div class="nums">' + numbers(x.card).map(v => '<div><b>' + v[0] + '</b><span>' + v[1] + '</span></div>').join('') + '</div>' + map(x.card, true) : '') + (shots[0] || '') + simple(x.text, x.card) + shots.slice(1).join('') + '</article>');
    }
    save(nameOf(list, '.html'), '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(list.length === 1 ? list[0].title || 'Запись' : 'Дневник командира') + '</title><style>' + PAGE + '</style></head><body><main>' + parts.join('') + '<footer>Составлено в программе «Разведчик» по журналам игры.</footer></main></body></html>', 'text/html');
  }

  return { num, many, gameDate, heading, parse, html, plain, numbers, map, copy, inara, discord, txt, md, page };
})();
