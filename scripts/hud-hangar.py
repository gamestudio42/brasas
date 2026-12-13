"""
The hangar, from the owner's art: art-hud/hangar-original.png (1672x941)
reduced to 640x360, and the aircraft in its four stages from
art-hud/aviao-4-fases-ref.png (stage 0 top left, 1 top right, 2 bottom left,
3 bottom right), each keyed off its dark ground and fitted into 320x180.
All of it locked to one palette: the clipboard's (hud-prancheta.py) and the
hangar's own tones, 40 of them, picked from the art itself.

    python scripts/hud-hangar.py

The village map, art-hud/vila-original.png (1672x941), goes the same way to
640x360, on the clipboard's palette and its own 40 tones.

The village's insides, art-hud/pecas-original.png (the parts shop),
bar-original.png (the bar and store) and coop-original.png (the co-op's
office), all 1672x941, go the same way, each on its own 40 tones.

The house inside (casa-original.png) too. The people in them, each on its
scene's palette, cut at the counter's top so the scene's own counter stands in
front: the parts man (pecas-vendedor-original.png), the barman
(bar-dono-original.png), the co-op's clerk (retrato-balcao-original.png,
painted on a checkerboard that is taken off), and the truco table
(bar-truco-original.png), whole.

Writes apps/spike/public/hud/hangar.png, hangar-aviao-0..3.png, vila.png,
pecas.png, bar.png, coop.png, casa.png and gente-vendedor.png,
gente-dono.png, gente-atendente.png, gente-truco.png.
"""
from __future__ import annotations

import importlib.util
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'apps/spike/art-hud'
OUT = ROOT / 'apps/spike/public/hud'

spec = importlib.util.spec_from_file_location('prancheta', ROOT / 'scripts/hud-prancheta.py')
prancheta = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prancheta)

SIZE = (640, 360)
PLANE = (320, 180)

import importlib.util as _iu
_spec = _iu.spec_from_file_location('hud_clean', __import__('pathlib').Path(__file__).resolve().parent / 'hud_clean.py')
hud_clean = _iu.module_from_spec(_spec)
_spec.loader.exec_module(hud_clean)


def palette_from(images: list[Image.Image], count: int) -> list[tuple[int, int, int]]:
    """The art's own tones: a median cut over all of it, merged with the clipboard's."""
    width = sum(image.width for image in images)
    height = max(image.height for image in images)
    sheet = Image.new('RGB', (width, height))
    x = 0
    for image in images:
        sheet.paste(image, (x, 0))
        x += image.width
    picked = sheet.quantize(count, method=Image.Quantize.MEDIANCUT).getpalette()[: count * 3]
    tones = [tuple(picked[i : i + 3]) for i in range(0, len(picked), 3)]
    return list(dict.fromkeys([*prancheta.PALETTE, *tones]))


def lock(image: Image.Image, palette: list[tuple[int, int, int]]) -> Image.Image:
    """Every opaque pixel to its nearest tone; no dithering, so the pixels stay flat."""
    flat = []
    for colour in palette:
        flat.extend(colour)
    flat.extend([0, 0, 0] * (256 - len(palette)))
    holder = Image.new('P', (1, 1))
    holder.putpalette(flat)
    rgb = image.convert('RGB').quantize(palette=holder, dither=Image.Dither.NONE).convert('RGB')
    if image.mode == 'RGBA':
        rgb.putalpha(image.getchannel('A'))
    return rgb


def keyed(image: Image.Image) -> Image.Image:
    """The dark ground taken off: flood from the border through near-black pixels."""
    image = image.convert('RGBA')
    w, h = image.size
    px = image.load()
    ground = px[2, 2]
    # The ground is flat (within 7 of its own tone): a tight key keeps the tyres and the rust.
    dark = lambda c: abs(c[0] - ground[0]) + abs(c[1] - ground[1]) + abs(c[2] - ground[2]) < 12
    seen = bytearray(w * h)
    queue = deque()
    for x in range(w):
        queue.extend([(x, 0), (x, h - 1)])
    for y in range(h):
        queue.extend([(0, y), (w - 1, y)])
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not dark(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        queue.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    # The ground seen through the gaps (under the wing, between the struts):
    # big pockets of dark the flood could not reach. Small dark spots are paint.
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0 * w + x0] or not dark(px[x0, y0]):
                continue
            pocket = []
            queue.append((x0, y0))
            while queue:
                x, y = queue.popleft()
                if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x] or not dark(px[x, y]):
                    continue
                seen[y * w + x] = 1
                pocket.append((x, y))
                queue.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
            if len(pocket) > 400:
                for x, y in pocket:
                    px[x, y] = (0, 0, 0, 0)
    return image


