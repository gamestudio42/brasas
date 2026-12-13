"""
The clipboard's button sheet: from the owner's drawing to the HUD's grid.

apps/spike/art-hud/botoes-original.png (1448 x 1086, a 200 x 150 sheet drawn
about 7.2 times over, on a transparent background) has every piece the
clipboard needs: the wide button (normal, hover, pressed), the square one,
the switch off and on, the slider's track with its knob, the selection mark
in red pen, a paper clip, a strip of tape and an empty stamp.

The pieces are found by shape (connected blobs of the alpha) and matched to
the agreed places by where they sit; each is reduced with a box filter to its
size in the grid, snapped to the palette (the clipboard's, plus the switch's
green and the pen's red) and, the drawn pieces, given the one-pixel ink edge.
The knob is drawn on the track in the sheet: it is cut out, and the track's
groove is carried over where it was.

Writes apps/spike/public/hud/botoes.png (200 x 150); game/ui-sheet.ts holds
the same places.

The settings' icons come from the same script: art-hud/icones-original.png
(2194 x 717, eight icons in a row, off the agreed grid) is split into its
eight icons by eight even slots across it (each run of columns goes to the slot its
middle falls in), and each is reduced
to 16 x 16 at x = 4 + i * 24, y = 4 of public/hud/icones.png (196 x 24), in
the order video, som, radio, controles, mouse, sacudida, tela-cheia,
qualidade.

Run: python scripts/hud-botoes.py
"""
import importlib.util
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'apps/spike/art-hud/botoes-original.png'
OUT = ROOT / 'apps/spike/public/hud/botoes.png'
ICONS_SOURCE = ROOT / 'apps/spike/art-hud/icones-original.png'
ICONS_OUT = ROOT / 'apps/spike/public/hud/icones.png'
ICONS = ['video', 'som', 'radio', 'controles', 'mouse', 'sacudida', 'tela-cheia', 'qualidade']

spec = importlib.util.spec_from_file_location('prancheta', ROOT / 'scripts/hud-prancheta.py')
prancheta = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prancheta)
INK = prancheta.INK
PALETTE = list(prancheta.PALETTE) + [
    (0x78, 0xB0, 0x3C),  # the switch's green
    (0xA6, 0xCF, 0x68),  # green, lit
    (0x3E, 0x6B, 0x2A),  # green, dark
    (0xB0, 0x3A, 0x28),  # pen red
    (0xD0, 0x5A, 0x40),  # pen red, light
    (0x86, 0x2A, 0x1E),  # pen red, dark
    (0xE8, 0xDA, 0x9A),  # tape
    (0xD4, 0xC2, 0x7A),  # tape, shade
    (0x6C, 0x74, 0x49),  # olive
    (0x4E, 0x54, 0x36),  # olive, dark
    (0xC9, 0x8A, 0x2A),  # ochre
    (0xFF, 0xD2, 0x3F),  # yellow
]


def nearest(colour):
    return min(PALETTE, key=lambda p: sum((a - b) ** 2 for a, b in zip(p, colour)))


# Name: (x, y, w, h) in the grid, and whether it gets the ink edge.
PLACES = {
    'largo': ((4, 4, 56, 18), True),
    'largo-hover': ((68, 4, 56, 18), True),
    'largo-pressed': ((132, 4, 56, 18), True),
    'quadrado': ((4, 30, 18, 18), True),
    'quadrado-hover': ((28, 30, 18, 18), True),
    'quadrado-pressed': ((52, 30, 18, 18), True),
    'chave-off': ((80, 32, 24, 12), True),
    'chave-on': ((112, 32, 24, 12), True),
    'trilho': ((4, 58, 96, 6), True),
    'botao-trilho': ((110, 55, 8, 12), True),
    'marca': ((4, 74, 68, 76), False),
    'clipe': ((84, 76, 10, 24), True),
    'fita': ((104, 78, 28, 10), False),
    'carimbo': ((140, 74, 28, 28), False),
}


def blobs(image):
    """The connected blobs of the alpha, as boxes, found on a quarter-size mask."""
    mask = image.getchannel('A').resize((image.width // 4, image.height // 4), Image.BOX).point(lambda v: 255 if v > 40 else 0)
    w, h = mask.size
    px = mask.load()
    seen = set()
    boxes = []
    for y in range(h):
        for x in range(w):
            if not px[x, y] or (x, y) in seen:
                continue
            queue = deque([(x, y)])
            seen.add((x, y))
            xs, ys = [], []
            while queue:
                cx, cy = queue.popleft()
                xs.append(cx)
                ys.append(cy)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and px[nx, ny] and (nx, ny) not in seen:
                            seen.add((nx, ny))
                            queue.append((nx, ny))
            if len(xs) > 60:
                boxes.append((min(xs) * 4, min(ys) * 4, (max(xs) + 1) * 4, (max(ys) + 1) * 4))
    return boxes


def shrink(part, size, edge):
    """`part` to `size`, premultiplied, snapped to the palette, edged in ink if `edge`."""
    rgb = Image.new('RGB', part.size)
    rgb.paste(part.convert('RGB'), mask=part.getchannel('A'))
    small = rgb.resize(size, Image.BOX)
    alpha = part.getchannel('A').resize(size, Image.BOX)
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    src, al, dst = small.load(), alpha.load(), out.load()
    for y in range(size[1]):
        for x in range(size[0]):
            a = al[x, y]
            if a < 110:
                continue
            k = 255 / a
            r, g, b = src[x, y]
            dst[x, y] = (*nearest((min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)))), 255)
    if edge:
        prancheta.outline(out)
    return out


