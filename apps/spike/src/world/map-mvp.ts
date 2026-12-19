/**
 * The MVP region: Santa Brasa do Chapadão and the farms around it, as data.
 *
 * The map is written the way it was designed: in kilometres, as (east, north).
 * The world's axes are fixed once here and everything converts through `km`:
 *
 *   north is +Z, east is −X  (x = −east·1000, z = north·1000)
 *
 * so a pilot facing north has the east on the right, as the instructor's
 * frame has +X on the left. The flown area is the square ±2 km; the generated
 * world is 8 km and past the square the land is relief and the serra.
 *
 * Pure: no Three, no DOM. The bake workers and the tests read it.
 */
import { L } from '../game/lang.ts';

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** (east, north) in km to world metres. */
export function km(east: number, north: number): Point {
  return { x: 0 - east * 1000, z: north * 1000 };
}

const path = (points: readonly [number, number][]): Point[] => points.map(([east, north]) => km(east, north));

/**
 * A road's line through its points as a Catmull-Rom spline, a point every ~`step` m:
 * curves instead of corners, the ends kept.
 */
const smooth = (points: readonly Point[], step = 20): Point[] => {
  if (points.length < 3) return [...points];
  const out: Point[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)]!;
    const p1 = points[index]!;
    const p2 = points[index + 1]!;
    const p3 = points[Math.min(points.length - 1, index + 2)]!;
    const count = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.z - p1.z) / step));
    for (let part = 0; part < count; part += 1) {
      const t = part / count;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (a: number, b: number, c: number, d: number): number =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: at(p0.x, p1.x, p2.x, p3.x), z: at(p0.z, p1.z, p2.z, p3.z) });
    }
  }
  out.push(points[points.length - 1]!);
  return out;
};

/** The square the aircraft works in, metres from the centre. */
export const FLOWN_HALF = 2000;

// ---------------------------------------------------------------------------
// Relief

/** The chapada's rim, west to east, as (east, north) km: the top of the escarpment. */
export const CHAPADA_RIM: readonly [number, number][] = [
  [-4.2, 1.2],
  [-2, 1.18],
  [-1.5, 1.12],
  [-1.05, 1.22],
  [-0.9, 1.15],
  [-0.7, 1.08],
  [-0.2, 1.2],
  [0.3, 1.1],
  [0.8, 1.22],
  [1.3, 1.15],
  [2, 1.25],
  [4.2, 1.3],
];
/** The chapada stands this high over the valley, metres. */
export const CHAPADA_HEIGHT = 105;
/** The escarpment's face, across, metres. */
export const ESCARPMENT_WIDTH = 150;

/** The rim's north (metres, world z) at a world x. */
export function rimAt(x: number): number {
  const east = -x / 1000;
  const rim = CHAPADA_RIM;
  if (east <= rim[0]![0]) return rim[0]![1] * 1000;
  for (let index = 0; index < rim.length - 1; index += 1) {
    const [e0, n0] = rim[index]!;
    const [e1, n1] = rim[index + 1]!;
    if (east <= e1) return (n0 + ((east - e0) / (e1 - e0)) * (n1 - n0)) * 1000;
  }
  return rim[rim.length - 1]![1] * 1000;
}

/** The road's ramp up the escarpment: it climbs from the valley floor to the top along this line. */
export const RAMP: readonly [Point, Point] = [km(0.24, 0.93), km(0.47, 1.3)];
/** The ramp's corridor, half its width, metres. */
export const RAMP_HALF = 30;

/** The morros: round hills, centre in km, radius in km, height in metres. */
export const MORROS: readonly { at: Point; radius: number; height: number }[] = [
  { at: km(1.45, -1.55), radius: 380, height: 88 },
  { at: km(1.0, -1.8), radius: 250, height: 60 },
  { at: km(1.8, -1.0), radius: 220, height: 52 },
  { at: km(-1.75, -1.65), radius: 300, height: 70 },
  { at: km(-1.8, 0.6), radius: 220, height: 44 },
];

// ---------------------------------------------------------------------------
// The river

