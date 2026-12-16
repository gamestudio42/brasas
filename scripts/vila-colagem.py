"""
The village v2 as a collage (owner, 13/12: "ainda não ficou bom a geração do mapa"): the old village's
own pieces (public/hud/vila.png, the art the game shows now) moved to where the 3D puts each place, over
its own grass, with the roads painted flat on top: asphalt for the highway and the main street, red dirt
for the rest. Places the old art lacks (the pension, the antenna, the silos) are flat blocks.

It is a sketch for an image model to *edit* (docs/arte/referencia/gabaritos/vila-v2-prompt.md), and a stand-in
map in the game behind ?vila=v2 (public/hud/vila-v2.png, 640 x 360).

    python scripts/vila-colagem.py
"""
from __future__ import annotations

import importlib.util
import json
import math
import random

import numpy as np
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('gab', ROOT / 'scripts/gabaritos-vila-chaveiro.py')
gab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gab)
W, H, at, S = gab.W, gab.H, gab.at, gab.S

OLD = Image.open(ROOT / 'apps/spike/public/hud/vila.png').convert('RGB')
DIRT = (186, 92, 44)
ASPHALT = (62, 60, 60)
LINE = (232, 196, 64)
ROOF = (178, 84, 52)

# The old art's pieces, in its 640 x 360 pixels: (left, top, right, bottom).
PIECES = {
    'hangar': (55, 37, 183, 108),
    'ferro-velho': (220, 32, 293, 108),
    'galpao': (302, 30, 380, 98),
    'bar': (420, 40, 523, 105),
    'cooperativa': (387, 135, 525, 220),
    'casa-piloto': (212, 192, 350, 273),
    'igreja': (35, 190, 180, 313),
    'casa-c': (215, 200, 303, 255),
}
# The cerrado the board is laid with: the old art's plainest grass (the 12 px squares of it with the least
# in them, found by their spread), strewn at random under a fixed seed, then a scattering of its trees
# cut from a stretch with nothing else in it.
PLAIN = 12
# Trees of the old art, by their centre, each cut in a 30 x 32 square with the grass round it.
TREES = [(240, 308), (185, 172), (30, 172), (607, 168), (505, 240), (387, 238), (260, 290), (440, 245),
         (548, 128), (418, 105), (165, 15), (268, 20), (335, 300), (210, 330)]
ZOOM = 1.5


def scaled(im: Image.Image, zoom: float) -> Image.Image:
    return im.resize((round(im.width * zoom), round(im.height * zoom)), Image.Resampling.NEAREST)


def strewn_grass() -> Image.Image:
    rng = random.Random(13)
    a = np.asarray(OLD).astype(float)
    plain = []
    for y in range(0, OLD.height - PLAIN, PLAIN // 2):
        for x in range(0, OLD.width - PLAIN, PLAIN // 2):
            w = a[y:y + PLAIN, x:x + PLAIN]
            r, g, b = w[..., 0].mean(), w[..., 1].mean(), w[..., 2].mean()
            if 1.1 < r / g < 1.45 and b < g * 0.4 and 95 < g < 125:
                plain.append((w.std(), x, y))
    plain.sort()
    tiles = [OLD.crop((x, y, x + PLAIN, y + PLAIN)) for _, x, y in plain[:40]]
    board = Image.new('RGB', (W, H))
    side = round(PLAIN * ZOOM)
    for y in range(0, H, side):
        for x in range(0, W, side):
            t = scaled(rng.choice(tiles), ZOOM)
            if rng.random() < 0.5:
                t = t.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            if rng.random() < 0.5:
                t = t.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            board.paste(t, (x, y))
    # Only the squares with no road, roof or yard in them (little of the red dirt's colour).
    cuts = []
    for cx, cy in TREES:
        c = OLD.crop((cx - 15, cy - 16, cx + 15, cy + 16))
        q = np.asarray(c).astype(float)
        if ((q[..., 0] > q[..., 1] * 1.6) & (q[..., 0] > 120)).mean() < 0.02:
            cuts.append(c)
    for _ in range(170):
        t = scaled(rng.choice(cuts), ZOOM)
        if rng.random() < 0.5:
            t = t.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        board.paste(t, (rng.randint(0, W - t.width), rng.randint(70, H - t.height)))
    return board


def dashed(d: ImageDraw.ImageDraw, points: list[dict], dash: float = 14, gap: float = 12, width: int = 3) -> None:
    pts = [at(p['x'], p['z']) for p in points]
    on, left = True, dash
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        t = 0.0
        while t < length:
            step = min(left, length - t)
            a, b = t / length, (t + step) / length
            if on:
                d.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], fill=LINE, width=width)
            t += step
            left -= step
            if left <= 0:
                on = not on
                left = dash if on else gap


