/**
 * The village v2 as a floor plan (owner, 13/12: "você não consegue fazer uma planta baixa em svg?"): the 3D town
 * from above, flat colours, in the village screen's framing (1920 x 1080, south up, as the old art and the
 * templates of scripts/gabaritos-vila-chaveiro.py). Reads the fields from world/map-mvp.ts and the town from
 * docs/arte/geracao/vila-v2/layout-3d.json (dumped from world/town-layout.ts).
 *
 *   node --experimental-strip-types scripts/vila-planta.mts
 *
 * Writes docs/arte/referencia/gabaritos/vila-v2-planta.svg (numbers and legend) and vila-v2-planta-limpa.svg
 * (shapes only, for the image model); the PNGs are those two rendered by a browser at 1920 x 1080.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { FIELDS, POWER_LINES } from '../apps/spike/src/world/map-mvp.ts';

type P = { x: number; z: number };
const ROOT = new URL('..', import.meta.url);
const data = JSON.parse(readFileSync(new URL('docs/arte/geracao/vila-v2/layout-3d.json', ROOT), 'utf8'));
const W = 1920;
const H = 1080;
const X0 = 140;
const X1 = 1420;
const Z0 = -1515;
const S = W / (X1 - X0);
const at = (x: number, z: number): [number, number] => [(x - X0) * S, (z - Z0) * S];
const f = (n: number): string => n.toFixed(1);
const pts = (points: readonly P[]): string => points.map((p) => at(p.x, p.z).map(f).join(',')).join(' ');

const C = {
  ground: '#9aa05a', asphalt: '#3e3c3c', dashes: '#e8c440', dirt: '#b65a2c', strip: '#c08a5a', river: '#4f8fb0',
  house: '#d9cbb0', houseEdge: '#7a6a55', yard: '#b3b56e', key: '#d8402a', keyEdge: '#2a1408', tree: '#3f6a2e',
  praca: '#e2d4b4', silo: '#e0ded6', power: '#222', free: '#ff00ff',
};
// The fields' colours by kind (map-mvp.ts FIELD_*).
const FIELD_FILL: Record<number, string> = {
  1: '#e0c650', 2: '#6fa64a', 3: '#b7c46a', 4: '#3f6a2e', 5: '#8e8a4a', 6: '#a8744a', 7: C.strip, 8: '#86b04e',
  9: '#5aa08a', 11: '#a9a86a', 12: '#86b04e', 13: '#9a7a4a', 14: C.praca, 15: C.dirt, 16: '#5e8a4a',
};
const SIZE: Record<string, [number, number]> = {
  hangar: [34, 28], 'ferro-velho': [40, 28], galpao: [26, 16], bar: [16, 11], venda: [11, 9], cooperativa: [22, 13],
  'casa-piloto': [13, 10], caminhonete: [5.5, 2.4], igreja: [12, 24], escola: [22, 10], 'casa-c': [14, 11],
};
// The eight places the screen opens (gabaritos/vila-v2-prompt.md), numbered.
const KEYS: [string, string][] = [
  ['hangar', 'HANGAR'], ['ferro-velho', 'FERRO-VELHO'], ['bar', 'BAR E MERCEARIA'], ['cooperativa', 'COOPERATIVA'],
  ['casa-piloto', 'CASA DO PILOTO'], ['igreja', 'IGREJA E PRAÇA'], ['casa-c', 'PENSÃO (RÁDIO)'], ['mast', 'ANTENA'],
];

function corners(x: number, z: number, w: number, h: number, rot: number): P[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dz]) => ({ x: x + dx * c - dz * s, z: z + dx * s + dz * c }));
}

function rect(x: number, z: number, w: number, h: number, rot: number, fill: string, stroke: string, width: number): string {
  return `<polygon points="${pts(corners(x, z, w, h, rot))}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

/** The nearest point of any road to (x, z). */
function nearestRoad(x: number, z: number): P {
  let best = { x, z: z + 1 };
  let d2 = Infinity;
  for (const r of data.roads as { points: P[] }[]) {
    for (let i = 0; i + 1 < r.points.length; i += 1) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
      const q = { x: a.x + vx * t, z: a.z + vz * t };
      const e = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (e < d2) {
        d2 = e;
        best = q;
      }
    }
  }
  return best;
}

