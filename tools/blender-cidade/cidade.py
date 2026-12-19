"""
Santa Brasa do Chapadão's buildings, made in Blender from code: one low poly set,
one palette, every piece its own object in one glTF.

    blender -b -P tools/blender-cidade/cidade.py

writes apps/spike/public/models/cidade.glb. Each piece stands on its origin, its
front (door) toward Blender's -Y, which is the glTF's +Z: the game turns it with the
placement's `rotation` (world/town-layout.ts). The colours are swatches of one small
texture, so the game's kit loader (world/buildings.ts, loadKit) reads it as it reads
the Prestes kits. Metres.

Pieces: casa-a..casa-d (small houses), casa-piloto (with a porch), venda and bar
(awnings), igreja (white, with a tower), galpao (zinc shed), cooperativa (office with
a false front), silo, caixa-dagua, ferro-velho (fenced yard of junk), hangar (Aero
Brasa's, arched roof), escola, coreto (the square's bandstand), caminhonete.
"""
from __future__ import annotations

import math
import os
import sys

import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'apps', 'spike', 'public', 'models', 'cidade.glb')

# ---------------------------------------------------------------------------
# The palette: the game's town colours, a swatch each in an 8 x 8 grid.

PALETTE = {
    'cal': 0xE9E1CC,
    'ocre': 0xD9C79A,
    'salvia': 0xC9D6C4,
    'pessego': 0xE3C4A8,
    'azul': 0xBFD0D8,
    'branco': 0xF0EAD8,
    'rosa': 0xD8B8A0,
    'igreja': 0xF4F0E6,
    'telha': 0xA4553A,
    'telha-escura': 0x8A4530,
    'zinco': 0xB7BCBD,
    'zinco-escuro': 0x8E9496,
    'ferrugem': 0x9A5A34,
    'madeira': 0x8A6440,
    'madeira-escura': 0x5E432C,
    'vidro': 0x3A4A52,
    'moldura': 0xF2F2EE,
    'porta-verde': 0x4E6B4A,
    'porta-azul': 0x3F5F7A,
    'porta-marrom': 0x6E4A2E,
    'barrado': 0xB5734A,
    'barrado-verde': 0x6F8A5E,
    'vermelho': 0xC23A2E,
    'amarelo': 0xD9A441,
    'verde': 0x2F5A2A,
    'concreto': 0xA9A49A,
    'cimento': 0xC8C2B4,
    'pneu': 0x2B2B2B,
    'preto': 0x2A2522,
    'oliva': 0x5F6B35,
    'creme': 0xEBDDB5,
    'caixa': 0x4A7FA8,
    'silo': 0xC9CCC8,
    'terra': 0x9C5A32,
    'azul-escuro': 0x2E4E7A,
    'laranja': 0xC8742E,
    # The yards (diorama colours: saturated and warm, few tones).
    'grama': 0x86AE48,
    'grama-escura': 0x648F3A,
    'copa': 0x3E7A36,
    'copa-clara': 0x6FA444,
    'banana': 0x9CC24E,
    'horta': 0x6A3A22,
    'sombra': 0x4E3A2C,
}
GRID = 8
SWATCH = 4
NAMES = list(PALETTE)


