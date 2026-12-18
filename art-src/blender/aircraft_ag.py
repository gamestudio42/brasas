"""Avião agrícola monomotor de asa baixa (desenho original do BRasas, apelido "Seriema").

Rodar dentro do Blender, sem interface:

    blender -b --factory-startup -P art-src/blender/aircraft_ag.py -- <saida.glb> [pasta-previa]

Tudo é feito por código: lofts de seções de poucos lados, faces chapadas (sem
suavização) e uma única textura de paleta 4x4 com filtro "nearest". Cada face
aponta para o centro de uma célula da paleta, então trocar a pintura é trocar
o PNG, sem mexer na geometria, e o avião inteiro é um só material.

Desde 18/12: motor radial na carenagem redonda, nariz 1,1 m mais curto (a
carenagem encosta no para-brisa, como na arte) e cauda 0,75 m mais longa, asa mais larga, de ponta reta
(a envergadura é a mesma).

Convenção (no GLB, depois da conversão Y-up do exportador):
  +Z é o nariz, +Y é para cima, +X é a asa ESQUERDA do piloto; metro como unidade.
  Envergadura 12,5 m.
  A origem fica perto do centro de gravidade (25% da corda na raiz da asa).

Nós exportados (o resto é um só mesh, "airframe"):
  propeller        gira em torno do seu Z local (eixo do motor)
  aileron-left/-right, elevator, rudder
                   a origem de cada um está na linha da dobradiça
"""
from __future__ import annotations

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PALETTE_PNG = os.path.join(ROOT, "art-src", "textures", "aircraft-palette.png")

# Paleta curta, 4x4. Índice = posição na grade (linha de baixo do Blender é 0).
# Areia, verde-oliva e laranja: as cores da arte (docs/arte/referencia/aviao/seriema-4-fases.png).
# No jogo o shader de game/aircraft-wear.ts pinta o esquema por cima (faixa, cauda listrada).
PALETTE = {
    "cream": (0.902, 0.812, 0.604),
    "yellow": (0.878, 0.541, 0.118),
    "green": (0.373, 0.420, 0.208),
    "dark": (0.169, 0.188, 0.200),
    "tire": (0.090, 0.098, 0.106),
    "glass": (0.498, 0.663, 0.749),
    "alu": (0.663, 0.682, 0.690),
    "red": (0.722, 0.251, 0.180),
}
NAMES = list(PALETTE)


