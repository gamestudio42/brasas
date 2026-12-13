"""
The clipboard's art, from the owner's pixel-art sheets to the HUD's sizes.

    python scripts/hud-prancheta.py

Reads apps/spike/art-hud/*-original.png (the owner's art, kept as it came)
and writes apps/spike/public/hud/:

- prancheta-recolhida.png  150 × 112, from prancheta-desgastada-original.png
  (no tabs, the single-bolt clip; its proportions are the collapsed board's);
- prancheta-aberta.png     400 × 272, from prancheta-abas-coloridas-original.png
  with its tabs painted out (the plate's right edge is the left edge, mirrored):
  the tabs are drawn in code (game/clipboard.ts), so the active one can stand out;
- papel-mapa.png           346 × 238, from papel-mapa-original.png (its baked-in
  transparency checkerboard keyed out);
- polaroide.png            64 × 76, from polaroide-original.png;
- prancheta.json           the rectangles each art ended up with: plate, clip, paper,
  photo, date strip. The game reads these, not fixed numbers.

Every art is keyed off its background by a flood from the corners, reduced with
a box filter, snapped to PALETTE (no dither) and given a one-pixel ink outline.
Pillow only.
"""

from __future__ import annotations

import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'apps' / 'spike' / 'art-hud'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud'

INK = (0x1E, 0x18, 0x14)
PALETTE = [
    INK,
    (0x2C, 0x26, 0x22),
    (0x4A, 0x30, 0x20),  # wood, dark
    (0x76, 0x45, 0x2A),  # plate, shadow
    (0xA8, 0x69, 0x3A),  # plate, dark
    (0xD2, 0x9A, 0x55),  # plate
    (0xE7, 0xB5, 0x6E),  # plate, light
    (0xB8, 0x54, 0x2A),  # rust
    (0x86, 0x40, 0x1F),  # rust, dark
    (0x5C, 0x5A, 0x52),  # metal, dark
    (0x8F, 0x8C, 0x80),  # metal
    (0xB4, 0xB1, 0xA4),  # metal, light
    (0xFB, 0xF3, 0xDC),  # paper, highlight
    (0xF6, 0xE6, 0xC0),  # paper, light
    (0xF0, 0xD9, 0xAA),  # paper
    (0xE4, 0xC4, 0x8E),  # paper, shade
    (0xC9, 0xA2, 0x6C),  # paper, stain
    (0xA0, 0x7A, 0x50),  # paper, burnt edge
    (0xF7, 0xE6, 0xC4),  # polaroid frame
    (0xE9, 0xD3, 0xAB),  # polaroid frame, shade
    (0xC8, 0xAB, 0x7E),  # polaroid frame, dirt
    (0x7A, 0x5F, 0x43),  # polaroid edge
    (0x17, 0x11, 0x0F),  # the photo's black
]

import importlib.util as _iu
_spec = _iu.spec_from_file_location('hud_clean', __import__('pathlib').Path(__file__).resolve().parent / 'hud_clean.py')
hud_clean = _iu.module_from_spec(_spec)
_spec.loader.exec_module(hud_clean)


def nearest(colour: tuple[int, int, int]) -> tuple[int, int, int]:
    return min(PALETTE, key=lambda p: sum((a - b) ** 2 for a, b in zip(p, colour)))


def key_out(image: Image.Image, is_background) -> Image.Image:
    """Floods the background from the four corners; what it reaches turns transparent."""
    rgba = image.convert('RGBA')
    px = rgba.load()
    w, h = rgba.size
    seen = bytearray(w * h)
    queue = deque()
    for x, y in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        queue.append((x, y))
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        r, g, b, a = px[x, y]
        if a > 0 and not is_background((r, g, b)):
            continue
        px[x, y] = (0, 0, 0, 0)
        queue.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    return rgba


def bbox(image: Image.Image) -> tuple[int, int, int, int]:
    return image.getchannel('A').point(lambda a: 255 if a > 128 else 0).getbbox()