/** North to south, km; it comes in past the world's edge and leaves past it. */
export const RIVER_POINTS: readonly Point[] = path([
  [-0.85, 4.6],
  [-0.92, 3.1],
  [-0.9, 2.0],
  [-0.95, 1.6],
  [-0.88, 1.18],
  [-1.0, 0.85],
  [-1.18, 0.5],
  [-1.1, 0.1],
  [-1.28, -0.35],
  [-1.22, -0.8],
  [-1.32, -1.05],
  [-1.48, -1.45],
  [-1.5, -2.0],
  [-1.62, -3.1],
  [-1.55, -4.6],
]);
/** The waterfall, where the river drops off the chapada. */
export const WATERFALL = km(-0.89, 1.16);
/** How deep the river cuts its canyon into the chapada, metres. */
export const CANYON_DEPTH = 16;
/** The mata ciliar: this far from the centreline, metres (about 120 m across, the water included). */
export const MATA_CILIAR = 62;
/** The protected strip along the river: product there is a fault. */
export const SENSITIVE_REACH = 80;

// ---------------------------------------------------------------------------
// Fields

export const FIELD_NONE = 0;
export const FIELD_CORN = 1;
export const FIELD_CANE = 2;
export const FIELD_PASTURE = 3;
export const FIELD_MATA = 4;
export const FIELD_SCRUB = 5;
export const FIELD_SOIL = 6;
export const FIELD_STRIP = 7;
export const FIELD_SOY = 8;
export const FIELD_RICE = 9;
export const FIELD_ROAD = 10;
export const FIELD_TOWN = 11;
/** Soy planted along the contour lines: its rows bend with the ground. */
export const FIELD_SOY_CONTOUR = 12;
export const FIELD_TAIPA = 13;
export const FIELD_PRACA = 14;
/** The carreadores: the 7 m earth tracks round and between the talhões. */
export const FIELD_CARREADOR = 15;
/** The vereda: wet grass by the water, where the buritis stand. */
export const FIELD_VEREDA = 16;
/** Seu Takeda's horta: beds of greens on dark earth, a protected cell (SENSITIVE_PATCHES). */
export const FIELD_HORTA = 17;

export interface FieldPolygon {
  readonly kind: number;
  readonly points: readonly Point[];
  /** The farm and the talhão, for a contract: `kaminski/T1`. Absent: not a contract field. */
  readonly farm?: string;
  readonly id?: string;
}

const field = (kind: number, points: readonly [number, number][], farm?: string, id?: string): FieldPolygon => ({
  kind,
  points: path(points),
  ...(farm ? { farm } : {}),
  ...(id ? { id } : {}),
});
const rect = (kind: number, e0: number, e1: number, n0: number, n1: number, farm?: string, id?: string): FieldPolygon =>
  field(kind, [[e0, n0], [e1, n0], [e1, n1], [e0, n1]], farm, id);

/** The rice is cut into quadras north to south, a taipa every this many metres of north. */
export const TAIPA_EVERY = 180;
/** The rice's quadras: this many strips side by side, running north to south. */
export const RICE_QUADRAS = 4;

/**
 * The strip between the rice and the river: by law a protected margin. Product
 * landing here (or on the river and its mata) is a fault in the score.
 */
export const SENSITIVE_STRIP: readonly Point[] = path([
  [-0.95, 0.02],
  [-1.14, 0.02],
  [-1.22, 0.5],
  [-1.05, 0.84],
  [-0.85, 0.82],
  [-0.95, 0.5],
]);

/**
 * Seu Takeda's colônia (0.5): the horta between his tomato plots and the yard
 * round his house. Product landing there is a fault, like the river's margin.
 */
export const SENSITIVE_PATCHES: readonly (readonly Point[])[] = [
  // Between T1 and T2, 40 m of horta the length of the plots; and the house's row, between T2 and T3.
  path([[-0.28, -0.78], [-0.03, -0.78], [-0.03, -0.74], [-0.28, -0.74]]),
  path([[-0.24, -0.66], [-0.07, -0.66], [-0.07, -0.58], [-0.24, -0.58]]),
];

/**
 * Every painted patch. The strips, the town and the yards come first, so
 * nothing grows on them; then the talhões; then the woods.
 */