def write_png(path: str, size: int, rgb: list[tuple[int, int, int]]) -> None:
    """A plain RGB PNG, rows top first (Blender's bundled Python has no Pillow)."""
    import struct
    import zlib

    raw = b''.join(b'\x00' + bytes(c for px in rgb[y * size : (y + 1) * size] for c in px) for y in range(size))
    chunk = lambda kind, data: struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xFFFFFFFF)
    with open(path, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def make_palette() -> bpy.types.Material:
    """The swatches as a PNG beside this script (tools/blender-cidade/paleta.png), loaded as the one texture."""
    size = GRID * SWATCH
    rgb = [(0, 0, 0)] * (size * size)
    for index, name in enumerate(NAMES):
        colour = PALETTE[name]
        c = ((colour >> 16) & 255, (colour >> 8) & 255, colour & 255)
        cx, cy = index % GRID, index // GRID
        for y in range(cy * SWATCH, (cy + 1) * SWATCH):
            for x in range(cx * SWATCH, (cx + 1) * SWATCH):
                # PNG rows go top down; swatch row 0 is at the bottom (uv v = 0).
                rgb[(size - 1 - y) * size + x] = c
    path = os.path.join(HERE, 'paleta.png')
    write_png(path, size, rgb)
    image = bpy.data.images.load(path)
    image.pack()
    material = bpy.data.materials.new('cidade')
    material.use_nodes = True
    nodes = material.node_tree.nodes
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = 1.0
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = image
    tex.interpolation = 'Closest'
    material.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return material


def uv_of(name: str) -> tuple[float, float]:
    index = NAMES.index(name)
    size = GRID * SWATCH
    cx, cy = index % GRID, index // GRID
    # Image row 0 is the bottom in Blender; v counts up from the bottom too.
    return ((cx * SWATCH + SWATCH / 2) / size, (cy * SWATCH + SWATCH / 2) / size)


# ---------------------------------------------------------------------------
# Building blocks: each adds faces to the piece being made, one colour each.


class Piece:
    def __init__(self, name: str):
        self.name = name
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def faces(self, verts: list[tuple[float, float, float]], faces: list[tuple[int, ...]], colour: str) -> None:
        made = [self.bm.verts.new(v) for v in verts]
        u, v = uv_of(colour)
        for face in faces:
            try:
                f = self.bm.faces.new([made[i] for i in face])
            except ValueError:
                continue
            for loop in f.loops:
                loop[self.uv].uv = (u, v)

    def box(self, sx, sy, sz, x, y, z, colour, turn=0.0, top=True, bottom=False) -> None:
        """A box, `z` its bottom, centred on x, y, turned `turn` radians about Z."""
        hx, hy = sx / 2, sy / 2
        c, s = math.cos(turn), math.sin(turn)
        corners = [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)]
        verts = []
        for zz in (z, z + sz):
            for px, py in corners:
                verts.append((x + px * c - py * s, y + px * s + py * c, zz))
        faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        if top:
            faces.append((4, 5, 6, 7))
        if bottom:
            faces.append((3, 2, 1, 0))
        self.faces(verts, faces, colour)

    def gable(self, w, d, rise, x, y, z, colour, gable_colour=None, along='x', over=0.5) -> None:
        """A pitched roof: ridge along x (or y), eaves `over` beyond the walls, gable ends walled."""
        if along == 'y':
            hx, hy = w / 2 + over, d / 2 + over
            ex = w / 2
            verts = [
                (x - hx, y - hy, z), (x + hx, y - hy, z), (x + hx, y + hy, z), (x - hx, y + hy, z),
                (x, y - hy, z + rise), (x, y + hy, z + rise),
            ]
            self.faces(verts, [(0, 4, 5, 3), (1, 2, 5, 4)], colour)
            self.faces(verts, [(3, 5, 4, 0), (4, 5, 2, 1)], colour)  # the underside of the eaves
            gx = [(x - ex, y - d / 2, z), (x + ex, y - d / 2, z), (x, y - d / 2, z + rise * ex / hx),
                  (x - ex, y + d / 2, z), (x + ex, y + d / 2, z), (x, y + d / 2, z + rise * ex / hx)]
            self.faces(gx, [(0, 1, 2), (4, 3, 5)], gable_colour or colour)
        else:
            hx, hy = w / 2 + over, d / 2 + over
            ey = d / 2
            verts = [
                (x - hx, y - hy, z), (x + hx, y - hy, z), (x + hx, y + hy, z), (x - hx, y + hy, z),
                (x - hx, y, z + rise), (x + hx, y, z + rise),
            ]
            self.faces(verts, [(0, 1, 5, 4), (2, 3, 4, 5)], colour)
            self.faces(verts, [(4, 5, 1, 0), (5, 4, 3, 2)], colour)
            gy = [(x - w / 2, y - ey, z), (x - w / 2, y + ey, z), (x - w / 2, y, z + rise * ey / hy),
                  (x + w / 2, y - ey, z), (x + w / 2, y + ey, z), (x + w / 2, y, z + rise * ey / hy)]
            self.faces(gy, [(1, 0, 2), (3, 4, 5)], gable_colour or colour)

    def hip(self, w, d, rise, x, y, z, colour, over=0.5) -> None:
        """A hipped roof, the ridge along the longer side."""
        hx, hy = w / 2 + over, d / 2 + over
        if hx >= hy:
            r = hx - hy
            verts = [(x - hx, y - hy, z), (x + hx, y - hy, z), (x + hx, y + hy, z), (x - hx, y + hy, z),
                     (x - r, y, z + rise), (x + r, y, z + rise)]
            faces = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)]
        else:
            r = hy - hx
            verts = [(x - hx, y - hy, z), (x + hx, y - hy, z), (x + hx, y + hy, z), (x - hx, y + hy, z),
                     (x, y - r, z + rise), (x, y + r, z + rise)]
            faces = [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)]
        self.faces(verts, faces, colour)
        self.faces(verts, [tuple(reversed(f)) for f in faces], colour)

    def shed(self, w, d, low, high, x, y, z, colour, over=0.4) -> None:
        """A lean-to roof falling toward -Y (front), from `high` at the back to `low` at the front."""
        hx, hy = w / 2 + over, d / 2 + over
        verts = [(x - hx, y - hy, z + low), (x + hx, y - hy, z + low), (x + hx, y + hy, z + high), (x - hx, y + hy, z + high)]
        self.faces(verts, [(0, 1, 2, 3), (3, 2, 1, 0)], colour)

    def cylinder(self, r, h, x, y, z, colour, sides=10, top_r=None, cap=True, axis='z') -> None:
        top_r = r if top_r is None else top_r
        verts = []
        for k in range(sides):
            a = 2 * math.pi * k / sides
            verts.append((math.cos(a) * r, math.sin(a) * r, 0))
        for k in range(sides):
            a = 2 * math.pi * k / sides
            verts.append((math.cos(a) * top_r, math.sin(a) * top_r, h))
        faces = [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)]
        if cap and top_r > 0.001:
            faces.append(tuple(range(sides, 2 * sides)))
        moved = []
        for vx, vy, vz in verts:
            if axis == 'x':
                vx, vy, vz = vz - h / 2, vx, vy
            elif axis == 'y':
                vx, vy, vz = vx, vz - h / 2, vy
            moved.append((x + vx, y + vy, z + vz))
        self.faces(moved, faces, colour)
        if axis != 'z' and cap:
            self.faces(moved, [tuple(reversed(range(sides)))], colour)

    def cone(self, r, h, x, y, z, colour, sides=4, turn=math.pi / 4) -> None:
        verts = [(x + math.cos(turn + 2 * math.pi * k / sides) * r, y + math.sin(turn + 2 * math.pi * k / sides) * r, z) for k in range(sides)]
        verts.append((x, y, z + h))
        self.faces(verts, [(k, (k + 1) % sides, sides) for k in range(sides)], colour)

    # Openings: a frame standing 4 cm proud of the wall, the glass or door inside.
    def window(self, x, y, z, w, h, face='front', glass='vidro', frame='moldura', shutters=None) -> None:
        self._opening(x, y, z, w, h, face, glass, frame)
        if shutters:
            off = w / 2 + w / 4 + 0.05
            for side in (-1, 1):
                self._panel(x, y, z, w / 2, h, face, shutters, side * off)

    def door(self, x, y, w, h, face='front', colour='porta-marrom', frame='moldura') -> None:
        self._opening(x, y, 0.0, w, h, face, colour, frame)

    def _opening(self, x, y, z, w, h, face, inner, frame) -> None:
        if face == 'front':
            self.box(w + 0.24, 0.06, h + 0.24, x, y - 0.03, z - 0.12, frame)
            self.box(w, 0.08, h, x, y - 0.05, z, inner)
        elif face == 'back':
            self.box(w + 0.24, 0.06, h + 0.24, x, y + 0.03, z - 0.12, frame)
            self.box(w, 0.08, h, x, y + 0.05, z, inner)
        elif face == 'left':
            self.box(0.06, w + 0.24, h + 0.24, x - 0.03, y, z - 0.12, frame)
            self.box(0.08, w, h, x - 0.05, y, z, inner)
        else:
            self.box(0.06, w + 0.24, h + 0.24, x + 0.03, y, z - 0.12, frame)
            self.box(0.08, w, h, x + 0.05, y, z, inner)

    def _panel(self, x, y, z, w, h, face, colour, offset) -> None:
        if face in ('front', 'back'):
            dy = -0.06 if face == 'front' else 0.06
            self.box(w, 0.05, h, x + offset, y + dy, z, colour)
        else:
            dx = -0.06 if face == 'left' else 0.06
            self.box(0.05, w, h, x + dx, y + offset, z, colour)

    def finish(self, material) -> bpy.types.Object:
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=0.0005)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.materials.append(material)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------------------
# The pieces


