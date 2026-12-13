"""The pocket tape player (owner, 13/12: "e se o GPT gerar um walkman?"): the music switch on the 2D panel.

    python scripts/hud-walkman.py

Reads docs/arte/geracao/geradas/walkman.png (two magenta boxes side by side: off, then playing, from
gabaritos/walkman-gabarito.png) and writes apps/spike/public/hud/walkman-0.png (off) and walkman-1.png (playing),
both cut to the same box (the union of the two objects, the notes included) and boxed down to HEIGHT px, magenta
keyed to transparent with a hard alpha. Only Pillow.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'walkman.png'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud'
HEIGHT = 40


def keyed(box: Image.Image) -> Image.Image:
    rgba = box.convert('RGBA')
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, _ = px[x, y]
            if r > 170 and b > 170 and g < 110:      # magenta and its fringe
                px[x, y] = (0, 0, 0, 0)
            elif r > 235 and g > 235 and b > 235:   # the white page
                px[x, y] = (0, 0, 0, 0)
    return rgba


def main() -> None:
    art = Image.open(SOURCE).convert('RGB')
    w, h = art.size
    halves = [keyed(art.crop((0, 0, w // 2, h))), keyed(art.crop((w // 2, 0, w, h)))]
    boxes = [half.getchannel('A').point(lambda a: 255 if a else 0).getbbox() for half in halves]
    union = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    for state, half in enumerate(halves):
        cut = half.crop(union)
        small = cut.resize((round(cut.width * HEIGHT / cut.height), HEIGHT), Image.Resampling.BOX)
        small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 140 else 0))
        small.save(OUT / f'walkman-{state}.png')
        print(f'walkman-{state}.png', small.size)


if __name__ == '__main__':
    main()
