"""The template for the new 2D panel (owner, 13/12: "um prompt massa com 1 gabarito só, talvez o GPT gere os 4
painéis"): the four conservation states stacked, worst on top, each with cockpit.ts's wells in magenta (the layout
below: cockpit.ts's L with the fuel and spray tubes turned into round gauges, the ignition lock under them), and a
box on the right for the battery radio that will sit on the panel's top edge, over the comm radio.

    python scripts/hud-painel-gabarito.py

Writes docs/arte/referencia/gabaritos/painel-4-estados-gabarito.png (1920 x 1080; each strip is the 634 x 76 block
at 2.5x). Only Pillow.
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'arte' / 'geracao' / 'gabaritos' / 'painel-4-estados-gabarito.png'
MAGENTA = (255, 0, 255)
CYAN = (0, 255, 255)
PLATE = (150, 150, 140)
W, H, K = 634, 76, 2.5
# The new layout (owner, 13/12: "mais legal e distribuído; gasolina e tanque mais integrados ao painel"): the fuel and
# the spray tank become two round needle gauges side by side, the ignition lock under them; the rest as cockpit.ts's L.
# When the art comes, L takes these: fuelGauge (258, 27, 12), caldaGauge (290, 27, 12), ignition (274, 59, 9).
DIALS = [(44, 38, 27), (106, 38, 27), (168, 38, 27), (258, 27, 12), (290, 27, 12), (274, 59, 9), (394, 30, 4)]
WELLS = [
    (206, 12, 27, 47), (325, 14, 15, 42), (309, 62, 37, 8),
    (359, 20, 11, 37), (375, 63, 8, 7), (403, 56, 9, 9), (424, 13, 13, 12), (424, 31, 13, 11),
    (480, 23, 136, 25), (463, 53, 63, 9), (538, 53, 33, 9), (583, 53, 32, 9),
]


def strip() -> Image.Image:
    big = Image.new('RGB', (round(W * K), round(H * K)), PLATE)
    d = ImageDraw.Draw(big)
    for cx, cy, r in DIALS:
        d.ellipse(((cx - r) * K, (cy - r) * K, (cx + r) * K, (cy + r) * K), fill=MAGENTA)
    for x, y, w, h in WELLS:
        d.rectangle((x * K, y * K, (x + w) * K - 1, (y + h) * K - 1), fill=MAGENTA)
    return big


def main() -> None:
    sheet = Image.new('RGB', (1920, 1080), (255, 255, 255))
    g = ImageDraw.Draw(sheet)
    s = strip()
    x0, y0, gap = 30, 70, 40
    for i in range(4):
        y = y0 + i * (s.height + gap)
        sheet.paste(s, (x0, y))
        g.rectangle((x0 - 2, y - 2, x0 + s.width + 1, y + s.height + 1), outline=(0, 0, 0), width=2)
    bx, by, bw, bh = 1660, 70, 230, 230
    g.rectangle((bx, by, bx + bw, by + bh), fill=(235, 235, 235), outline=CYAN, width=6)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT)
    print(OUT.name, sheet.size, s.size)


if __name__ == '__main__':
    main()
