"""
The game's logo, from the owner's art (art-hud/logo-original.png, 2172x724:
the plane spraying over the field at sunset, "BRasas" on a riveted plate, on
black).

- public/hud/logo.png: the whole logo reduced to 576x192 (the title screen
  draws it at a whole factor), on its own 48 tones, the black ground clear.
- public/icon-16.png, icon-32.png, icon-180.png, icon-512.png: the plane
  alone (the name does not read that small), on a dark square.

    python scripts/hud-logo.py
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'apps/spike/art-hud'
PUBLIC = ROOT / 'apps/spike/public'
GROUND = (0, 0, 0)

import importlib.util as _iu
_spec = _iu.spec_from_file_location('hud_clean', __import__('pathlib').Path(__file__).resolve().parent / 'hud_clean.py')
hud_clean = _iu.module_from_spec(_spec)
_spec.loader.exec_module(hud_clean)


def tones(image: Image.Image, count: int) -> Image.Image:
    rgb = image.convert('RGB').quantize(count, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    if image.mode == 'RGBA':
        rgb.putalpha(image.getchannel('A'))
    return rgb


def main() -> None:
    logo = Image.open(ART / 'logo-original.png').convert('RGB')
    small = logo.resize((576, 192), Image.Resampling.BOX).convert('RGBA')
    # The black ground goes: only what is nearly black and touches the border's black.
    px = small.load()
    w, h = small.size
    stack = [(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)]
    seen = set()
    while stack:
        x, y = stack.pop()
        if (x, y) in seen or x < 0 or y < 0 or x >= w or y >= h:
            continue
        seen.add((x, y))
        r, g, b, _ = px[x, y]
        if r + g + b > 40:
            continue
        px[x, y] = (0, 0, 0, 0)
        stack.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    hud_clean.despeckle(tones(small, 48)).save(PUBLIC / 'hud/logo.png')

    plane = logo.crop((1190, 20, 1690, 320))
    square = Image.new('RGB', (500, 500), GROUND)
    square.paste(plane, (0, 100))
    for size in (16, 32, 180, 512):
        tones(square.resize((size, size), Image.Resampling.BOX if size < 500 else Image.Resampling.NEAREST), 32).save(PUBLIC / f'icon-{size}.png')
    print('logo 576x192, icons 16 32 180 512')


if __name__ == '__main__':
    main()
