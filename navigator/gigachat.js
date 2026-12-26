// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Связь с GigaChat для штурмана и переводов. Ключ и выбранная модель лежат только в этой папке.
const fs = require('fs'), path = require('path'), http = require('http'), https = require('https'), tls = require('tls'), crypto = require('crypto');

const KEY_FILE = path.join(__dirname, 'gigachat.key');
const CONFIG = path.join(__dirname, 'config.json');
const OAUTH = process.env.ED_AI_OAUTH || 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth';
const API = process.env.ED_AI_URL || 'https://api.giga.chat/v1';
const MODELS = ['GigaChat-2', 'GigaChat-2-Pro', 'GigaChat-2-Max'];

// Российский корневой сертификат нужен только этим запросам; в Windows ничего не устанавливается.
const ca = [...tls.rootCertificates, ...(tls.getCACertificates ? tls.getCACertificates('system') : [])];
for (const f of ['root.pem', 'sub.pem']) try { ca.push(fs.readFileSync(path.join(__dirname, 'certs', f), 'utf8')); } catch {}

let token = '', expires = 0, status = '', used = '', model = MODELS[0];
try { const c = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); if (MODELS.includes(c.model)) model = c.model; } catch {}

const readKey = () => { try { return fs.readFileSync(KEY_FILE, 'utf8').trim(); } catch { return ''; } };

function request(url, options, body) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.request(url, { ...options, ca, timeout: 25000 }, res => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', c => { text += c; if (text.length > 1e6) req.destroy(); });
      res.on('end', () => {
        let data = {};
        try { data = JSON.parse(text); } catch {}
        if (res.statusCode === 200) return resolve(data);
        reject(Object.assign(new Error(String(data.message || res.statusCode)), { code: res.statusCode }));
      });
    });
    req.on('timeout', () => req.destroy(new Error('GigaChat не ответил вовремя')));
    req.on('error', reject);
    req.end(body);
  });
}

async function auth() {
  if (token && Date.now() < expires - 60000) return token;
  const key = readKey();
  if (!key) throw Object.assign(new Error('нет ключа'), { code: 'nokey' });
  const r = await request(OAUTH, { method: 'POST', headers: {
    authorization: 'Basic ' + key, rquid: crypto.randomUUID(),
    'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' } }, 'scope=GIGACHAT_API_PERS');
  token = r.access_token; expires = r.expires_at;
  return token;
}

async function complete(messages, temperature, max_tokens) {
  const call = async name => {
    const r = await request(API + '/chat/completions', { method: 'POST', headers: {
      authorization: 'Bearer ' + await auth(), 'content-type': 'application/json', accept: 'application/json' } },
      JSON.stringify({ model: name, messages, max_tokens, temperature }));
    used = name;
    return String(r.choices[0].message.content || '');
  };
  try { return await call(model); }
  catch (e) {
    if (e.code === 401) { token = ''; return await call(model); }
    // у старшей модели кончился лимит или она недоступна: берём младшую
    if ([402, 403, 404].includes(e.code) && model !== MODELS[0]) return await call(MODELS[0]);
    throw e;
  }
}

const explain = e => e.code === 'nokey' ? 'Сначала вставьте ключ GigaChat.' :
  e.code === 400 || e.code === 401 ? 'Ключ GigaChat не подошёл. Проверьте его.' :
  e.code === 402 ? 'Лимит GigaChat закончился.' :
  e.code === 429 ? 'GigaChat занят, попробуйте чуть позже.' : 'Нет связи с GigaChat.';

const info = () => ({ hasKey: !!readKey(), model, status });

async function check() {
  try {
    await complete([{ role: 'user', content: 'Ответь одним словом: готов' }], 0.1, 20);
    status = 'Связь есть, модель ' + used + '.';
  } catch (e) { status = explain(e); }
  return info();
}

function setKey(value) {
  const key = String(value || '').replace(/^\s*Basic\s+/i, '').trim();
  if (!/^[A-Za-z0-9+/=_-]{20,500}$/.test(key)) return false;
  fs.writeFileSync(KEY_FILE, key);
  token = ''; status = '';
  return true;
}
function removeKey() {
  try { fs.unlinkSync(KEY_FILE); } catch {}
  token = ''; status = '';
}
function setModel(name) {
  if (!MODELS.includes(name)) return;
  model = name; status = '';
  fs.writeFileSync(CONFIG, JSON.stringify({ model }));
}

module.exports = {
  info, check, setKey, removeKey, setModel,
  // рассказ штурмана и перевод; без ключа возвращают null
  story: () => readKey() ? m => complete(m, 0.8, 900) : null,
  writer: () => readKey() ? m => complete(m, 0.1, 1200) : null
};
