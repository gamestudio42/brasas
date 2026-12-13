"""The control stick (owner, 13/12: "dá para aproveitar esse manche?"): the panel's stick from the owner's art.

    python scripts/hud-manche.py

Reads docs/arte/geracao/geradas/manche.png (the stick upright on magenta) and writes apps/spike/public/hud/
manche.png, cut to the stick, boxed down to HEIGHT px, magenta keyed out with a hard alpha. cockpit.ts draws it in
the stick's well, leaning with the roll and rising with the push. Only Pillow.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'manche.png'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud' / 'manche.png'
HEIGHT = 44


def main() -> None:
    art = Image.open(SOURCE).convert('RGBA')
    px = art.load()
    for y in range(art.height):
        for x in range(art.width):
            r, g, b, _ = px[x, y]
            if r > 170 and b > 170 and g < 110:
                px[x, y] = (0, 0, 0, 0)
    art = art.crop(art.getchannel('A').getbbox())
    small = art.resize((max(1, round(art.width * HEIGHT / art.height)), HEIGHT), Image.Resampling.BOX)
    small.putalpha(small.getchannel('A').point(lambda a: 255 if a > 140 else 0))
    small.save(OUT)
    print(OUT.name, small.size)


if __name__ == '__main__':
    main()
