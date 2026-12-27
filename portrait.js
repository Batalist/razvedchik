// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Портрет командира: вырезка из снимка самого игрока. Лежит только на этом компьютере.
const fs = require('fs'), path = require('path');

// у каждого командира свой файл
const file = fid => path.join(__dirname, 'portrait-' + (String(fid).replace(/[^A-Za-z0-9]/g, '') || 'cmdr') + '.jpg');

// время изменения нужно странице, чтобы показать новую картинку; 0 — портрета нет
function stamp(fid) {
  try { return Math.round(fs.statSync(file(fid)).mtimeMs); } catch { return 0; }
}
const read = fid => stamp(fid) ? fs.readFileSync(file(fid)) : null;

function save(fid, data) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]{1,600000})$/.exec(data || '');
  const image = match && Buffer.from(match[1], 'base64');
  if (!image || image[0] !== 0xff || image[1] !== 0xd8) return false;
  fs.writeFileSync(file(fid), image);
  return true;
}
const remove = fid => fs.rmSync(file(fid), { force: true });

module.exports = { stamp, read, save, remove };