def paste_piece(board: Image.Image, name: str, x: float, z: float, zoom: float = ZOOM) -> None:
    piece = OLD.crop(PIECES[name])
    piece = scaled(piece, zoom)
    cx, cy = at(x, z)
    board.paste(piece, (round(cx - piece.width / 2), round(cy - piece.height / 2)))


def collage() -> Image.Image:
    data = json.loads((ROOT / 'docs/arte/geracao/vila-v2/layout-3d.json').read_text(encoding='utf-8'))
    board = strewn_grass()
    d = ImageDraw.Draw(board)
    gab.line(d, data['river'], 36, (70, 120, 150))
    strip = data['strips'][0]
    gab.line(d, [strip['from'], strip['to']], strip['half'] * 2, DIRT)
    for part in (data['apron'], data['taxiway']):
        (e0, e1), (n0, n1) = part['east'], part['north']
        d.rectangle([*at(-e1 * 1000, n0 * 1000), *at(-e0 * 1000, n1 * 1000)], fill=DIRT)
    for road in data['roads']:
        if not road.get('paved'):
            gab.line(d, road['points'], road['half'] * 2 + 2, DIRT)
    for road in data['roads']:
        if road.get('paved'):
            gab.line(d, road['points'], road['half'] * 2 + 4, ASPHALT)
            dashed(d, road['points'])
    # The town's houses: flat clay roofs, for the model to make houses of.
    for h in data['houses']:
        k = h.get('scale', 1)
        gab.box(d, h['x'], h['z'], 10 * k, 8 * k, h['rotation'], ROOF, (70, 36, 24))
    land = {}
    for b in data['land']:
        land.setdefault(b['name'], b)
    for b in data['land']:
        if b['name'] == 'silo':
            r = 6.5 * S
            cx, cy = at(b['x'], b['z'])
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(206, 204, 196), outline=(60, 56, 50), width=2)
    # The old art's own buildings, each where the 3D has it (the yard around them comes with them).
    for name in ('igreja', 'casa-piloto', 'cooperativa', 'ferro-velho', 'galpao', 'bar', 'hangar'):
        b = land[name]
        paste_piece(board, name, b['x'], b['z'])
    # The pension (radio): the old village's house at a smaller size.
    paste_piece(board, 'casa-c', land['casa-c']['x'], land['casa-c']['z'], 1.1)
    # The antenna: a lattice mast with its red light, and its shadow.
    mx, my = at(data['mast']['x'], data['mast']['z'])
    # (the mast stands past the board's foot: drawn at its edge, as the template's box has it)
    my = min(my, H - 30)
    d.polygon([(mx - 14, my + 10), (mx + 14, my + 10), (mx + 3, my - 120), (mx - 3, my - 120)], outline=(90, 90, 96), width=3)
    for yy in range(int(my - 110), int(my + 10), 14):
        f = (my + 10 - yy) / 130
        half = 14 - 11 * f
        d.line([(mx - half, yy), (mx + half, yy + 14)], fill=(110, 110, 116), width=2)
    d.ellipse([mx - 5, my - 128, mx + 5, my - 118], fill=(220, 40, 30))
    # Kept free: the header band and the F1 corner are left as ground only (nothing pasted there).
    return board


def main() -> None:
    board = collage()
    out = ROOT / 'docs/arte/referencia/gabaritos/vila-v2-colagem.png'
    board.save(out)
    board.resize((640, 360), Image.Resampling.BOX).save(ROOT / 'apps/spike/public/hud/vila-v2.png')
    print(out)


if __name__ == '__main__':
    main()