def trim_grey(image: Image.Image, passes: int = 3) -> None:
    """Peels grey pixels off the edge: what is left of a keyed-out checkerboard."""
    px = image.load()
    w, h = image.size
    for _ in range(passes):
        peel = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if a == 0 or max(r, g, b) - min(r, g, b) > 24:
                    continue
                if any(not (0 <= x + dx < w and 0 <= y + dy < h) or px[x + dx, y + dy][3] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    peel.append((x, y))
        for x, y in peel:
            px[x, y] = (0, 0, 0, 0)


def reduce(image: Image.Image, box: tuple[int, int, int, int], size: tuple[int, int], at: tuple[int, int], canvas: tuple[int, int], peel: bool = False) -> Image.Image:
    """`box` of `image` to `size` at `at` on a transparent `canvas`, snapped to the palette, outlined."""
    part = image.crop(box)
    # Premultiplied, so the transparent background does not bleed dark into the edge.
    rgb = Image.new('RGB', part.size)
    rgb.paste(part.convert('RGB'), mask=part.getchannel('A'))
    small = rgb.resize(size, Image.BOX)
    alpha = part.getchannel('A').resize(size, Image.BOX)
    out = Image.new('RGBA', canvas, (0, 0, 0, 0))
    src = small.load()
    al = alpha.load()
    dst = out.load()
    for y in range(size[1]):
        for x in range(size[0]):
            a = al[x, y]
            if a < 128:
                continue
            r, g, b = src[x, y]
            k = 255 / a
            dst[at[0] + x, at[1] + y] = (*nearest((min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)))), 255)
    if peel:
        trim_grey(out)
    outline(out)
    return out


def outline(image: Image.Image) -> None:
    """A one-pixel ink edge: every opaque pixel next to a transparent one."""
    px = image.load()
    w, h = image.size
    edge = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if nx < 0 or ny < 0 or nx >= w or ny >= h or px[nx, ny][3] == 0:
                    edge.append((x, y))
                    break
    for x, y in edge:
        px[x, y] = (*INK, 255)


def first_last(image: Image.Image, y: int) -> tuple[int, int]:
    """The first and last opaque x on row `y`."""
    px = image.load()
    xs = [x for x in range(image.size[0]) if px[x, y][3] > 128]
    return xs[0], xs[-1]


def mapper(box, size, at):
    """Source coordinates to the reduced art's."""
    sx = size[0] / (box[2] - box[0])
    sy = size[1] / (box[3] - box[1])
    return lambda x, y: (round(at[0] + (x - box[0]) * sx), round(at[1] + (y - box[1]) * sy))


def rect_of(to, x0, y0, x1, y1):
    a = to(x0, y0)
    b = to(x1, y1)
    return {'x': a[0], 'y': a[1], 'w': b[0] - a[0], 'h': b[1] - a[1]}


def light(rgb) -> bool:
    """The sheets' white or grey backgrounds (and a checkerboard): bright and not saturated."""
    return max(rgb) - min(rgb) < 14 and min(rgb) > 100


def black(rgb) -> bool:
    return max(rgb) < 40


def collapsed(rects: dict) -> None:
    art = key_out(Image.open(ART / 'prancheta-desgastada-original.png'), light)
    box = bbox(art)
    size, at = (150, 112), (0, 0)
    out = reduce(art, box, size, at, size)
    hud_clean.despeckle(out, thin=True).save(OUT / 'prancheta-recolhida.png')
    to = mapper(box, size, at)
    # Measured on the original: the plate, the clip and the sheet.
    rects['recolhida'] = {
        'plate': rect_of(to, 40, 75, 1412, 1062),
        'clip': rect_of(to, 480, 0, 976, 185),
        'paper': rect_of(to, 92, 142, 1360, 1000),
    }


