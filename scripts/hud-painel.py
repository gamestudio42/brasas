"""
The panel's background, from the generated art to the HUD's pixel grid, in
its four states of conservation.

    python scripts/hud-painel.py

Reads apps/spike/art-hud/paineis-4-estados-original.png (the owner's art: four
strips one above the other, from the most worn to new, each with its label
card on the left, on a white ground) and writes, in apps/spike/public/hud/:

- painel-fundo-0.png .. painel-fundo-3.png: the 634 x 76 block of each state
  (0 the most worn, 3 new), in the panel's palette, its wells (the holes the
  code draws the moving parts into) cleaned to plain dark;
- painel-borda-0.png .. painel-borda-3.png: each state's 32 x 76 tile, for
  the strip past the block's ends.

The art's strips are wider for their height (11.6 : 1) than the block
(8.3 : 1), so a plain resize would squash the dials into ovals. Each strip is
warped instead, separably and piecewise: the wells' edges, measured on the
art, go to where cockpit.ts's layout (L) has them, and the plain plate
between them takes up the difference. The four strips share their geometry
(measured: the same wells to a pixel), so one set of knots serves all four.
The script prints, per state, how far the warped wells land from the layout
before they are cleaned.

The art before this one (a single state, painel-gerado-original.png) was
removed; it is in the git history.

Only Pillow.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'apps/spike/art-hud/paineis-4-estados-original.png'
OUT = ROOT / 'apps/spike/public/hud'
W, H = 634, 76
TILE = 32
STATES = 4

INK = (0x1E, 0x18, 0x14)
OLIVE = (0x4E, 0x54, 0x36)
# The panel's palette, and the art's own tones mapped into it: the olive
# plate in three steps, the metal of the bezels and screws, the chipped
# paint, and the rust in its steps (the worn states are mostly rust).
PALETTE = [
    INK,
    (0x36, 0x3B, 0x25),  # olive dark
    OLIVE,
    (0x6C, 0x74, 0x49),  # olive light
    (0x5C, 0x5A, 0x52),  # metal dark
    (0x8F, 0x8C, 0x80),  # metal
    (0xB4, 0xB1, 0xA4),  # metal light
    (0xD8, 0xD2, 0xBC),  # chipped paint
    (0xB0, 0x3A, 0x28),  # red: fresh rust
    (0x2C, 0x26, 0x22),  # boot / grip
    (0x5E, 0x4A, 0x28),  # olive gone brown
    (0x52, 0x2E, 0x18),  # rust dark
    (0x86, 0x4E, 0x28),  # rust
    (0xA8, 0x72, 0x42),  # rust light
]

# The wells as the layout has them (cockpit.ts's L): circles (cx, cy, r) and boxes (x, y, w, h).
DIALS = [(44, 38, 27), (106, 38, 27), (168, 38, 27)]
WELLS = [
    (206, 12, 27, 47),  # the stick's well
    (246, 23, 13, 37),  # COMB.
    (280, 23, 13, 37),  # CALDA
    (325, 14, 15, 42),  # the throttle's rail
    (309, 62, 37, 8),  # its reading
    (359, 20, 11, 37),  # the boom's slot
    (375, 63, 8, 7),  # the boom's lamp
    (403, 56, 9, 9),  # the elastic's lamp
    (424, 13, 13, 12),  # the lights' switch
    (424, 31, 13, 11),  # the map's button
    (480, 23, 136, 25),  # the radio's display
    (463, 53, 63, 9),  # its tuner
    (538, 53, 33, 9),  # TROCA
    (583, 53, 32, 9),  # MUDO
]

# The warp's knots, (x in the art's strip, x in the block): the wells' left
# and right edges, measured on the strips (the four agree to a pixel).
X_KNOTS = [
    (0, 0),
    (68, 17), (202, 71),  # the speed dial
    (231, 79), (369, 133),  # the horizon
    (403, 141), (538, 195),  # the altimeter
    (602, 206), (676, 233),  # the stick
    (713, 246), (751, 259),  # COMB.
    (814, 280), (855, 293),  # CALDA
    (931, 309), (964, 325), (1009, 340), (1032, 346),  # the throttle's reading and rail
    (1072, 359), (1107, 370),  # the boom's slot
    (1130, 375), (1156, 383),  # its lamp
    (1215, 403), (1243, 412),  # the elastic's lamp
    (1277, 424), (1316, 437),  # the lights and the map
    (1409, 463), (1451, 480),  # the tuner's and the display's left edges
    (1594, 526), (1639, 538), (1751, 571),  # the tuner's right, TROCA
    (1793, 583), (1891, 615),  # MUDO, and the display's right edge
]
# And down the strip: its top, the dials' top and bottom, its foot.
Y_KNOTS = [(0, 0), (18, 11), (146, 66)]


def bands(image: Image.Image) -> list[tuple[int, int, int, int]]:
    """The four strips' boxes: the rows that are not white, in runs, and right of the label cards."""
    rgb = image.convert('RGB')
    w, h = rgb.size
    px = rgb.load()

    def white(x: int, y: int) -> bool:
        r, g, b = px[x, y]
        return r > 235 and g > 235 and b > 235

    # The label cards take the left tenth: count the rows right of them.
    x_from = w // 10
    rows = [y for y in range(h) if sum(not white(x, y) for x in range(x_from, w, 6)) > (w - x_from) / 6 * 0.5]
    runs: list[tuple[int, int]] = []
    start = previous = rows[0]
    for y in rows[1:]:
        if y != previous + 1:
            runs.append((start, previous))
            start = y
        previous = y
    runs.append((start, previous))
    out = []
    for top, bottom in runs:
        # The columns in runs: the label card, a white gap, the strip (the widest run).
        cols = [x for x in range(w) if sum(not white(x, y) for y in range(top, bottom, 3)) > (bottom - top) / 3 * 0.5]
        spans: list[tuple[int, int]] = []
        start = previous = cols[0]
        for x in cols[1:]:
            if x != previous + 1:
                spans.append((start, previous))
                start = x
            previous = x
        spans.append((start, previous))
        left, right = max(spans, key=lambda s: s[1] - s[0])
        out.append((left, top, right + 1, bottom + 1))
    assert len(out) == STATES, f'expected {STATES} strips, found {len(out)}'
    return out


