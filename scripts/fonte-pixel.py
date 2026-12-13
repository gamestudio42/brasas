"""
Pixelify Sans (OFL, apps/spike/public/fonts/) cut into a bitmap atlas the game
draws from, so the letters land on whole pixels (a canvas' fillText always
smooths its edges). One size, 16 px: below it the accents of Portuguese melt
into dots (é and ê read the same); the clipboard's small text keeps the code
font (game/pixel-font.ts).

Writes public/fonts/pixelify-16.png (white glyphs on transparent, one row) and
pixelify-16.json: { size, ascent, line, glyphs: { char: [x, w, advance] } }.

    python scripts/fonte-pixel.py
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / 'apps/spike/public/fonts'
SIZE = 16
CHARS = ''.join(chr(c) for c in range(32, 127)) + 'ÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç·ºª°'

font = ImageFont.truetype(str(FONTS / 'PixelifySans.ttf'), SIZE)
ascent, descent = font.getmetrics()
height = ascent + descent + 2
cells = []
for ch in CHARS:
    advance = round(font.getlength(ch))
    box = font.getbbox(ch)
    width = max(advance, box[2]) + 2
    img = Image.new('L', (width, height), 0)
    draw = ImageDraw.Draw(img)
    draw.fontmode = '1'
    draw.text((1, 1), ch, font=font, fill=255)
    cells.append((ch, img, advance))

total = sum(img.width for _, img, _ in cells)
atlas = Image.new('RGBA', (total, height), (0, 0, 0, 0))
glyphs = {}
x = 0
for ch, img, advance in cells:
    alpha = np.where(np.asarray(img) >= 128, 255, 0).astype(np.uint8)
    glyph = Image.new('RGBA', img.size, (255, 255, 255, 0))
    glyph.putalpha(Image.fromarray(alpha))
    atlas.paste(glyph, (x, 0))
    glyphs[ch] = [x, img.width, advance]
    x += img.width

atlas.save(FONTS / f'pixelify-{SIZE}.png', optimize=True)
(FONTS / f'pixelify-{SIZE}.json').write_text(
    json.dumps({'size': SIZE, 'ascent': ascent, 'height': height, 'line': SIZE + 2, 'glyphs': glyphs}, ensure_ascii=False),
    encoding='utf-8',
)
print(f'{len(glyphs)} glyphs, atlas {total} x {height}')