export const FIELDS: readonly FieldPolygon[] = [
  // Aero Brasa, 600 × 30 m of red earth, and the strip on the Chapadão.
  rect(FIELD_STRIP, -0.45, 0.2, -1.415, -1.385),
  // (it starts 85 m from the river: the canyon takes the first stretch of the brief's −0.95)
  rect(FIELD_STRIP, -0.86, -0.58, 1.63, 1.66),
  // The hangar's apron, up to the strip's edge.
  rect(FIELD_SOIL, -0.54, -0.44, -1.46, -1.385),
  // The taxiway: red earth along the strip's south edge, from 300 m in to the apron.
  rect(FIELD_SOIL, -0.44, -0.3, -1.428, -1.415),
  // Santa Brasa do Chapadão and its square.
  rect(FIELD_PRACA, -0.56, -0.46, -0.93, -0.82),
  field(FIELD_TOWN, [
    [-1.2, -1.25],
    [-0.45, -1.25],
    [-0.45, -0.75],
    [-1.15, -0.72],
  ]),
  // The yards of the sedes.
  rect(FIELD_SOIL, 0.94, 1.08, -1.13, -1.02),
  rect(FIELD_SOIL, -0.8, -0.7, 0.5, 0.6),
  rect(FIELD_SOIL, 1.15, 1.26, -1.36, -1.25),
  rect(FIELD_SOIL, 1.8, 1.92, 1.4, 1.5),
  // Boa Esperança, Seu Arlindo's (act 2): the yard east of its corn.
  rect(FIELD_SOIL, 1.8, 1.92, -0.7, -0.58),
  rect(FIELD_SOIL, 0.92, 1.02, 0.24, 0.32),
  rect(FIELD_SOIL, -1.8, -1.7, -1.08, -0.98),
  // Seu Takeda's horta, between his plots and round his house (SENSITIVE_PATCHES), and the Mouras' yard.
  rect(FIELD_HORTA, -0.28, -0.03, -0.78, -0.74),
  rect(FIELD_HORTA, -0.24, -0.07, -0.66, -0.58),
  rect(FIELD_SOIL, -1.52, -1.38, 1.76, 1.85),
  // Santa Clara's own strip, 320 m of red earth between its two fields: a short landing, up on the chapada.
  rect(FIELD_STRIP, -2.05, -1.63, 1.788, 1.812),
  // Kaminski: three of soy, the third on the contour. T1, the first contract,
  // is 400 × 190 m: ten passes of the 19 m swath, about six minutes with the
  // turns (measured with __brasas.sprayRun). T2 and T3 are the second, larger.
  rect(FIELD_SOY, 0.1, 0.5, -0.82, -0.63, 'kaminski', 'T1'),
  rect(FIELD_SOY, 0.05, 0.55, -0.45, -0.2, 'kaminski', 'T2'),
  field(
    FIELD_SOY_CONTOUR,
    [
      [0.75, -0.79],
      [1.16, -0.79],
      [1.16, -0.26],
      [0.88, -0.26],
      [0.75, -0.4],
    ],
    'kaminski',
    'T3',
  ),
  // São Bento: pasture over the morros, a few head of cattle.
  field(
    FIELD_PASTURE,
    [
      [0.75, -1.2],
      [1.95, -1.15],
      [1.95, -1.95],
      [0.7, -1.95],
      [0.6, -1.5],
    ],
    'saobento',
    'pasto',
  ),
  // Beira-Rio: irrigated rice by the river. Its north end stays 500 m short of the slope up to
  // the Chapadão (north 1.0 to 1.1, 45 degrees) and south of the sede, so the turns there have room.
  field(
    FIELD_RICE,
    [
      [-0.95, -0.2],
      [-0.45, -0.2],
      [-0.45, 0.45],
      [-0.85, 0.48],
      [-0.95, 0.3],
    ],
    'beirario',
    'arroz',
  ),
  // The Chapadão: soy on the tableland.
  rect(FIELD_SOY, -0.55, 1.75, 1.38, 1.55, 'chapadao', 'F1'),
  rect(FIELD_SOY, -0.55, 1.75, 1.6, 1.77, 'chapadao', 'F2'),
  rect(FIELD_SOY, -0.55, 1.75, 1.82, 1.97, 'chapadao', 'F3'),
  // Aero Brasa's test plot, 100 m south of the strip: 200 × 60 m of soy, three or four
  // passes of the 19 m swath, for the hiring test's guided flight (game/tutorial.ts).
  rect(FIELD_SOY, -0.1, 0.1, -1.57, -1.51, 'aerobrasa', 'teste'),
  // Boa Esperança (act 2, docs/jogo/campanha-longa.md): Seu Arlindo's small corn, east of the Kaminskis'
  // contour, 400 × 280 m. After the test plot, so the older talhões keep their ids in the raster (and the saves).
  rect(FIELD_CORN, 1.35, 1.75, -0.8, -0.52, 'boaesperanca', 'milho'),
  // Act 2's next farms (0.5): Dona Ingrid's Agropecuária Schultz, soy between Kaminski's T3 and the
  // first capão, 400 × 250 m; and Capitão Vidal's own soy, west of the river, 350 × 300 m.
  rect(FIELD_SOY, 0.65, 1.05, -0.05, 0.2, 'schultz', 'soja'),
  rect(FIELD_SOY, -1.95, -1.6, -1.45, -1.15, 'vidal', 'soja'),
  // Act 3 (0.5): Seu Takeda's colônia, three small tomato plots by the town, close to the horta and the
  // house (SENSITIVE_PATCHES); and the Mouras' Santa Clara, two big fields on the chapada's far west,
  // 850 × 300 m and 850 × 250 m, the farthest from the hangar, with a strip of its own between them.
  // (QA 0.5, M3: long and narrow, 250 × 80 m, east to west, so a pass lines up; the horta between them.)
  rect(FIELD_SOY, -0.28, -0.03, -0.86, -0.78, 'takeda', 'T1'),
  rect(FIELD_SOY, -0.28, -0.03, -0.74, -0.66, 'takeda', 'T2'),
  rect(FIELD_SOY, -0.28, -0.03, -0.58, -0.5, 'takeda', 'T3'),
  rect(FIELD_SOY, -2.15, -1.3, 1.4, 1.7, 'santaclara', 'A'),
  rect(FIELD_SOY, -2.15, -1.3, 1.9, 2.15, 'santaclara', 'B'),
  // The capões.
  field(FIELD_MATA, [
    [0.15, 0.25],
    [0.55, 0.3],
    [0.6, 0.6],
    [0.25, 0.65],
    [0.1, 0.45],
  ]),
  field(FIELD_MATA, [
    [1.3, 0.3],
    [1.7, 0.4],
    [1.65, 0.75],
    [1.35, 0.7],
  ]),
  field(FIELD_MATA, [
    [-1.95, -0.6],
    [-1.6, -0.5],
    [-1.55, -0.1],
    [-1.95, 0.0],
  ]),
];

