"""
The radio's spoken voice, recorded ahead of time (owner, 15/12: the players find
the radio hard to read).

Two ways in:

- **The owner's recordings** (what the game uses; 15/12 he found Kokoro's tune
  disjointed and records the lines in a voice service from docs/jogo/voz-radio.md):
  one file per line, named by the script's id (`9fe9530c.mp3`, .wav, .ogg, .m4a or
  .flac), all in one folder:

      python scripts/voz-radio.py --importar para-gerar-eventos/voz-radio/gravadas

  Each comes in trimmed of the silence at its ends and evened out, as below; a file
  whose id the script does not have is reported and left out.

- **Cloned voices** (what the game has, 15/12): Chatterbox Multilingual (Resemble AI,
  MIT, `pip install chatterbox-tts "setuptools<81"`; the model comes from Hugging Face)
  says the Portuguese lines in the voices of the owner's two references,
  `referencia rosalia.wav` and `referencia dulce.wav` (made in Google AI Studio, about
  35 s each), then they come in as above. On a CPU, about 25 s a line:

      python scripts/voz-radio.py --clonar para-gerar-eventos/voz-radio/gravadas [--todas]

  English stays on the display, murmured (owner, 15/12: "ingles é so texto").

- **Kokoro**, offline, as the first try was made (kept for a quick stand-in): Reads the script that tools/voz-radio/falas.ts makes
and says each clip with Kokoro (Kokoro-82M, Apache-2.0, offline), into
apps/spike/public/audio/radio/<lang>/<id>.ogg: mono Opus at 24 kbps, 24 kHz,
clean (the game puts it through the radio's AM band), the silence at the ends
cut and the loudness evened out. index.json beside them lists the clips there
and their length, s: the game asks only for those, and murmurs the rest.

The voices: Rosália, quick and bright, and Dulce, older, slower and firmer.
Kokoro has one woman's voice in Portuguese (pf_dora): Dulce is pf_dora mixed
with af_kore, so the two do not sound alike.

Needs ffmpeg, Python with `pip install kokoro-onnx soundfile numpy`, and the
model's two files (from github.com/thewh1teagle/kokoro-onnx, release
model-files-v1.0: kokoro-v1.0.onnx and voices-v1.0.bin) in KOKORO_DIR (default
~/kokoro). Clips already there are kept; --todas says them all again (after a
voice changes).

    node tools/voz-radio/falas.ts > tools/voz-radio/falas.json
    python scripts/voz-radio.py [--todas]
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

np = None  # numpy, loaded with Kokoro (the import needs only ffmpeg)


ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / 'tools/voz-radio/falas.json'
PUBLIC = ROOT / 'apps/spike/public/audio/radio'
MODELS = Path(os.environ.get('KOKORO_DIR', Path.home() / 'kokoro'))

# (style: voice name, or names with weights to mix; language; speed)
VOICES = {
    ('pt', 'rosalia'): ([('pf_dora', 1.0)], 'pt-br', 0.95),
    ('pt', 'dulce'): ([('pf_dora', 0.55), ('af_kore', 0.45)], 'pt-br', 0.88),
    ('en', 'rosalia'): ([('af_heart', 1.0)], 'en-us', 0.98),
    ('en', 'dulce'): ([('af_kore', 1.0)], 'en-us', 0.9),
}
# The punctuation heard (owner, 15/12: "ta muito sem pontuação"): Kokoro runs a line together,
# so each sentence and each clause is said on its own and joined with a pause of its mark's length, s.
PAUSES = {'.': 0.42, '!': 0.42, '?': 0.45, ':': 0.28, ';': 0.28, ',': 0.2}
# Short pieces (a number, a key) a little slower, so a single word is not swallowed.
PIECE_SPEED = 0.92
LOUDNESS = 'I=-18:TP=-1.5:LRA=7'


def ffmpeg() -> str:
    found = shutil.which('ffmpeg')
    if not found:
        raise SystemExit('precisa do ffmpeg no PATH')
    return found


def trim(samples: np.ndarray, rate: int) -> np.ndarray:
    """The silence at the ends cut, leaving 40 ms."""
    loud = np.flatnonzero(np.abs(samples) > 0.01)
    if not len(loud):
        return samples
    pad = int(rate * 0.04)
    return samples[max(0, loud[0] - pad): loud[-1] + pad]


def chunks(text: str) -> list[tuple[str, float]]:
    """The line cut after each mark (a digit's comma or point stays), each piece with the pause after it."""
    out: list[tuple[str, float]] = []
    start = 0
    for i, char in enumerate(text):
        if char in PAUSES and (i + 1 == len(text) or text[i + 1] == ' '):
            piece = text[start:i + 1].strip()
            if piece:
                out.append((piece, PAUSES[char]))
            start = i + 1
    rest = text[start:].strip()
    if rest:
        out.append((rest + '.', PAUSES['.']))
    # A clause of one short word is said with the next, so it keeps its tune.
    merged: list[tuple[str, float]] = []
    for piece, pause in out:
        if merged and len(merged[-1][0].split()) == 1 and merged[-1][0][-1] == ',':
            merged[-1] = (merged[-1][0] + ' ' + piece, pause)
        else:
            merged.append((piece, pause))
    return merged


def encode(source: Path, out: Path, trim_ends: bool) -> float:
    """`source` into the game's Opus, evened out (and its silent ends cut); its length, s."""
    cut = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,' if trim_ends else ''
    subprocess.run(
        [ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source), '-ac', '1', '-af', f'{cut}loudnorm={LOUDNESS}',
         '-ar', '24000', '-c:a', 'libopus', '-b:a', '24k', '-map_metadata', '-1', str(out)],
        check=True,
    )
    probe = subprocess.run([ffmpeg(), '-hide_banner', '-i', str(out), '-f', 'null', '-'], capture_output=True, text=True).stderr
    times = [line.split('time=')[1].split()[0] for line in probe.splitlines() if 'time=' in line]
    h, m, sec = (times[-1] if times else '0:0:0').split(':')
    return round(int(h) * 3600 + int(m) * 60 + float(sec), 2)


