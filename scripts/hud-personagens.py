"""
The people's art for the game, from the owner's sheets in apps/spike/art-hud/personagens/:

- the pilot's licence (carteira-piloto-original.png): the CPF, the coat of arms, the number,
  the name, the old aircraft's model and the years of the dates painted out with the paper round them, so the game
  writes its own fields there (game/licence.ts): public/hud/carteira.jpg and carteira.json,
  where each field is, in the PNG's pixels;
- the talking portraits (game/portraits.ts): each sheet in apps/spike/art-hud/retratos/<who>.png,
  1536 x 768 (4 x 2 cells of 384, 8 expressions) or 1536 x 384 (4 x 1, 4 expressions), each
  person's own expressions in SHEETS's order, on magenta, cut into public/hud/retratos/<who>-<expression>.png, 64 x 64, the magenta made
  transparent. Until Juvenal's and Dona Dulce's sheets come, their faces are made from the
  fichas (PLACEHOLDER below), the talking face by dropping the jaw of the neutral one.

Run from the repository: python scripts/hud-personagens.py
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'apps/spike/art-hud/personagens'
OUT = ROOT / 'apps/spike/public/hud'

# In the original licence's pixels (1536 x 1024): what is painted out.
PATCHES = {
    'numero': (532, 300, 716, 338),
    'nome': (460, 379, 716, 417),
    'cpf': (452, 582, 722, 644),
    'aeronave': (884, 616, 1128, 662),
    'brasao': (1310, 56, 1446, 204),
    # The years: the game is in 1986 and Juvenal is fifty (the game writes 1936, 1986, 1991).
    'nascimento': (628, 449, 706, 479),
    'emissao': (556, 843, 626, 869),
    'validade': (564, 892, 630, 922),
}
OUT_W, OUT_H = 1152, 768


def paint_out(im: Image.Image, box: tuple[int, int, int, int], rng: random.Random) -> None:
    """Fills `box` with the paper round it: the edges' colours blended across, a grain on top."""
    x0, y0, x1, y1 = box
    px = im.load()
    ring = 3

    def mean(points):
        r = g = b = 0
        for x, y in points:
            cr, cg, cb = px[x, y]
            r += cr
            g += cg
            b += cb
        n = max(1, len(points))
        return (r / n, g / n, b / n)

    left = [mean([(x0 - k, y) for k in range(1, ring + 1)]) for y in range(y0, y1)]
    right = [mean([(x1 + k, y) for k in range(0, ring)]) for y in range(y0, y1)]
    top = [mean([(x, y0 - k) for k in range(1, ring + 1)]) for x in range(x0, x1)]
    bottom = [mean([(x, y1 + k) for k in range(0, ring)]) for x in range(x0, x1)]
    # The grain: how much the paper round the box differs from its own blur.
    sample = im.crop((x0 - 12, y0 - 12, x1 + 12, y1 + 12))
    blur = sample.filter(ImageFilter.GaussianBlur(3))
    spread = 0.0
    count = 0
    sp, bp = sample.load(), blur.load()
    for y in range(sample.height):
        for x in range(sample.width):
            if 12 <= x < sample.width - 12 and 12 <= y < sample.height - 12:
                continue
            d = sum(sp[x, y]) / 3 - sum(bp[x, y]) / 3
            spread += d * d
            count += 1
    grain = (spread / max(1, count)) ** 0.5 * 0.35
    w, h = x1 - x0, y1 - y0
    for j in range(h):
        v = j / max(1, h - 1)
        for i in range(w):
            u = i / max(1, w - 1)
            across = [left[j][c] * (1 - u) + right[j][c] * u for c in range(3)]
            down = [top[i][c] * (1 - v) + bottom[i][c] * v for c in range(3)]
            n = rng.gauss(0, grain)
            px[x0 + i, y0 + j] = tuple(max(0, min(255, round((across[c] + down[c]) / 2 + n))) for c in range(3))
    # Soften the fill a little, so the grain reads as paper and not as noise.
    soft = im.crop(box).filter(ImageFilter.GaussianBlur(0.8))
    im.paste(soft, box[:2])


def licence() -> None:
    im = Image.open(ART / 'carteira-piloto-original.png').convert('RGB')
    rng = random.Random(427)
    for box in PATCHES.values():
        paint_out(im, box, rng)
    small = im.resize((OUT_W, OUT_H), Image.LANCZOS)
    small.save(OUT / 'carteira.jpg', quality=88, optimize=True)
    k = OUT_W / im.width
    fields = {name: [round(v * k) for v in box] for name, box in PATCHES.items()}
    (OUT / 'carteira.json').write_text(json.dumps({'size': [OUT_W, OUT_H], 'fields': fields}, indent=2) + '\n', encoding='utf-8')


# The fichas' expression grids, in each sheet's pixels: four cells, left to right, top to bottom.
FACES = {
    'juvenal': [(1644, 131, 1876, 359), (1898, 131, 2134, 359), (1644, 381, 1876, 609), (1898, 381, 2134, 609)],
    'dulce': [(1621, 151, 1869, 392), (1891, 151, 2137, 392), (1621, 414, 1869, 655), (1891, 414, 2137, 655)],
}