/** The fields a contract can name, in FIELDS order: index + 1 is the field's id in the raster. */
export const CONTRACT_FIELDS: readonly FieldPolygon[] = FIELDS.filter((item) => item.farm && item.id);
export const fieldKey = (item: FieldPolygon): string => `${item.farm}/${item.id}`;

/** The contracts, in the order of the phases: the keys 1 to 5 pick one. */
export const CONTRACTS: readonly { name: string; fields: readonly string[] }[] = [
  { name: 'Kaminski · T1', fields: ['kaminski/T1'] },
  { name: L('Kaminski · T2 e T3', 'Kaminski · T2 and T3'), fields: ['kaminski/T2', 'kaminski/T3'] },
  { name: L('São Bento · pasto', 'São Bento · pasture'), fields: ['saobento/pasto'] },
  { name: L('Beira-Rio · arroz', 'Beira-Rio · rice'), fields: ['beirario/arroz'] },
  { name: L('Chapadão · F1 a F3', 'Chapadão · F1 to F3'), fields: ['chapadao/F1', 'chapadao/F2', 'chapadao/F3'] },
  // Act 2's first new farm: on the board once Seu Arlindo has phoned (game/story.ts, screen 13).
  { name: L('Boa Esperança · milho', 'Boa Esperança · corn'), fields: ['boaesperanca/milho'] },
  // Dona Ingrid's, from screen 15; Capitão Vidal's, in his emergency (screen 19).
  { name: L('Schultz · soja', 'Schultz · soy'), fields: ['schultz/soja'] },
  { name: L('Vidal · soja', 'Vidal · soy'), fields: ['vidal/soja'] },
  // Act 3, by the name in town (game/reputation.ts): Seu Takeda at 3 stars, the Mouras at 4.
  { name: L('Takeda · tomate', 'Takeda · tomato'), fields: ['takeda/T1', 'takeda/T2', 'takeda/T3'] },
  { name: 'Santa Clara · soja', fields: ['santaclara/A', 'santaclara/B'] },
  // The hiring test's plot: last, off the board (BOARD_CONTRACTS), paying nothing.
  { name: L('Aero Brasa · teste', 'Aero Brasa · test'), fields: ['aerobrasa/teste'] },
];

/** The hiring test's order (game/tutorial.ts): the last of CONTRACTS. */
export const TEST_CONTRACT = CONTRACTS.length - 1;
/** The work orders on the hangar's board, and in the round of orders: all but the test. */
export const BOARD_CONTRACTS = TEST_CONTRACT;

