"""
Cuts the noise a cloned voice leaves after the line (owner, 15/12: "tem muito barulho estranho no final das
frases"). For each clip, the shortest start of it in which a speech recogniser (faster-whisper, small) still
hears the line's last word; the cut goes to the end of the sound that holds that point, with a short fade.

    python scripts/voz-cortar-fim.py [id ...]     (no ids: every Portuguese clip)

Needs `pip install faster-whisper`. Rewrites public/audio/radio/pt/<id>.ogg and the durations in index.json.
"""
import json, re, subprocess, sys, unicodedata
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
PT = ROOT / 'apps/spike/public/audio/radio/pt'
RATE = 16000
model = WhisperModel('small', device='cpu', compute_type='int8')


def load(path: Path, rate: int = RATE) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(rate), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def norm(word: str) -> str:
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', word.lower()).encode('ascii', 'ignore').decode())


def heard(audio: np.ndarray) -> list[tuple[str, float, float]]:
    segments, _ = model.transcribe(audio, language='pt', word_timestamps=True, vad_filter=False, beam_size=1)
    return [(norm(w.word), w.start, w.end) for s in segments for w in s.words if norm(w.word)]


def sounds(path: Path) -> list[tuple[float, float]]:
    """The stretches with sound in them, from ffmpeg's silencedetect."""
    out = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'silencedetect=noise=-38dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
    total = sum(float(x) * k for x, k in zip(re.search(r'Duration: (\d+):(\d+):([\d.]+)', out).groups(), (3600, 60, 1)))
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)] + [total]
    stretches, at = [], 0.0
    for a, b in zip(starts, ends):
        if a > at:
            stretches.append((at, a))
        at = b
    if at < total:
        stretches.append((at, total))
    return stretches


def cut_at(path: Path) -> float | None:
    audio = load(path)
    total = len(audio) / RATE
    words = heard(audio)
    if not words:
        return None
    last = words[-1][0][:3]
    t = words[-1][2] + 0.1
    while t < total:
        part = heard(audio[: int(t * RATE)])
        if part and part[-1][0][:3] == last:
            for a, b in sounds(path):
                if a <= t <= b:
                    return min(total, b + 0.05)
            return t
        t += 0.1
    return None


def main() -> None:
    index = json.loads((PT / 'index.json').read_text())
    ids = sys.argv[1:] or sorted(index)
    for clip in ids:
        path = PT / f'{clip}.ogg'
        total = index[clip]
        at = cut_at(path)
        if at is None or total - at < 0.15:
            print(f'{clip}: fica ({total:.2f} s)')
            continue
        tmp = path.with_suffix('.tmp.ogg')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(path), '-af', f'atrim=0:{at:.3f},afade=t=out:st={max(0, at - 0.06):.3f}:d=0.06',
                        '-ar', '24000', '-c:a', 'libopus', '-b:a', '24k', '-map_metadata', '-1', str(tmp)], check=True)
        tmp.replace(path)
        index[clip] = round(at, 2)
        print(f'{clip}: {total:.2f} -> {at:.2f} s', flush=True)
    (PT / 'index.json').write_text(json.dumps(index, separators=(',', ':'), sort_keys=True))


if __name__ == '__main__':
    main()
