"""Carcará Anu 150: o avião pequeno de asa alta do BRasas (desenho original).

Rodar dentro do Blender, sem interface:

    blender -b --factory-startup -P art-src/blender/aircraft_anu.py -- <saida.glb>

Usa as peças de aircraft_ag.py (lofts chapados, paleta 4x4 com filtro "nearest") e a mesma convenção:
no GLB +Z é o nariz, +Y é para cima, +X é a asa ESQUERDA do piloto, metro como unidade, origem perto do
centro de gravidade. Os mesmos nós móveis do Seriema: propeller, aileron-left/-right, elevator, rudder.

A forma e a pintura saem da arte docs/arte/geracao/geradas/anu 4 fases.png: asa alta reta sobre a cabine,
dois montantes de cada lado, barra de bicos rente ao bordo de fuga da asa, motor radial pequeno na
carenagem redonda, fuselagem curta preta com a barriga creme, deriva amarela com faixas pretas.
Envergadura 10,6 m, comprimento 6,4 m.
"""
from __future__ import annotations

import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import aircraft_ag as ag  # noqa: E402

ag.PALETTE.clear()
ag.PALETTE.update({
    "cream": (0.902, 0.851, 0.737),
    "yellow": (0.890, 0.643, 0.141),
    "black": (0.118, 0.110, 0.110),
    "dark": (0.169, 0.188, 0.200),
    "tire": (0.090, 0.098, 0.106),
    "glass": (0.498, 0.663, 0.749),
    "alu": (0.663, 0.682, 0.690),
    "orange": (0.878, 0.541, 0.118),
})
ag.NAMES[:] = list(ag.PALETTE)
ag.PALETTE_PNG = os.path.join(ag.ROOT, "art-src", "textures", "aircraft-anu-palette.png")

Part, naca_half, profile = ag.Part, ag.naca_half, ag.profile

HALF_SPAN = 5.30
WING_Z = 1.42          # o intradorso da asa, no teto da cabine
WING_LE = -0.55
CHORD = 1.55
AILERON_HINGE = 0.74


def wing_point(x, s, zrel):
    return (x, WING_LE + s * CHORD, WING_Z + 0.02 * abs(x) + zrel * CHORD)


def wing_ring(x, s_list):
    return [wing_point(x, s, z) for s, z in profile(s_list, 0.12, 0.03)]


def fuselage_ring(y, w, h, zc):
    """O anel do Seriema, com um vértice a mais em cada lado na altura da faixa creme."""
    hw, hh = w / 2, h / 2
    c = 0.38 * min(hw, hh)
    top, bot = zc + hh, zc - hh
    zb = bot + 0.40 * h
    return [
        (-hw + c, y, top), (hw - c, y, top), (hw, y, top - c), (hw, y, zb), (hw, y, bot + c),
        (hw - c, y, bot), (-hw + c, y, bot), (-hw, y, bot + c), (-hw, y, zb), (-hw, y, top - c),
    ]


def loft_by_height(part, rings, split_z, low, high, start=None, end=None):
    """Loft em que cada face pega `low` abaixo de split_z(y) e `high` acima: a barriga creme."""
    made = [part.verts(r) for r in rings]
    for i in range(len(made) - 1):
        a, b = made[i], made[i + 1]
        n = len(a)
        for j in range(n):
            quad = [a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]]
            c = sum((v.co for v in quad), Vector()) / 4
            part.face(quad, low if c.z < split_z(c.y) else high)
    if start:
        part.face(list(reversed(made[0])), start)
    if end:
        part.face(made[-1], end)