def walls(p: Piece, w, d, h, wall, base='barrado') -> None:
    """A house's walls: the body, the painted dado (barrado) round its foot and,
    as on a diorama, a dark rim on the ground that sets it down (a cheap contact shadow)."""
    p.box(w, d, h, 0, 0, 0, wall)
    p.box(w + 0.06, d + 0.06, 0.7, 0, 0, 0, base, top=False)
    p.box(w + 1.0, d + 1.0, 0.04, 0, 0, 0, 'sombra')


def fascia(p: Piece, w, d, z, over=0.5, colour='telha-escura') -> None:
    """The roof's thick edge under the eaves, front and back: the model's chunky roof."""
    for y in (-(d / 2 + over), d / 2 + over):
        p.box(w + 2 * over, 0.14, 0.32, 0, y, z - 0.3, colour)


def house(name, w, d, h, wall, roof, door_colour, base='barrado', porch=False, chimney=False, hip=False, shutters=None) -> Piece:
    p = Piece(name)
    walls(p, w, d, h, wall, base)
    if hip:
        p.hip(w, d, 1.9, 0, 0, h, roof)
    else:
        p.gable(w, d, 2.0, 0, 0, h, roof, gable_colour=wall)
    fascia(p, w, d, h)
    fy = -d / 2
    p.door(-w * 0.18 if w > 7 else 0, fy, 1.0, 2.1, 'front', door_colour)
    for wx in ([w * 0.2] if w <= 7 else [w * 0.15, w * 0.36]):
        if w <= 7:
            p.window(w * 0.28, fy, 1.0, 1.0, 1.1, 'front', shutters=shutters)
        else:
            p.window(wx, fy, 1.0, 1.1, 1.1, 'front', shutters=shutters)
    if w <= 7:
        p.window(-w * 0.28, fy, 1.0, 1.0, 1.1, 'front', shutters=shutters)
        # the door sits in the middle: move the windows aside of it
    for side, sx in (('left', -w / 2), ('right', w / 2)):
        p.window(sx, d * 0.15, 1.0, 1.0, 1.0, side)
    p.window(0, d / 2, 1.1, 0.8, 0.8, 'back')
    if porch:
        depth = 2.4
        p.box(w, depth, 0.25, 0, fy - depth / 2, 0, 'cimento')
        for px in (-w / 2 + 0.2, 0, w / 2 - 0.2):
            p.box(0.18, 0.18, h - 0.3, px, fy - depth + 0.2, 0.25, 'madeira')
        p.shed(w, depth, h - 0.4, h - 0.05, 0, fy - depth / 2, 0, roof, over=0.2)
    if chimney:
        p.box(0.6, 0.6, 2.6, w * 0.3, d * 0.2, h, 'cal')
        p.box(0.8, 0.8, 0.15, w * 0.3, d * 0.2, h + 2.6, 'concreto')
    return p


def casa_a(m):
    return house('casa-a', 6.5, 7.5, 3.0, 'cal', 'telha', 'porta-verde', shutters='porta-verde').finish(m)


def casa_b(m):
    return house('casa-b', 7.0, 8.0, 3.0, 'pessego', 'telha-escura', 'porta-azul', base='barrado-verde', chimney=True).finish(m)


def casa_c(m):
    return house('casa-c', 9.0, 7.0, 3.1, 'azul', 'telha', 'porta-marrom', hip=True).finish(m)


def casa_d(m):
    return house('casa-d', 8.0, 7.5, 3.0, 'salvia', 'telha', 'porta-marrom', porch=True, shutters='madeira').finish(m)


def casa_piloto(m):
    p = house('casa-piloto', 10.0, 8.0, 3.1, 'ocre', 'telha-escura', 'porta-verde', porch=True, chimney=True, shutters='porta-verde')
    # A water tank on the roof's back and a clothes line in the yard.
    p.box(1.2, 1.2, 1.0, -2.5, 2.4, 3.1 + 0.9, 'caixa')
    for px in (-3.5, 3.5):
        p.box(0.1, 0.1, 1.8, px, 7.0, 0, 'madeira-escura')
    p.box(7.0, 0.04, 0.04, 0, 7.0, 1.75, 'moldura')
    return p.finish(m)


def awning(p: Piece, w, y, h, depth, stripes=('vermelho', 'moldura')) -> None:
    """A striped canvas awning over the front, falling away from the wall."""
    n = max(4, int(w / 0.9))
    sw = w / n
    for k in range(n):
        x = -w / 2 + sw * (k + 0.5)
        hx, hy = sw / 2, depth / 2
        cy = y - depth / 2
        verts = [(x - hx, cy - hy, h - 0.7), (x + hx, cy - hy, h - 0.7), (x + hx, cy + hy, h), (x - hx, cy + hy, h)]
        p.faces(verts, [(0, 1, 2, 3), (3, 2, 1, 0)], stripes[k % 2])
        # the valance, a flap hanging at the front edge
        p.box(sw, 0.04, 0.3, x, cy - hy, h - 1.0, stripes[k % 2])


def false_front(p: Piece, w, y, h, rise, colour, sign) -> None:
    """A facade wall standing above the roof line, with a sign board."""
    p.box(w + 0.2, 0.3, h + rise, 0, y - 0.15, 0, colour)
    p.box(w * 0.7, 0.08, rise * 0.6, 0, y - 0.32, h + rise * 0.2, sign)