def import_folder(folder: Path) -> None:
    """The owner's recordings, one file per line named by its id, into the game."""
    clips = {c['id']: c for c in json.loads(SCRIPT.read_text(encoding='utf-8'))}
    kinds = {'.mp3', '.wav', '.ogg', '.m4a', '.flac', '.opus'}
    indexes = {}
    for lang in ('pt', 'en'):
        (PUBLIC / lang).mkdir(parents=True, exist_ok=True)
        path = PUBLIC / lang / 'index.json'
        indexes[lang] = json.loads(path.read_text()) if path.exists() else {}
    for source in sorted(folder.rglob('*')):
        if source.suffix.lower() not in kinds:
            continue
        clip = clips.get(source.stem.lower())
        if not clip:
            print(f'fora do roteiro, ignorado: {source.name}')
            continue
        indexes[clip['lang']][clip['id']] = encode(source, PUBLIC / clip['lang'] / f"{clip['id']}.ogg", True)
        print(f"{clip['lang']} {clip['who']}: {clip['say']}")
    for lang, index in indexes.items():
        (PUBLIC / lang / 'index.json').write_text(json.dumps(dict(sorted(index.items())), separators=(',', ':')) + '\n')
        missing = [c for c in clips.values() if c['lang'] == lang and c['id'] not in index]
        print(lang, len(index), 'falas no jogo,', len(missing), 'faltando')


