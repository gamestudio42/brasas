"""The new 2D panel (owner, 13/12), from the owner's art to the HUD's pixel grid, in its four states.

    python scripts/hud-painel-v2.py

Reads docs/arte/geracao/geradas/painel 4 estados.png (made from gabaritos/painel-4-estados-gabarito.png: four
strips one above the other, the most worn on top, on a white page; the radio beside them is not used) and writes,
in apps/spike/public/hud/, painel-fundo-0..3.png (634 x 76) and painel-borda-0..3.png (32 x 76).

The model kept the template's layout closely, so each strip is only cropped and boxed down; cockpit.ts's L was
measured on the result (the wells dark in all four states). The wells are then painted plain dark, so the code's
needles and screens sit on a clean ground. The edge tile is plain plate (edge_tile). Only Pillow.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'painel 4 estados.png'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud'
W, H, TILE = 634, 76, 32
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


def edge_tile(block: Image.Image) -> Image.Image:
    """The plate past the block's ends (owner, 13/12: the strip's mirrored end, repeated, looked like a row of
    empty instrument plates): the top and bottom frame with one screw, from the plate over the throttle, and
    between them plain plate, each row the mean colour of a patch of plate (so it does not repeat a pattern)."""
    tile = Image.new('RGB', (TILE, H))
    tile.paste(block.crop((330, 0, 330 + TILE, 12)), (0, 0))
    tile.paste(block.crop((330, 68, 330 + TILE, H)), (0, 68))
    patch = block.crop((400, 12, 420, 50))         # above the lamp's well
    px = patch.load()
    d = ImageDraw.Draw(tile)
    for y in range(56):
        sy = y * patch.height // 56
        row = [px[x, sy] for x in range(patch.width)]
        mean = tuple(sum(c[i] for c in row) // len(row) for i in range(3))
        d.line((0, 12 + y, TILE - 1, 12 + y), fill=mean)
    return tile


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