def venda(m):
    w, d, h = 10.0, 9.0, 3.6
    p = Piece('venda')
    walls(p, w, d, h, 'ocre')
    p.gable(w, d, 1.6, 0, 0, h, 'telha', gable_colour='ocre', along='y')
    false_front(p, w, -d / 2, h, 1.8, 'ocre', 'verde')
    fy = -d / 2 - 0.3
    for dx in (-2.6, 0, 2.6):
        p.door(dx, fy, 1.6, 2.4, 'front', 'porta-azul')
    awning(p, w, fy, 3.2, 2.2, ('verde', 'amarelo'))
    p.window(-w / 2, 0, 1.0, 1.2, 1.1, 'left')
    p.window(w / 2, 0, 1.0, 1.2, 1.1, 'right')
    # sacks and a crate by the door
    p.box(0.8, 0.5, 0.5, -4.2, fy - 0.6, 0, 'creme')
    p.box(0.8, 0.5, 0.5, -4.2, fy - 0.6, 0.5, 'creme')
    p.box(0.7, 0.7, 0.6, 4.2, fy - 0.6, 0, 'madeira')
    return p.finish(m)


def bar(m):
    w, d, h = 9.0, 8.0, 3.4
    p = Piece('bar')
    walls(p, w, d, h, 'branco', 'barrado-verde')
    p.hip(w, d, 1.8, 0, 0, h, 'telha')
    fy = -d / 2
    p.door(-1.2, fy, 1.8, 2.3, 'front', 'porta-verde')
    p.window(2.4, fy, 1.0, 1.8, 1.2, 'front', shutters='porta-verde')
    p.window(-w / 2, 0, 1.0, 1.0, 1.0, 'left', shutters='porta-verde')
    awning(p, w, fy, 3.1, 2.6, ('vermelho', 'moldura'))
    # the yard in front: a slab, three tables with stools, a crate of bottles
    p.box(w + 4, 6.0, 0.1, 0, fy - 3.0, 0, 'cimento')
    for tx in (-3.5, 0.0, 3.5):
        ty = fy - 4.0
        p.cylinder(0.45, 0.06, tx, ty, 0.72, 'moldura', sides=8)
        p.box(0.08, 0.08, 0.72, tx, ty, 0, 'zinco-escuro')
        for sx, sy in ((-0.8, 0), (0.8, 0), (0, -0.8)):
            p.cylinder(0.18, 0.45, tx + sx, ty + sy, 0, 'vermelho', sides=6)
    p.box(0.6, 0.4, 0.4, w / 2 + 0.8, fy - 0.5, 0, 'amarelo')
    p.box(0.6, 0.4, 0.4, w / 2 + 0.8, fy - 0.5, 0.4, 'amarelo')
    return p.finish(m)


def igreja(m):
    w, d, h = 11.0, 22.0, 8.0
    p = Piece('igreja')
    p.box(w, d, h, 0, 0, 0, 'igreja')
    p.box(w + 0.06, d + 0.06, 0.6, 0, 0, 0, 'porta-azul', top=False)
    p.gable(w, d, 4.2, 0, 0, h, 'telha', gable_colour='igreja', along='y', over=0.4)
    # the tower in front of the nave, its door, the clock window, the cap and cross
    ty = -d / 2 - 2.6
    p.box(5.4, 5.2, 19.0, 0, ty, 0, 'igreja')
    p.box(5.6, 5.4, 0.5, 0, ty, 8.0, 'moldura')
    p.box(5.6, 5.4, 0.5, 0, ty, 15.0, 'moldura')
    p.cone(4.0, 5.0, 0, ty, 19.0, 'telha-escura')
    p.box(0.25, 0.25, 2.4, 0, ty, 23.6, 'preto')
    p.box(1.3, 0.25, 0.25, 0, ty, 25.0, 'preto')
    fy = ty - 2.6
    p.door(0, fy, 1.8, 3.2, 'front', 'porta-azul')
    p.box(1.8, 0.1, 0.9, 0, fy - 0.05, 3.2, 'porta-azul')
    p.window(0, fy, 10.0, 1.2, 1.2, 'front', 'vidro')
    for side in ('front',):
        p.window(-1.6, fy, 16.2, 0.7, 2.0, side, 'preto')
        p.window(1.6, fy, 16.2, 0.7, 2.0, side, 'preto')
    for sx, face in ((-w / 2, 'left'), (w / 2, 'right')):
        for k in range(4):
            p.window(sx, -d / 2 + 3.5 + k * 5.0, 3.0, 1.2, 3.0, face, 'azul')
    # the steps
    p.box(5.0, 1.6, 0.3, 0, fy - 0.8, 0, 'cimento')
    return p.finish(m)


def galpao(m):
    w, d, h = 24.0, 14.0, 6.0
    p = Piece('galpao')
    p.box(w, d, h, 0, 0, 0, 'zinco')
    p.box(w + 0.06, d + 0.06, 1.0, 0, 0, 0, 'concreto', top=False)
    p.gable(w, d, 2.4, 0, 0, h, 'zinco-escuro', gable_colour='zinco', over=0.6)
    fy = -d / 2
    p.door(-5, fy, 6.0, 4.8, 'front', 'ferrugem')
    p.door(5, fy, 6.0, 4.8, 'front', 'ferrugem')
    for k in range(5):
        p.box(0.15, 0.05, h, -w / 2 + 2 + k * 5, d / 2 + 0.03, 0, 'zinco-escuro')
    p.window(-w / 2, 0, 3.6, 2.4, 1.0, 'left')
    p.window(w / 2, 0, 3.6, 2.4, 1.0, 'right')
    return p.finish(m)


def cooperativa(m):
    w, d, h = 16.0, 10.0, 4.2
    p = Piece('cooperativa')
    walls(p, w, d, h, 'cal', 'barrado-verde')
    p.gable(w, d, 1.5, 0, 0, h, 'telha-escura', gable_colour='cal')
    false_front(p, w, -d / 2, h, 2.2, 'cal', 'verde')
    fy = -d / 2 - 0.3
    p.door(0, fy, 2.0, 2.4, 'front', 'porta-verde')
    for wx in (-5.0, -2.6, 2.6, 5.0):
        p.window(wx, fy, 1.0, 1.4, 1.3, 'front')
    # the porch roof on posts across the front
    for px in (-w / 2 + 0.3, -2.0, 2.0, w / 2 - 0.3):
        p.box(0.2, 0.2, 3.2, px, fy - 2.2, 0, 'moldura')
    p.shed(w, 2.4, 3.2, 3.6, 0, fy - 1.2, 0, 'zinco', over=0.1)
    p.box(w + 2, 4.0, 0.12, 0, fy - 1.6, 0, 'cimento')
    # the scale's weighbridge in front
    p.box(3.2, 10.0, 0.25, w / 2 + 4.0, fy - 4.0, 0, 'concreto')
    return p.finish(m)


