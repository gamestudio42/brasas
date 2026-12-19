"""
The owner's generated art (docs/arte/geracao/geradas/, from GERAR-TUDO.md) into the game.

The generator does not keep the sizes or the exact magenta the templates ask for:
screens come at ~1672 x 941, the 8-face sheets at 1774 x 887, the 4-face sheets at
2172 x 724 (cells 543 x 724, not square), three place screens standing up, and the
magenta is near #FF00FF but never it (on Cida's and Neném's sheets, a gradient). So:

- the talking portraits: each sheet keyed with a tolerant magenta and a one-pixel
  erosion of the pink fringe, every cell cut square (the 4-face cells by the head:
  from just above the hat), and written as the sheet scripts/hud-personagens.py
  reads: art-hud/retratos/<who>.png, 1536 x 768 or 1536 x 384, on exact magenta.
  The mouth sheets (<who>-bocas.png) have each cell moved to sit on the neutral
  face, so a mouth pasted on it lands where the mouth is.
- the photo-novel's screens: public/hud/fotonovela/tela-<nn>.png, 640 x 360 on
  the screens' shared palette (scripts/hud_paleta.py), no dither; the flat
  sky-cyan band the generator leaves on top painted the conversation strip's ink.
- the letters and the photo: public/hud/cartas/carta-<n>.png, the same way.
- the hangar with its side door and the bar without its table: copied over
  art-hud/hangar-original.png and bar-original.png; scripts/hud-hangar.py does
  the rest.
- the places' screens (board, bench, account book, parts counter, co-op contract,
  receipt, tab book, calendar): public/hud/lugares/<name>.png, 640 x 360, the
  magenta made transparent, the standing ones fitted by height. The receipt's
  flat beige card behind the objects is keyed with the magenta. No screen uses
  them yet.

The generated files stay where the owner put them (not in git: 37 PNGs, ~87 MB).

    python scripts/hud-geradas.py
    python scripts/hud-personagens.py
    python scripts/hud-hangar.py
"""
from __future__ import annotations

import importlib.util
import shutil
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / 'docs/arte/geracao/geradas'
ART = ROOT / 'apps/spike/art-hud'
OUT = ROOT / 'apps/spike/public/hud'

spec = importlib.util.spec_from_file_location('hangar', ROOT / 'scripts/hud-hangar.py')
hangar = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hangar)
# Every screen on the one shared palette, lone pixels cleaned (scripts/hud_paleta.py; owner, 16/12).
spec = importlib.util.spec_from_file_location('hud_paleta', ROOT / 'scripts/hud_paleta.py')
paleta = importlib.util.module_from_spec(spec)
spec.loader.exec_module(paleta)

MAGENTA = (255, 0, 255)
CELL = 384
SIZE = (640, 360)

# The generated file of each sheet, and who it is.
SHEETS = {
    'juvenal': 'juvenal expressoes',
    'dulce': 'dulce expressoes',
    'rosalia': 'rosalia expressoes',
    'ozias': 'ozias expressoes',
    'bile': 'bile expressoes',
    'haroldo': 'doutor expressoes',
    'cida': 'cida expressoes',
    'bar': 'bar expressoes',
    'kaminski': 'kazinski expressoes',
    'vidal': 'vidal expressoes',
    'tiao': 'tiao expressoes',
    'nenem': 'nene expressoes',
    # The long campaign's clients (docs/arte/geracao/prompts/LOTE-18-12.md, R1 to R4).
    'arlindo': '../../referencia/personagens/arlindo expressoes',
    'ingrid': '../../referencia/personagens/ingrid-expressoes',
    'takeda': 'takeda expressoes',
    'moura': 'seu moura',
}
NEW_SHEETS = ('arlindo', 'ingrid', 'takeda', 'moura')
MOUTHS = {'juvenal': 'juvenal bocas', 'dulce': 'dulce bocas', 'rosalia': 'roslia vozes'}
# Who is drawn looking the wrong way, to be mirrored (none: Juvenal came looking right, as asked).
MIRRORED: set[str] = set()
LETTERS = {1: 'carta dobrada', 2: 'carta com envelope', 3: 'foto antiga'}
PLACES = {
    'quadro-contratos': 'quadro contratos',
    'bancada-consertos': 'bancada conserto',
    'caderneta-contas': 'caderneta de contas',
    'balcao-pecas': 'balcao de peças',
    'contrato-coop': 'contrato coop',
    'recibo': 'recibo',
    'fiado': 'fiado',
    'calendario': 'calendario',
}


