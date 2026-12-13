"""Cut the throttle and spray-lever handles from the owner's GPT sheet (geradas/alavancas.png).

The sheet has two magenta boxes: the throttle's T grip on the left, the spray lever's red ball on the right.
Each is keyed out of the magenta, cropped and shrunk to the fine pixels the panel draws it at
(4 fine pixels per panel pixel, like the lock): public/hud/cabine/manete-hd.png and bola-hd.png.

    python scripts/hud-alavancas.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/arte/geracao/geradas/alavancas.png'
OUT = ROOT / 'apps/spike/public/hud/cabine'
# Widths in fine pixels: the grip twice the 15-pixel rail, the ball half again the 9-pixel slot (owner, 13/12:
# "pode aumentar... podem passar para os lados do canal").
GRIP_W = 120
BALL_W = 56


def keyed(box: Image.Image) -> Image.Image:
    """Magenta (and its fringe on the dark outline) to clear."""
    im = box.convert('RGBA')
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            # Magenta or the pink-purple blend of it with the outline; also the cyan box frame.
            if (min(r, b) > 45 and g < 0.6 * min(r, b)) or (g > 180 and b > 180 and r < 120):
                px[x, y] = (0, 0, 0, 0)
    return im


def cut(im: Image.Image, half: int, width: int, name: str) -> None:
    w, h = im.size
    side = im.crop((half * w // 2, 0, (half + 1) * w // 2, h))
    # Only inside the magenta box: the page around it is white.
    mask = side.point(lambda v: 0).convert('L')
    sp = side.load()
    mp = mask.load()
    for y in range(side.height):
        for x in range(side.width):
            r, g, b = sp[x, y][:3]
            if r > 200 and b > 200 and g < 60:
                mp[x, y] = 255
    l, t, r, b = mask.getbbox()
    box = keyed(side.crop((l + 4, t + 4, r - 4, b - 4)))
    bbox = box.getchannel('A').point(lambda a: 255 if a > 0 else 0).getbbox()
    piece = box.crop(bbox)
    height = round(piece.height * width / piece.width)
    small = piece.resize((width, height), Image.LANCZOS)
    # Hard edge: no half-clear pixels left as a halo.
    a = small.getchannel('A').point(lambda v: 255 if v > 140 else 0)
    small.putalpha(a)
    small.save(OUT / f'{name}.png')
    print(name, small.size, 'from', bbox)


def main() -> None:
    im = Image.open(SRC).convert('RGB')
    cut(im, 0, GRIP_W, 'manete-hd')
    cut(im, 1, BALL_W, 'bola-hd')


if __name__ == '__main__':
    main()
