"""The new 2D panel (owner, 13/12), from the owner's art to the HUD's pixel grid, in its four states.

    python scripts/hud-painel-v2.py

Reads docs/arte/geracao/geradas/painel 4 estados.png (made from gabaritos/painel-4-estados-gabarito.png: four
strips one above the other, the most worn on top, on a white page; the radio beside them is not used) and writes,
in apps/spike/public/hud/, painel-fundo-0..3.png (634 x 76) and painel-borda-0..3.png (128 x 76).

The model kept the template's layout closely, so each strip is only cropped and boxed down; cockpit.ts's L was
measured on the result (the wells dark in all four states). The wells are then painted plain dark, so the code's
needles and screens sit on a clean ground. The edge tile is the plate quilted from its own patches (edge_tile). Pillow and NumPy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'painel 4 estados.png'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud'
W, H = 634, 76
INK = (0x1E, 0x18, 0x14)
# The wells, as measured (cockpit.ts's L): circles (cx, cy, r) and boxes (x, y, w, h).
CIRCLES = [(43, 38, 23), (105, 38, 23), (167, 38, 23), (258, 26, 10), (288, 26, 10)]
BOXES = [(327, 14, 13, 41), (361, 20, 9, 34), (481, 23, 132, 23), (481, 53, 41, 8), (534, 53, 34, 8), (580, 53, 32, 8)]


def strips(art: Image.Image) -> list[tuple[int, int, int, int]]:
    """The four strips' boxes: the rows and columns that are not white page."""
    grey = art.convert('L')
    w, h = art.size
    px = grey.load()
    def ink(x: int, y: int) -> bool:
        return px[x, y] < 235
    rows = [sum(ink(x, y) for x in range(30, w * 5 // 6, 4)) > (w * 5 // 6 - 30) // 4 * 0.9 for y in range(h)]
    bands, start = [], None
    for y, on in enumerate(rows + [False]):
        if on and start is None:
            start = y
        if not on and start is not None:
            bands.append((start, y))
            start = None
    merged: list[tuple[int, int]] = []
    for b in bands:                                    # a strip's own lighter row can split it: join across gaps
        if merged and b[0] - merged[-1][1] <= 4:
            merged[-1] = (merged[-1][0], b[1])
        else:
            merged.append(b)
    bands = [b for b in merged if b[1] - b[0] > 100]
    top, bottom = bands[0]
    cols = [sum(ink(x, y) for y in range(top, bottom)) > (bottom - top) * 0.9 for x in range(w)]
    left = cols.index(True)
    right = left
    while right < w and cols[right]:
        right += 1
    return [(left, t, right, b) for t, b in bands[:4]]


# The tile past the block's ends: 128 px of plate between its two rails (rows above TOP and from BOTTOM).
TILE_W, TOP, BOTTOM = 128, 12, 68
# The rails: a stretch with no screw, repeated, and a screw every 64 px, as the block spaces them (owner, 19/12:
# the tile before put one every 32 px, twice as thick as the panel's own). Measured on the block: the plain
# rail (the 32 px whose columns vary least, over all four states), the screws over the radio.
RAIL_PLAIN = {'top': 253, 'bottom': 320}
RAIL_SCREW = {'top': 502, 'bottom': 501}
SCREW_W = 14
# The patches the plate is quilted from: 10 px, laid every 8 px, matched on the 2 px they overlap.
CELL, STEP, OVERLAP = 10, 8, 2


def plain_mask(block: Image.Image) -> np.ndarray:
    """True where the block is not plain plate: everything but the plates round the gauges and the throttle,
    minus their wells, bezels, lamps and nameplate, and minus every grey metal pixel (the screws) and its ring."""
    m = Image.new('1', (W, H), 1)
    d = ImageDraw.Draw(m)
    d.rectangle((312, 12, 438, 67), fill=0)
    d.rectangle((244, 12, 304, 67), fill=0)
    for cx, cy, r in CIRCLES + [(273, 57, 9), (379, 64, 6), (407, 58, 7), (392, 28, 7)]:
        d.ellipse((cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4), fill=1)
    for x, y, w, h in BOXES + [(318, 60, 33, 7), (250, 38, 46, 10), (416, 4, 30, 50)]:
        d.rectangle((x - 4, y - 4, x + w + 3, y + h + 3), fill=1)
    px = block.load()
    for x in range(W):
        for y in range(H):
            p = px[x, y]
            if max(p) - min(p) < 36 and sum(p) > 320:
                d.rectangle((x - 3, y - 3, x + 3, y + 3), fill=1)
    return np.array(m)


def rail(a: np.ndarray, y0: int, y1: int, which: str) -> np.ndarray:
    """One rail of the tile, rows y0..y1. A rail runs straight across, so each row is the plain stretch's median
    colour, with the stretch's own grain over it faded out toward its ends (so its repeats meet with no step);
    then a screw at x 32 and x 96, its crop faded into the rail at its sides."""
    plain = a[y0:y1, RAIL_PLAIN[which]:RAIL_PLAIN[which] + 32]
    median = np.median(plain, axis=1, keepdims=True)
    fade = np.sin(np.linspace(0, np.pi, 32))[None, :, None]
    grain = np.concatenate([median + (plain - median) * fade] * (TILE_W // 32), axis=1)
    band = grain.copy()
    sx = RAIL_SCREW[which] - SCREW_W // 2
    screw = a[y0:y1, sx:sx + SCREW_W]
    side = np.clip(np.minimum(np.arange(SCREW_W) + 1, SCREW_W - np.arange(SCREW_W)) / 4, 0, 1)[None, :, None]
    for cx in (32, 96):
        x = cx - SCREW_W // 2
        band[:, x:x + SCREW_W] = screw * side + band[:, x:x + SCREW_W] * (1 - side)
    return band.round()


def edge_tile(block: Image.Image, seed: int = 7) -> Image.Image:
    """The plate past the block's ends. Owner, 13/12: the strip's mirrored end, repeated, looked like a row of
    empty instrument plates; owner, 19/12: the tile after it (each row one mean colour) read as blurred
    horizontal streaks. So the plate is quilted from the block's own plain plate: 10 px patches taken from about
    the same height (the shading under the rails stays), each picked among the few that best match what is
    already laid on its overlap, wrapping across the tile's ends so the repeats meet without a seam."""
    mask = plain_mask(block)
    a = np.asarray(block, dtype=float)
    patches = [(x, y) for x in range(W - CELL) for y in range(TOP, BOTTOM - CELL + 3)
               if not mask[y:y + CELL, x:x + CELL].any()]
    rng = np.random.default_rng(seed)
    out = np.zeros((H + CELL, TILE_W, 3))
    laid = np.zeros((H + CELL, TILE_W), bool)
    out[:TOP] = rail(a, 0, TOP, 'top')
    laid[:TOP] = True
    for dy in range(TOP, BOTTOM, STEP):
        rows = np.arange(dy - OVERLAP, dy + CELL)
        for dx in range(0, TILE_W, STEP):
            cols = np.arange(dx, dx + CELL) % TILE_W
            target, known = out[np.ix_(rows, cols)], laid[np.ix_(rows, cols)]
            near = [(x, y) for x, y in patches if abs(y - dy) <= 6] or patches
            errs = [((a[y - OVERLAP:y + CELL, x:x + CELL] - target) ** 2).sum(axis=2)[known].mean() for x, y in near]
            x, y = near[rng.choice(np.argsort(errs)[:4])]
            out[np.ix_(rows[OVERLAP:], cols)] = a[y:y + CELL, x:x + CELL]
            laid[np.ix_(rows[OVERLAP:], cols)] = True
    tile = out[:H]
    tile[BOTTOM:] = rail(a, BOTTOM, H, 'bottom')
    return Image.fromarray(tile.astype(np.uint8))


def main() -> None:
    art = Image.open(SOURCE).convert('RGB')
    for state, box in enumerate(strips(art)):
        block = art.crop(box).resize((W, H), Image.Resampling.BOX)
        tile = edge_tile(block)
        d = ImageDraw.Draw(block)
        for cx, cy, r in CIRCLES:
            d.ellipse((cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1), fill=INK)
        for x, y, w, h in BOXES:
            d.rectangle((x, y, x + w - 1, y + h - 1), fill=INK)
        block.save(OUT / f'painel-fundo-{state}.png')
        tile.save(OUT / f'painel-borda-{state}.png')
        print('state', state, 'strip', box)


if __name__ == '__main__':
    main()