def silo(m):
    p = Piece('silo')
    p.cylinder(6.2, 26.0, 0, 0, 0, 'silo', sides=16)
    p.cylinder(6.4, 4.0, 0, 0, 26.0, 'zinco', sides=16, top_r=0.8)
    for k in range(6):
        p.cylinder(6.3, 0.25, 0, 0, 3.0 + k * 4.0, 'zinco-escuro', sides=16)
    # the ladder up its side, and the base
    p.box(0.7, 0.25, 26.0, 0, -6.3, 0, 'zinco-escuro')
    p.cylinder(6.6, 0.6, 0, 0, 0, 'concreto', sides=16)
    return p.finish(m)


def caixa_dagua(m):
    p = Piece('caixa-dagua')
    for sx in (-1.6, 1.6):
        for sy in (-1.6, 1.6):
            p.box(0.3, 0.3, 11.0, sx, sy, 0, 'concreto')
    for z in (3.5, 7.0):
        p.box(3.5, 0.2, 0.2, 0, -1.6, z, 'concreto')
        p.box(3.5, 0.2, 0.2, 0, 1.6, z, 'concreto')
        p.box(0.2, 3.5, 0.2, -1.6, 0, z, 'concreto')
        p.box(0.2, 3.5, 0.2, 1.6, 0, z, 'concreto')
    p.box(4.0, 4.0, 0.3, 0, 0, 11.0, 'concreto')
    p.cylinder(2.0, 3.0, 0, 0, 11.3, 'caixa', sides=12)
    p.cylinder(2.1, 0.8, 0, 0, 14.3, 'azul-escuro', sides=12, top_r=0.3)
    return p.finish(m)


def ferro_velho(m):
    """A fenced yard, 30 x 22 m, of what the planes and the trucks left."""
    p = Piece('ferro-velho')
    w, d = 30.0, 22.0
    p.box(w, d, 0.05, 0, 0, 0, 'terra')
    # the fence: posts and two rails, a gate gap in front
    for k in range(16):
        x = -w / 2 + k * w / 15
        if abs(x) > 2.5:
            p.box(0.15, 0.15, 1.6, x, -d / 2, 0, 'madeira-escura')
        p.box(0.15, 0.15, 1.6, x, d / 2, 0, 'madeira-escura')
    for k in range(12):
        y = -d / 2 + k * d / 11
        p.box(0.15, 0.15, 1.6, -w / 2, y, 0, 'madeira-escura')
        p.box(0.15, 0.15, 1.6, w / 2, y, 0, 'madeira-escura')
    for z in (0.6, 1.3):
        p.box((w - 5) / 2, 0.06, 0.1, -(w + 5) / 4, -d / 2, z, 'madeira')
        p.box((w - 5) / 2, 0.06, 0.1, (w + 5) / 4, -d / 2, z, 'madeira')
        p.box(w, 0.06, 0.1, 0, d / 2, z, 'madeira')
        p.box(0.06, d, 0.1, -w / 2, 0, z, 'madeira')
        p.box(0.06, d, 0.1, w / 2, 0, z, 'madeira')
    # the old plane: fuselage, a wing on the ground, the tail
    p.cylinder(0.8, 7.0, -4.0, 2.0, 0.8, 'oliva', sides=8, top_r=0.35, axis='x')
    p.box(9.0, 1.8, 0.15, -4.5, 3.4, 0.2, 'oliva', turn=0.15)
    p.box(0.1, 1.2, 1.4, -7.4, 2.0, 1.0, 'creme')
    # car shells
    for (cx, cy, turn, colour) in ((6.0, 5.0, 0.3, 'ferrugem'), (9.0, -2.0, -0.5, 'porta-azul'), (2.0, -6.0, 1.2, 'creme')):
        p.box(4.0, 1.7, 0.9, cx, cy, 0.25, colour, turn=turn)
        p.box(2.2, 1.6, 0.6, cx - 0.2 * math.cos(turn), cy - 0.2 * math.sin(turn), 1.15, colour, turn=turn)
    # tyre stacks, barrels, a pile of scrap
    for (tx, ty, n) in ((-11.0, -6.0, 4), (-12.5, -4.5, 3), (12.0, 7.0, 5)):
        for k in range(n):
            p.cylinder(0.55, 0.28, tx, ty, k * 0.28, 'pneu', sides=8)
    for (bx, by, colour) in ((-9.0, 7.0, 'ferrugem'), (-8.0, 7.6, 'verde'), (-8.6, 8.3, 'vermelho'), (11.0, -7.0, 'ferrugem')):
        p.cylinder(0.32, 0.9, bx, by, 0, colour, sides=8)
    p.cone(2.4, 1.6, 4.0, 8.0, 0, 'ferrugem', sides=6, turn=0.3)
    p.cone(1.6, 1.0, 7.0, 9.0, 0, 'zinco-escuro', sides=5, turn=0.7)
    # Bilé's shed at the back: posts and a zinc roof over a bench
    for sx in (-14.0 + 1.0, -14.0 + 7.0):
        for sy in (d / 2 - 1.0, d / 2 - 5.0):
            p.box(0.2, 0.2, 3.0, sx, sy, 0, 'madeira')
    p.shed(7.0, 4.6, 2.8, 3.2, -10.0, d / 2 - 3.0, 0, 'zinco', over=0.2)
    p.box(4.0, 1.0, 0.9, -10.0, d / 2 - 2.0, 0, 'madeira-escura')
    return p.finish(m)


