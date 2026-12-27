// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Последний снимок экрана, сделанный самой игрой. Только чтение.
const fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');

const TYPES = { '.bmp': 'image/bmp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
let folder;

// папка «Изображения» может быть перенесена, например в OneDrive: спрашиваем у Windows
const pictures = () => new Promise(done => execFile('powershell', ['-NoProfile', '-Command', "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetFolderPath('MyPictures')"],
  { windowsHide: true, timeout: 15000 }, (err, out) => done(String(out || '').trim() || path.join(os.homedir(), 'Pictures'))));

async function latest() {
  folder ||= process.env.ED_PICTURES || path.join(await pictures(), 'Frontier Developments', 'Elite Dangerous');
  let found = null;
  try {
    for (const name of fs.readdirSync(folder)) {
      const type = TYPES[path.extname(name).toLowerCase()];
      if (!type) continue;
      const file = path.join(folder, name), s = fs.statSync(file);
      if (s.size < 30e6 && (!found || s.mtimeMs > found.time)) found = { path: file, type, time: s.mtimeMs };
    }
  } catch {}
  return found;
}

module.exports = { latest };