def build(material):
    objects = []
    air = Part()

    # Carenagem redonda e o radial pequeno.
    COWL_Z = 0.30
    def round_ring(y, r, sides=12, zc=COWL_Z):
        return [(r * math.cos(2 * math.pi * k / sides), y, zc + r * math.sin(2 * math.pi * k / sides))
                for k in range(sides)]
    air.loft([round_ring(-1.86, 0.40), round_ring(-1.93, 0.48), round_ring(-1.84, 0.55),
              round_ring(-1.30, 0.56)], ["alu", "alu", "alu"], start="tire", end="alu")
    air.loft([round_ring(-1.80, 0.13, 8), round_ring(-1.88, 0.10, 8)], "alu", end="alu")
    for k in range(5):
        a = math.pi / 2 + 2 * math.pi * k / 5
        d = Vector((math.cos(a), 0, math.sin(a)))
        c = Vector((0, -1.83, COWL_Z))
        air.tube(c + d * 0.10, c + d * 0.36, 0.11, "dark", height=0.09)

    # Fuselagem curta: preta em cima, creme na barriga (a faixa sobe um pouco no nariz).
    stations = [
        (-1.34, 0.96, 1.02, 0.30),
        (-0.70, 1.02, 1.30, 0.42),
        (0.40, 0.98, 1.36, 0.44),
        (1.40, 0.80, 1.06, 0.50),
        (2.60, 0.50, 0.70, 0.60),
        (3.70, 0.24, 0.44, 0.68),
    ]
    band = [(y, zc - h / 2 + 0.40 * h + 0.01) for y, w, h, zc in stations]
    def band_z(y):
        for (y0, z0), (y1, z1) in zip(band, band[1:]):
            if y <= y1:
                return z0 + (z1 - z0) * max(0.0, (y - y0) / (y1 - y0))
        return band[-1][1]
    loft_by_height(air, [fuselage_ring(*st) for st in stations], band_z,
                   "cream", "black", start="cream", end="black")

    # Cabine: para-brisa inclinado e janelas laterais até o teto, sob a asa.
    def cab(y, bw, tw, zb, zt):
        return [(-bw / 2, y, zb), (-tw / 2, y, zt), (tw / 2, y, zt), (bw / 2, y, zb)]
    air.loft([cab(-0.75, 0.98, 0.70, 0.95, 1.00), cab(-0.25, 1.00, 0.86, 0.95, 1.43),
              cab(0.80, 0.98, 0.86, 0.95, 1.43), cab(1.30, 0.84, 0.60, 0.98, 1.43)],
             ["glass", "glass", "black"], start="glass", end="black")
    # O dorso que desce do teto até a cauda.
    air.loft([cab(1.30, 0.84, 0.60, 0.98, 1.43), cab(3.60, 0.24, 0.10, 0.80, 0.86)], "black", end="black")

    # Asa alta, reta, inteira de ponta a ponta; ailerons recortados nas pontas.
    s_full = [0.0, 0.04, 0.15, 0.35, 0.60, AILERON_HINGE, 1.0]
    s_out = s_full[:-1]
    air.loft([wing_ring(x, s_full) for x in (-2.4, 0.0, 2.4)], "black", start="black", end="black")
    for side in (-1, 1):
        air.loft([wing_ring(x, s_out) for x in (side * 2.4, side * HALF_SPAN)], "black", start="black", end="black")
    for side, name in ((-1, "aileron-right"), (1, "aileron-left")):
        part = Part()
        xs = (side * 2.45, side * (HALF_SPAN - 0.05))
        part.loft([wing_ring(x, [AILERON_HINGE, 0.87, 1.0]) for x in xs], "black", start="black", end="black")
        objects.append(part.to_object(name, material, wing_point(xs[0], AILERON_HINGE, 0.0)))

    # Montantes: dois de cada lado, do pé da fuselagem até um terço da asa.
    for side in (-1, 1):
        for s in (0.12, 0.62):
            top = wing_point(side * 2.6, s, -0.04)
            air.tube((side * 0.46, WING_LE + s * CHORD, -0.05), top, 0.07, "alu", height=0.04)

    # Barra de bicos rente ao bordo de fuga, presa em suportes curtos.
    def boom(x):
        return (x, WING_LE + 0.90 * CHORD, WING_Z + 0.02 * abs(x) - 0.12)
    for side in (-1, 1):
        air.tube(boom(side * 0.55), boom(side * 4.9), 0.05, "alu")
        for k in range(1, 10):
            bx, by, bz = boom(side * (0.55 + 0.48 * k))
            air.box((bx, by + 0.02, bz - 0.06), (0.05, 0.08, 0.07), "alu")
        for x in (0.8, 2.6, 4.4):
            bx, by, bz = boom(side * x)
            air.tube((bx, by, bz), (bx, by, wing_point(side * x, 0.9, -0.02)[2]), 0.03, "alu")
    air.tube(boom(-0.55), boom(0.55), 0.05, "alu")

    # Empenagem horizontal (dobradiça do profundor em y=4.00).
    def stab_ring(x, lo, hi, us):
        f = abs(x) / 1.55
        le, c = 3.45 + 0.12 * f, 0.85 - 0.25 * f
        def pt(s, z):
            return (x, le + s * c, 0.66 + z * c)
        hinge = (4.00 - le) / c
        a, b = (0.0, hinge) if lo == "le" else (hinge, 1.0)
        s_list = [a + (b - a) * u for u in us]
        upper = [(s, naca_half(s, 0.09)) for s in s_list]
        lower = [(s, -naca_half(s, 0.09)) for s in reversed(s_list) if naca_half(s, 0.09) >= 1e-4]
        return [pt(s, z) for s, z in upper + lower]
    air.loft([stab_ring(x, "le", None, [0, 0.1, 0.35, 0.7, 1.0]) for x in (-1.55, 0, 1.55)],
             "black", start="black", end="black")
    part = Part()
    part.loft([stab_ring(x, "hinge", None, [0, 0.5, 1.0]) for x in (-1.55, 0, 1.55)],
              "black", start="black", end="black")
    objects.append(part.to_object("elevator", material, (0, 4.00, 0.66)))

    # Deriva e leme amarelos, de topo redondo, com duas faixas pretas (dobradiça em y=4.05).
    HINGE, BASE, TOP = 4.05, 0.68, 1.95
    def edges(z):
        f = (z - BASE) / (TOP - BASE)
        le, te = 3.20 + 0.55 * f, 4.40 - 0.05 * f
        u = max(0.0, (z - 1.45) / (TOP - 1.45))
        k = max(0.14, math.sqrt(max(0.0, 1 - u * u)))
        return HINGE - (HINGE - le) * k, HINGE + (te - HINGE) * k
    def fin_ring(z, fixed, us):
        le, te = edges(z)
        c = te - le
        hinge = (HINGE - le) / c
        a, b = (0.0, hinge) if fixed else (hinge, 1.0)
        s_list = [a + (b - a) * u for u in us]
        upper = [(s, naca_half(s, 0.10)) for s in s_list]
        lower = [(s, -naca_half(s, 0.10)) for s in reversed(s_list) if naca_half(s, 0.10) >= 1e-4]
        return [(xr * c, le + s * c, z) for s, xr in upper + lower]
    fin_z = (0.68, 1.00, 1.18, 1.45, 1.62, 1.78, 1.88, 1.95)
    fin_col = ["yellow", "black", "yellow", "black", "yellow", "yellow", "yellow"]
    air.loft([fin_ring(z, True, [0, 0.1, 0.35, 0.7, 1.0]) for z in fin_z], fin_col, start="black", end="yellow")
    part = Part()
    part.loft([fin_ring(z, False, [0, 0.5, 1.0]) for z in fin_z], fin_col, start="yellow", end="yellow")
    objects.append(part.to_object("rudder", material, (0, HINGE, 0.68)))

    # Trem: pernas curtas sob o nariz, rodas e bequilha.
    for side in (-1, 1):
        air.tube((side * 0.35, -0.95, -0.12), (side * 0.95, -1.05, -0.86), 0.08, "alu", height=0.05)
        air.wheel((side * 1.05, -1.05, -0.90), 0.27, 0.16, "tire")
        air.box((side * 1.14, -1.05, -0.90), (0.04, 0.13, 0.13), "alu")
    air.tube((0, 3.45, 0.50), (0, 3.70, -0.02), 0.045, "alu")
    air.wheel((0, 3.72, -0.06), 0.10, 0.06, "tire", sides=6)

    objects.append(air.to_object("airframe", material))

    # Hélice bipá de pontas laranja, origem no cubo.
    hub_y, hub_z = -2.00, COWL_Z
    prop = Part()
    prop.loft([
        [(0.15 * math.cos(a), -1.95, hub_z + 0.15 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
        [(0.10 * math.cos(a), -2.12, hub_z + 0.10 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
        [(0, -2.20, hub_z)],
    ], ["alu", "alu"])
    for flip in (1, -1):
        def section(r, width, pitch):
            c, s = math.cos(pitch), math.sin(pitch)
            return [(flip * (dx * c - dy * s), hub_y - 0.02 + dx * s + dy * c, hub_z + flip * r)
                    for dx, dy in ((-width / 2, -0.022), (width / 2, -0.022), (width / 2, 0.022), (-width / 2, 0.022))]
        prop.loft([section(0.08, 0.13, math.radians(35)), section(0.78, 0.11, math.radians(18)),
                   section(0.95, 0.09, math.radians(14))], ["dark", "orange"], start="dark", end="orange")
    objects.append(prop.to_object("propeller", material, (0, hub_y, hub_z)))
    return objects


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[0] if argv else os.path.join(ag.ROOT, "apps", "spike", "public", "models", "aircraft-anu.glb")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = ag.palette_material()
    objects = build(material)
    root = bpy.data.objects.new("aircraft-anu", None)
    bpy.context.collection.objects.link(root)
    for obj in objects:
        obj.parent = root
    triangles = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objects)
    print(f"[aircraft-anu] {len(objects)} meshes, {triangles} triangles")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                              export_animations=False, export_image_format="AUTO", export_extras=False)
    print(f"[aircraft-anu] wrote {out} ({os.path.getsize(out)} bytes)")


if __name__ == "__main__":
    main()