def hangar(m):
    """Aero Brasa's: plank walls with battens, an arched zinc roof with its ribs and
    eaves, the big door open between its posts, a lit sign, the office lean-to
    (made over 19/12: the owner found the first one plain)."""
    w, d, h = 22.0, 18.0, 5.0
    p = Piece('hangar')
    fy = -d / 2
    # The slab under it, a step proud of the ground, and the apron's concrete before the door.
    p.box(w + 0.8, d + 0.8, 0.18, 0, 0, 0, 'cimento')
    p.box(16.0, 4.0, 0.06, 0, fy - 2.0, 0, 'concreto')
    p.box(w + 2.0, d + 2.0, 0.04, 0, 0, 0, 'sombra')
    # The walls: planks, a dark skirt, battens every 1.2 m on the sides and the back.
    p.box(w, d, h, 0, 0, 0.18, 'madeira')
    p.box(w + 0.06, d + 0.06, 0.7, 0, 0, 0.18, 'madeira-escura', top=False)
    for k in range(int(d / 1.2) + 1):
        y = -d / 2 + 0.3 + k * 1.2
        if y > d / 2 - 0.2:
            break
        for x in (-w / 2 - 0.05, w / 2 + 0.05):
            p.box(0.1, 0.14, h - 0.7, x, y, 0.88, 'madeira-escura')
    for k in range(int(w / 1.2) + 1):
        x = -w / 2 + 0.4 + k * 1.2
        if x > w / 2 - 0.2:
            break
        p.box(0.14, 0.1, h - 0.7, x, d / 2 + 0.05, 0.88, 'madeira-escura')
    # A band of high windows along each side.
    for y in (-5.0, 0.0, 5.0):
        p.window(-w / 2, y, 3.0, 1.8, 1.0, 'left')
        p.window(w / 2, y, 3.0, 1.8, 1.0, 'right')
    # The arch: a half cylinder along Y over the walls, its ribs, the eaves, the ridge vent.
    sides = 14
    r = w / 2 + 0.5
    rise = 4.6
    top = h + 0.18
    def ring_at(radius, height):
        return [(-math.cos(math.pi * k / sides) * radius, math.sin(math.pi * k / sides) * height) for k in range(sides + 1)]
    ring = ring_at(r, rise)
    n = sides + 1
    verts = [(x, y, top + z) for y in (-d / 2 - 0.6, d / 2 + 0.6) for x, z in ring]
    faces = [(k, k + 1, n + k + 1, n + k) for k in range(sides)]
    p.faces(verts, faces, 'zinco')
    p.faces(verts, [tuple(reversed(f)) for f in faces], 'zinco-escuro')
    ribs = ring_at(r + 0.07, rise + 0.07)
    for k in range(9):
        y0 = -d / 2 - 0.5 + k * (d + 1.0) / 8
        rv = [(x, yy, top + z) for yy in (y0 - 0.09, y0 + 0.09) for x, z in ribs]
        p.faces(rv, faces, 'zinco-escuro')
    # Darker streaks of weather down the roof, every other bay.
    for k in range(4):
        y0 = -d / 2 + 1.6 + k * 4.6
        for part in (slice(0, 4), slice(sides - 3, sides + 1)):
            sv = [(x, yy, top + z + 0.02) for yy in (y0, y0 + 1.2) for x, z in ring_at(r + 0.02, rise + 0.02)[part]]
            p.faces(sv, [(j, j + 1, 4 + j + 1, 4 + j) for j in range(3)], 'ferrugem')
    # The gutters along the eaves and a down pipe at each corner.
    for x in (-r - 0.1, r + 0.1):
        p.box(0.22, d + 1.4, 0.18, x, 0, top - 0.1, 'zinco-escuro')
        for y in (-d / 2 - 0.4, d / 2 + 0.4):
            p.box(0.12, 0.12, top, x, y, 0, 'zinco-escuro')
    # The vents along the ridge.
    for y in (-5.0, 0.0, 5.0):
        p.cylinder(0.35, 0.5, 0, y, top + rise - 0.05, 'zinco-escuro', sides=8)
        p.cylinder(0.5, 0.18, 0, y, top + rise + 0.45, 'zinco', sides=8, top_r=0.1)
    # The arch's ends: boarded, the boards in two shades, a round vent in the front one.
    for y, flip in ((fy, False), (d / 2, True)):
        end = [(x * (w / 2) / r, y, top + z * 0.97) for x, z in ring]
        face = tuple(range(n)) if not flip else tuple(reversed(range(n)))
        p.faces(end, [face], 'madeira')
        off = -0.06 if not flip else 0.06
        for k in range(1, 4):
            zz = top + k * rise / 4.5
            half = (w / 2) * math.sqrt(max(0.0, 1 - (k * rise / 4.5 / rise) ** 2)) - 0.4
            p.box(2 * half, 0.05, 0.12, 0, y + off, zz, 'madeira-escura')
    p.cylinder(0.75, 0.12, 0, fy - 0.08, top + 2.6, 'moldura', sides=12, axis='y')
    p.cylinder(0.6, 0.14, 0, fy - 0.1, top + 2.6, 'preto', sides=12, axis='y')
    for k in range(3):
        p.box(1.1, 0.06, 0.08, 0, fy - 0.18, top + 2.3 + k * 0.3, 'madeira-escura')
    # The big door, open: the dark inside a step deep, its posts and lintel, the leaves slid aside on their track.
    p.box(14.0, 1.2, 4.6, 0, fy + 0.55, 0.18, 'preto')
    p.box(14.2, 0.2, 0.2, 0, fy + 0.2, 0.18, 'concreto')
    for x in (-7.2, 7.2):
        p.box(0.4, 0.4, 5.0, x, fy - 0.1, 0.18, 'madeira-escura')
    p.box(15.0, 0.4, 0.4, 0, fy - 0.1, 4.8, 'madeira-escura')
    p.box(22.0, 0.18, 0.18, 0, fy - 0.35, 5.0, 'ferrugem')
    for x in (-9.0, 9.0):
        p.box(3.8, 0.2, 4.7, x, fy - 0.3, 0.25, 'madeira-escura')
        for k in range(4):
            p.box(0.1, 0.08, 4.5, x - 1.5 + k * 1.0, fy - 0.42, 0.3, 'madeira')
        p.box(3.4, 0.08, 0.12, x, fy - 0.42, 2.5, 'ferrugem', turn=0.0)
        # the cross brace on each leaf
        p.box(0.14, 0.08, 4.6, x, fy - 0.44, 0.3, 'ferrugem')
    # The sign over the door, lit by two lamps on arms.
    p.box(9.0, 0.12, 1.4, 0, fy - 0.25, top + 0.2, 'amarelo')
    p.box(9.3, 0.1, 1.7, 0, fy - 0.2, top + 0.05, 'madeira-escura')
    p.box(7.6, 0.14, 0.5, 0, fy - 0.33, top + 0.65, 'verde')
    p.box(7.6, 0.14, 0.18, 0, fy - 0.33, top + 0.35, 'vermelho')
    for x in (-3.5, 3.5):
        p.box(0.08, 0.8, 0.08, x, fy - 0.6, top + 1.7, 'preto')
        p.cone(0.3, 0.25, x, fy - 1.0, top + 1.5, 'verde', sides=8, turn=0.0)
        p.box(0.2, 0.2, 0.1, x, fy - 1.0, top + 1.45, 'creme')
    # The side door with its little roof, and a hose reel by it.
    p.door(w / 2, 4.0, 1.0, 2.1, 'right', 'porta-verde')
    p.box(0.9, 1.6, 0.08, w / 2 + 0.45, 4.0, 2.55, 'zinco-escuro')
    p.cylinder(0.35, 0.25, w / 2 + 0.3, 6.0, 1.0, 'verde', sides=10, axis='x')
    # The office lean-to: plastered, a dado, a door and a window, its own zinc roof.
    ox = -w / 2 - 2.6
    p.box(5.2, 5.4, 3.0, ox, 3.0, 0.18, 'cal')
    p.box(5.26, 5.46, 0.6, ox, 3.0, 0.18, 'barrado', top=False)
    p.shed(5.2, 5.4, 3.0, 3.5, ox, 3.0, 0.18, 'zinco', over=0.4)
    p.window(ox - 0.8, 0.3, 1.1, 1.2, 1.0, 'front', shutters='porta-verde')
    p.door(ox + 1.3, 0.3, 0.9, 2.1, 'front', 'porta-verde')
    p.window(ox - 2.6, 3.0, 1.1, 1.2, 1.0, 'left', shutters='porta-verde')
    p.box(0.5, 0.35, 0.35, ox + 1.3, 0.1, 2.5, 'creme')
    # drums by the wall, a bench, a fire extinguisher by the door
    for k, colour in enumerate(('ferrugem', 'oliva', 'creme', 'vermelho')):
        p.cylinder(0.32, 0.9, w / 2 + 0.8, -6.0 + k * 0.7, 0.18, colour, sides=10)
    p.box(1.8, 0.45, 0.45, -5.0, d / 2 + 0.5, 0.18, 'madeira')
    p.box(0.25, 0.25, 0.6, 7.7, fy - 0.35, 1.2, 'vermelho')
    return p.finish(m)


