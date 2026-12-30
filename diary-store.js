// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Хранение дневника: записи, корзина, заметки, названия экспедиций и снимки. Всё лежит только на этом компьютере.
const fs = require('fs'), path = require('path');

const FILE = path.join(__dirname, 'diary.json');
const BACKUP = path.join(__dirname, 'diary-backup');
const PHOTOS = path.join(__dirname, 'diary-photos');
const KEEP = 10;                                    // сколько дневных копий хранится

function load() {
  let d = {};
  try { d = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch (err) { if (err.code !== 'ENOENT') throw err; }          // повреждённый файл не перезаписывается
  const list = v => Array.isArray(v) ? v : [];
  return { ...d, entries: list(d.entries), trash: list(d.trash), notes: list(d.notes), trips: d.trips && typeof d.trips === 'object' ? d.trips : {} };
}

// перед первой правкой за день прежний файл копируется
function backup() {
  if (!fs.existsSync(FILE)) return;
  const copy = path.join(BACKUP, 'diary-' + new Date().toISOString().slice(0, 10) + '.json');
  if (fs.existsSync(copy)) return;
  fs.mkdirSync(BACKUP, { recursive: true });
  fs.copyFileSync(FILE, copy);
  const old = fs.readdirSync(BACKUP).filter(f => /^diary-\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0, -KEEP);
  for (const f of old) fs.rmSync(path.join(BACKUP, f), { force: true });
}

// запись через временный файл: при сбое питания прежний дневник остаётся целым
function store(data) {
  try { backup(); } catch (err) { console.error('Копия дневника:', err.message); }
  const temp = FILE + '.part';
  fs.writeFileSync(temp, JSON.stringify(data, null, 2));
  fs.renameSync(temp, FILE);
}

const photoFile = id => /^[a-z0-9]{6,24}$/.test(String(id)) ? path.join(PHOTOS, id + '.jpg') : '';
function addPhoto(data) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(data || '');
  const image = match && Buffer.from(match[1], 'base64');
  if (!image || image.length > 3e6 || image[0] !== 0xff || image[1] !== 0xd8) return '';
  fs.mkdirSync(PHOTOS, { recursive: true });
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  fs.writeFileSync(photoFile(id), image);
  return id;
}
function photo(id) { const f = photoFile(id); try { return f ? fs.readFileSync(f) : null; } catch { return null; } }
const hasPhoto = id => { const f = photoFile(id); return !!f && fs.existsSync(f); };
function dropPhoto(id) { const f = photoFile(id); if (f) fs.rmSync(f, { force: true }); }

module.exports = { load, store, addPhoto, photo, hasPhoto, dropPhoto };