def warp(strip: Image.Image) -> Image.Image:
    """The strip to the block, piecewise: each span between two knots box-averaged to its span in the block."""
    sw, sh = strip.size
    xs = X_KNOTS + [(sw, W)]
    ys = Y_KNOTS + [(sh, H)]
    wide = Image.new('RGB', (W, sh))
    for (a0, b0), (a1, b1) in zip(xs, xs[1:]):
        wide.paste(strip.crop((a0, 0, a1, sh)).resize((b1 - b0, sh), Image.BOX), (b0, 0))
    out = Image.new('RGB', (W, H))
    for (a0, b0), (a1, b1) in zip(ys, ys[1:]):
        out.paste(wide.crop((0, a0, W, a1)).resize((W, b1 - b0), Image.BOX), (0, b0))
    return out


def nearest(colour: tuple[int, int, int]) -> tuple[int, int, int]:
    return min(PALETTE, key=lambda p: sum((a - b) ** 2 for a, b in zip(p, colour)))


def to_palette(image: Image.Image) -> Image.Image:
    """Each pixel to its nearest palette colour: no dither."""
    out = Image.new('RGB', image.size)
    src = image.load()
    dst = out.load()
    for y in range(image.size[1]):
        for x in range(image.size[0]):
            dst[x, y] = nearest(src[x, y])
    return out


def well_mask() -> Image.Image:
    mask = Image.new('1', (W, H), 0)
    d = ImageDraw.Draw(mask)
    for cx, cy, r in DIALS:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=1)
    for x, y, w, h in WELLS:
        d.rectangle((x, y, x + w - 1, y + h - 1), fill=1)
    return mask


