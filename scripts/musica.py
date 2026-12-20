"""
The soundtrack, from the owner's Suno tracks to the game.

Reads docs/arte/geracao/geradas/musica/ (kept out of git) and writes
apps/spike/public/audio/music/<mood>-<a|b>.ogg: mono Opus at 40 kbps, 48 kHz
(about 0.3 MB a minute; it plays under the engine, so that is plenty), each
track's loudness evened out to -18 LUFS (two passes, linear, peaks under
-1.5 dB) so none jumps out over the others, with a short fade at both ends.

Most tracks come one to a file (<mood>-<a|b>.mp3/.wav/...). Where the owner
had to save a pair as one video, PAIRS says where each version starts and
ends (seconds, found with ffmpeg's silencedetect); what lies outside is
left out (the end of the rain video starts another song).

    python scripts/musica.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs/arte/geracao/geradas/musica'
PUBLIC = ROOT / 'apps/spike/public/audio/music'
MOODS = ['canto', 'manha', 'chuva', 'servico', 'susto', 'entressafra']
VERSIONS = ['a', 'b']
KINDS = ['.mp3', '.wav', '.m4a', '.ogg', '.flac']
LOUDNESS = 'I=-18:TP=-1.5:LRA=11'
FADE_IN = 0.3
FADE_OUT = 2.0

# A pair saved as one file: the file's name starts with `prefix`; (start, end) of A and of B.
PAIRS = {
    'susto': ('acalmar a e acalmar b', [(2.4, 182.3), (183.0, 369.1)]),
    'chuva': ('chuva-a e chuva-b', [(1.5, 192.4), (194.6, 382.3)]),
    'servico': ('servico-a e servico b', [(2.2, 159.3), (165.1, 322.3)]),
}


def ffmpeg() -> str:
    found = shutil.which('ffmpeg')
    if not found:
        raise SystemExit('precisa do ffmpeg no PATH')
    return found


def source(mood: str, index: int) -> tuple[Path, float | None, float | None] | None:
    name = f'{mood}-{VERSIONS[index]}'
    for kind in KINDS:
        if (SOURCE / f'{name}{kind}').exists():
            return SOURCE / f'{name}{kind}', None, None
    if mood in PAIRS:
        prefix, cuts = PAIRS[mood]
        matches = sorted(path for path in SOURCE.iterdir() if path.name.startswith(prefix))
        if matches:
            return matches[0], *cuts[index]
    return None


def convert(path: Path, start: float | None, end: float | None, out: Path) -> None:
    trim = ['-ss', str(start), '-to', str(end)] if start is not None else []
    length = float(subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
        capture_output=True, text=True, check=True).stdout) if start is None else end - start
    fades = f'afade=t=in:d={FADE_IN},afade=t=out:st={length - FADE_OUT:.2f}:d={FADE_OUT}'
    # First pass: measure.
    probe = subprocess.run(
        [ffmpeg(), '-hide_banner', '-nostats', *trim, '-i', str(path), '-vn', '-ac', '1',
         '-af', f'{fades},loudnorm={LOUDNESS}:print_format=json', '-f', 'null', '-'],
        capture_output=True, text=True, check=True).stderr
    measured = json.loads(probe[probe.rindex('{'):probe.rindex('}') + 1])
    norm = (f'loudnorm={LOUDNESS}:linear=true:measured_I={measured["input_i"]}:measured_TP={measured["input_tp"]}'
            f':measured_LRA={measured["input_lra"]}:measured_thresh={measured["input_thresh"]}'
            f':offset={measured["target_offset"]}')
    subprocess.run(
        [ffmpeg(), '-hide_banner', '-loglevel', 'error', '-y', *trim, '-i', str(path), '-vn', '-ac', '1',
         '-af', f'{fades},{norm}', '-ar', '48000', '-c:a', 'libopus', '-b:a', '40k', '-map_metadata', '-1',
         str(out)],
        check=True)


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    for mood in MOODS:
        for index, version in enumerate(VERSIONS):
            name = f'{mood}-{version}'
            found = source(mood, index)
            if not found:
                print(f'{name}: falta')
                continue
            out = PUBLIC / f'{name}.ogg'
            convert(*found, out)
            print(f'{name}: {out.stat().st_size // 1024} KB, de {found[0].name}')


if __name__ == '__main__':
    main()