def close_gaps(image: Image.Image) -> None:
    """
    The clip's dark rim touched the black background and went with it: a clear
    line of a pixel or two round the clip's bar, where the game showed through
    and the clip looked cut off from the board (the owner saw it, 12/12). A
    clear pixel with something opaque within 2 px on both sides (above and
    below, or left and right) is such a gap: filled with its light neighbours'
    colour, darkened as the clip's shadow on the board.
    """
    px = image.load()
    w, h = image.size
    for _ in range(3):
        fill = {}
        for y in range(h):
            for x in range(w):
                if px[x, y][3] != 0:
                    continue
                def solid(dx: int, dy: int) -> bool:
                    return any(0 <= x + dx * k < w and 0 <= y + dy * k < h and px[x + dx * k, y + dy * k][3] == 255 for k in (1, 2))
                if not ((solid(0, -1) and solid(0, 1)) or (solid(-1, 0) and solid(1, 0))):
                    continue
                near = [px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                        if 0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 255]
                lit = [c for c in near if sum(c[:3]) > 330] or near
                if not lit:
                    continue
                r = sum(c[0] for c in lit) // len(lit)
                g = sum(c[1] for c in lit) // len(lit)
                b = sum(c[2] for c in lit) // len(lit)
                fill[(x, y)] = (r * 7 // 10, g * 7 // 10, b * 7 // 10, 255)
        if not fill:
            break
        for (x, y), colour in fill.items():
            px[x, y] = colour


def opened(rects: dict) -> None:
    art = key_out(Image.open(ART / 'prancheta-abas-coloridas-original.png'), black)
    w, h = art.size
    px = art.load()
    # The plate's edges, read on a row the tabs do not reach (under the clip's ends).
    left, right = first_last(art, 100)
    # The tabs go: everything right of the plate, and over the tabs' rows the
    # plate's right edge is its left edge, mirrored.
    strip = 92
    y0, y1 = 128, 944
    for y in range(h):
        for x in range(right + 1, w):
            px[x, y] = (0, 0, 0, 0)
    for y in range(y0, y1):
        for i in range(strip):
            px[right - i, y] = px[left + i, y]
    box = bbox(art)
    size, at = (373, 272), (0, 0)
    out = reduce(art, box, size, at, (400, 272))
    out = hud_clean.despeckle(out, thin=True)
    close_gaps(out)
    out.save(OUT / 'prancheta-aberta.png')
    to = mapper(box, size, at)
    rects['aberta'] = {
        'plate': rect_of(to, left, 62, right, 1016),
        'clip': rect_of(to, 435, 4, 995, 152),
        'paper': rect_of(to, 58, 112, right - 18, 968),
        'tabs': {'x': rect_of(to, right, 0, right, 0)['x'], 'y0': 34, 'step': 58, 'h': 50},
    }


def map_paper(rects: dict) -> None:
    art = key_out(Image.open(ART / 'papel-mapa-original.png'), light)
    box = bbox(art)
    size = (346, 238)
    hud_clean.despeckle(reduce(art, box, size, (0, 0), size, peel=True), thin=True).save(OUT / 'papel-mapa.png')
    rects['papel'] = {'w': size[0], 'h': size[1]}


def polaroid(rects: dict) -> None:
    art = Image.open(ART / 'polaroide-original.png').convert('RGBA')
    # The frame, without the glow round it: opaque and not the fringe's yellow or red.
    px = art.load()
    w, h = art.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < 200:
                px[x, y] = (0, 0, 0, 0)
    frame = (62, 62, 1086, 1302)
    size = (64, 76)
    out = reduce(art, frame, size, (0, 0), size)
    hud_clean.despeckle(out, thin=True).save(OUT / 'polaroide.png')
    to = mapper(frame, size, (0, 0))
    rects['polaroide'] = {
        'photo': rect_of(to, 128, 146, 1018, 1008),
        'strip': rect_of(to, 128, 1030, 1018, 1220),
    }


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    rects: dict = {}
    collapsed(rects)
    opened(rects)
    map_paper(rects)
    polaroid(rects)
    (OUT / 'prancheta.json').write_text(json.dumps(rects, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(rects))


if __name__ == '__main__':
    main()
