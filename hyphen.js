// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Мягкие переносы в русских абзацах: без них выровненный по ширине текст в узком окне идёт с большими пробелами.
(() => {
  const vowel = c => /[аеёиоуыэюя]/i.test(c || '');
  const hyphenate = word => {
    let out = word.slice(0, 2);
    for (let i = 2; i < word.length; i++) {
      const a = word[i - 1], b = word[i];
      const here = i < word.length - 1 && !/[йьъы]/i.test(b) && /[аеёиоуыэюя]/i.test(word.slice(0, i)) && /[аеёиоуыэюя]/i.test(word.slice(i)) &&
        (/[йьъ]/i.test(a) || (vowel(a) ? vowel(b) || vowel(word[i + 1]) : !vowel(b) && vowel(word[i - 2])));
      out += (here ? '\u00AD' : '') + b;
    }
    return out;
  };
  const apply = (block, min) => {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const parent = node.parentElement;
      if (node.data.includes('\u00AD') || parent.closest('button, select, textarea, script, style, svg, .copy') || parent.textContent.length < min) continue;
      const next = node.data.replace(/[А-Яа-яЁё]{5,}/g, hyphenate);
      if (next !== node.data) node.data = next;
    }
  };
  // вне самой программы (о программе, поддержка) переносы нужны во всех абзацах
  if (!document.getElementById('tabs')) for (const block of document.querySelectorAll('p, li')) apply(block, 0);
  else {
    const help = document.getElementById('help');
    if (help) for (const block of help.querySelectorAll('p, li')) apply(block, 0);
    // «Корабль» и «Командир» перерисовываются по ходу игры, поэтому следим за изменениями; короткие подписи не трогаем
    document.head.insertAdjacentHTML('beforeend', `<style>
      #ship, #commander { text-align: justify; }
      #ship h2, #ship h3, #commander h2, #commander h3, #ship .pill, #commander .pill, #ship summary, #commander summary { text-align: left; }
      #ship div.dim, #commander div.dim { text-align: justify; }
      #ship span, #commander span { text-align: left; }
      #ship label, #ship :has(> b), #commander :has(> b) { text-align: left !important; }
    </style>`);
    for (const id of ['ship', 'commander']) {
      const box = document.getElementById(id);
      if (!box) continue;
      apply(box, 45);
      new MutationObserver(() => apply(box, 45)).observe(box, { childList: true, subtree: true });
    }
  }
  // в скопированном тексте переносов быть не должно
  document.addEventListener('copy', e => {
    const text = String(getSelection());
    if (!text.includes('\u00AD')) return;
    e.clipboardData.setData('text/plain', text.replaceAll('\u00AD', ''));
    e.preventDefault();
  });
})();