/** The footprint's side that faces its street (the front, where the door is): the index i of the edge corners[i]..corners[i+1]. */
function frontEdge(cs: P[], x: number, z: number): number {
  const road = nearestRoad(x, z);
  let best = 0;
  let score = -Infinity;
  for (let i = 0; i < 4; i += 1) {
    const a = cs[i];
    const b = cs[(i + 1) % 4];
    const mx = (a.x + b.x) / 2 - x;
    const mz = (a.z + b.z) / 2 - z;
    const len = Math.hypot(mx, mz) || 1;
    const k = (mx * (road.x - x) + mz * (road.z - z)) / len;
    if (k > score) {
      score = k;
      best = i;
    }
  }
  return best;
}

function front(x: number, z: number, w: number, h: number, rot: number, colour: string, width: number): string {
  const cs = corners(x, z, w, h, rot);
  const i = frontEdge(cs, x, z);
  return `<polyline points="${pts([cs[i], cs[(i + 1) % 4]])}" stroke="${colour}" stroke-width="${width}" fill="none"/>`;
}

function road(points: readonly P[], half: number, fill: string): string {
  return `<polyline points="${pts(points)}" fill="none" stroke="${fill}" stroke-width="${f(half * 2 * S)}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

function plan(labelled: boolean, groundOnly = false): string {
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  out.push(`<rect width="${W}" height="${H}" fill="${C.ground}"/>`);
  // Fields, the town's blocks and the square.
  for (const field of FIELDS as unknown as { kind: number; points: P[] }[]) {
    const fill = FIELD_FILL[field.kind];
    if (fill) out.push(`<polygon points="${pts(field.points)}" fill="${fill}" stroke="#00000022" stroke-width="1"/>`);
  }
  out.push(road(data.river, 18, C.river));
  // The airstrip with its thresholds, and the hangar's apron and taxiway.
  for (const strip of data.strips) {
    out.push(road([strip.from, strip.to], strip.half, C.strip));
    for (const end of [strip.from, strip.to]) {
      const [x, y] = at(end.x, end.z);
      for (let i = -2; i <= 2; i += 1) out.push(`<rect x="${f(x - 3)}" y="${f(y + i * 7 - 2)}" width="6" height="4" fill="#f4ecd8" transform="translate(${end === strip.from ? -10 : 4},0)"/>`);
    }
  }
  for (const part of [data.apron, data.taxiway]) {
    const [a, b] = [at(-part.east[1] * 1000, part.north[0] * 1000), at(-part.east[0] * 1000, part.north[1] * 1000)];
    out.push(`<rect x="${f(Math.min(a[0], b[0]))}" y="${f(Math.min(a[1], b[1]))}" width="${f(Math.max(Math.abs(b[0] - a[0]), 4))}" height="${f(Math.max(Math.abs(b[1] - a[1]), 12))}" fill="${C.dirt}"/>`);
  }
  // In the blocks the roads widen with the buildings (ROAD_K), so they stay in proportion.
  const rk = groundOnly ? ROAD_K : 1;
  for (const r of data.roads) if (!r.paved) out.push(road(r.points, (r.half + 1) * rk, C.dirt));
  for (const r of data.roads) {
    if (!r.paved) continue;
    out.push(road(r.points, (r.half + 2) * rk, C.asphalt));
    out.push(`<polyline points="${pts(r.points)}" fill="none" stroke="${C.dashes}" stroke-width="${groundOnly ? 5 : 3}" stroke-dasharray="${groundOnly ? '26 20' : '14 12'}"/>`);
  }
  const [bx, by] = at(data.bridge.x, data.bridge.z);
  out.push(`<rect x="${f(bx - 30)}" y="${f(by - 9)}" width="60" height="18" fill="#8a7a66" stroke="${C.keyEdge}" stroke-width="2" transform="rotate(-8 ${f(bx)} ${f(by)})"/>`);
  // Yards, houses, trees.
  for (const y of groundOnly ? [] : data.yards) if (String(y.name).startsWith('quintal')) out.push(rect(y.x, y.z, 18, 14, y.rotation, C.yard, 'none', 0));
  for (const h of groundOnly ? [] : data.houses) {
    out.push(rect(h.x, h.z, 10 * (h.scale ?? 1), 8 * (h.scale ?? 1), h.rotation, C.house, C.houseEdge, 1.5));
    out.push(front(h.x, h.z, 10 * (h.scale ?? 1), 8 * (h.scale ?? 1), h.rotation, '#3a2a1a', 3));
  }
  for (const t of groundOnly ? [] : data.palms) {
    const [x, y] = at(t.x, t.z);
    out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(5 * (t.scale ?? 1))}" fill="${C.tree}"/>`);
  }
  if (groundOnly) {
    const [mx, my0] = at(data.mast.x, data.mast.z);
    const my = Math.min(my0, H - 20);
    out.push(`<polygon points="${f(mx - 10)},${f(my)} ${f(mx + 10)},${f(my)} ${f(mx + 2)},${f(my - 120)} ${f(mx - 2)},${f(my - 120)}" fill="none" stroke="#d83a1e" stroke-width="4"/><circle cx="${f(mx)}" cy="${f(my - 124)}" r="5" fill="#ff3020"/>`);
    out.push('</svg>');
    return out.join('\n');
  }
  // The power line: poles on a thin line.
  for (const line of POWER_LINES as unknown as P[][]) out.push(`<polyline points="${pts(line)}" fill="none" stroke="${C.power}" stroke-width="1.5" stroke-dasharray="2 10"/>`);
  // The other buildings, round things (silos, the water tower, the bandstand), then the eight places.
  const keyNames = new Set(KEYS.map(([name]) => name));
  for (const b of data.land) {
    const [x, y] = at(b.x, b.z);
    if (b.name === 'silo') out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(6.5 * S)}" fill="${C.silo}" stroke="${C.houseEdge}" stroke-width="2"/>`);
    else if (b.name === 'caixa-dagua' || b.name === 'coreto') out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(4.5 * S)}" fill="${C.silo}" stroke="${C.houseEdge}" stroke-width="2"/>`);
    else if (!keyNames.has(b.name) && SIZE[b.name]) out.push(rect(b.x, b.z, SIZE[b.name][0], SIZE[b.name][1], b.rotation ?? 0, b.name === 'caminhonete' ? '#f0ece0' : C.house, C.houseEdge, 2));
  }
  const land: Record<string, { x: number; z: number; rotation?: number }> = {};
  for (const b of data.land) land[b.name] ??= b;
  land.mast = data.mast;
  KEYS.forEach(([name, label], i) => {
    const b = land[name];
    if (name === 'mast') {
      const [x, y] = at(b.x, Math.min(b.z, Z0 + (H - 40) / S));
      out.push(`<polygon points="${f(x - 12)},${f(y + 10)} ${f(x + 12)},${f(y + 10)} ${f(x)},${f(y - 40)}" fill="${C.key}" stroke="${C.keyEdge}" stroke-width="4"/>`);
    } else {
      out.push(rect(b.x, b.z, SIZE[name][0], SIZE[name][1], b.rotation ?? 0, C.key, C.keyEdge, 4));
      out.push(front(b.x, b.z, SIZE[name][0], SIZE[name][1], b.rotation ?? 0, '#ffe070', 4));
    }
    if (labelled) {
      const [x, y] = at(b.x, Math.min(b.z, Z0 + (H - 40) / S));
      out.push(`<circle cx="${f(x + 30)}" cy="${f(y - 30)}" r="16" fill="#fff" stroke="${C.keyEdge}" stroke-width="3"/><text x="${f(x + 30)}" y="${f(y - 23)}" font-family="Arial" font-weight="bold" font-size="20" text-anchor="middle">${i + 1}</text>`);
    }
  });
  // Kept free (the header band and the F1 corner), dashed.
  out.push(`<rect x="2" y="2" width="${W - 4}" height="64" fill="none" stroke="${C.free}" stroke-width="4" stroke-dasharray="16 10"/>`);
  out.push(`<rect x="${W - 300}" y="${H - 70}" width="298" height="68" fill="none" stroke="${C.free}" stroke-width="4" stroke-dasharray="16 10"/>`);
  if (labelled) {
    // North (down: south is up), a 100 m scale, the legend.
    out.push(`<g transform="translate(70 980)"><polygon points="0,30 -12,-10 0,0 12,-10" fill="#222"/><text x="0" y="56" font-family="Arial" font-weight="bold" font-size="22" text-anchor="middle">N</text></g>`);
    out.push(`<g transform="translate(120 1030)"><rect width="${f(100 * S)}" height="10" fill="#222"/><rect width="${f(50 * S)}" height="10" fill="#fff" stroke="#222"/><text x="0" y="34" font-family="Arial" font-size="18">0</text><text x="${f(100 * S)}" y="34" font-family="Arial" font-size="18" text-anchor="middle">100 m</text></g>`);
    const lx = 1560;
    const ly = 90;
    out.push(`<rect x="${lx - 14}" y="${ly - 30}" width="360" height="${KEYS.length * 30 + 44}" fill="#ffffffdd" stroke="#222" stroke-width="2"/>`);
    KEYS.forEach(([, label], i) => out.push(`<text x="${lx}" y="${ly + i * 30}" font-family="Arial" font-weight="bold" font-size="20">${i + 1}  ${label}</text>`));
    out.push(`<text x="${lx}" y="${ly + KEYS.length * 30}" font-family="Arial" font-size="16" fill="#a0008f">tracejado rosa: livre (só chão)</text>`);
  }
  out.push('</svg>');
  return out.join('\n');
}

