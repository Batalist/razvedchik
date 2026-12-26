# «Разведчик» © 2026 Malina Dmitry
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Свободно для некоммерческого использования, см. файл LICENSE.
"""Нейросетевой голос штурмана (Silero, CC BY-NC-SA 4.0). Работает на этом компьютере, текст никуда не уходит.
Читает из stdin строки JSON {id, text, speaker, out}, пишет WAV и отвечает строкой JSON."""
import array
import json
import os
import re
import sys
import wave

import torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from russian import prepare

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(HERE, 'v5_6_ru.pt')
URL = 'https://models.silero.ai/models/tts/ru/v5_6_ru.pt'
RATE = 48000

def chunks(text, limit=700):
    out = ['']
    for part in re.split(r'(?<=[.!?;:])\s+', text):
        while len(part) > limit:
            cut = part.rfind(' ', 0, limit)
            cut = cut if cut > 0 else limit
            out.append(part[:cut])
            part = part[cut:]
        if len(out[-1]) + len(part) > limit:
            out.append('')
        out[-1] = (out[-1] + ' ' + part).strip()
    return [c for c in out if re.search('[а-яё]', c, re.I)]


def speak(model, text, speaker, path):
    samples = array.array('h')
    pause = [0] * (RATE // 5)
    for chunk in chunks(prepare(text)):
        audio = model.apply_tts(text=chunk, speaker=speaker, sample_rate=RATE, put_accent=True, put_yo=True)
        samples.extend((audio.clamp(-1, 1) * 32767).to(torch.int16).tolist())
        samples.extend(pause)
    if not samples:
        raise ValueError('нечего произносить')
    with wave.open(path, 'wb') as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(samples.tobytes())
    return len(samples) / RATE


def load():
    # torch не открывает пути с русскими буквами, поэтому отдаём ему уже открытый файл
    with open(MODEL, 'rb') as f:
        model = torch.package.PackageImporter(f).load_pickle('tts_models', 'model')
    model.to(torch.device('cpu'))
    return model


def main():
    sys.stdin.reconfigure(encoding='utf-8')
    torch.set_num_threads(4)
    if not os.path.exists(MODEL):
        torch.hub.download_url_to_file(URL, MODEL + '.part', progress=False)
        os.replace(MODEL + '.part', MODEL)
    model = load()
    print(json.dumps({'ready': True}), flush=True)
    for line in sys.stdin:
        job = {}
        try:
            job = json.loads(line)
            seconds = speak(model, job['text'], job['speaker'], job['out'])
            print(json.dumps({'id': job['id'], 'seconds': seconds}), flush=True)
        except Exception as err:  # одна неудачная фраза не должна ронять голос
            print(json.dumps({'id': job.get('id'), 'error': str(err)}), flush=True)


if __name__ == '__main__':
    main()