def escola(m):
    w, d, h = 26.0, 9.0, 3.6
    p = Piece('escola')
    walls(p, w, d, h, 'branco', 'azul-escuro')
    p.hip(w, d, 2.0, 0, 0, h, 'telha')
    fy = -d / 2
    p.door(0, fy, 1.6, 2.4, 'front', 'porta-azul')
    for k in range(8):
        x = -w / 2 + 2.0 + k * 3.1
        if abs(x) < 1.6:
            continue
        p.window(x, fy, 1.0, 1.6, 1.4, 'front')
    # the veranda along the front, the flag pole
    for k in range(7):
        p.box(0.22, 0.22, 3.0, -w / 2 + 0.4 + k * (w - 0.8) / 6, fy - 2.2, 0, 'moldura')
    p.shed(w, 2.4, 3.0, 3.4, 0, fy - 1.2, 0, 'telha-escura', over=0.1)
    p.box(w, 2.6, 0.15, 0, fy - 1.3, 0, 'cimento')
    p.box(0.12, 0.12, 8.0, -w / 2 - 3.0, fy - 4.0, 0, 'moldura')
    p.box(1.5, 0.05, 1.0, -w / 2 - 2.2, fy - 4.0, 6.8, 'verde')
    p.box(0.7, 0.07, 0.5, -w / 2 - 2.2, fy - 4.0, 7.05, 'amarelo')
    return p.finish(m)


def coreto(m):
    """The square's bandstand: an octagon on a plinth, posts, a pointed roof."""
    p = Piece('coreto')
    p.cylinder(3.6, 0.8, 0, 0, 0, 'cimento', sides=8)
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        p.box(0.2, 0.2, 2.6, math.cos(a) * 3.2, math.sin(a) * 3.2, 0.8, 'moldura')
    p.cylinder(3.3, 0.5, 0, 0, 0.8, 'moldura', sides=8, cap=False)
    p.cone(4.0, 2.0, 0, 0, 3.4, 'telha', sides=8, turn=0)
    return p.finish(m)


# ---------------------------------------------------------------------------
# The yards: what is behind every house, so the blocks read green from the air.
# A yard is 12 m wide and 22 m deep, its front (-Y) against the house's back,
# its origin in its middle. Low walls on three sides; props a little big, so they
# read from above (a diorama's habit). The yards' trees are not drawn here: the game
# plants the Prestes kit's trees in them (world/town-layout.ts, YARD_TREES; owner, 16/12).
# The mangueira piece is kept for reference only: the game draws a kit tree instead.

YARD_W, YARD_D = 12.0, 22.0


def ball(p: Piece, r, x, y, z, colour, sides=7, rings=4) -> None:
    """A low-poly ball (a tree's crown), its centre at x, y, z."""
    verts = [(x, y, z - r)]
    for k in range(1, rings):
        a = math.pi * k / rings - math.pi / 2
        for j in range(sides):
            b = 2 * math.pi * (j + 0.5 * (k % 2)) / sides
            verts.append((x + math.cos(a) * math.cos(b) * r, y + math.cos(a) * math.sin(b) * r, z + math.sin(a) * r))
    verts.append((x, y, z + r))
    faces = []
    for j in range(sides):
        faces.append((0, 1 + (j + 1) % sides, 1 + j))
    for k in range(rings - 2):
        o, n = 1 + k * sides, 1 + (k + 1) * sides
        for j in range(sides):
            faces.append((o + j, o + (j + 1) % sides, n + (j + 1) % sides, n + j))
    top = len(verts) - 1
    last = 1 + (rings - 2) * sides
    for j in range(sides):
        faces.append((last + j, last + (j + 1) % sides, top))
    p.faces(verts, faces, colour)


def tree(p: Piece, x, y, size=1.0, crown='copa') -> None:
    p.box(4.2 * size, 4.2 * size, 0.04, x, y, 0, 'sombra')
    p.cylinder(0.28 * size, 2.0 * size, x, y, 0, 'madeira-escura', sides=6)
    ball(p, 2.4 * size, x, y, 3.6 * size, crown)


