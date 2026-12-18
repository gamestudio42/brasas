"""Carcará Tuiuiú 400: o avião grande e lento do BRasas (desenho original).

Rodar dentro do Blender, sem interface:

    blender -b --factory-startup -P art-src/blender/aircraft_tuiuiu.py -- <saida.glb>

Mesmas peças e convenção de aircraft_ag.py (nariz +Z no GLB, +Y para cima, +X asa esquerda do piloto,
metro como unidade) e os mesmos nós móveis: propeller, aileron-left/-right, elevator, rudder.

A forma e a pintura saem de docs/arte/referencia/aviao/tuiuiu-4-fases.png: asa baixa longa e reta, de ponta
quadrada; nariz comprido preto de turbo-hélice com o anel vermelho no "pescoço" (como o tuiuiú); fuselagem,
asa e cauda creme, a raiz da asa preta; cabine alta com santo-antônio vermelho e o cabo vermelho até a
deriva; deriva alta e quadrada; hélice bipá de pontas vermelhas. Envergadura 15,2 m, comprimento 9,0 m.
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
    "cream": (0.929, 0.902, 0.835),
    "red": (0.722, 0.200, 0.149),
    "black": (0.118, 0.110, 0.110),
    "dark": (0.169, 0.188, 0.200),
    "tire": (0.090, 0.098, 0.106),
    "glass": (0.498, 0.663, 0.749),
    "alu": (0.663, 0.682, 0.690),
    "beige": (0.800, 0.749, 0.651),
})
ag.NAMES[:] = list(ag.PALETTE)
ag.PALETTE_PNG = os.path.join(ag.ROOT, "art-src", "textures", "aircraft-tuiuiu-palette.png")

Part, naca_half, profile = ag.Part, ag.naca_half, ag.profile

HALF_SPAN = 7.60
WING_Z = -0.40
DIHEDRAL = math.tan(math.radians(5))
AILERON_HINGE = 0.76


def wing_le(x):
    return -0.95 + 0.25 * abs(x) / HALF_SPAN


def wing_chord(x):
    return 2.30 - 0.55 * abs(x) / HALF_SPAN


def wing_point(x, s, zrel):
    c = wing_chord(x)
    return (x, wing_le(x) + s * c, WING_Z + DIHEDRAL * abs(x) + zrel * c)


def wing_ring(x, s_list):
    return [wing_point(x, s, z) for s, z in profile(s_list, 0.14, 0.02)]


def build(material):
    objects = []
    air = Part()

    # Nariz comprido (preto), o anel vermelho do pescoço e a fuselagem creme.
    def ring(y, w, h, zc):
        return ag.fuselage_ring(y, w, h, zc, chamfer=0.40)
    stations = [
        (-3.55, 0.46, 0.50, 0.24, "black"),
        (-3.20, 0.66, 0.74, 0.26, "black"),
        (-2.30, 0.82, 0.92, 0.30, "black"),
        (-1.85, 0.92, 1.04, 0.34, "red"),
        (-1.60, 1.02, 1.16, 0.38, "cream"),
        (-0.60, 1.16, 1.50, 0.48, "cream"),
        (0.70, 1.10, 1.50, 0.50, "cream"),
        (2.00, 0.88, 1.16, 0.52, "cream"),
        (3.60, 0.50, 0.72, 0.58, "cream"),
        (5.00, 0.22, 0.46, 0.66, "cream"),
    ]
    air.loft([ring(*st[:4]) for st in stations], [st[4] for st in stations[:-1]], start="black", end="cream")
    # Escapamentos do turbo-hélice, um de cada lado do nariz.
    for side in (-1, 1):
        air.tube((side * 0.40, -2.55, 0.30), (side * 0.62, -2.20, 0.22), 0.16, "dark", height=0.12)

    # Tampa do hopper na frente da cabine.
    air.box((0, -1.05, 1.08), (0.70, 0.80, 0.10), "beige")

    # Cabine alta: para-brisa, janelas e o dorso até a cauda.
    def cab(y, bw, tw, zb, zt):
        return [(-bw / 2, y, zb), (-tw / 2, y, zt), (tw / 2, y, zt), (bw / 2, y, zb)]
    air.loft([cab(-0.40, 1.08, 0.60, 1.16, 1.22), cab(0.10, 1.10, 0.80, 1.16, 1.86),
              cab(1.05, 1.06, 0.80, 1.16, 1.86), cab(1.40, 0.96, 0.56, 1.16, 1.66),
              cab(3.50, 0.46, 0.14, 0.88, 0.98)],
             ["glass", "glass", "glass", "cream"], start="glass", end="cream")

    # Santo-antônio vermelho sobre a cabine e o cabo vermelho até o topo da deriva.
    for side in (-1, 1):
        air.tube((side * 0.50, 1.15, 1.18), (side * 0.38, 1.15, 2.02), 0.07, "red")
    air.tube((-0.38, 1.15, 2.02), (0.38, 1.15, 2.02), 0.07, "red")
    air.tube((0, -0.42, 1.24), (0, 1.15, 2.02), 0.05, "red")
    air.tube((0, 1.15, 2.02), (0, 4.55, 2.50), 0.03, "red")

    # Asa baixa, longa, de ponta quadrada; a raiz preta.
    s_full = [0.0, 0.04, 0.15, 0.35, 0.60, AILERON_HINGE, 1.0]
    s_out = s_full[:-1]
    air.loft([wing_ring(x, s_full) for x in (-1.3, 0.0, 1.3)], "black", start="black", end="black")
    for side in (-1, 1):
        air.loft([wing_ring(x, s_full) for x in (side * 1.3, side * 3.2)], "cream", start="cream", end="cream")
        air.loft([wing_ring(x, s_out) for x in (side * 3.2, side * HALF_SPAN)], "cream", start="cream", end="cream")
    for side, name in ((-1, "aileron-right"), (1, "aileron-left")):
        part = Part()
        xs = (side * 3.25, side * (HALF_SPAN - 0.05))
        part.loft([wing_ring(x, [AILERON_HINGE, 0.88, 1.0]) for x in xs], "cream", start="cream", end="cream")
        objects.append(part.to_object(name, material, wing_point(xs[0], AILERON_HINGE, 0.0)))

    # Barra de bicos rente ao bordo de fuga.
    def boom(x):
        return (x, wing_le(x) + 0.93 * wing_chord(x), WING_Z + DIHEDRAL * abs(x) - 0.14)
    for side in (-1, 1):
        air.tube(boom(side * 0.7), boom(side * 7.0), 0.06, "alu")
        for k in range(1, 14):
            bx, by, bz = boom(side * (0.7 + 0.48 * k))
            air.box((bx, by + 0.02, bz - 0.06), (0.05, 0.09, 0.07), "red")
        for x in (1.0, 3.4, 5.6):
            bx, by, bz = boom(side * x)
            air.tube((bx, by, bz), (bx, by, wing_point(side * x, 0.93, -0.03)[2]), 0.03, "alu")
    air.tube(boom(-0.7), boom(0.7), 0.06, "alu")

    # Empenagem horizontal (dobradiça em y=4.80).
    def stab_ring(x, fixed, us):
        f = abs(x) / 2.3
        le, c = 4.15 + 0.15 * f, 1.10 - 0.25 * f
        hinge = (4.80 - le) / c
        a, b = (0.0, hinge) if fixed else (hinge, 1.0)
        s_list = [a + (b - a) * u for u in us]
        upper = [(s, naca_half(s, 0.09)) for s in s_list]
        lower = [(s, -naca_half(s, 0.09)) for s in reversed(s_list) if naca_half(s, 0.09) >= 1e-4]
        return [(x, le + s * c, 0.66 + z * c) for s, z in upper + lower]
    air.loft([stab_ring(x, True, [0, 0.1, 0.35, 0.7, 1.0]) for x in (-2.3, 0, 2.3)], "cream", start="cream", end="cream")
    part = Part()
    part.loft([stab_ring(x, False, [0, 0.5, 1.0]) for x in (-2.3, 0, 2.3)], "cream", start="cream", end="cream")
    objects.append(part.to_object("elevator", material, (0, 4.80, 0.66)))

    # Deriva alta e quadrada (dobradiça em y=4.85).
    HINGE, BASE, TOP = 4.85, 0.66, 2.55
    def fin_ring(z, fixed, us):
        f = (z - BASE) / (TOP - BASE)
        le, te = 3.80 + 0.55 * f, 5.25 - 0.05 * f
        c = te - le
        hinge = (HINGE - le) / c
        a, b = (0.0, hinge) if fixed else (hinge, 1.0)
        s_list = [a + (b - a) * u for u in us]
        upper = [(s, naca_half(s, 0.10)) for s in s_list]
        lower = [(s, -naca_half(s, 0.10)) for s in reversed(s_list) if naca_half(s, 0.10) >= 1e-4]
        return [(xr * c, le + s * c, z) for s, xr in upper + lower]
    air.loft([fin_ring(z, True, [0, 0.1, 0.35, 0.7, 1.0]) for z in (BASE, TOP)], "cream", start="cream", end="cream")
    part = Part()
    part.loft([fin_ring(z, False, [0, 0.5, 1.0]) for z in (BASE, TOP)], "cream", start="cream", end="cream")
    objects.append(part.to_object("rudder", material, (0, HINGE, BASE)))

    # Trem robusto sob a asa e bequilha.
    for side in (-1, 1):
        air.tube((side * 0.70, -0.85, -0.45), (side * 1.55, -1.00, -1.40), 0.12, "dark", height=0.07)
        air.wheel((side * 1.70, -1.00, -1.45), 0.38, 0.22, "tire")
        air.box((side * 1.83, -1.00, -1.45), (0.04, 0.18, 0.18), "alu")
    air.tube((0, 4.55, 0.48), (0, 4.85, -0.22), 0.06, "dark")
    air.wheel((0, 4.88, -0.27), 0.14, 0.08, "tire", sides=6)

    objects.append(air.to_object("airframe", material))

    # Hélice bipá de pontas vermelhas; origem no cubo.
    hub_y, hub_z = -3.70, 0.24
    prop = Part()
    prop.loft([
        [(0.20 * math.cos(a), -3.56, hub_z + 0.20 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
        [(0.12 * math.cos(a), -3.80, hub_z + 0.12 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
        [(0, -3.92, hub_z)],
    ], ["alu", "alu"])
    for flip in (1, -1):
        def section(r, width, pitch):
            c, s = math.cos(pitch), math.sin(pitch)
            return [(flip * (dx * c - dy * s), hub_y - 0.02 + dx * s + dy * c, hub_z + flip * r)
                    for dx, dy in ((-width / 2, -0.026), (width / 2, -0.026), (width / 2, 0.026), (-width / 2, 0.026))]
        prop.loft([section(0.12, 0.17, math.radians(35)), section(1.15, 0.15, math.radians(18)),
                   section(1.40, 0.12, math.radians(14))], ["black", "red"], start="black", end="red")
    objects.append(prop.to_object("propeller", material, (0, hub_y, hub_z)))
    return objects


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[0] if argv else os.path.join(ag.ROOT, "apps", "spike", "public", "models", "aircraft-tuiuiu.glb")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = ag.palette_material()
    objects = build(material)
    root = bpy.data.objects.new("aircraft-tuiuiu", None)
    bpy.context.collection.objects.link(root)
    for obj in objects:
        obj.parent = root
    triangles = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objects)
    print(f"[aircraft-tuiuiu] {len(objects)} meshes, {triangles} triangles")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_yup=True, export_apply=True,
                              export_animations=False, export_image_format="AUTO", export_extras=False)
    print(f"[aircraft-tuiuiu] wrote {out} ({os.path.getsize(out)} bytes)")


if __name__ == "__main__":
    main()