def uv_of(color: str) -> tuple[float, float]:
    index = NAMES.index(color)
    return ((index % 4) + 0.5) / 4, ((index // 4) + 0.5) / 4


# ---------------------------------------------------------------- construção


class Part:
    """Um bmesh com faces chapadas e UV apontando para a paleta."""

    def __init__(self) -> None:
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")

    def verts(self, points) -> list:
        return [self.bm.verts.new(Vector(p)) for p in points]

    def face(self, verts, color: str) -> None:
        if len(verts) < 3:
            return
        face = self.bm.faces.new(verts)
        face.smooth = False
        uv = uv_of(color)
        for loop in face.loops:
            loop[self.uv].uv = uv

    def loft(self, rings, colors, start: str | None = None, end: str | None = None) -> None:
        """Liga anéis de mesma contagem (ou um ponto só, para pontas de cone)."""
        made = [self.verts(ring) for ring in rings]
        for i in range(len(made) - 1):
            a, b = made[i], made[i + 1]
            color = colors[i] if isinstance(colors, (list, tuple)) else colors
            if len(b) == 1:
                for j in range(len(a)):
                    self.face([a[j], a[(j + 1) % len(a)], b[0]], color)
            elif len(a) == 1:
                for j in range(len(b)):
                    self.face([a[0], b[(j + 1) % len(b)], b[j]], color)
            else:
                n = len(a)
                for j in range(n):
                    self.face([a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]], color)
        if start and len(made[0]) > 2:
            self.face(list(reversed(made[0])), start)
        if end and len(made[-1]) > 2:
            self.face(made[-1], end)

    def box(self, center, size, color: str, matrix: Matrix | None = None) -> None:
        cx, cy, cz = center
        hx, hy, hz = (s / 2 for s in size)
        m = matrix or Matrix.Identity(3)
        def at(x, y, z):
            return Vector((cx, cy, cz)) + m @ Vector((x, y, z))
        back = [at(-hx, -hy, -hz), at(hx, -hy, -hz), at(hx, -hy, hz), at(-hx, -hy, hz)]
        front = [at(-hx, hy, -hz), at(hx, hy, -hz), at(hx, hy, hz), at(-hx, hy, hz)]
        self.loft([back, front], color, start=color, end=color)

    def tube(self, p0, p1, width: float, color: str, height: float | None = None) -> None:
        """Barra de seção quadrada entre dois pontos."""
        p0, p1 = Vector(p0), Vector(p1)
        axis = (p1 - p0).normalized()
        hint = Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))
        side = axis.cross(hint).normalized()
        up = side.cross(axis).normalized()
        hw, hh = width / 2, (height or width) / 2
        def ring(p):
            return [p + side * sx * hw + up * sy * hh for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.loft([ring(p0), ring(p1)], color, start=color, end=color)

    def wheel(self, center, radius: float, width: float, color: str, sides: int = 8) -> None:
        cx, cy, cz = center
        def ring(x):
            return [
                (x, cy + radius * math.cos(2 * math.pi * k / sides + math.pi / sides),
                 cz + radius * math.sin(2 * math.pi * k / sides + math.pi / sides))
                for k in range(sides)
            ]
        self.loft([ring(cx - width / 2), ring(cx + width / 2)], color, start=color, end=color)

    def to_object(self, name: str, material, pivot=(0, 0, 0)) -> bpy.types.Object:
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        bmesh.ops.translate(self.bm, verts=self.bm.verts, vec=-Vector(pivot))
        mesh = bpy.data.meshes.new(name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        obj.location = pivot
        bpy.context.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------- perfis


def naca_half(s: float, t: float) -> float:
    s = min(max(s, 0.0), 1.0)
    return 5 * t * (0.2969 * math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4)


def profile(s_list, t: float, camber: float):
    """Laço (s, z/corda) de um perfil: extradorso para trás, intradorso de volta."""
    upper, lower = [], []
    for s in s_list:
        mid = camber * 4 * s * (1 - s)
        half = naca_half(s, t)
        upper.append((s, mid + half))
        lower.append((s, mid - half))
    loop = list(upper)
    for s, z in reversed(lower):
        if naca_half(s, t) < 1e-4:
            continue  # bordo de ataque ou de fuga em ponta: um ponto só
        loop.append((s, z))
    return loop


def fuselage_ring(y, w, h, zc, chamfer=0.32):
    hw, hh = w / 2, h / 2
    c = chamfer * min(hw, hh)
    top, bot = zc + hh, zc - hh
    return [
        (-hw + c, y, top), (hw - c, y, top), (hw, y, top - c), (hw, y, bot + c),
        (hw - c, y, bot), (-hw + c, y, bot), (-hw, y, bot + c), (-hw, y, top - c),
    ]


# ---------------------------------------------------------------- avião

DIHEDRAL = math.tan(math.radians(7))
HALF_SPAN = 6.25
WING_Z = -0.30


def wing_le(x):
    return -0.70 + 0.12 * abs(x) / HALF_SPAN


def wing_chord(x):
    return 2.06 - 0.22 * abs(x) / HALF_SPAN


def wing_point(x, s, zrel):
    c = wing_chord(x)
    return (x, wing_le(x) + s * c, WING_Z + DIHEDRAL * abs(x) + zrel * c)


def wing_ring(x, s_list):
    return [wing_point(x, s, z) for s, z in profile(s_list, 0.13, 0.02)]


AILERON_HINGE = 0.75


def build(material) -> list[bpy.types.Object]:
    objects = []
    air = Part()

    # Carenagem redonda do motor radial (12 lados): lábio na frente, encosta
    # quase no para-brisa. Fuselagem creme atrás dela.
    COWL_Z = 0.20
    def round_ring(y, r, sides=12, zc=COWL_Z):
        return [(r * math.cos(2 * math.pi * k / sides), y, zc + r * math.sin(2 * math.pi * k / sides))
                for k in range(sides)]
    air.loft(
        [round_ring(-1.79, 0.50), round_ring(-1.87, 0.58), round_ring(-1.77, 0.66),
         round_ring(-1.22, 0.68)],
        ["green", "cream", "cream"],
        start="tire",
        end="cream",
    )
    # O motor: sete cilindros em estrela na frente do bloco, com o cárter no meio.
    air.loft([round_ring(-1.73, 0.16, 8), round_ring(-1.83, 0.12, 8)], "alu", end="alu")
    for k in range(7):
        a = math.pi / 2 + 2 * math.pi * k / 7
        d = Vector((math.cos(a), 0, math.sin(a)))
        base = Vector((0, -1.77, COWL_Z)) + d * 0.12
        tip = Vector((0, -1.77, COWL_Z)) + d * 0.44
        air.tube(base, tip, 0.13, "alu", height=0.10)

    stations = [
        (-1.25, 1.04, 1.16, 0.25),
        (-0.55, 1.10, 1.40, 0.33),
        (0.00, 1.04, 1.40, 0.33),
        (1.15, 0.95, 1.30, 0.35),
        (2.55, 0.70, 0.95, 0.42),
        (4.05, 0.40, 0.62, 0.52),
        (4.80, 0.18, 0.42, 0.60),
    ]
    rings = [fuselage_ring(*st) for st in stations]
    air.loft(rings, "cream", start="cream", end="cream")

    # Cabine: para-brisa, janelas e o dorso que desce até a cauda.
    def canopy(y, bw, tw, zb, zt):
        return [(-bw / 2, y, zb), (-tw / 2, y, zt), (tw / 2, y, zt), (bw / 2, y, zb)]
    air.loft(
        [
            canopy(-0.05, 1.00, 0.50, 0.98, 1.04),
            canopy(0.55, 1.00, 0.72, 0.98, 1.60),
            canopy(1.30, 0.98, 0.72, 0.98, 1.62),
            canopy(1.60, 0.90, 0.50, 0.98, 1.45),
            canopy(3.85, 0.40, 0.16, 0.72, 0.84),
        ],
        ["glass", "glass", "glass", "cream"],
        start="glass",
        end="cream",
    )

    # Tampa do hopper, escapamentos, corta-fio na frente do para-brisa.
    air.box((0, -0.62, 1.00), (0.62, 0.50, 0.10), "cream")
    for side in (-1, 1):
        air.tube((side * 0.50, -1.15, -0.14), (side * 0.56, -0.90, -0.22), 0.11, "tire")
    air.tube((0, -0.12, 1.00), (0, 0.05, 1.78), 0.035, "dark", height=0.12)
    # Cabo defletor: do corta-fio ao topo da deriva.
    air.tube((0, 0.05, 1.78), (0, 4.61, 2.02), 0.025, "dark")

    # Asa: miolo inteiro de -3.1 a 3.1 (com o diedro quebrando no meio),
    # pontas com o aileron recortado.
    s_full = [0.0, 0.04, 0.15, 0.35, 0.60, AILERON_HINGE, 1.0]
    s_out = [0.0, 0.04, 0.15, 0.35, 0.60, AILERON_HINGE]
    air.loft([wing_ring(x, s_full) for x in (-3.1, 0.0, 3.1)], "cream", start="cream", end="cream")
    for side in (-1, 1):
        air.loft([wing_ring(x, s_out) for x in (side * 3.1, side * HALF_SPAN)], "cream", start="cream", end="green")

    # Ailerons, cada um com origem na dobradiça, perto da raiz.
    s_ail = [AILERON_HINGE, 0.88, 1.0]
    # +X é a esquerda do piloto (nariz em +Z no GLB).
    for side, name in ((-1, "aileron-right"), (1, "aileron-left")):
        part = Part()
        xs = (side * 3.15, side * (HALF_SPAN - 0.05))
        part.loft([wing_ring(x, s_ail) for x in xs], "cream", start="cream", end="cream")
        pivot = wing_point(xs[0], AILERON_HINGE, 0.0)
        objects.append(part.to_object(name, material, pivot))

    # Empenagem horizontal: estabilizador fixo e profundor com dobradiça em y=4.60.
    def stab_point(x, s, zrel):
        f = abs(x) / 1.9
        le, c = 4.00 + 0.15 * f, 0.95 - 0.30 * f
        return (x, le + s * c, 0.55 + zrel * c)
    def stab_hinge(x):
        f = abs(x) / 1.9
        return (4.60 - (4.00 + 0.15 * f)) / (0.95 - 0.30 * f)
    def stab_ring(x, lo, hi, us):
        s_list = [lo(x) + (hi(x) - lo(x)) * u for u in us]
        upper = [(s, naca_half(s, 0.09)) for s in s_list]
        lower = [(s, -naca_half(s, 0.09)) for s in reversed(s_list) if naca_half(s, 0.09) >= 1e-4]
        return [stab_point(x, s, z) for s, z in upper + lower]
    zero = lambda x: 0.0
    one = lambda x: 1.0
    air.loft([stab_ring(x, zero, stab_hinge, [0.0, 0.1, 0.35, 0.7, 1.0]) for x in (-1.9, 0.0, 1.9)],
             "cream", start="cream", end="cream")
    part = Part()
    part.loft([stab_ring(x, stab_hinge, one, [0.0, 0.5, 1.0]) for x in (-1.9, 0.0, 1.9)],
              "cream", start="cream", end="cream")
    objects.append(part.to_object("elevator", material, (0, 4.60, 0.55)))

    # Deriva e leme (dobradiça em y=4.67), com o topo redondo como na arte:
    # no último meio metro os bordos de ataque e de fuga curvam até a dobradiça.
    FIN_HINGE, FIN_BASE, FIN_TOP = 4.67, 0.55, 2.05
    def fin_edges(z):
        f = (z - FIN_BASE) / (FIN_TOP - FIN_BASE)
        le, te = 3.75 + 0.62 * f, 3.75 + 0.62 * f + 1.20 - 0.60 * f
        u = max(0.0, (z - 1.45) / (FIN_TOP - 1.45))
        k = max(0.14, math.sqrt(max(0.0, 1 - u * u)))
        return FIN_HINGE - (FIN_HINGE - le) * k, FIN_HINGE + (te - FIN_HINGE) * k
    def fin_point(z, s, xrel):
        le, te = fin_edges(z)
        c = te - le
        return (xrel * c, le + s * c, z)
    def fin_hinge(z):
        le, te = fin_edges(z)
        return (FIN_HINGE - le) / (te - le)
    def fin_ring(z, lo, hi, us):
        s_list = [lo(z) + (hi(z) - lo(z)) * u for u in us]
        upper = [(s, naca_half(s, 0.10)) for s in s_list]
        lower = [(s, -naca_half(s, 0.10)) for s in reversed(s_list) if naca_half(s, 0.10) >= 1e-4]
        return [fin_point(z, s, xr) for s, xr in upper + lower]
    fin_z = (0.55, 1.45, 1.70, 1.88, 2.00, 2.05)
    air.loft([fin_ring(z, zero, fin_hinge, [0.0, 0.1, 0.35, 0.7, 1.0]) for z in fin_z],
             "cream", start="cream", end="green")
    part = Part()
    part.loft([fin_ring(z, fin_hinge, one, [0.0, 0.5, 1.0]) for z in fin_z],
              "green", start="green", end="green")
    objects.append(part.to_object("rudder", material, (0, 4.67, 0.55)))

    # Trem convencional: pernas de mola, rodas e bequilha.
    for side in (-1, 1):
        air.tube((side * 0.35, -0.70, -0.28), (side * 1.20, -0.85, -1.12), 0.09, "dark", height=0.05)
        air.wheel((side * 1.32, -0.85, -1.15), 0.32, 0.18, "tire")
        air.box((side * 1.43, -0.85, -1.15), (0.04, 0.16, 0.16), "alu")
    air.tube((0, 4.45, 0.42), (0, 4.75, -0.26), 0.05, "dark")
    air.wheel((0, 4.77, -0.31), 0.12, 0.07, "tire", sides=6)

    # Sistema de pulverização: bomba de cata-vento sob a barriga, cano até a
    # barra, barra sob o bordo de fuga seguindo o diedro, bicos a cada 48 cm.
    air.box((0, -1.05, -0.55), (0.14, 0.30, 0.14), "alu")
    air.box((0, -1.22, -0.55), (0.05, 0.03, 0.62), "alu")
    air.tube((0, -0.90, -0.55), (0, 0.98, -0.50), 0.06, "alu")

    def boom_point(x):
        f = abs(x) / HALF_SPAN
        return (x, 0.98 - 0.105 * f, -0.50 + DIHEDRAL * abs(x))
    for side in (-1, 1):
        air.tube(boom_point(0.0), boom_point(side * 5.35), 0.055, "alu")
        for k in range(1, 12):
            x = side * 0.48 * k
            bx, by, bz = boom_point(x)
            air.box((bx, by + 0.03, bz - 0.06), (0.05, 0.10, 0.07), "dark")
        for x in (1.7, 3.4, 4.9):
            bx, by, bz = boom_point(side * x)
            top = wing_point(side * x, 0.85, -0.02)[2]
            air.tube((bx, by, bz), (bx, by, top), 0.03, "dark")

    objects.append(air.to_object("airframe", material))

    # Hélice bipá com spinner; origem no cubo.
    hub = (0, -1.97, 0.18)
    prop = Part()
    prop.loft(
        [
            [(0.20 * math.cos(a), -1.89, 0.18 + 0.20 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
            [(0.13 * math.cos(a), -2.11, 0.18 + 0.13 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]],
            [(0, -2.22, 0.18)],
        ],
        ["cream", "cream"],
    )
    for flip in (1, -1):
        def section(r, width, pitch):
            c, s = math.cos(pitch), math.sin(pitch)
            pts = []
            for dx, dy in ((-width / 2, -0.025), (width / 2, -0.025), (width / 2, 0.025), (-width / 2, 0.025)):
                pts.append((flip * (dx * c - dy * s), -1.99 + dx * s + dy * c, 0.18 + flip * r))
            return pts
        prop.loft(
            [section(0.10, 0.15, math.radians(35)), section(0.95, 0.13, math.radians(18)),
             section(1.15, 0.10, math.radians(14))],
            ["dark", "yellow"],
            start="dark",
            end="yellow",
        )
    objects.append(prop.to_object("propeller", material, hub))
    return objects


# ---------------------------------------------------------------- material


def palette_material():
    image = bpy.data.images.new("aircraft-palette", 4, 4, alpha=False)
    pixels = []
    for index in range(16):
        r, g, b = PALETTE[NAMES[index]] if index < len(NAMES) else PALETTE["cream"]
        pixels += [r, g, b, 1.0]
    image.pixels = pixels
    os.makedirs(os.path.dirname(PALETTE_PNG), exist_ok=True)
    image.filepath_raw = PALETTE_PNG
    image.file_format = "PNG"
    image.save()
    image.pack()

    material = bpy.data.materials.new("aircraft-ag")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in shader.inputs:
        shader.inputs["Specular IOR Level"].default_value = 0.0
    sampler = nodes.new("ShaderNodeTexImage")
    sampler.image = image
    sampler.interpolation = "Closest"
    material.node_tree.links.new(sampler.outputs["Color"], shader.inputs["Base Color"])
    return material


# ---------------------------------------------------------------- prévia


def preview(folder: str) -> None:
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.display.shading.show_object_outline = True
    scene.display.shading.object_outline_color = (0.05, 0.05, 0.06)
    scene.display.shading.show_cavity = False
    scene.render.film_transparent = False
    scene.world = bpy.data.worlds.new("w") if scene.world is None else scene.world
    scene.render.resolution_x, scene.render.resolution_y = 320, 200
    scene.render.resolution_percentage = 100
    scene.render.filter_size = 0.0

    camera_data = bpy.data.cameras.new("cam")
    camera = bpy.data.objects.new("cam", camera_data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    views = {
        "three-quarter": ((-9.0, -9.5, 4.5), False, 0),
        "side": ((-14.0, 0.4, 0.4), True, 9.0),
        "top": ((0.0, 0.4, 16.0), True, 13.0),
        "front": ((0.0, -16.0, 0.4), True, 13.0),
    }
    for name, (position, ortho, scale) in views.items():
        camera.location = position
        target = Vector((0, 0.4, 0.2))
        direction = target - Vector(position)
        camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        camera_data.type = "ORTHO" if ortho else "PERSP"
        if ortho:
            camera_data.ortho_scale = scale
        else:
            camera_data.lens = 40
        scene.render.filepath = os.path.join(folder, f"aircraft-ag-{name}.png")
        bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- main


def main() -> None:
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out = argv[0] if argv else os.path.join(ROOT, "apps", "spike", "public", "models", "aircraft-ag.glb")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material = palette_material()
    objects = build(material)

    root = bpy.data.objects.new("aircraft-ag", None)
    bpy.context.collection.objects.link(root)
    for obj in objects:
        obj.parent = root

    triangles = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objects)
    print(f"[aircraft-ag] {len(objects)} meshes, {triangles} triangles")

    bpy.ops.export_scene.gltf(
        filepath=out,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_image_format="AUTO",
        export_extras=False,
    )
    print(f"[aircraft-ag] wrote {out} ({os.path.getsize(out)} bytes)")
    if len(argv) > 1:
        preview(argv[1])


if __name__ == "__main__":
    main()