def split_slider(image, box):
    """The track and the knob, apart: the knob is the red blob on it; the groove is carried over under it."""
    part = image.crop(box)
    px = part.load()
    w, h = part.size
    reds = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 128 and px[x, y][0] > 140 and px[x, y][1] < 110 and px[x, y][0] - px[x, y][2] > 60]
    kx0 = min(x for x, _ in reds)
    kx1 = max(x for x, _ in reds) + 1
    pad = (kx1 - kx0) // 6
    kx0, kx1 = max(0, kx0 - pad), min(w, kx1 + pad)
    knob = part.crop((kx0, 0, kx1, h))
    track = part.copy()
    tp = track.load()
    # Rows the track has away from the knob; the knob's columns get a column from just left of it.
    rows = [y for y in range(h) if px[max(0, kx0 - 40), y][3] > 128]
    for x in range(kx0, kx1):
        for y in range(h):
            tp[x, y] = px[kx0 - 30 - ((x - kx0) % 20), y] if y in rows else (0, 0, 0, 0)
    track = track.crop((0, min(rows), w, max(rows) + 1))
    return track, knob


def main():
    image = Image.open(SOURCE).convert('RGBA')
    scale_x = image.width / 200
    scale_y = image.height / 150
    found = blobs(image)
    sheet = Image.new('RGBA', (200, 150), (0, 0, 0, 0))
    used = set()

    def match(place):
        x, y, w, h = place
        cx, cy = (x + w / 2) * scale_x, (y + h / 2) * scale_y
        best = min((b for b in found if b not in used), key=lambda b: ((b[0] + b[2]) / 2 - cx) ** 2 + ((b[1] + b[3]) / 2 - cy) ** 2)
        used.add(best)
        return best

    slider = None
    for name, (place, edge) in PLACES.items():
        if name == 'botao-trilho':
            continue
        box = match(place)
        if name == 'trilho':
            slider = box
            track, knob = split_slider(image, box)
            sheet.alpha_composite(shrink(track, place[2:], edge), place[:2])
            kplace, kedge = PLACES['botao-trilho']
            sheet.alpha_composite(shrink(knob, kplace[2:], kedge), kplace[:2])
            print(f'trilho e botão: {box}')
            continue
        sheet.alpha_composite(shrink(image.crop(box), place[2:], edge), place[:2])
        print(f'{name}: {box} -> {place}')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(f'wrote {OUT.relative_to(ROOT)} ({len(found)} blobs, {len(used)} used; slider {slider})')


def icons():
    image = Image.open(ICONS_SOURCE).convert('RGBA')
    alpha = image.getchannel('A').point(lambda v: 255 if v > 64 else 0)
    w, h = image.size
    px = alpha.load()
    filled = [any(px[x, y] for y in range(0, h, 2)) for x in range(w)]
    runs = []
    x = 0
    while x < w:
        if filled[x]:
            start = x
            while x < w and filled[x]:
                x += 1
            runs.append([start, x])
        x += 1
    # Eight slots across the drawing, each run of columns to the slot its middle falls in.
    left, right = runs[0][0], runs[-1][1]
    slot = (right - left) / len(ICONS)
    groups = [[None, None] for _ in ICONS]
    for start, end in runs:
        at = min(len(ICONS) - 1, int(((start + end) / 2 - left) / slot))
        group = groups[at]
        group[0] = start if group[0] is None else min(group[0], start)
        group[1] = end if group[1] is None else max(group[1], end)
    sheet = Image.new('RGBA', (196, 24), (0, 0, 0, 0))
    for index, (x0, x1) in enumerate(groups):
        box = alpha.crop((x0, 0, x1, h)).getbbox()
        top, bottom = box[1], box[3]
        side = max(x1 - x0, bottom - top)
        cx, cy = (x0 + x1) // 2, (top + bottom) // 2
        square = image.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side))
        sheet.alpha_composite(shrink(square, (16, 16), True), (4 + index * 24, 4))
        print(f'{ICONS[index]}: x {x0}-{x1}, {side} px square')
    sheet.save(ICONS_OUT)
    print(f'wrote {ICONS_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
    icons()
