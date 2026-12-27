// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Источники для раздела «Исследования»: новости игры и разработчиков, вики и EDSM. Только чтение.

const AGENT = 'Razvedchik (+https://github.com/Batalist/razvedchik)';
const GALNET = 'https://cms.zaonce.net/en-GB/jsonapi/node/galnet_article';
const NEWS = 'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=359320&count=40&maxlength=0&feeds=steam_community_announcements';
const WIKI = 'https://elite-dangerous.fandom.com';
const EDSM = 'https://www.edsm.net';

async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': AGENT } });
  if (!r.ok) throw new Error('источник ответил ' + r.status);
  return r.json();
}

const plain = s => String(s || '').replace(/<[^>]+>|\[\/?[a-z*][^\]]*\]|\{STEAM_CLAN_IMAGE\}\S+/gi, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;|&#34;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/\s+/g, ' ').trim();
const words = q => String(q || '').split(/[^\p{L}\p{N}-]+/u).filter(w => w.length > 2).slice(0, 4);

// кусок длинного текста вокруг первого из искомых слов
function around(text, query, size) {
  const low = text.toLowerCase();
  const at = words(query).map(w => low.indexOf(w.toLowerCase())).find(i => i > 0) ?? 0;
  const from = Math.max(0, at - size / 4);
  return (from ? '…' : '') + text.slice(from, from + size) + (from + size < text.length ? '…' : '');
}

async function galnetList(query, limit, size = 800) {
  const p = new URLSearchParams({ sort: '-published_at', 'page[limit]': String(limit) });
  words(query).forEach((w, i) => {
    p.set(`filter[w${i}][condition][path]`, 'body.value');
    p.set(`filter[w${i}][condition][operator]`, 'CONTAINS');
    p.set(`filter[w${i}][condition][value]`, w);
  });
  const list = (await get(GALNET + '?' + p)).data || [];
  return list.map(x => ({
    id: x.id, published: x.attributes.published_at, title: x.attributes.title, date: x.attributes.field_galnet_date,
    url: 'https://community.elitedangerous.com/galnet/uid/' + x.attributes.field_galnet_guid,
    text: around(plain((x.attributes.body || {}).value), query, size)
  }));
}

async function galnet({ query }) {
  const found = (await galnetList(query, 4)).map(({ id, published, ...x }) => x);
  return { data: found.length ? found : 'В GalNet по этим словам ничего нет.', sources: found.map(x => ({ title: 'GalNet ' + x.date + ': ' + x.title, url: x.url })) };
}

async function devNews({ query }) {
  const list = ((await get(NEWS)).appnews || {}).newsitems || [], need = words(query).map(w => w.toLowerCase());
  const scored = list.map(n => {
    const text = plain(n.contents), low = (n.title + ' ' + text).toLowerCase();
    return { n, text, score: need.filter(w => low.includes(w)).length };
  });
  const hits = (need.length ? scored.filter(x => x.score) : scored).sort((a, b) => b.score - a.score || b.n.date - a.n.date).slice(0, 3);
  const found = hits.map(x => ({ title: x.n.title, date: new Date(x.n.date * 1000).toISOString().slice(0, 10), url: x.n.url, text: around(x.text, query, 900) }));
  return { data: found.length ? found : 'В свежих новостях разработчиков по этим словам ничего нет.', sources: found.map(x => ({ title: x.date + ': ' + x.title, url: x.url })) };
}

// разметка вики превращается в обычный текст
function unwiki(text) {
  let s = String(text).replace(/<!--[\s\S]*?-->|<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<gallery[\s\S]*?<\/gallery>/gi, '');
  for (let i = 0; i < 4; i++) s = s.replace(/\{\{[^{}]*\}\}|\{\|[^{}]*?\|\}/g, ' ');
  s = s.replace(/\[\[(?:File|Image|Category|Файл|Категория):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]/gi, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\/\/\S+ ([^\]]*)\]/g, '$1');
  return plain(s.replace(/'{2,}|={2,}/g, ' '));
}

async function wiki({ query }) {
  const search = await get(WIKI + '/api.php?action=query&list=search&format=json&srlimit=3&srsearch=' + encodeURIComponent(String(query).slice(0, 120)));
  const found = [];
  for (const hit of ((search.query || {}).search || []).slice(0, 2)) {
    const page = await get(WIKI + '/api.php?action=parse&prop=wikitext&format=json&redirects=1&page=' + encodeURIComponent(hit.title));
    const text = unwiki(((page.parse || {}).wikitext || {})['*'] || '');
    if (text) found.push({ title: hit.title, url: WIKI + '/wiki/' + encodeURIComponent(hit.title.replace(/ /g, '_')), text: around(text, query, found.length ? 1000 : 2200) });
  }
  return { data: found.length ? found : 'В вики по этим словам ничего нет.', sources: found.map(x => ({ title: 'Вики: ' + x.title, url: x.url })) };
}

const distance = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 10) / 10;
const lookup = name => get(EDSM + '/api-v1/system?showCoordinates=1&showId=1&showInformation=1&showPrimaryStar=1&showPermit=1&systemName=' + encodeURIComponent(String(name).slice(0, 80)));
const page = s => EDSM + '/en/system/id/' + s.id + '/name/' + encodeURIComponent(s.name);

// here — сведения о командире: { pos: [x,y,z], jump }
const travel = (coords, here) => {
  if (!coords || !here.pos) return {};
  const ly = distance(coords, { x: here.pos[0], y: here.pos[1], z: here.pos[2] });
  return { distance_from_commander_ly: ly, approx_jumps: here.jump ? Math.ceil(ly / (here.jump * 0.9)) : undefined };
};