# Each sheet's cells, left to right and top to bottom (game/portraits.ts, SHEETS).
SHEETS = {
    'juvenal': ['neutro', 'falando', 'sorriso_malandro', 'preocupado', 'cansado', 'surpreso', 'envergonhado', 'orgulhoso'],
    'dulce': ['neutro', 'falando', 'sorrindo', 'seria', 'brava', 'preocupada', 'rindo', 'saudosa'],
    'rosalia': ['neutro', 'falando', 'rindo', 'fofocando', 'preocupada', 'brava', 'surpresa', 'microfone'],
    'ozias': ['neutro', 'falando', 'resmungando', 'satisfeito'],
    'bile': ['neutro', 'falando', 'vendendo', 'rindo'],
    'haroldo': ['neutro', 'falando', 'desconfiado', 'aprovando'],
    'cida': ['neutro', 'falando', 'sorrindo', 'apressada'],
    'bar': ['neutro', 'falando', 'rindo', 'cobrando'],
    'kaminski': ['neutro', 'falando', 'desconfiado', 'satisfeito'],
    'vidal': ['neutro', 'falando', 'debochando', 'contrariado'],
    'tiao': ['neutro', 'falando', 'animado', 'cansado'],
    'nenem': ['neutro', 'falando', 'animado', 'cansado'],
    'mulher': ['neutro', 'falando', 'brava', 'rindo'],
}
# A mouth sheet's cells, in order (game/portraits.ts, MOUTHS).
MOUTHS = ['repouso', 'a', 'e', 'i', 'o', 'u', 'mbp', 'fv']
PORTRAIT = 64
CELL = 384
# Until the sheets come: which of the fichas' four faces stands for each expression
# (Juvenal: 0 laughing, 1 thinking, 2 looking up, 3 cigarette; Dulce: 0 laughing, 1 glasses, 2 thinking, 3 smile).
PLACEHOLDER = {
    'juvenal': {'neutro': 3, 'sorriso_malandro': 0, 'preocupado': 1, 'cansado': 2, 'surpreso': 2, 'envergonhado': 1, 'orgulhoso': 0},
    'dulce': {'neutro': 3, 'sorrindo': 3, 'seria': 1, 'brava': 1, 'preocupada': 2, 'rindo': 0, 'saudosa': 2},
}


def key_magenta(im: Image.Image) -> Image.Image:
    """The sheet's magenta background, and its fringe, made transparent."""
    im = im.convert('RGBA')
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if r > 180 and b > 180 and g < 90:
                px[x, y] = (0, 0, 0, 0)
    return im


def talking(face: Image.Image) -> Image.Image:
    """A neutral face with the jaw dropped two pixels: the mouth open, for the placeholders."""
    out = face.copy()
    w, h = face.size
    cut = int(h * 0.7)
    jaw = face.crop((int(w * 0.3), cut, int(w * 0.7), h - 2))
    out.paste(jaw, (int(w * 0.3), cut + 2))
    for x in range(int(w * 0.42), int(w * 0.58)):
        out.putpixel((x, cut), (40, 18, 14, 255))
        out.putpixel((x, cut + 1), (60, 24, 18, 255))
    return out


def portraits() -> None:
    sheets = ROOT / 'apps/spike/art-hud/retratos'
    out = OUT / 'retratos'
    out.mkdir(exist_ok=True)
    done = set()
    for sheet_path in sorted(sheets.glob('*.png')) if sheets.exists() else []:
        who = sheet_path.stem
        sheet = key_magenta(Image.open(sheet_path))
        # A mouth sheet (<who>-bocas.png): the same face, the mouth by sound (game/portraits.ts, MOUTHS).
        if who.endswith('-bocas'):
            for n, mouth in enumerate(MOUTHS):
                cx, cy = (n % 4) * CELL, (n // 4) * CELL
                cell = sheet.crop((cx, cy, cx + CELL, cy + CELL))
                cell.resize((PORTRAIT, PORTRAIT), Image.BOX).save(out / f'{who[:-6]}-boca-{mouth}.png', optimize=True)
            continue
        names = SHEETS[who]
        for n, name in enumerate(names):
            cx, cy = (n % 4) * CELL, (n // 4) * CELL
            cell = sheet.crop((cx, cy, cx + CELL, cy + CELL))
            cell.resize((PORTRAIT, PORTRAIT), Image.BOX).save(out / f'{who}-{name}.png', optimize=True)
        done.add(who)
    for who, cells in FACES.items():
        if who in done:
            continue
        sheet = Image.open(ART / f'ficha-{who}-original.png').convert('RGBA')
        small = []
        for box in cells:
            cell = sheet.crop(box)
            side = min(cell.size)
            cell = cell.crop(((cell.width - side) // 2, 0, (cell.width - side) // 2 + side, side))
            small.append(cell.resize((PORTRAIT, PORTRAIT), Image.BOX))
        for name, n in PLACEHOLDER[who].items():
            small[n].save(out / f'{who}-{name}.png', optimize=True)
        talking(small[PLACEHOLDER[who]['neutro']]).save(out / f'{who}-falando.png', optimize=True)


if __name__ == '__main__':
    licence()
    portraits()
    print('carteira.jpg, carteira.json and the faces written in', OUT)