def check(image: Image.Image) -> tuple[float, float]:
    """
    How well the warped wells match the layout, before cleaning: the share of
    the layout's well pixels that are dark in the art, and the share of the
    ring just round each well (2 px) that is dark too (the art's hole spilling
    past the layout's).
    """
    px = image.load()
    mask = well_mask()
    grown = mask.copy()
    for _ in range(2):
        g = grown.load()
        m = grown.copy().load()
        for y in range(H):
            for x in range(W):
                if not m[x, y] and any(0 <= x + dx < W and 0 <= y + dy < H and m[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    g[x, y] = 1
    inside = ring = dark_in = dark_ring = 0
    mk, gr = mask.load(), grown.load()
    for y in range(H):
        for x in range(W):
            dark = px[x, y] == INK
            if mk[x, y]:
                inside += 1
                dark_in += dark
            elif gr[x, y]:
                ring += 1
                dark_ring += dark
    return dark_in / inside, dark_ring / ring


def clean_wells(image: Image.Image) -> None:
    """
    The wells made exactly dark where cockpit.ts's layout has them: the warp
    and the box-average leave their edges half-tone, and a well of the art
    that falls a pixel short of the layout's is painted out to it. The layout
    is the code's and stays; the art is fitted to it.
    """
    d = ImageDraw.Draw(image)
    for cx, cy, r in DIALS:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=INK)
    for x, y, w, h in WELLS:
        d.rectangle((x, y, x + w - 1, y + h - 1), fill=INK)


def edge_tile(image: Image.Image) -> Image.Image:
    """
    The 32 x 76 tile repeated past the block's ends. The art has no plain
    32 px stretch (a well, a dial or a screw is always in it), so the tile is
    the plate's own rims (its top and bottom 7 rows, from the quietest stretch
    of rim) over a fixed speckle drawn from this state's own plate: the
    colours of the plain plate left of the first dial, in their shares, so
    the worn states' tiles are as rusty as their blocks.
    """
    px = image.load()
    olive = {PALETTE[1], OLIVE, PALETTE[3]}

    def score(x0: int) -> int:
        return sum(1 for x in range(x0, x0 + TILE) for y in list(range(0, 7)) + list(range(H - 7, H)) if px[x, y] not in olive and px[x, y] not in PALETTE[10:])

    best_x = min(range(20, W - 20 - TILE), key=score)
    tile = image.crop((best_x, 0, best_x + TILE, H))
    # The plain plate's colours: inside the rims, left of the radio, away from every well and its bezel.
    grown = well_mask()
    d = ImageDraw.Draw(grown)
    for cx, cy, r in DIALS:
        d.ellipse((cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6), fill=1)
    for x, y, w, h in WELLS:
        d.rectangle((x - 5, y - 5, x + w + 4, y + h + 4), fill=1)
    g = grown.load()
    sample = sorted(
        (px[x, y] for x in range(3, 440) for y in range(9, H - 9) if not g[x, y] and px[x, y] != INK),
        key=lambda p: sum(p),
    )
    # Blotches, not single pixels: a smooth value noise (8 px cells, repeating
    # every 32 px across so the tile meets itself), each value taken as a
    # quantile of the sample sorted by lightness.
    def lattice(i: int, j: int) -> float:
        return (((i % (TILE // 8)) * 73856093) ^ (j * 19349663) ^ 0x5BD1E995) % 1000 / 1000

    def noise(x: int, y: int) -> float:
        fx, fy = x / 8, y / 8
        i, j = int(fx), int(fy)
        u, v = fx - i, fy - j
        top = lattice(i, j) * (1 - u) + lattice(i + 1, j) * u
        bottom = lattice(i, j + 1) * (1 - u) + lattice(i + 1, j + 1) * u
        return top * (1 - v) + bottom * v

    t = tile.load()
    for y in range(7, H - 7):
        for x in range(TILE):
            # The noise sets the blotch; a fine hash picks within it, as the art's grain.
            grain = (((x * 2654435761) ^ (y * 40503)) % 1000) / 1000
            # The averaged noise crowds round 0.5: stretched a little, and kept off
            # the sample's ends (the chipped paint and the shadows are the art's
            # drawn marks, not its grain: repeated every 32 px they read as a pattern).
            q = 0.5 + (noise(x, y) - 0.5) * 1.4 + (grain - 0.5) * 0.8
            q = min(0.88, max(0.12, q))
            t[x, y] = sample[int(q * len(sample))]
    return tile


def main() -> None:
    art = Image.open(SOURCE).convert('RGB')
    OUT.mkdir(parents=True, exist_ok=True)
    for state, box in enumerate(bands(art)):
        strip = art.crop(box)
        block = to_palette(warp(strip))
        filled, spill = check(block)
        print(f'state {state}: strip {strip.size[0]} x {strip.size[1]} at {box[:2]}; '
              f'the layout\'s wells {filled:.0%} dark in the art, the ring round them {spill:.0%} dark')
        tile = edge_tile(block)
        clean_wells(block)
        block.save(OUT / f'painel-fundo-{state}.png')
        tile.save(OUT / f'painel-borda-{state}.png')
    print('wrote', OUT / 'painel-fundo-{0..3}.png', 'and', OUT / 'painel-borda-{0..3}.png')


if __name__ == '__main__':
    main()