def background(a: np.ndarray) -> np.ndarray:
    """The magenta, tolerant: red and blue high over green (gradients and fringes included)."""
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    core = (r > 150) & (b > 150) & (g < 110) & (r - g > 90) & (b - g > 90)
    # The fringe: a pinkish pixel beside the background goes with it, once.
    pink = (r > 140) & (b > 120) & (g < 150) & (r - g > 50) & (b - g > 40)
    near = np.zeros_like(core)
    near[1:, :] |= core[:-1, :]
    near[:-1, :] |= core[1:, :]
    near[:, 1:] |= core[:, :-1]
    near[:, :-1] |= core[:, 1:]
    return core | (pink & near)


def keyed(image: Image.Image) -> Image.Image:
    a = np.asarray(image.convert('RGB'))
    alpha = np.where(background(a), 0, 255).astype(np.uint8)
    out = Image.fromarray(a).convert('RGBA')
    out.putalpha(Image.fromarray(alpha))
    return out


def on_magenta(image: Image.Image) -> Image.Image:
    """An RGBA image flattened on exact magenta, as the portrait cutter keys it."""
    flat = Image.new('RGB', image.size, MAGENTA)
    flat.paste(image, (0, 0), image)
    return flat


def cells(path: Path) -> list[Image.Image]:
    """The sheet's cells, keyed, each square, left to right and top to bottom."""
    sheet = keyed(Image.open(path))
    w, h = sheet.size
    if w / h > 2.5:
        # Four tall cells: a square from just above the head.
        cw = w // 4
        out = []
        for k in range(4):
            cell = sheet.crop((k * cw, 0, (k + 1) * cw, h))
            rows = np.where(np.asarray(cell.getchannel('A')).max(axis=1) > 0)[0]
            top = int(rows[0]) if len(rows) else 0
            y0 = max(0, min(top - cw // 40, h - cw))
            out.append(cell.crop((0, y0, cw, y0 + cw)))
        return out
    cw, ch = w / 4, h / 2
    return [sheet.crop((round(k % 4 * cw), round(k // 4 * ch), round((k % 4 + 1) * cw), round((k // 4 + 1) * ch))) for k in range(8)]


def sheet_of(faces: list[Image.Image]) -> Image.Image:
    rows = (len(faces) + 3) // 4
    out = Image.new('RGBA', (CELL * 4, CELL * rows), (0, 0, 0, 0))
    for n, face in enumerate(faces):
        out.paste(face.resize((CELL, CELL), Image.Resampling.LANCZOS), (n % 4 * CELL, n // 4 * CELL))
    return out


def aligned(face: Image.Image, to: Image.Image, reach: int = 24) -> Image.Image:
    """`face` moved (whole pixels, within `reach`) to sit best on `to`: its alpha on the other's."""
    a = np.asarray(to.getchannel('A'), dtype=np.float32)[::4, ::4]
    b = np.asarray(face.getchannel('A'), dtype=np.float32)[::4, ::4]
    best, at = None, (0, 0)
    step = reach // 4
    for dy in range(-step, step + 1):
        for dx in range(-step, step + 1):
            moved = np.roll(np.roll(b, dy, axis=0), dx, axis=1)
            score = float(np.abs(moved - a).mean())
            if best is None or score < best:
                best, at = score, (dx * 4, dy * 4)
    out = Image.new('RGBA', face.size, (0, 0, 0, 0))
    out.paste(face, at, face)
    return out


def portraits() -> None:
    folder = ART / 'retratos'
    folder.mkdir(exist_ok=True)
    neutral = {}
    for who, name in SHEETS.items():
        faces = cells(GEN / f'{name}.png')
        if who in MIRRORED:
            faces = [face.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for face in faces]
        faces = [face.resize((CELL, CELL), Image.Resampling.LANCZOS) for face in faces]
        neutral[who] = faces[0]
        on_magenta(sheet_of(faces)).save(folder / f'{who}.png', optimize=True)
    for who, name in MOUTHS.items():
        faces = cells(GEN / f'{name}.png')
        if who in MIRRORED:
            faces = [face.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for face in faces]
        faces = [aligned(face.resize((CELL, CELL), Image.Resampling.LANCZOS), neutral[who]) for face in faces]
        on_magenta(sheet_of(faces)).save(folder / f'{who}-bocas.png', optimize=True)


def decyaned(image: Image.Image) -> Image.Image:
    """
    The template's cyan guide lines, when the generator kept them (screen 7 framed its
    balloon band): each cyan pixel, and the two around it, filled from its neighbours.
    """
    a = np.asarray(image).astype(np.int16)
    # Green as high as blue: the guide, not the sky (whose blue is well over its green).
    cyan = (a[..., 0] < 110) & (a[..., 1] > 180) & (a[..., 2] > 190) & (np.abs(a[..., 1] - a[..., 2]) < 30)
    if cyan.sum() < 200:
        return image
    mask = np.asarray(Image.fromarray(cyan.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    a = a.copy()
    for _ in range(12):
        if not mask.any():
            break
        for dy, dx in ((0, 3), (0, -3), (3, 0), (-3, 0)):
            src = np.roll(np.roll(a, dy, 0), dx, 1)
            ok = np.roll(np.roll(~mask, dy, 0), dx, 1) & mask
            a[ok] = src[ok]
            mask &= ~ok
    return Image.fromarray(a.astype(np.uint8))


# The photo-novel's conversation strip (game/photo-novel.ts, STRIP and STRIP_INK).
STRIP = 90
STRIP_INK = (26, 18, 12)


def unbanded(image: Image.Image, key: str) -> Image.Image:
    """
    The band the template asks to keep flat for the balloons comes as a sky-cyan
    rectangle across the top: found (the rows from the top that keep the colour of
    the first ones, the cyan frame of screen 7 included) and painted the strip's
    ink, so nothing of it shows even where the strip would not reach.
    """
    a = np.asarray(image).astype(np.int16)
    ref = np.median(a[2:8].reshape(-1, 3), axis=0)
    cyan = (a[..., 0] < 120) & (a[..., 1] > 170) & (a[..., 2] > 180)
    bottom = 0
    for y in range(a.shape[0] // 2):
        same = (np.abs(a[y] - ref).sum(axis=1) < 45).mean()
        if same < 0.85 and cyan[y].mean() < 0.5:
            break
        bottom = y + 1
    if bottom < 8:
        return image
    if bottom + 3 > STRIP - 3:
        raise SystemExit(f'tela-{key}: the band goes to {bottom} px, under the strip ({STRIP})')
    a = a.copy()
    a[: bottom + 3] = STRIP_INK
    print(f'tela-{key}: band of {bottom} px painted over')
    return Image.fromarray(a.astype(np.uint8))


# The long campaign's screens (docs/arte/geracao/prompts/LOTE-18-12.md, F1 to F12), named as the owner saved them.
ACT2_SCREENS = {f'{n:02d}': name for n, name in zip(range(11, 23), ['tela-11', 'tela 12', 'tela-13', 'tela-14', 'tela-15', 'tela-16', 'tela 17', 'tela 18', 'tela-19', 'tela-20', 'tela-21', 'tela-22'])}


def pictures(names: dict, folder: str, pattern: str) -> None:
    out = OUT / folder
    out.mkdir(exist_ok=True)
    for key, name in names.items():
        image = decyaned(Image.open(GEN / f'{name}.png').convert('RGB'))
        small = image.resize(SIZE, Image.Resampling.BOX)
        if folder == 'fotonovela':
            small = unbanded(small, key)
        paleta.lock(small).save(out / pattern.format(key), optimize=True)


def flood_beige(image: Image.Image) -> Image.Image:
    """
    The receipt's flat card behind the objects: flooded in from its four corners
    through its own tone (within 40), and made transparent.
    """
    rgb = image.convert('RGB')
    mark = (1, 254, 3)
    w, h = rgb.size
    for corner in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)):
        if rgb.getpixel(corner) != mark:
            ImageDraw.floodfill(rgb, corner, mark, thresh=40)
    a = np.asarray(rgb)
    alpha = np.asarray(image.getchannel('A')).copy()
    alpha[(a[..., 0] == 1) & (a[..., 1] == 254) & (a[..., 2] == 3)] = 0
    # The card's rim the flood left: thin lines, thinner than anything drawn.
    opened = Image.fromarray(alpha).filter(ImageFilter.MinFilter(11)).filter(ImageFilter.MaxFilter(11))
    alpha = np.minimum(alpha, np.asarray(opened))
    out = image.copy()
    out.putalpha(Image.fromarray(alpha))
    return out


def places() -> None:
    out = OUT / 'lugares'
    out.mkdir(exist_ok=True)
    for key, name in PLACES.items():
        image = keyed(Image.open(GEN / f'{name}.png'))
        bbox = image.getchannel('A').getbbox()
        image = image.crop(bbox)
        if key == 'recibo':
            image = flood_beige(image)
            image = image.crop(image.getchannel('A').getbbox())
        scale = min((SIZE[0] - 16) / image.width, (SIZE[1] - 16) / image.height)
        small = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.BOX)
        small = paleta.lock(small)
        a = np.asarray(small.getchannel('A'))
        small.putalpha(Image.fromarray(np.where(a >= 128, 255, 0).astype(np.uint8)))
        canvas = Image.new('RGBA', SIZE, (0, 0, 0, 0))
        canvas.paste(small, ((SIZE[0] - small.width) // 2, (SIZE[1] - small.height) // 2), small)
        canvas.save(out / f'{key}.png', optimize=True)


# The event screens (GERAR-EVENTOS.md): file in geradas/ -> public/hud/eventos/<key>.png.
EVENTS = {
    'pouso-fora': 'evento pouso fora',
    'reboque': 'evento-reboque',
    'avaria': 'evento-de volta com avaria',
    'fim-dia-hangar': 'evento-fim-dia-hangar',
    'fim-dia-casa': 'evento-fim-dia-casa',
    'pousou-sozinho': 'evento-pousou-sozinho',
    'bateu': 'evento-bateu',
    'perdido': 'evento-perdido',
    'primeira-chuva': 'evento-primeira-chuva',
    'queimada': 'evento-queimada',
    'friagem': 'evento-friagem',
    'veranico': 'evento-veranico',
    'oficina': 'evento-oficina',
    'pescaria': 'evento-pescaria',
    'quermesse': 'evento-quermesse',
    'cidade': 'evento-cidade',
}
# Objects on magenta, whole screen (640 x 360, the background clear): the notice's sheet (public/hud/) and
# the forecast board (public/hud/lugares/, a place's sheet). The board's cyan windows (the thermometer's tube,
# the hygrometer's face, the note) are painted plain, glass and paper, for the game to draw on.
BOARDS = {'folha-aviso': 'folha-aviso', 'lugares/previsao': 'previsao'}
WINDOWS = {'previsao': [((0, 200), (236, 232, 216)), ((200, 360), (240, 226, 190)), ((360, 640), (245, 234, 208))]}
# The photo-novel's picture window (PIC in game/photo-novel.ts), where an event's art goes whole.
PIC = (624, 330)


def painted(image: Image.Image) -> Image.Image:
    """
    The first event screens came back with the template drawn in: the cyan band
    on top and the dark grey strips round the picture, with a white line. The
    painting is the block of rows and columns that are mostly neither of those.
    """
    a = np.asarray(image).astype(np.int16)
    cyan = (a[..., 0] < 140) & (a[..., 1] > 170) & (a[..., 2] > 200)
    grey = np.abs(a - np.array([70, 64, 54])).sum(axis=2) < 50
    white = (a > 232).all(axis=2)
    paint = ~(cyan | grey | white)
    # The later screens came back painted edge to edge, with no template (no grey strips, no white line): keep them
    # whole, as a blue sky reads as the template's cyan.
    frame = [(grey.mean(axis=0) > 0.5).sum(), (grey.mean(axis=1) > 0.5).sum(), (white.mean(axis=0) > 0.5).sum(), (white.mean(axis=1) > 0.5).sum()]
    if max(frame) < 3:
        inset = max(2, image.width // 200)
        return image.crop((inset, inset, image.width - inset, image.height - inset))
    rows = np.where(paint.mean(axis=1) > 0.7)[0]
    cols = np.where(paint[rows[0] : rows[-1] + 1].mean(axis=0) > 0.7)[0]
    # The template's white line, when the painting runs past it: start inside it.
    lines = np.where(white.mean(axis=1) > 0.5)[0]
    top = [y for y in lines if y < a.shape[0] // 2]
    under = [y for y in lines if y > a.shape[0] // 2]
    rows = rows[(rows > (max(top) if top else -1)) & (rows < (min(under) if under else a.shape[0]))]
    lines = np.where(white[rows[0] : rows[-1] + 1].mean(axis=0) > 0.5)[0]
    left = [x for x in lines if x < a.shape[1] // 2]
    right = [x for x in lines if x > a.shape[1] // 2]
    cols = cols[(cols > (max(left) if left else -1)) & (cols < (min(right) if right else a.shape[1]))]
    inset = max(2, image.width // 200)
    box = (cols[0] + inset, rows[0] + inset, cols[-1] + 1 - inset, rows[-1] + 1 - inset)
    return image.crop(box)


def events() -> None:
    out = OUT / 'eventos'
    out.mkdir(exist_ok=True)
    for key, name in EVENTS.items():
        path = GEN / f'{name}.png'
        if not path.exists():
            continue
        image = painted(Image.open(path).convert('RGB'))
        # Cover the window: cut the sides (or the top) to its shape, centred.
        want = PIC[0] / PIC[1]
        if image.width / image.height > want:
            w = round(image.height * want)
            image = image.crop(((image.width - w) // 2, 0, (image.width - w) // 2 + w, image.height))
        else:
            h = round(image.width / want)
            image = image.crop((0, 0, image.width, h))
        small = image.resize(PIC, Image.Resampling.BOX)
        paleta.lock(small).save(out / f'{key}.png', optimize=True)
        print(f'evento {key}: {image.size} -> {PIC}')


def boards() -> None:
    for key, name in BOARDS.items():
        path = GEN / f'{name}.png'
        if not path.exists():
            continue
        small = keyed(Image.open(path)).resize(SIZE, Image.Resampling.BOX)
        if name in WINDOWS:
            a = np.asarray(small).copy()
            r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
            cyan = (g > 150) & (b > 150) & (r < g - 60) & (r < b - 60)
            for (x0, x1), colour in WINDOWS[name]:
                part = np.zeros_like(cyan)
                part[:, x0:x1] = True
                a[cyan & part, :3] = colour
            small = Image.fromarray(a)
        small = paleta.lock(small)
        a = np.asarray(small.getchannel('A'))
        small.putalpha(Image.fromarray(np.where(a >= 128, 255, 0).astype(np.uint8)))
        small.save(OUT / f'{key}.png', optimize=True)
        print(f'folha {key}: {SIZE}')


# The keyring (docs/arte/geracao/GERAR-CHAVEIRO-VILA.md): key, pin with its ring, ribbon, left to right on
# magenta, in the sheet's first row (the second, the alternatives, is left). Each piece trimmed, all reduced
# by the one factor that makes the key KEY_PX tall (the same pixel for all three), the alpha cut hard and the
# lone pixels dropped. game/cabin3d.ts hangs them by their top middle, at the size they come.
KEYRING = ['chave', 'pino', 'fita']
KEY_PX = 32


def runs(mask: np.ndarray, gap: int = 12) -> list[tuple[int, int]]:
    """The spans where `mask` is on, joined across gaps narrower than `gap`."""
    spans: list[tuple[int, int]] = []
    start = None
    for at, on in enumerate(list(mask) + [False]):
        if on and start is None:
            start = at
        elif not on and start is not None:
            if spans and start - spans[-1][1] < gap:
                spans[-1] = (spans[-1][0], at)
            else:
                spans.append((start, at))
            start = None
    return [span for span in spans if span[1] - span[0] > gap]


def keyring() -> None:
    source = GEN / 'chaveiro.png'
    if not source.exists():
        return
    image = keyed(Image.open(source))
    alpha = np.asarray(image)[..., 3] > 0
    top, bottom = runs(alpha.any(axis=1))[0]
    row = image.crop((0, top, image.width, bottom))
    pieces = []
    for x0, x1 in runs(np.asarray(row)[..., 3].any(axis=0))[:3]:
        piece = row.crop((x0, 0, x1, row.height))
        pieces.append(piece.crop(piece.getbbox()))
    (OUT / 'cabine').mkdir(exist_ok=True)
    # At the cabin's pixel, and the pin and ribbon three times finer for the 2D panel (cockpit.ts hangs them from
    # the key of its fine lock: owner, 13/12, "você esqueceu o chaveiro").
    for name, piece, scale, suffix in [(n, p, KEY_PX / pieces[0].height, '') for n, p in zip(KEYRING, pieces)] + \
            [(n, p, 3 * KEY_PX / pieces[0].height, '-hd') for n, p in list(zip(KEYRING, pieces))[1:]]:
        small = piece.resize((max(1, round(piece.width * scale)), max(1, round(piece.height * scale))), Image.Resampling.BOX)
        a = np.asarray(small).copy()
        solid = a[..., 3] > 140
        # A lone pixel (no solid neighbour) is dropped.
        near = np.zeros_like(solid)
        near[1:, :] |= solid[:-1, :]
        near[:-1, :] |= solid[1:, :]
        near[:, 1:] |= solid[:, :-1]
        near[:, :-1] |= solid[:, 1:]
        a[..., 3] = np.where(solid & near, 255, 0)
        Image.fromarray(a).save(OUT / 'cabine' / f'{name}{suffix}.png')
        print(name + suffix, small.size)


# The ignition lock seen from the front (geradas/chave no contato.png): the bezel with the key standing in
# its cylinder, for the 3D cabin (cabin3d.ts; at the 2D panel's size it turns to mud): the plate
# LOCK_PX wide, and the cylinder (a disc of CYLINDER of the plate's radius, the key in it) turned a quarter
# to the right with the engine on, as a real one turns with its key.
LOCK_PX = 30
LOCK_HD = 96
CYLINDER = 0.62


def lock() -> None:
    """The lock at LOCK_PX for the 3D cabin, and at LOCK_HD for the 2D panel, where cockpit.ts lays it over the
    panel art's lock on a canvas of its own, finer than the panel's pixel (owner, 13/12: "não parece a que eu gerei")."""
    source = GEN / 'chave no contato.png'
    if not source.exists():
        return
    image = keyed(Image.open(source))
    plate = image.crop(image.getbbox())
    (OUT / 'cabine').mkdir(exist_ok=True)
    for size, suffix in ((LOCK_PX, ''), (LOCK_HD, '-hd')):
        small = plate.resize((size, round(plate.height * size / plate.width)), Image.Resampling.BOX)
        a = np.asarray(small).copy()
        a[..., 3] = np.where(a[..., 3] > 140, 255, 0)
        Image.fromarray(a).save(OUT / 'cabine' / f'fechadura{suffix}.png')
        h, w = a.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w]
        r = CYLINDER * w / 2
        inside = (xx + 0.5 - w / 2) ** 2 + (yy + 0.5 - h / 2) ** 2 <= r * r
        b = a.copy()
        b[..., 3] = np.where(inside, b[..., 3], 0)
        Image.fromarray(b).save(OUT / 'cabine' / f'cilindro{suffix}.png')
        print('fechadura' + suffix, small.size)


def village() -> None:
    """The new village (vila-v2): the owner's art cut to the game's 640 x 360, over public/hud/vila.png."""
    source = GEN / 'vila v2.png'
    if not source.exists():
        return
    image = Image.open(source).convert('RGB')
    target = 16 / 9
    if image.width / image.height > target:
        w = round(image.height * target)
        image = image.crop(((image.width - w) // 2, 0, (image.width - w) // 2 + w, image.height))
    else:
        h = round(image.width / target)
        image = image.crop((0, (image.height - h) // 2, image.width, (image.height - h) // 2 + h))
    image.resize((640, 360), Image.Resampling.BOX).save(OUT / 'vila.png')


# The parts' screens (docs/jogo/campanha-longa.md, 2): Bilé's shelves and the orders' notebook
# inside a cyan frame on magenta, the scrapyard's yard on its own sky; and the parts' icons, a 4 x 4
# grid of cyan boxes (the first 8 drawn). public/hud/lugares/<key>.png, public/hud/pecas/<id>.png.
FRAMED = {'catalogo': 'lugar catalogo', 'encomendas': 'lugar encomendas'}
ICONS = ('tanque-grande', 'bicos-leque', 'bicos-gota', 'motor-envenenado', 'helice-nova', 'farol', 'radioaltimetro', 'radio-vhf')


def cyan(a: np.ndarray) -> np.ndarray:
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    return (g > 170) & (b > 170) & (r < 120)


def inside_frame(image: Image.Image) -> Image.Image:
    """What a cyan frame holds: from its lines inward, a few pixels in past them."""
    a = np.asarray(image.convert('RGB'))
    mask = cyan(a)
    rows = np.where(mask.sum(axis=1) > a.shape[1] * 0.5)[0]
    cols = np.where(mask.sum(axis=0) > a.shape[0] * 0.5)[0]
    return image.crop((int(cols[0]) + 6, int(rows[0]) + 6, int(cols[-1]) - 5, int(rows[-1]) - 5))


def parts() -> None:
    out = OUT / 'lugares'
    for key, name in FRAMED.items():
        image = inside_frame(Image.open(GEN / f'{name}.png').convert('RGB'))
        scale = min((SIZE[0] - 16) / image.width, (SIZE[1] - 16) / image.height)
        small = paleta.lock(image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.BOX).convert('RGBA'))
        canvas = Image.new('RGBA', SIZE, (0, 0, 0, 0))
        canvas.paste(small, ((SIZE[0] - small.width) // 2, (SIZE[1] - small.height) // 2), small)
        canvas.save(out / f'{key}.png', optimize=True)
    # The yard: the generator's flat band on top painted as the sky goes, lighter downward.
    yard = np.asarray(Image.open(GEN / 'lugar sucata.png').convert('RGB')).astype(np.float32)
    flat = np.abs(np.diff(yard[:, 40:-40].mean(axis=1), axis=0)).sum(axis=1)
    edge = int(np.argmax(flat[: yard.shape[0] // 2])) + 1
    below = yard[edge + 3 : edge + 12]
    skyish = (below[..., 2] > below[..., 0] + 40).all(axis=0)
    tone = np.median(below[:, skyish].reshape(-1, 3), axis=0)
    top = tone * np.array([0.78, 0.86, 0.95])
    for y in range(edge):
        yard[y] = top + (tone - top) * (y / max(1, edge))
    image = Image.fromarray(yard.clip(0, 255).astype(np.uint8)).resize(SIZE, Image.Resampling.BOX).convert('RGBA')
    paleta.lock(image).save(out / 'sucata.png', optimize=True)
    # The icons: each box's inside, keyed, to 40 x 40.
    folder = OUT / 'pecas'
    folder.mkdir(exist_ok=True)
    grid = Image.open(GEN / 'icones pecas.png').convert('RGB')
    a = np.asarray(grid)
    mask = cyan(a)
    cols = [int(x) for x in np.where(mask.sum(axis=0) > a.shape[0] * 0.3)[0]]
    rows = [int(y) for y in np.where(mask.sum(axis=1) > a.shape[1] * 0.3)[0]]

    def spans(lines: list[int]) -> list[tuple[int, int]]:
        groups: list[list[int]] = []
        for v in lines:
            if groups and v - groups[-1][-1] <= 3:
                groups[-1].append(v)
            else:
                groups.append([v])
        edges = [(g[0], g[-1]) for g in groups]
        return [(edges[k][1] + 4, edges[k + 1][0] - 4) for k in range(0, len(edges) - 1, 2)]

    xs, ys = spans(cols), spans(rows)
    for n, key in enumerate(ICONS):
        x0, x1 = xs[n % 4]
        y0, y1 = ys[n // 4]
        cell = keyed(grid.crop((x0, y0, x1, y1)))
        cell = cell.crop(cell.getchannel('A').getbbox())
        side = max(cell.size)
        square = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        square.paste(cell, ((side - cell.width) // 2, (side - cell.height) // 2), cell)
        small = square.resize((40, 40), Image.Resampling.BOX)
        al = np.asarray(small.getchannel('A'))
        small.putalpha(Image.fromarray(np.where(al >= 128, 255, 0).astype(np.uint8)))
        paleta.lock(small).save(folder / f'{key}.png', optimize=True)
    print('parts:', len(ICONS), 'icons,', 'yard sky to row', edge)


# The strip beside the hangar (LOTE-18-12 P1, P2): the scene, and each plane parked on it, under its
# tarp (avioes lona.png: the Anu top left, the Tuiuiu top right, the Seriema bottom left) and uncovered
# (the new one of its 4-stage sheet, bottom right). Every quarter at one scale, so the planes keep
# their sizes; each set on its wheels at the bottom centre of 320 x 180. public/hud/pista*.png.
PARKED = {'anu': ('anu 4 fases', 0), 'tuiuiu': ('tuiuiu 4 fases', 1), 'seriema-novo': (None, 2)}


def quarters(path: Path) -> list[Image.Image]:
    image = Image.open(path).convert('RGB')
    hw, hh = image.width // 2, image.height // 2
    return [image.crop((qx * hw, qy * hh, (qx + 1) * hw, (qy + 1) * hh)) for qy in (0, 1) for qx in (0, 1)]


def parked(quad: Image.Image) -> Image.Image:
    sprite = hangar.keyed(quad)
    scale = hangar.PLANE[0] / quad.width
    small = sprite.resize((round(quad.width * scale), round(quad.height * scale)), Image.Resampling.BOX)
    small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 170 else 0))
    box = small.getchannel('A').getbbox()
    small = small.crop(box)
    canvas = Image.new('RGBA', hangar.PLANE, (0, 0, 0, 0))
    canvas.paste(small, ((hangar.PLANE[0] - small.width) // 2, hangar.PLANE[1] - small.height), small)
    ink = min(paleta.palette(), key=sum)
    return hangar.cleaned(paleta.lock(canvas), quad.getpixel((2, 2)), ink)


def strip() -> None:
    scene = Image.open(GEN / 'lugar pista.png').convert('RGB').resize(SIZE, Image.Resampling.BOX)
    paleta.lock(scene).save(OUT / 'pista.png', optimize=True)
    tarps = quarters(GEN / 'avioes lona.png')
    for key, (sheet, n) in PARKED.items():
        parked(tarps[n]).save(OUT / f'pista-{key}-lona.png', optimize=True)
        new = quarters(GEN / f'{sheet}.png')[3] if sheet else quarters(ART / 'aviao-4-fases-ref.png')[3]
        parked(new).save(OUT / f'pista-{key}.png', optimize=True)
    # Dona Dulce's old Seriema, parked once he flies his own: in its stage.
    for stage, quad in enumerate(quarters(ART / 'aviao-4-fases-ref.png')):
        parked(quad).save(OUT / f'pista-seriema-velho-{stage}.png', optimize=True)
    # In the hangar, the plane of the day in its 4 stages: the Anu and the Tuiuiu at the Seriema's scale
    # there (hangar-aviao-N.png, fitted into 320 x 180), so the small one stands small.
    ref = quarters(ART / 'aviao-4-fases-ref.png')[3]
    box = hangar.keyed(ref).getchannel('A').point(lambda a: 255 if a > 0 else 0).getbbox()
    scale = min(hangar.PLANE[0] / (box[2] - box[0]), hangar.PLANE[1] / (box[3] - box[1]))
    ink = min(paleta.palette(), key=sum)
    for key in ('anu', 'tuiuiu'):
        for stage, quad in enumerate(quarters(GEN / f'{PARKED[key][0]}.png')):
            sprite = hangar.keyed(quad)
            sprite = sprite.crop(sprite.getchannel('A').point(lambda a: 255 if a > 0 else 0).getbbox())
            k = min(scale, hangar.PLANE[0] / sprite.width, hangar.PLANE[1] / sprite.height)
            small = sprite.resize((max(1, round(sprite.width * k)), max(1, round(sprite.height * k))), Image.Resampling.BOX)
            small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 170 else 0))
            canvas = Image.new('RGBA', hangar.PLANE, (0, 0, 0, 0))
            canvas.paste(small, ((hangar.PLANE[0] - small.width) // 2, hangar.PLANE[1] - small.height), small)
            hangar.cleaned(paleta.lock(canvas), quad.getpixel((2, 2)), ink).save(OUT / f'hangar-{key}-{stage}.png', optimize=True)
    print('strip: the scene and', len(PARKED) * 2, 'planes; the Anu and the Tuiuiu in the hangar')


def scenes() -> None:
    shutil.copyfile(GEN / 'hangar.png', ART / 'hangar-original.png')
    shutil.copyfile(GEN / 'bar sem mesa.png', ART / 'bar-original.png')


if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['chaveiro-vila']:
        keyring()
        lock()
        village()
        raise SystemExit
    if sys.argv[1:] == ['eventos']:
        events()
        boards()
        raise SystemExit
    if sys.argv[1:] == ['retratos-novos']:
        folder = ART / 'retratos'
        for who in NEW_SHEETS:
            faces = [face.resize((CELL, CELL), Image.Resampling.LANCZOS) for face in cells(GEN / f'{SHEETS[who]}.png')]
            on_magenta(sheet_of(faces)).save(folder / f'{who}.png', optimize=True)
            print(who, len(faces), 'faces')
        raise SystemExit
    if sys.argv[1:] == ['pista']:
        strip()
        raise SystemExit
    if sys.argv[1:] == ['pecas']:
        parts()
        raise SystemExit
    if sys.argv[1:] == ['fotonovela-2']:
        pictures(ACT2_SCREENS, 'fotonovela', 'tela-{}.png')
        raise SystemExit
    portraits()
    pictures({f'{n:02d}': f'prancha {n:02d}' for n in range(1, 11)}, 'fotonovela', 'tela-{}.png')
    pictures(ACT2_SCREENS, 'fotonovela', 'tela-{}.png')
    pictures(LETTERS, 'cartas', 'carta-{}.png')
    places()
    parts()
    strip()
    events()
    boards()
    scenes()
    keyring()
    lock()
    village()
    print('portrait sheets in', ART / 'retratos', '; screens, letters and places in', OUT)
