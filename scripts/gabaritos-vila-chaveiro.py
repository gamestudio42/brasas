"""
The packages the owner takes to the image generator (docs/arte/geracao/):

- vila-v2/: the village as the 3D world has it now (layout-3d.json, dumped from world/map-mvp.ts and
  world/town-layout.ts), drawn from above in the village screen's framing (south up, as the old art):
  gabaritos/vila-v2-referencia-3d.png, every place named; gabaritos/vila-v2-gabarito.png, the click areas in cyan
  over the reference, the header band and the F1 corner kept free.
- gabaritos/chaveiro-gabarito.png, the three pieces of the keyring (key, pin with its ring,
  ribbon) on magenta, each in its box with its pivot.

Run: python scripts/gabaritos-vila-chaveiro.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / 'docs/arte/geracao'
W, H = 1920, 1080
# The world window: x (metres, west to the right) and z (north downward): south is up, as on the old village art.
X0, X1, Z0 = 140.0, 1420.0, -1515.0
S = W / (X1 - X0)
CYAN, MAGENTA = (0, 255, 255), (255, 0, 255)


def font(size: int) -> ImageFont.ImageFont:
    for name in ('arialbd.ttf', 'DejaVuSans-Bold.ttf'):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def at(x: float, z: float) -> tuple[float, float]:
    return ((x - X0) * S, (z - Z0) * S)


def box(d: ImageDraw.ImageDraw, x: float, z: float, w: float, h: float, rot: float, fill, outline=(40, 28, 20)) -> None:
    c, s = math.cos(rot), math.sin(rot)
    pts = []
    for dx, dz in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
        pts.append(at(x + dx * c - dz * s, z + dx * s + dz * c))
    d.polygon(pts, fill=fill, outline=outline)


def line(d: ImageDraw.ImageDraw, points, width_m: float, colour) -> None:
    d.line([at(p['x'], p['z']) for p in points], fill=colour, width=max(1, round(width_m * S)), joint='curve')


# Footprints, metres (w along the building's facing axis's normal, h along it).
SIZE = {
    'hangar': (34, 28, (150, 150, 140)), 'ferro-velho': (40, 28, (120, 96, 70)), 'galpao': (26, 16, (165, 120, 80)),
    'bar': (16, 11, (190, 90, 60)), 'venda': (11, 9, (190, 110, 70)), 'cooperativa': (22, 13, (200, 170, 120)),
    'casa-piloto': (13, 10, (190, 95, 60)), 'caminhonete': (5.5, 2.4, (200, 200, 190)), 'igreja': (12, 24, (240, 236, 220)),
    'escola': (22, 10, (220, 190, 120)), 'casa-c': (14, 11, (180, 90, 60)),
}
ROUND = {'silo': 6.5, 'caixa-dagua': 4, 'coreto': 4.5}
NAMES = {
    'hangar': 'HANGAR (AERO BRASA)', 'ferro-velho': 'FERRO-VELHO', 'galpao': 'GALPÃO', 'bar': 'BAR', 'venda': 'MERCEARIA',
    'cooperativa': 'COOPERATIVA', 'caixa-dagua': "CAIXA-D'ÁGUA", 'casa-piloto': 'CASA DO PILOTO', 'caminhonete': 'CAMINHONETE',
    'igreja': 'IGREJA', 'coreto': 'CORETO', 'escola': 'ESCOLA', 'casa-c': 'PENSÃO (RÁDIO)',
}


def reference(data: dict, labels: bool = True) -> Image.Image:
    im = Image.new('RGB', (W, H), (122, 132, 70))
    d = ImageDraw.Draw(im)
    line(d, data['river'], 36, (70, 120, 150))
    strip = data['strips'][0]
    line(d, [strip['from'], strip['to']], strip['half'] * 2, (150, 140, 96))
    for part, colour in ((data['apron'], (170, 110, 70)), (data['taxiway'], (170, 110, 70))):
        (e0, e1), (n0, n1) = part['east'], part['north']
        d.rectangle([*at(-e1 * 1000, n0 * 1000), *at(-e0 * 1000, n1 * 1000)], fill=colour)
    for road in data['roads']:
        if not road.get('paved'):
            line(d, road['points'], road['half'] * 2 + 2, (176, 84, 44))
    for road in data['roads']:
        if road.get('paved'):
            line(d, road['points'], road['half'] * 2 + 2, (58, 58, 60))
            line(d, road['points'], 0.6, (230, 200, 60))
    p = data['praca']
    d.rectangle([*at(p['x0'], p['z0']), *at(p['x1'], p['z1'])], fill=(200, 180, 150))
    for y in data['yards']:
        if y['name'].startswith('quintal'):
            box(d, y['x'], y['z'], 18, 14, y['rotation'], (140, 140, 70), None)
        else:
            r = 5 * S
            cx, cy = at(y['x'], y['z'])
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(60, 100, 40))
    for h in data['houses']:
        k = h.get('scale', 1)
        box(d, h['x'], h['z'], 10 * k, 8 * k, h['rotation'], (176, 92, 60))
    for t in data['palms']:
        cx, cy = at(t['x'], t['z'])
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(70, 120, 50))
    pole = data.get('power') or []
    if pole:
        d.line([at(q['x'], q['z']) for q in pole], fill=(30, 30, 30), width=2)
    for b in data['land']:
        name = b['name']
        if name in ROUND:
            r = ROUND[name] * S
            cx, cy = at(b['x'], b['z'])
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(210, 210, 205), outline=(40, 28, 20))
        else:
            w, h, colour = SIZE.get(name, (10, 8, (180, 90, 60)))
            k = b.get('scale', 1)
            box(d, b['x'], b['z'], w * k, h * k, b.get('rotation', 0), colour)
    mx, my = at(data['mast']['x'], data['mast']['z'])
    d.line([mx - 10, my, mx + 10, my], fill=(200, 40, 30), width=3)
    d.line([mx, my - 10, mx, my + 10], fill=(200, 40, 30), width=3)
    if labels:
        f = font(22)
        seen = set()

        def tag(text: str, x: float, z: float, dy: float = -30) -> None:
            cx, cy = at(x, z)
            tw = d.textlength(text, font=f)
            d.rectangle([cx - tw / 2 - 5, cy + dy - 3, cx + tw / 2 + 5, cy + dy + 24], fill=(255, 255, 255))
            d.text((cx - tw / 2, cy + dy), text, fill=(0, 0, 0), font=f)

        for b in data['land']:
            if b['name'] in seen or b['name'] not in NAMES:
                continue
            seen.add(b['name'])
            tag(NAMES[b['name']], b['x'], b['z'], 26 if b['name'] in ('caminhonete', 'coreto') else -36)
        tag('SILOS', 990, -925, 16)
        tag('ANTENA DA RÁDIO', data['mast']['x'], data['mast']['z'], -40)
        tag('PISTA (TERRA)', 300, -1400, -12)
        tag('RODOVIA (ASFALTO)', 300, -1000, -40)
        tag('RUA PRINCIPAL (ASFALTO)', 700, -1210, -12)
        tag('PRAÇA', 470, -900, 30)
        tag('PONTE', data['bridge']['x'], data['bridge']['z'], 14)
        tag('LINHA DE ENERGIA', 450, -955, -14)
    return im


# The click areas: each place that opens a screen, in screen pixels of the 1920 x 1080 art (x3 of the game's 640 x 360).
AREAS = {
    'HANGAR': ('hangar', 74, 62), 'FERRO-VELHO': ('ferro-velho', 86, 58), 'BAR': ('bar', 70, 44),
    'COOPERATIVA': ('cooperativa', 70, 60), 'CASA': ('casa-piloto', 50, 44), 'IGREJA / PRAÇA': ('igreja', 70, 70),
}


def template(data: dict) -> Image.Image:
    im = reference(data, labels=False).convert('RGB')
    im = Image.blend(im, Image.new('RGB', (W, H), (255, 255, 255)), 0.45)
    d = ImageDraw.Draw(im)
    f = font(26)
    land = {b['name']: b for b in data['land']}
    for label, (name, hw, hh) in AREAS.items():
        cx, cy = at(land[name]['x'], land[name]['z'])
        top = max(76, cy - hh * S)
        d.rectangle([cx - hw * S, top, cx + hw * S, min(H - 4, cy + hh * S)], outline=CYAN, width=6)
        d.text((cx - hw * S + 10, top + 8), label, fill=(0, 90, 110), font=f)
    # The forecast (NOTÍCIAS E CLIMA): the antenna's corner.
    mx, my = at(data['mast']['x'], data['mast']['z'])
    d.rectangle([mx - 120, my - 150, mx + 120, min(H - 4, my + 40)], outline=CYAN, width=6)
    d.text((mx - 110, my - 140), 'NOTÍCIAS E CLIMA', fill=(0, 90, 110), font=f)
    # Kept free: the header band and the F1 corner (plain ground there, no building).
    d.rectangle([0, 0, W, 66], fill=MAGENTA)
    d.text((24, 18), 'FAIXA LIVRE: VILA · DIA · HORA · R$ (só chão, sem prédio)', fill=(255, 255, 255), font=f)
    d.rectangle([W - 300, H - 70, W, H], fill=MAGENTA)
    d.text((W - 290, H - 52), 'F1: AJUDA (livre)', fill=(255, 255, 255), font=f)
    return im


def keyring() -> Image.Image:
    """Three pieces on magenta, each in its box (art px x 16 on the sheet), with its pivot."""
    im = Image.new('RGB', (1536, 768), MAGENTA)
    d = ImageDraw.Draw(im)
    f = font(28)
    k = 16
    pieces = [('A · CHAVE DE LATÃO', 16, 24, 'PIVÔ: PONTA DA LÂMINA (NA FECHADURA)', 'top'), ('B · PINO + ARGOLA', 16, 32, 'PIVÔ: TOPO DA ARGOLA (NA CABEÇA DA CHAVE)', 'top'), ('C · FITA VERMELHA', 10, 36, 'PIVÔ: TOPO DA FITA (NO PÉ DO PINO)', 'top')]
    x = 120
    for name, w, h, pivot, _ in pieces:
        bw, bh = w * k, h * k
        y = 100
        d.rectangle([x, y, x + bw, y + bh], outline=CYAN, width=4)
        d.text((x, 40), name, fill=(255, 255, 255), font=f)
        d.text((x, y + bh + 14), f'{w}x{h} px', fill=(255, 255, 255), font=f)
        px, py = x + bw / 2, y
        d.ellipse([px - 12, py - 12, px + 12, py + 12], outline=(255, 255, 0), width=5)
        d.text((x, y + bh + 46), pivot, fill=(255, 255, 0), font=font(18))
        x += bw + 260
    return im


if __name__ == '__main__':
    data = json.loads((GEN / 'vila-v2/layout-3d.json').read_text(encoding='utf-8'))
    reference(data).save(GEN / 'gabaritos/vila-v2-referencia-3d.png')
    template(data).save(GEN / 'gabaritos/vila-v2-gabarito.png')
    keyring().save(GEN / 'gabaritos/chaveiro-gabarito.png')
    print('vila-v2 and chaveiro written')