def cleaned(image: Image.Image, ground: tuple[int, int, int], ink: tuple[int, int, int]) -> Image.Image:
    """
    The keyed sprite, after reduction, without what the cut left: specks and
    spurs, pinholes, and the rim of near-ground pixels around the wheels and the
    boom's legs. Alpha is 0 or 255; a 1 px ink outline closes the silhouette.
    """
    image = image.convert('RGBA')
    w, h = image.size
    px = image.load()
    solid = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] == 255
    near = lambda c: abs(c[0] - ground[0]) + abs(c[1] - ground[1]) + abs(c[2] - ground[2]) < 70
    for _ in range(2):
        # The rim: dark ground-coloured pixels on the edge.
        rim = [(x, y) for y in range(h) for x in range(w)
               if solid(x, y) and near(px[x, y]) and not all(solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in rim:
            px[x, y] = (0, 0, 0, 0)
        # Spurs: a pixel held by one neighbour or none.
        spurs = [(x, y) for y in range(h) for x in range(w)
                 if solid(x, y) and sum(solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1]
        for x, y in spurs:
            px[x, y] = (0, 0, 0, 0)

    def parts(want_solid: bool) -> list[list[tuple[int, int]]]:
        seen = bytearray(w * h)
        found = []
        for y0 in range(h):
            for x0 in range(w):
                if seen[y0 * w + x0] or solid(x0, y0) != want_solid:
                    continue
                part, queue = [], deque([(x0, y0)])
                seen[y0 * w + x0] = 1
                while queue:
                    x, y = queue.popleft()
                    part.append((x, y))
                    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and solid(nx, ny) == want_solid:
                            seen[ny * w + nx] = 1
                            queue.append((nx, ny))
                found.append(part)
        return found

    # Specks: bits of opaque standing alone.
    for part in parts(True):
        if len(part) < 14:
            for x, y in part:
                px[x, y] = (0, 0, 0, 0)
    # Pinholes: tiny pockets of transparent closed in by the aircraft.
    for part in parts(False):
        if len(part) < 5 and all(0 < x < w - 1 and 0 < y < h - 1 for x, y in part):
            for x, y in part:
                px[x, y] = (*ink, 255)
    # The outline: every clear pixel that touches the aircraft.
    edge = [(x, y) for y in range(h) for x in range(w)
            if not solid(x, y) and any(solid(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in edge:
        px[x, y] = (*ink, 255)
    return image


def unchecked(image: Image.Image) -> Image.Image:
    """A painted checkerboard (light greys) taken off from the border in."""
    image = image.convert('RGBA')
    w, h = image.size
    px = image.load()
    light = lambda c: min(c[:3]) > 200 and max(c[:3]) - min(c[:3]) < 16
    seen = bytearray(w * h)
    queue = deque([(x, 0) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while queue:
        x, y = queue.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not light(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        queue.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    return image


def person(image: Image.Image, cut: float, height: int) -> Image.Image:
    """Cut at `cut` of the height (the counter's top), cropped, `height` tall, hard alpha."""
    image = image.convert('RGBA')
    image = image.crop((0, 0, image.width, round(image.height * cut)))
    image = image.crop(image.getchannel('A').point(lambda a: 255 if a > 128 else 0).getbbox())
    small = image.resize((round(image.width * height / image.height), height), Image.Resampling.BOX)
    small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 140 else 0))
    return small


def fitted(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    """Cropped to what is left, reduced to fit `size`, and set on its bottom centre."""
    box = image.getchannel('A').point(lambda a: 255 if a > 0 else 0).getbbox()
    image = image.crop(box)
    scale = min(size[0] / image.width, size[1] / image.height)
    small = image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))), Image.Resampling.BOX)
    # Hard edges: an alpha is either there or not.
    small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 170 else 0))
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    canvas.paste(small, ((size[0] - small.width) // 2, size[1] - small.height), small)
    return canvas


def main() -> None:
    hangar = Image.open(ART / 'hangar-original.png').convert('RGB')
    planes_art = Image.open(ART / 'aviao-4-fases-ref.png').convert('RGB')
    hw, hh = planes_art.width // 2, planes_art.height // 2
    quads = [planes_art.crop((qx * hw, qy * hh, (qx + 1) * hw, (qy + 1) * hh)) for qy in (0, 1) for qx in (0, 1)]
    # The hangar's tones and the aircraft's (its greens are few, so they get their own pick).
    palette = list(dict.fromkeys([*palette_from([hangar.resize((836, 470))], 40), *palette_from([quad.resize((443, 221)) for quad in quads], 32)]))
    small = hangar.resize(SIZE, Image.Resampling.BOX)
    lock(small, palette).save(OUT / 'hangar.png')
    for stage, quad in enumerate(quads):
        ink = min(palette, key=sum)
        sprite = lock(fitted(keyed(quad), PLANE), palette)
        cleaned(sprite, quad.getpixel((2, 2)), ink).save(OUT / f'hangar-aviao-{stage}.png')
    village = Image.open(ART / 'vila-original.png').convert('RGB')
    village_palette = palette_from([village.resize((836, 470))], 40)
    lock(village.resize(SIZE, Image.Resampling.BOX), village_palette).save(OUT / 'vila.png')
    palettes = {}
    for name in ('pecas', 'bar', 'coop', 'casa'):
        inside = Image.open(ART / f'{name}-original.png').convert('RGB')
        palettes[name] = palette_from([inside.resize((836, 470))], 40)
        lock(inside.resize(SIZE, Image.Resampling.BOX), palettes[name]).save(OUT / f'{name}.png')
    # name, art, scene, the counter's top (fraction of the art's height), height in scene pixels.
    people = [
        ('vendedor', 'pecas-vendedor-original.png', 'pecas', 0.725, 76),
        ('dono', 'bar-dono-original.png', 'bar', 0.735, 114),
        ('atendente', 'retrato-balcao-original.png', 'coop', 0.70, 70),
        ('truco', 'bar-truco-original.png', 'bar', 1.0, 174),
    ]
    for name, art, scene, cut, height in people:
        image = Image.open(ART / art)
        if image.mode != 'RGBA':
            image = unchecked(image)
        hud_clean.despeckle(lock(person(image, cut, height), palettes[scene])).save(OUT / f'gente-{name}.png')
    print('palette', len(palette), 'tones; village', len(village_palette))


if __name__ == '__main__':
    main()