/** The blocks' exaggeration (owner, 13/12: "as casas muito pequenas na planta"), as a game map: a key place's long side
 * near KEY_PX, a house near HOUSE_PX, the roads ROAD_K times as wide; houses that would overlap are left out. */
const KEY_PX = 190;
/** Each key place's long side, px (as the old village art has them: the hangar biggest, the houses smaller). */
const KEY_SIZE: Record<string, number> = { hangar: 190, 'ferro-velho': 200, bar: 150, cooperativa: 170, 'casa-piloto': 120, igreja: 170, 'casa-c': 120 };
const HOUSE_PX = 72;
const ROAD_K = 2.6;

type Box = { x: number; z: number; w: number; h: number; rot: number; tall: number; roof: string; wall: string; key: boolean; front?: number };

function overlaps(a: P[], b: P[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < 4; i += 1) {
      const p = poly[i];
      const q = poly[(i + 1) % 4];
      const nx = q.z - p.z;
      const nz = -(q.x - p.x);
      const pa = a.map((c) => c.x * nx + c.z * nz);
      const pb = b.map((c) => c.x * nx + c.z * nz);
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
  }
  return true;
}

/** How far (m) a point is from the nearest road's edge (negative inside it), with the blocks' wider roads. */
function roadClearance(x: number, z: number): number {
  let best = Infinity;
  for (const r of data.roads as { points: P[]; half: number; paved?: boolean }[]) {
    const half = (r.half + (r.paved ? 2 : 1)) * ROAD_K;
    for (let i = 0; i + 1 < r.points.length; i += 1) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / (vx * vx + vz * vz || 1)));
      best = Math.min(best, Math.hypot(a.x + vx * t - x, a.z + vz * t - z) - half);
    }
  }
  return best;
}

