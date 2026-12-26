// «Разведчик» © 2026 Malina Dmitry
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Свободно для некоммерческого использования, см. файл LICENSE.
'use strict';
// Очередь нейросетевого голоса: фразы по одной превращаются в WAV, плашка забирает готовые.
// Если нейроголос недоступен, фразы отдаются текстом и их читает голос Windows.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');

const SPEAKERS = ['', 'aidar', 'eugene', 'baya', 'kseniya', 'xenia'];   // 0 — голос Windows
const DIR = path.join(os.tmpdir(), 'razvedchik-voice-' + (process.env.PORT || 8766));
let proc = null, ready = false, failed = '', nextId = 0, waiting = [], current = null, done = [], timer = null;

function fallback(job) { if (job) job.resolve ? job.resolve(null) : done.push({ text: job.text }); }

function stop(reason) {
  failed = reason; ready = false; proc = null;
  clearTimeout(timer);
  fallback(current); waiting.forEach(fallback);
  current = null; waiting = [];
  console.error('Голос:', reason);
}

function start() {
  if (proc || failed) return;
  try {
    fs.rmSync(DIR, { recursive: true, force: true });
    fs.mkdirSync(DIR, { recursive: true });
  } catch (err) { return stop(err.message); }
  const child = proc = spawn(process.env.ED_PYTHON || 'python', ['-u', path.join(__dirname, 'tts.py')],
    { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  let buffer = '', errors = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', d => { errors = (errors + d).slice(-600); });
  child.stdin.on('error', () => {});
  child.on('error', err => { if (proc === child) stop('не запустился Python: ' + err.message); });
  child.on('exit', () => { if (proc === child) stop(errors.trim().split('\n').pop() || 'процесс голоса завершился'); });
  child.stdout.on('data', d => {
    buffer += d;
    let end;
    while ((end = buffer.indexOf('\n')) >= 0) {
      let r; try { r = JSON.parse(buffer.slice(0, end)); } catch { r = {}; }
      buffer = buffer.slice(end + 1);
      if (r.ready) { ready = true; next(); }
      else if (current && r.id === current.id) {
        clearTimeout(timer);
        if (r.error) { console.error('Голос:', r.error); fallback(current); }
        else if (current.resolve) current.resolve(current.out);
        else done.push({ file: current.out, seconds: r.seconds });
        current = null;
        next();
      }
    }
  });
}

function next() {
  if (!ready || current || !waiting.length) return;
  current = waiting.shift();
  timer = setTimeout(() => { const p = proc; stop('синтез не отвечает'); if (p) p.kill(); }, 60000);
  proc.stdin.write(JSON.stringify(current) + '\n');
}

// speaker — номер из настроек; возвращает false, если читать должен голос Windows
function push(texts, speaker) {
  if (!SPEAKERS[speaker]) return false;
  start();
  // пока модель загружается, читает голос Windows — подсказки не должны опаздывать
  if (!ready) return false;
  for (const text of texts) {
    const id = ++nextId;
    waiting.push({ id, text, speaker: SPEAKERS[speaker], out: path.join(DIR, id + '.wav') });
  }
  next();
  return true;
}

function take() {
  const out = done;
  done = [];
  // старые файлы уже проиграны
  for (let id = nextId - 30; id > nextId - 40 && id > 0; id--) fs.rm(path.join(DIR, id + '.wav'), { force: true }, () => {});
  return out;
}

// очистка подсказок не трогает чтение справки
const clear = () => { waiting = waiting.filter(j => j.resolve); done = []; };

// отдельная фраза для окна программы (справка): путь к WAV или null; undefined — голос ещё загружается
function synth(text, speaker) {
  if (!SPEAKERS[speaker]) return Promise.resolve(null);
  start();
  if (failed) return Promise.resolve(null);
  if (!ready) return Promise.resolve(undefined);
  return new Promise(resolve => {
    const id = ++nextId;
    waiting.push({ id, text, speaker: SPEAKERS[speaker], out: path.join(DIR, 'help-' + id + '.wav'), resolve });
    next();
  });
}
const status = speaker => !SPEAKERS[speaker] ? 'Говорит голос Windows.' : failed ? 'Нейроголос недоступен, говорит голос Windows: ' + failed : ready ? 'Нейроголос готов.' : 'Нейроголос загружается...';
const retry = () => { failed = ''; };

process.on('exit', () => { if (proc) proc.kill(); });

module.exports = { start, push, synth, take, clear, status, retry };
