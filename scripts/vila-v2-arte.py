"""The village v2 map from the owner's art (docs/arte/geracao/geradas/cidade teste.png) to public/hud/vila-v2.png.

The model followed the plan (vila-v2-blocos.png) but left blank the two areas the template marked "free": the
band on top and the bottom-right corner. The corner is filled by continuing the river (the band just above,
shifted left along its slope), the top band is cropped, the width is cut to 16:9 from the left (the runway keeps
its end) and the result is boxed down to the game's 640 x 360.

    python scripts/vila-v2-arte.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'cidade teste.png'
# The other village the model made (pasted in the chat, 13/12): its round-roofed hangar is the game's.
HANGAR_SOURCE = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'vila colada.png'
OUT = ROOT / 'apps' / 'spike' / 'public' / 'hud' / 'vila-v2.png'

TOP = 56                     # the blank band's height
CORNER = (1338, 862)         # where the blank corner starts (x, y)
SLOPE = 42                   # the river moves this far left over the corner's height
SEAM = 14                    # feathered rows and columns on the patch's top and left edges


def fix_house(im: Image.Image) -> None:
    """The pilot's house (the porch one) sat across the dirt street's mouth (owner: "a casa tá em cima da rua"):
    lifted 43 px, the street carried through from its stretch to the right, a strip of yard under it."""
    src = im.copy()
    x0, x1, top, bottom, up = 757, 853, 768, 893, 43
    w = x1 - x0
    house = src.crop((x0, top, x1, bottom))
    im.paste(src.crop((x1, bottom - up, x1 + w, 880)), (x0, bottom - up))
    yard = src.crop((857, 880, 893, 893))
    for x in range(x0, x1, yard.width):
        im.paste(yard.crop((0, 0, min(yard.width, x1 - x), yard.height)), (x, 880))
    im.paste(house, (x0, top - up))


def fix_hangar(im: Image.Image) -> None:
    """The hangar had a red pitched roof and a plane in the door (owner: "suma com o avião e faça só a parede",
    "o galpão tem o telhado redondo"): the pitched one covered with the open field to its right, and the
    round-roofed hangar of the other village (empty, its back wall in the door, with its annex and tank) set
    in its place, feathered at the edges."""
    src = im.copy()
    im.paste(src.crop((620, 40, 868, 262)), (352, 40))
    other = Image.open(HANGAR_SOURCE).convert('RGB')
    block = other.crop((290, 40, 500, 190))
    mask = Image.new('L', block.size, 0)
    ImageDraw.Draw(mask).rectangle((8, 8, block.width - 9, block.height - 9), fill=255)
    im.paste(block, (415, 135), mask.filter(ImageFilter.GaussianBlur(5)))


def main() -> None:
    im = Image.open(SOURCE).convert('RGB')
    fix_house(im)
    fix_hangar(im)
    x0, y0 = CORNER
    h = im.height - y0
    band = im.crop((x0 + SLOPE, y0 - h, im.width, y0))
    fill = Image.new('RGB', (im.width - x0, h))
    fill.paste(band, (0, 0))
    fill.paste(im.crop((im.width - SLOPE - 80, y0 - h, im.width - 80, y0)), (band.width, 0))
    mask = Image.new('L', fill.size, 255)
    for i in range(SEAM):
        a = int(255 * (i + 1) / (SEAM + 1))
        for x in range(fill.width):
            mask.putpixel((x, i), min(mask.getpixel((x, i)), a))
        for y in range(h):
            mask.putpixel((i, y), min(mask.getpixel((i, y)), a))
    im.paste(fill, (x0, y0), mask)
    height = im.height - TOP
    width = round(height * 16 / 9)
    im = im.crop((im.width - width, TOP, im.width, im.height))
    im.resize((640, 360), Image.Resampling.BOX).save(OUT)
    print(OUT.name, im.size, '-> 640 x 360')


if __name__ == '__main__':
    main()