/** Corners and edge midpoints of a box clear of every road, by `margin` m. */
function clearOfRoads(b: Box, margin: number): boolean {
  const cs = corners(b.x, b.z, b.w, b.h, b.rot);
  const probe = [...cs, ...cs.map((c, i) => ({ x: (c.x + cs[(i + 1) % 4].x) / 2, z: (c.z + cs[(i + 1) % 4].z) / 2 })), { x: b.x, z: b.z }];
  return probe.every((p) => roadClearance(p.x, p.z) > margin);
}

/** Moves the box straight away from its nearest road until it clears it (at most `limit` m). */
function pushOff(b: Box, limit: number): Box {
  const q = nearestRoad(b.x, b.z);
  let dx = b.x - q.x;
  let dz = b.z - q.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;
  for (let d = 0; d <= limit; d += 1) {
    const moved = { ...b, x: b.x + dx * d, z: b.z + dz * d };
    if (clearOfRoads(moved, 1)) return moved;
  }
  return b;
}

/**
 * The plan in blocks at three-quarters (vila-v2-blocos): the ground with its wider roads, and every footprint
 * grown round its own place (the key places to ~KEY_PX, the houses to ~HOUSE_PX), pushed off the road it stands
 * on, in its real rotation, raised as a box with a roof: the front wall darker with a door when it shows, a light
 * edge on the front's roof side always. Houses that would overlap a kept one are left out, the town's middle
 * kept first. For the image model, the one picture it gets: no text, no numbers.
 */