// ---------------------------------------------------------------------------
// Roads, the power line, the town and the strips

/**
 * The roads, as polylines, and their half width in metres. Red earth, but for the
 * paved ones (`paved`): the highway across the map and the town's main street,
 * the street at x 700 that crosses it, as wide as the highway (owner, 12/12).
 */
export const ROADS: readonly { points: readonly Point[]; half: number; paved?: boolean }[] = [
  {
    half: 5,
    paved: true,
    points: smooth(path([
      [-2.4, -1.0],
      [-2, -1.0],
      [-1.32, -1.02],
      [-0.7, -1.0],
      [-0.1, -1.0],
      [0.6, -1.02],
      [1.3, -1.05],
      [2, -1.0],
      [2.4, -1.0],
    ])),
  },
  {
    half: 4,
    points: smooth(path([
      [-0.4, -1.0],
      [-0.3, -0.4],
      [-0.2, 0.1],
      [0.0, 0.7],
      [0.25, 1.0],
      [0.45, 1.15],
      [0.4, 1.3],
      [0.0, 1.32],
      [-0.6, 1.3],
    ])),
  },
  { half: 3.5, points: smooth(path([[-0.25, 0.0], [-0.45, 0.35]])) },
  // The town's own streets: a grid inside it.
  { half: 3.5, points: smooth(path([[-1.18, -1.1], [-0.45, -1.1]])) },
  // It ends at the church's square (town-layout.ts), in the town's north-east corner.
  { half: 3.5, points: smooth(path([[-1.16, -0.85], [-0.6, -0.85]])) },
  { half: 3.5, points: smooth(path([[-0.95, -1.25], [-0.93, -0.74]])) },
  // The main street: paved, as wide as the highway.
  { half: 5, paved: true, points: smooth(path([[-0.7, -1.25], [-0.7, -0.74]])) },
];

/** The power line: poles along it, three wires between. An obstacle. */
export const POWER_LINE: readonly Point[] = path([
  [-0.6, -0.95],
  [0.65, -0.97],
  [1.35, -1.0],
  [2, -0.95],
  [2.4, -0.95],
]);
export const POLE_SPACING = 70;
export const POLE_HEIGHT = 11;
/** How far a wire sags at mid-span, metres. */
export const WIRE_SAG = 1.6;

/**
 * The rural branches off the power line (B7, the obstacles of the job): they run
 * where a crop-duster turns, and their spans over the farmland carry orange
 * warning balls, as the real ones do. Each one starts at a transformer pole.
 * Obstacles, like the main line.
 */
export const POWER_BRANCHES: readonly (readonly Point[])[] = [
  // Kaminski: north from the highway's line, between T1 and T2 and the contour T3, to the pump by T2.
  path([
    [0.63, -0.97],
    [0.63, -0.42],
    [0.6, -0.14],
  ]),
  // The Chapadão: along the 50 m between F1 and F2, out to the farm's grain shed at the east.
  path([
    [-0.5, 1.575],
    [1.85, 1.575],
  ]),
];
/**
 * The high-voltage line (the owner, 19/12: "postes de alta tensão"): steel lattice
 * towers 34 m high every ~330 m, three conductors and a shield wire on top,
 * running north to south past the farms' east edge. Out of every field, but a
 * crop-duster turning wide over Boa Esperança or São Bento meets it. An obstacle.
 */
export const HIGH_LINE: readonly Point[] = path([
  [2.1, -2.6],
  [2.06, -0.2],
  [2.1, 1.2],
  [2.16, 2.6],
]);
export const HIGH_TOWER_SPACING = 330;
export const HIGH_TOWER_HEIGHT = 34;
/** A high-voltage span's sag at its middle, m. */
export const HIGH_SAG = 7;

/** Every line, the main one first: poles and wires the same. */
export const POWER_LINES: readonly (readonly Point[])[] = [POWER_LINE, ...POWER_BRANCHES];

/**
 * The windbreaks (B7): rows of tall eucalyptus at the edge of the crops, the trees
 * a pass has to climb over at its end. Height in metres; obstacles.
 */