def clone(folder: Path) -> None:
    """The Portuguese lines said in the voices of `folder`'s references (`referencia <who>.wav`), then brought in; a voice with no reference is skipped."""
    import torch
    import torchaudio
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    model = ChatterboxMultilingualTTS.from_pretrained(device='cuda' if torch.cuda.is_available() else 'cpu')
    index_path = PUBLIC / 'pt' / 'index.json'
    have = {} if '--todas' in sys.argv or not index_path.exists() else json.loads(index_path.read_text())
    missing: set[str] = set()
    with tempfile.TemporaryDirectory() as tmp:
        for clip in json.loads(SCRIPT.read_text(encoding='utf-8')):
            if clip['lang'] != 'pt' or clip['id'] in have:
                continue
            reference = folder / f"referencia {clip['who']}.wav"
            if not reference.exists():
                missing.add(clip['who'])
                continue
            # The same seed for every line: the same take of the voice, line after line.
            torch.manual_seed(7)
            wav = model.generate(clip['say'], language_id='pt', audio_prompt_path=str(reference))
            torchaudio.save(str(Path(tmp) / f"{clip['id']}.wav"), wav, model.sr)
            print(f"{clip['who']}: {clip['say']}")
        import_folder(Path(tmp))
    for who in sorted(missing):
        print(f'sem "referencia {who}.wav": as falas de {who} ficam no murmúrio')


def main() -> None:
    if '--clonar' in sys.argv:
        clone(Path(sys.argv[sys.argv.index('--clonar') + 1]))
        return
    if '--importar' in sys.argv:
        import_folder(Path(sys.argv[sys.argv.index('--importar') + 1]))
        return
    global np
    import numpy as np
    import soundfile as sf
    from kokoro_onnx import Kokoro

    every = '--todas' in sys.argv
    clips = json.loads(SCRIPT.read_text(encoding='utf-8'))
    kokoro = Kokoro(str(MODELS / 'kokoro-v1.0.onnx'), str(MODELS / 'voices-v1.0.bin'))
    styles = {}
    for key, (mix, _, _) in VOICES.items():
        styles[key] = sum(kokoro.get_voice_style(name) * weight for name, weight in mix)
    indexes: dict[str, dict[str, float]] = {}
    for lang in ('pt', 'en'):
        path = PUBLIC / lang / 'index.json'
        indexes[lang] = json.loads(path.read_text()) if path.exists() and not every else {}
        (PUBLIC / lang).mkdir(parents=True, exist_ok=True)
    wanted = {lang: set() for lang in indexes}
    with tempfile.TemporaryDirectory() as tmp:
        for n, clip in enumerate(clips):
            lang, who, cid = clip['lang'], clip['who'], clip['id']
            wanted[lang].add(cid)
            out = PUBLIC / lang / f'{cid}.ogg'
            if cid in indexes[lang] and out.exists():
                continue
            _, voice_lang, speed = VOICES[(lang, who)]
            piece = clip['key'].startswith('#')
            parts = []
            rate = 24000
            said = chunks(clip['say'])
            for k, (words, pause) in enumerate(said):
                # A piece of a line (a number, "vento nordeste a") has no mark of its own: no full stop on it.
                spoken = words[:-1] if piece or (clip['from'] == 'pedaços' and k == len(said) - 1 and not clip['say'].rstrip()[-1:] in PAUSES) else words
                samples, rate = kokoro.create(spoken, voice=styles[(lang, who)], speed=speed * (PIECE_SPEED if piece else 1), lang=voice_lang)
                parts.append(trim(samples, rate))
                if k + 1 < len(said):
                    parts.append(np.zeros(int(rate * pause), dtype=samples.dtype))
            samples = np.concatenate(parts)
            wav = Path(tmp) / 'clip.wav'
            sf.write(wav, samples, rate)
            subprocess.run(
                [ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav), '-ac', '1', '-af', f'loudnorm={LOUDNESS}',
                 '-ar', '24000', '-c:a', 'libopus', '-b:a', '24k', '-map_metadata', '-1', str(out)],
                check=True,
            )
            indexes[lang][cid] = round(len(samples) / rate, 2)
            print(f'{n + 1}/{len(clips)} {lang} {who}: {clip["say"]}')
    for lang, index in indexes.items():
        # A clip the script no longer has goes out of the index (and its file with it).
        for cid in [c for c in index if c not in wanted[lang]]:
            del index[cid]
            (PUBLIC / lang / f'{cid}.ogg').unlink(missing_ok=True)
        (PUBLIC / lang / 'index.json').write_text(json.dumps(dict(sorted(index.items())), separators=(',', ':')) + '\n')
        print(lang, len(index), 'falas')


if __name__ == '__main__':
    main()