function blocks(): string {
  const flat = plan(false, true);
  const out: string[] = [flat.replace('</svg>', '')];
  const WALLS = ['#efe6d2', '#e2c27a', '#b8d0d8', '#e8b8b0', '#f2efe6'];
  const ROOFS = ['#b0543a', '#a04a32', '#c0683e', '#8e4a36'];
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const kept: Box[] = [];
  const keyNames = new Set(KEYS.map(([name]) => name));
  // The key places and the other named buildings first (never dropped), then the round things' room.
  for (const b of data.land) {
    if (!SIZE[b.name]) continue;
    const key = keyNames.has(b.name);
    const [w0, h0] = SIZE[b.name];
    const k = b.name === 'caminhonete' ? 4 : (key ? KEY_SIZE[b.name] ?? KEY_PX : KEY_PX * 0.6) / (Math.max(w0, h0) * S);
    const tall = (b.name === 'hangar' ? 9 : b.name === 'igreja' ? 8 : b.name === 'caminhonete' ? 1.6 : b.name === 'galpao' ? 6 : 4) * Math.min(k, 4) * 0.5;
    const box: Box = { x: b.x, z: b.z, w: w0 * k, h: h0 * k, rot: b.rotation ?? 0, tall, roof: key ? '#d83a1e' : b.name === 'caminhonete' ? '#f0ece0' : '#9a8a76', wall: key ? '#ffd860' : '#d9cbb0', key };
    if (b.name === 'caminhonete') continue;
    // Poetic license (owner, 13/12): a named building that would sit on another one moves away from it, so the
    // relative layout holds and nothing overlaps.
    let placed = pushOff(box, 60);
    for (let step = 0; step < 120 && (!clearOfRoads(placed, 1) || kept.some((o) => overlaps(corners(placed.x, placed.z, placed.w * 1.1, placed.h * 1.1, placed.rot), corners(o.x, o.z, o.w, o.h, o.rot)))); step += 1) {
      const o = kept.find((q) => overlaps(corners(placed.x, placed.z, placed.w * 1.1, placed.h * 1.1, placed.rot), corners(q.x, q.z, q.w, q.h, q.rot))) ?? { ...placed, ...nearestRoad(placed.x, placed.z) };
      // (the pension slides along its street, sideways: down would take it off the picture)
      const dx = b.name === 'casa-c' ? 1 : placed.x - o.x;
      const dz = b.name === 'casa-c' ? 0 : placed.z - o.z;
      const len = Math.hypot(dx, dz) || 1;
      placed = { ...placed, x: placed.x + (dx / len) * 3, z: placed.z + (dz / len) * 3 };
    }
    // Below the header band (66 px), whole.
    const lowest = Math.min(...corners(placed.x, placed.z, placed.w, placed.h, placed.rot).map((c) => at(c.x, c.z)[1])) - placed.tall * S * 1.6;
    if (lowest < 76) placed = { ...placed, z: placed.z + (76 - lowest) / S };
    kept.push(placed);
  }
  // The pickup beside the pilot's house, on its street side.
  const pilot = kept.find((b) => b.key && b.w === SIZE['casa-piloto'][0] * (KEY_SIZE['casa-piloto'] / (13 * S)));
  if (pilot) {
    const cs = corners(pilot.x, pilot.z, pilot.w, pilot.h, pilot.rot);
    const right = { x: (cs[1].x + cs[2].x) / 2, z: (cs[1].z + cs[2].z) / 2 };
    const dx = right.x - pilot.x;
    const dz = right.z - pilot.z;
    kept.push({ x: pilot.x + dx * 1.45, z: pilot.z + dz * 1.45, w: 5.5 * 4, h: 2.4 * 4, rot: pilot.rot + Math.PI / 2, tall: 1.6 * 2, roof: '#f0ece0', wall: '#c8c4b8', key: false, front: 0 });
  }
  const round = (data.land as { name: string; x: number; z: number }[]).filter((b) => b.name === 'silo' || b.name === 'caixa-dagua');
  const solid = (): P[][] => [...kept.map((b) => corners(b.x, b.z, b.w * 1.05, b.h * 1.05, b.rot)), ...round.map((b) => corners(b.x, b.z, 26, 26, 0))];
  // Houses, the middle of the town first.
  const [cx, cz] = [690, -1000];
  const houses = [...data.houses].sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
  for (const h of houses) {
    const k = HOUSE_PX / (10 * S) * (0.85 + 0.3 * rnd()) * (h.scale ?? 1);
    let box: Box = { x: h.x, z: h.z, w: 10 * k * (0.9 + 0.2 * rnd()), h: 8 * k, rot: h.rotation, tall: 3.2 * 1.8, roof: ROOFS[Math.floor(rnd() * ROOFS.length)], wall: WALLS[Math.floor(rnd() * WALLS.length)], key: false };
    box.front = frontEdge(corners(box.x, box.z, box.w, box.h, box.rot), box.x, box.z);
    box = pushOff(box, 30);
    if (!clearOfRoads(box, 0.5)) continue;
    const cs = corners(box.x, box.z, box.w * 1.08, box.h * 1.08, box.rot);
    if (solid().some((o) => overlaps(cs, o))) continue;
    if (box.x < X0 || box.x > X1 || box.z < Z0 + 50 / S) continue;
    kept.push(box);
  }
  // Backyards: a green lot behind each house (the side away from its front).
  for (const b of kept) {
    if (b.key || b.front === undefined) continue;
    const cs = corners(b.x, b.z, b.w, b.h, b.rot);
    const f0 = cs[b.front];
    const f1 = cs[(b.front + 1) % 4];
    const mx = (f0.x + f1.x) / 2 - b.x;
    const mz = (f0.z + f1.z) / 2 - b.z;
    const back = { x: b.x - mx * 1.6, z: b.z - mz * 1.6 };
    const yard = corners(back.x, back.z, b.w * 1.1, b.h * 1.1, b.rot);
    if (solid().some((o) => o !== undefined && overlaps(yard, o) && !overlaps(corners(b.x, b.z, b.w, b.h, b.rot), o))) continue;
    if (!clearOfRoads({ ...b, x: back.x, z: back.z, w: b.w * 1.1, h: b.h * 1.1 }, 0.5)) continue;
    out.push(`<polygon points="${pts(yard)}" fill="#a8b664" stroke="#7d8a44" stroke-width="2"/>`);
    const [tx, ty] = at(back.x - mx * 0.3, back.z - mz * 0.3);
    out.push(`<rect x="${f(tx - 2)}" y="${f(ty - 10)}" width="4" height="10" fill="#5a3a22"/><circle cx="${f(tx)}" cy="${f(ty - 14)}" r="${f(HOUSE_PX * 0.18)}" fill="#4e7a34" stroke="#2c4a1c" stroke-width="1.5"/>`);
  }
  // Trees where nothing stands.
  for (const t of data.palms) {
    const spot = corners(t.x, t.z, 8, 8, 0);
    if (solid().some((o) => overlaps(spot, o)) || roadClearance(t.x, t.z) < 4) continue;
    const [x, y] = at(t.x, t.z);
    out.push(`<rect x="${f(x - 2.5)}" y="${f(y - 14)}" width="5" height="14" fill="#5a3a22"/><circle cx="${f(x)}" cy="${f(y - 20)}" r="${f(13 * (t.scale ?? 1))}" fill="#4e7a34" stroke="#2c4a1c" stroke-width="1.5"/>`);
  }
  // Painter's order: the far ones (up the screen) first.
  kept.sort((a, b) => a.z - b.z);
  for (const b of kept) {
    const base = corners(b.x, b.z, b.w, b.h, b.rot).map((p) => at(p.x, p.z));
    const up = b.tall * S * 1.6;
    const top = base.map(([x, y]) => [x, y - up] as [number, number]);
    const fi = b.front ?? frontEdge(corners(b.x, b.z, b.w, b.h, b.rot), b.x, b.z);
    const edge = b.key ? '#2a1408' : '#4a3626';
    out.push(`<polygon points="${base.map((q) => `${f(q[0] + 5)},${f(q[1] + 4)}`).join(' ')}" fill="#00000033"/>`);
    for (let i = 0; i < 4; i += 1) {
      const a = base[i];
      const c = base[(i + 1) % 4];
      const nx = c[1] - a[1];
      const ny = -(c[0] - a[0]);
      const ox = (a[0] + c[0]) / 2 - (base[0][0] + base[2][0]) / 2;
      const oy = (a[1] + c[1]) / 2 - (base[0][1] + base[2][1]) / 2;
      const outward = nx * ox + ny * oy > 0 ? 1 : -1;
      if (ny * outward <= 0) continue;
      const wall = i === fi ? shade(b.wall, 0.8) : shade(b.wall, 0.92);
      out.push(`<polygon points="${[a, c, top[(i + 1) % 4], top[i]].map((q) => q.map(f).join(',')).join(' ')}" fill="${wall}" stroke="${edge}" stroke-width="1.5"/>`);
      if (i === fi) {
        const dx = (a[0] + c[0]) / 2;
        const dy = (a[1] + c[1]) / 2;
        out.push(`<rect x="${f(dx - 4)}" y="${f(dy - up * 0.7)}" width="8" height="${f(up * 0.7)}" fill="#3a2414"/>`);
      }
    }
    out.push(`<polygon points="${top.map((q) => q.map(f).join(',')).join(' ')}" fill="${b.roof}" stroke="${edge}" stroke-width="${b.key ? 4 : 2}"/>`);
    const m = (i: number, j: number): string => `${f((top[i][0] + top[j][0]) / 2)},${f((top[i][1] + top[j][1]) / 2)}`;
    const [i0, i1] = b.w >= b.h ? [[0, 3], [1, 2]] : [[0, 1], [3, 2]];
    out.push(`<polyline points="${m(i0[0], i0[1])} ${m(i1[0], i1[1])}" stroke="${shade(b.roof, 0.7)}" stroke-width="3" fill="none"/>`);
    out.push(`<polyline points="${top[fi].map(f).join(',')} ${top[(fi + 1) % 4].map(f).join(',')}" stroke="#ffe8a0" stroke-width="4" fill="none"/>`);
  }
  // Silos and the water tower, grown too.
  for (const b of round) {
    const [x, y] = at(b.x, b.z);
    if (b.name === 'silo') out.push(`<rect x="${f(x - 18)}" y="${f(y - 46)}" width="36" height="46" fill="#cfcdc4" stroke="#6a665e"/><ellipse cx="${f(x)}" cy="${f(y - 46)}" rx="18" ry="8" fill="#e8e6de" stroke="#6a665e"/>`);
    else out.push(`<line x1="${f(x - 8)}" y1="${f(y)}" x2="${f(x - 4)}" y2="${f(y - 70)}" stroke="#555" stroke-width="4"/><line x1="${f(x + 8)}" y1="${f(y)}" x2="${f(x + 4)}" y2="${f(y - 70)}" stroke="#555" stroke-width="4"/><ellipse cx="${f(x)}" cy="${f(y - 80)}" rx="20" ry="16" fill="#c8c8c0" stroke="#555" stroke-width="2"/>`);
  }
  out.push('</svg>');
  return out.join('\n');
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}

writeFileSync(new URL('docs/arte/referencia/gabaritos/vila-v2-planta.svg', ROOT), plan(true));
writeFileSync(new URL('docs/arte/referencia/gabaritos/vila-v2-blocos.svg', ROOT), blocks());
writeFileSync(new URL('docs/arte/referencia/gabaritos/vila-v2-planta-limpa.svg', ROOT), plan(false));
console.log('planta ok');