async function system({ name }, here) {
  const s = await lookup(name);
  if (!s || !s.name) return { data: 'Системы «' + name + '» в EDSM нет. Проверьте название на английском.', sources: [] };
  const q = '?systemName=' + encodeURIComponent(s.name);
  const [bodies, stations] = await Promise.all([
    get(EDSM + '/api-system-v1/bodies' + q).catch(() => ({})),
    get(EDSM + '/api-system-v1/stations' + q).catch(() => ({}))
  ]);
  const info = travel(s.coords, here);
  return {
    data: {
      name: s.name, coords: s.coords, ...info, permit_required: s.requirePermit ? s.permitName || true : false,
      primary_star: s.primaryStar, information: s.information,
      bodies_known: (bodies.bodies || []).length,
      bodies: (bodies.bodies || []).slice(0, 25).map(b => [b.name, b.subType, b.distanceToArrival != null ? Math.round(b.distanceToArrival) + ' ls' : '', b.isLandable ? 'landable' : ''].filter(Boolean).join(', ')),
      stations: (stations.stations || []).filter(x => x.type !== 'Fleet Carrier').slice(0, 12).map(x => [x.name, x.type, Math.round(x.distanceToArrival || 0) + ' ls'].join(', '))
    },
    sources: [{ title: 'EDSM: ' + s.name, url: page(s) }],
    systems: [{ name: s.name, distance: info.distance_from_commander_ly, jumps: info.approx_jumps }]
  };
}

async function nearby({ name, radius }) {
  const r = Math.max(5, Math.min(50, Number(radius) || 20));
  const list = await get(EDSM + '/api-v1/sphere-systems?showPrimaryStar=1&radius=' + r + '&systemName=' + encodeURIComponent(String(name).slice(0, 80)));
  const found = (Array.isArray(list) ? list : []).sort((a, b) => a.distance - b.distance).slice(0, 25)
    .map(x => ({ name: x.name, ly: x.distance, bodies: x.bodyCount, star: (x.primaryStar || {}).type, scoopable: (x.primaryStar || {}).isScoopable }));
  return { data: found.length ? { radius_ly: r, systems: found } : 'EDSM не нашёл систем рядом с «' + name + '».', sources: found.length ? [{ title: 'EDSM: системы рядом с ' + name, url: EDSM + '/en/search/systems' }] : [] };
}

async function route({ to, from }, here) {
  const end = await lookup(to);
  if (!end || !end.coords) return { data: 'Системы «' + to + '» с координатами в EDSM нет.', sources: [] };
  let start = here.pos && { x: here.pos[0], y: here.pos[1], z: here.pos[2] }, title = here.system || 'текущее место';
  if (from) {
    const s = await lookup(from);
    if (!s || !s.coords) return { data: 'Системы «' + from + '» с координатами в EDSM нет.', sources: [] };
    start = s.coords; title = s.name;
  }
  if (!start) return { data: 'Текущее место командира неизвестно.', sources: [] };
  const ly = distance(start, end.coords), jumps = here.jump ? Math.ceil(ly / (here.jump * 0.9)) : undefined;
  return {
    data: { from: title, to: end.name, distance_ly: ly, ship_jump_range_ly: here.jump, approx_jumps: jumps, note: 'оценка по прямой без нейтронных звёзд и ускорителей', permit_required: !!end.requirePermit },
    sources: [{ title: 'EDSM: ' + end.name, url: page(end) }],
    systems: [{ name: end.name, distance: from ? undefined : ly, jumps: from ? undefined : jumps }]
  };
}

const text = (description) => ({ type: 'string', description });
const TOOLS = {
  search_wiki: { run: wiki, step: 'Читаю вики', description: 'Поиск по англоязычной вики игры Elite Dangerous: лор, тайны, инженеры, корабли, модули, механики, гайды.', parameters: { type: 'object', properties: { query: text('короткий запрос по-английски') }, required: ['query'] } },
  search_galnet: { run: galnet, step: 'Листаю GalNet', description: 'Поиск по GalNet — официальным внутриигровым новостям от разработчиков: сюжетные события и зацепки загадок. Возвращает свежие статьи, содержащие все слова запроса.', parameters: { type: 'object', properties: { query: text('1-2 слова по-английски, например имя или название') }, required: ['query'] } },
  search_dev_news: { run: devNews, step: 'Смотрю новости разработчиков', description: 'Свежие официальные новости и заметки об обновлениях от разработчиков Frontier: патчи, общественные цели, новые корабли и функции.', parameters: { type: 'object', properties: { query: text('слова по-английски, можно пустую строку для последних новостей') }, required: ['query'] } },
  system_info: { run: system, step: 'Изучаю систему в EDSM', description: 'Сведения о звёздной системе из EDSM: координаты, расстояние от командира, звезда, планеты, станции, нужен ли пропуск.', parameters: { type: 'object', properties: { name: text('название системы как в игре') }, required: ['name'] } },
  nearby_systems: { run: nearby, step: 'Ищу системы по соседству', description: 'Известные EDSM системы вокруг указанной системы в радиусе до 50 световых лет.', parameters: { type: 'object', properties: { name: text('центральная система'), radius: { type: 'number', description: 'радиус в световых годах, 5-50' } }, required: ['name'] } },
  plan_route: { run: route, step: 'Считаю расстояние', description: 'Расстояние по прямой и примерное число прыжков корабля командира до системы.', parameters: { type: 'object', properties: { to: text('система назначения'), from: text('начальная система; не указывать, если считать от командира') }, required: ['to'] } }
};

module.exports = { TOOLS, galnetList };