export const WINDBREAKS: readonly { readonly points: readonly Point[]; readonly height: number }[] = [
  // Kaminski T2: along its north edge, 40 m out.
  { points: path([[0.0, -0.16], [0.55, -0.16]]), height: 22 },
  // Kaminski T1: past its west end, 60 m out, by the road.
  { points: path([[0.04, -0.85], [0.04, -0.6]]), height: 20 },
  // The Chapadão: past the fields' east end, 70 m out, the length of the three.
  { points: path([[1.82, 1.33], [1.82, 2.0]]), height: 26 },
];

export const TOWN_CENTRE = km(-0.85, -0.93);
/** The church, on the square in the town's north-east corner (as on the village map). */
export const CHURCH = km(-0.51, -0.87);
export const RADIO_MAST = km(-1.05, -0.78);
export const RADIO_MAST_HEIGHT = 62;
/** The co-op's silos; its office stands south of them, on the main road (town-layout.ts). */
export const COOPERATIVA = km(-0.99, -0.925);
export const SILO_HEIGHT = 30;
export const BRIDGE = km(-1.3, -1.03);

/** The strips: where the wheels may touch. */
export const STRIPS: readonly { from: Point; to: Point; half: number; name: string }[] = [
  { name: 'Aero Brasa', from: km(-0.45, -1.4), to: km(0.2, -1.4), half: 15 },
  { name: 'Chapadão', from: km(-0.86, 1.645), to: km(-0.58, 1.645), half: 15 },
  // 420 m (QA 0.5, M4: 320 m was shorter than the Seriema's roll): still the shortest, up on the chapada.
  { name: 'Santa Clara', from: km(-2.05, 1.8), to: km(-1.63, 1.8), half: 12 },
];
export const HANGAR = km(-0.5, -1.42);
/** The apron before the hangar: the wheels roll there as on the strip. */
export const APRON = { east: [-0.54, -0.44], north: [-1.46, -1.385] } as const;
/** The taxiway from the strip to the apron, south of the strip: the wheels roll there as on the strip. */
export const TAXIWAY = { east: [-0.44, -0.3], north: [-1.428, -1.415] } as const;
/** The parking square, before the hangar's door (it opens toward −X): stopped in it, the hangar opens. */
export const PARKING = { x: HANGAR.x - 24, z: HANGAR.z, half: 7 } as const;

/** The farmhouses. */
export const SEDES: readonly { name: string; at: Point }[] = [
  { name: 'Kaminski', at: km(1.0, -1.07) },
  { name: 'Beira-Rio', at: km(-0.75, 0.55) },
  { name: 'São Bento', at: km(1.2, -1.3) },
  { name: 'Chapadão', at: km(1.85, 1.45) },
  { name: 'Boa Esperança', at: km(1.86, -0.64) },
  { name: 'Schultz', at: km(0.97, 0.28) },
  { name: 'Vidal', at: km(-1.75, -1.03) },
  { name: 'Takeda', at: km(-0.155, -0.62) },
  { name: 'Santa Clara', at: km(-1.45, 1.805) },
];

// ---------------------------------------------------------------------------
// Geometry helpers

/** Distance from a point to a segment, and where along it (0..1). */
export function segmentDistance(x: number, z: number, a: Point, b: Point): { distance: number; t: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length));
  return { distance: Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)), t };
}

export function polylineDistance(x: number, z: number, points: readonly Point[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < points.length - 1; index += 1) {
    best = Math.min(best, segmentDistance(x, z, points[index]!, points[index + 1]!).distance);
  }
  return best;
}

/** Whether the wheels are on a strip here. */
/** Whether a point lies inside a polygon (even-odd). */
export function insidePoints(points: readonly Point[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i]!;
    const b = points[j]!;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

export function onStrip(x: number, z: number): boolean {
  const a = km(APRON.east[0], APRON.north[0]);
  const b = km(APRON.east[1], APRON.north[1]);
  if (x <= Math.max(a.x, b.x) && x >= Math.min(a.x, b.x) && z >= Math.min(a.z, b.z) && z <= Math.max(a.z, b.z)) return true;
  const c = km(TAXIWAY.east[0], TAXIWAY.north[0]);
  const d = km(TAXIWAY.east[1], TAXIWAY.north[1]);
  if (x <= Math.max(c.x, d.x) && x >= Math.min(c.x, d.x) && z >= Math.min(c.z, d.z) && z <= Math.max(c.z, d.z)) return true;
  for (const strip of STRIPS) {
    const { distance, t } = segmentDistance(x, z, strip.from, strip.to);
    if (distance <= strip.half && t > 0 && t < 1) return true;
  }
  return false;
}
