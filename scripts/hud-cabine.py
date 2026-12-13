"""
The cockpit's layers, from the owner's art (art-hud/cabine-*-original.png):

- canopi: the windscreen's frame, front view, already with clear glass; its
  lower band (the dash) cut off and the frame reduced to 704 wide (640 and a
  32-pixel margin each side for the parallax), 307 high.
- lateral: the side, a door with a window; the painted black of the window
  becomes transparent (the 3D wing shows through), reduced to 640x360.
- mao: the gloved hand on the stick, on a painted checkerboard that is taken
  off; reduced to 96x128.

Each locked to the clipboard's palette and 32 tones of its own art, with hard
alpha. The scratches painted on the glass stay, half see-through.

    python scripts/hud-cabine.py

Writes apps/spike/public/hud/cabine-canopi.png, cabine-lateral.png, cabine-mao.png.
"""
from __future__ import annotations

import importlib.util
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'apps/spike/art-hud'
OUT = ROOT / 'apps/spike/public/hud'

import importlib.util as _iu
_spec = _iu.spec_from_file_location('hud_clean', __import__('pathlib').Path(__file__).resolve().parent / 'hud_clean.py')
hud_clean = _iu.module_from_spec(_spec)
_spec.loader.exec_module(hud_clean)


def load(name: str):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), ROOT / f'scripts/{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


hangar = load('hud-hangar')


def flood(image: Image.Image, seeds, take) -> Image.Image:
    """Clears every pixel reachable from `seeds` through pixels `take` accepts."""
    image = image.convert('RGBA')
    w, h = image.size
    px = image.load()
    seen = bytearray(w * h)
    queue = deque(seeds)
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not take(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        queue.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return image


def mend(image: Image.Image, longest: int = 8) -> Image.Image:
    """The frame's black outlines the flood ate: short cleared runs between opaque pixels come back."""
    w, h = image.size
    px = image.load()
    ink = (18, 16, 12, 255)
    cleared = lambda x, y: px[x, y][3] == 0

    def runs(length, at):
        start = None
        for i in range(length + 1):
            gap = i < length and cleared(*at(i))
            if gap and start is None:
                start = i
            elif not gap and start is not None:
                if 0 < start and i < length and i - start <= longest:
                    for j in range(start, i):
                        px[at(j)] = ink
                start = None

    for y in range(h):
        runs(w, lambda i: (i, y))
    for x in range(w):
        runs(h, lambda i: (x, i))
    return image


def hard(image: Image.Image, glass: bool = False) -> Image.Image:
    """Alpha is there or not; with `glass`, faint marks on the glass stay at half."""
    alpha = image.getchannel('A')
    if glass:
        alpha = alpha.point(lambda a: 255 if a > 200 else (128 if a > 60 else 0))
    else:
        alpha = alpha.point(lambda a: 255 if a > 140 else 0)
    image.putalpha(alpha)
    return image


def locked(image: Image.Image) -> Image.Image:
    palette = hangar.palette_from([image.convert('RGB')], 32)
    return hangar.lock(image, palette)


def main() -> None:
    canopy = Image.open(ART / 'cabine-canopi-original.png').convert('RGBA')
    # The dash band under the frame would sit behind the panel: only the frame is kept.
    canopy = canopy.crop((0, 0, canopy.width, round(canopy.height * 0.775)))
    canopy = hard(canopy.resize((704, round(704 * canopy.height / canopy.width)), Image.Resampling.BOX), glass=True)
    locked(canopy).save(OUT / 'cabine-canopi.png')

    side = Image.open(ART / 'cabine-lateral-original.png').convert('RGB')
    w, h = side.size
    black = lambda c: c[0] < 30 and c[1] < 30 and c[2] < 30
    # The window, from its middle; the black corners above the frame are sky too.
    side = mend(flood(side, [(w // 2, h // 3), (w - 5, 5), (w // 2, 2)], black))
    side = hard(side.resize((640, 360), Image.Resampling.BOX))
    hud_clean.despeckle(locked(side)).save(OUT / 'cabine-lateral.png')

    hand = Image.open(ART / 'cabine-mao-original.png').convert('RGB')
    w, h = hand.size
    checker = lambda c: min(c[:3]) > 200 and max(c[:3]) - min(c[:3]) < 16
    seeds = [(x, 0) for x in range(0, w, 7)] + [(x, h - 1) for x in range(0, w, 7)] + [(0, y) for y in range(0, h, 7)] + [(w - 1, y) for y in range(0, h, 7)]
    hand = flood(hand, seeds, checker)
    hand = hard(hand.resize((96, 128), Image.Resampling.BOX))
    hud_clean.despeckle(locked(hand)).save(OUT / 'cabine-mao.png')
    print('cabine: canopi 704x307, lateral 640x360, mao 96x128')


if __name__ == '__main__':
    main()