def banana(p: Piece, x, y) -> None:
    p.cylinder(0.18, 2.4, x, y, 0, 'banana', sides=5)
    for k in range(5):
        a = 2 * math.pi * k / 5
        dx, dy = math.cos(a), math.sin(a)
        # A leaf: a long flat blade drooping out from the top.
        p.faces([(x, y, 2.4), (x + dx * 1.9 - dy * 0.35, y + dy * 1.9 + dx * 0.35, 1.9), (x + dx * 1.9 + dy * 0.35, y + dy * 1.9 - dx * 0.35, 1.9)], [(0, 1, 2), (0, 2, 1)], 'banana')


def yard_walls(p: Piece, ground='grama') -> None:
    w, d = YARD_W, YARD_D
    p.box(w, d, 0.1, 0, 0, 0, ground)
    for x in (-w / 2 + 0.1, w / 2 - 0.1):
        p.box(0.2, d, 1.3, x, 0, 0, 'cal')
    p.box(w, 0.2, 1.3, 0, d / 2 - 0.1, 0, 'cal')


def clothesline(p: Piece, x, y, length=6.0) -> None:
    for yy in (y - length / 2, y + length / 2):
        p.box(0.1, 0.1, 1.9, x, yy, 0, 'madeira')
    p.box(0.04, length, 0.04, x, y, 1.8, 'zinco')
    for k, colour in enumerate(('vermelho', 'branco', 'azul', 'amarelo')):
        p.box(0.06, 0.9, 0.8, x, y - length / 2 + 1.0 + k * 1.3, 1.0, colour)


def coop(p: Piece, x, y) -> None:
    """A chicken run: a little shed and its wire, and three hens (big, to read)."""
    p.box(2.2, 1.6, 1.4, x, y, 0, 'madeira')
    p.shed(2.2, 1.6, 1.4, 1.8, x, y, 0, 'zinco', over=0.2)
    p.box(3.0, 2.6, 0.05, x, y - 2.2, 0, 'terra')
    for k in range(3):
        p.box(0.4, 0.55, 0.45, x - 0.9 + k * 0.9, y - 2.0 - (k % 2) * 0.6, 0.05, 'branco')
        p.box(0.12, 0.14, 0.12, x - 0.9 + k * 0.9, y - 2.3 - (k % 2) * 0.6, 0.45, 'vermelho')


def garden(p: Piece, x, y) -> None:
    """The vegetable beds: dark earth in rows, greens on them."""
    for k in range(3):
        p.box(1.1, 4.5, 0.25, x - 1.6 + k * 1.6, y, 0, 'horta')
        for j in range(4):
            p.box(0.5, 0.5, 0.25, x - 1.6 + k * 1.6, y - 1.6 + j * 1.07, 0.25, 'copa-clara')


def lean_to(p: Piece, x, y) -> None:
    """The puxadinho: a lean-to against the back wall."""
    p.box(4.0, 3.0, 2.3, x, y, 0, 'cimento')
    p.shed(4.0, 3.0, 2.3, 2.8, x, y, 0, 'zinco-escuro', over=0.3)


def quintal_a(m):
    p = Piece('quintal-a')
    yard_walls(p)
    clothesline(p, 3.6, -4.5)
    garden(p, 2.5, 5.5)
    return p.finish(m)


def quintal_b(m):
    p = Piece('quintal-b')
    yard_walls(p)
    banana(p, -4.0, 1.0)
    banana(p, -4.2, 3.4)
    coop(p, -2.5, 8.6)
    clothesline(p, 3.8, -5.0, 5.0)
    return p.finish(m)


def quintal_c(m):
    p = Piece('quintal-c')
    yard_walls(p, 'grama-escura')
    lean_to(p, -3.5, 9.0)
    banana(p, 4.2, 8.0)
    p.cylinder(0.9, 1.1, -3.6, -6.0, 2.0, 'caixa', sides=8)
    for x, y in ((-4.1, -6.5), (-3.1, -5.5)):
        p.box(0.15, 0.15, 2.0, x, y, 0, 'madeira')
    return p.finish(m)


def quintal_d(m):
    p = Piece('quintal-d')
    yard_walls(p)
    garden(p, -2.6, -3.0)
    coop(p, 3.2, 8.4)
    return p.finish(m)


def mangueira(m):
    """A big mango tree for the middles of the blocks and the town's edge."""
    p = Piece('mangueira')
    tree(p, 0, 0, 1.6)
    return p.finish(m)


def caminhonete(m):
    """The pilot's old pickup, front toward -Y."""
    p = Piece('caminhonete')
    p.box(1.9, 4.8, 0.7, 0, 0, 0.45, 'creme')
    p.box(1.8, 1.8, 0.85, 0, -0.4, 1.15, 'creme')
    p.box(1.7, 0.08, 0.55, 0, -1.32, 1.3, 'vidro')
    p.box(1.9, 2.0, 0.4, 0, 1.4, 1.15, 'ferrugem', top=False)
    p.box(1.95, 0.25, 0.3, 0, -2.4, 0.5, 'zinco')
    for wx in (-0.85, 0.85):
        for wy in (-1.5, 1.6):
            p.cylinder(0.38, 0.3, wx, wy, 0.38, 'pneu', sides=8, axis='x')
    return p.finish(m)


PIECES = [casa_a, casa_b, casa_c, casa_d, casa_piloto, venda, bar, igreja, galpao, cooperativa,
          silo, caixa_dagua, ferro_velho, hangar, escola, coreto, caminhonete,
          quintal_a, quintal_b, quintal_c, quintal_d, mangueira]


def main() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = make_palette()
    made = [build(material) for build in PIECES]
    # Laid out in a row for a look in Blender; the export keeps each at its own origin.
    x = 0.0
    for obj in made:
        obj.location = (0, 0, 0)
    for obj in made:
        obj.select_set(True)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
    )
    tris = sum(sum(len(poly.vertices) - 2 for poly in obj.data.polygons) for obj in made)
    print(f'cidade.glb: {len(made)} pieces, {tris} triangles ->', OUT)
    if '--blend' in sys.argv:
        for k, obj in enumerate(made):
            obj.location = ((k % 6) * 40.0, (k // 6) * 40.0, 0)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'cidade.blend'))


main()
