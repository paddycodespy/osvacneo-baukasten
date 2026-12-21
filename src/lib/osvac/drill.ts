/**
 * Bohrstaubfänger: flacher Fuß, der beim Bohren an der Wand liegt, und ein schräger Hals mit Kupplung oder Stecker. Der
 * Sauger hält den Fuß fest und zieht den Bohrstaub unter dem Fuß entlang in den Hals. Der Hals steht `angle` Grad zur
 * Wandnormalen und neigt sich vom Bohrloch weg, so läuft der Schlauch flach an der Wand entlang weg vom Bohrfutter.
 *
 * Zwei Koordinatensysteme:
 * - Wand (W): Wand ist z = 0, der Fuß liegt bei z ≥ 0, Bohrloch bei (0, 0), der Hals trifft die Wand bei (L, 0).
 * - Druck (P): der Hals senkrecht, Kupplung bzw. Stecker unten auf dem Bett (wie Ende A der Freiform), der Fuß oben;
 *   die Dichtfläche schaut schräg nach oben und wird sauber. Alle nach unten zeigenden Flächen stehen mindestens 45°
 *   steil: Decke innen als Satteldach, Bohrloch als Tropfen, Dichtnut mit 45°-Flanken, unter dem Fuß am Hals ein Kegel.
 */
import { draw, makeBox, type Shape3D } from 'replicad';
import { revolveProfile, L as Lp } from './geom';
import { cylZ } from './gate';

export interface DrillSpec {
  /** Anschluss am Fänger: Kupplung (F) oder Stecker (M) */
  port: 'female' | 'male';
  /** Loch für den Bohrer, Ø in mm */
  hole: number;
}
export const DEFAULT_DRILL: DrillSpec = { port: 'female', hole: 16 };

export const DRILL = {
  holeMin: 8,
  holeMax: 30,
  /** Hals zur Wandnormalen (Schlauch 35° zur Wand) */
  angle: 55,
  /** Wand des Fußes, waagerecht gemessen (auf dem 45°-Dach ≈ 2,1 mm) */
  wall: 3,
  /** Rand um die Höhlung neben dem Bohrloch */
  rim: 8,
  /** Dichtrand: so viel breiter als der Körper, so dick (hinter der Nut bleiben 2 mm) */
  flange: 10,
  flangeH: 4,
  /** Dichtnut im Dichtrand: Breite am Grund, Tiefe (Flanken 45°, oben also Grund + 2 × Tiefe) */
  grooveW: 2,
  grooveD: 2,
  /** Abstand des Anschlusses von der Wand an der engsten Stelle */
  clearWall: 4,
};

export interface DrillLayout {
  /** halbe Breite der Höhlung, Außenhalbmesser Körper, Dichtrand */
  a: number;
  Ro: number;
  Rf: number;
  hr: number;
  /** Bohrloch ↔ Halsachse an der Wand; Fuß reicht bis Xe (Mitte des Endkreises) */
  L: number;
  Xe: number;
  /** Höhe des Fußes über der Wand (First außen) */
  Hf: number;
  /** Hals: Länge von der Wand bis zum Übergang, Außenhalbmesser */
  s0: number;
  rp: number;
  /** Druck: Oberkante Übergang, Schnittpunkt Halsachse/Wand, Kegel unter dem Fuß ab */
  zT: number;
  zJ: number;
  zc0: number;
  /** Druck: höchster Punkt */
  height: number;
  beta: number;
}

const rad = (g: number) => (g * Math.PI) / 180;

/**
 * Maße. d: Ø innen am Anschluss, rWide: breiteste Stelle des Anschlusses, zT: Oberkante des Übergangs im Druck (Kupplung
 * bzw. Stecker darunter), pipeWall: Wand des Halses.
 */
export function drillLayout(d: number, rWide: number, hole: number, zT: number, pipeWall: number): DrillLayout {
  const beta = DRILL.angle, sb = Math.sin(rad(beta)), cb = Math.cos(rad(beta));
  const hr = hole / 2;
  // nicht genau d/2: sonst fallen Bohrung und Höhlung zusammen (offene Kanten im Netz)
  const a = Math.max(d / 2 + 1.5, hr + DRILL.rim);
  const Ro = a + DRILL.wall, Rf = Ro + DRILL.flange;
  const rp = d / 2 + pipeWall;
  // die Halsöffnung an der Wand ist eine Ellipse (halbe Länge r / cos β); zwischen ihr und dem Bohrloch etwas Steg
  const L = Math.max(hr + d / 2 / cb + 4, Ro + 8);
  const Xe = L + Math.max(0, rp / cb - Ro) + 3;
  const Hf = Ro - 0.3;
  // Punkte, die der Kegel unter dem Fuß einschließen muss (Ende am Hals): Dichtrand und First
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * Math.PI - Math.PI / 2;
    for (const [r, z] of [[Rf, 0], [Rf, DRILL.flangeH], [Ro, 0]] as const) pts.push([Xe + r * Math.cos(t), r * Math.sin(t), z]);
  }
  for (let x = L - 2; x <= Xe; x += 2) pts.push([x, 0, Hf]);
  // Lage im Druck relativ zum Schnittpunkt Halsachse/Wand: Abstand von der Halsachse, Höhe
  const toP = ([x, y, z]: [number, number, number]) => ({ r: Math.hypot(-(x - L) * cb + z * sb, y), dz: -(x - L) * sb - z * cb });
  // Kegel (45°): Halbmesser rp bei zc0, wächst nach oben; zc0 − zJ so, dass alle Punkte drin liegen
  const delta = Math.min(...pts.map((q) => { const { r, dz } = toP(q); return dz - (r - rp); })) - 1;
  // Hals: Anschluss weit genug weg von der Wand; ganzer Fuß über dem Übergang; Kegel beginnt über dem Übergang
  const sWall = (DRILL.clearWall + rWide * sb) / cb;
  const sFoot = Math.max(...pts.map((q) => -toP(q).dz)) + 2;
  const s0 = Math.max(sWall, sFoot, -delta + 0.5);
  const zJ = zT + s0;
  // höchster Punkt: Dichtrand am Bohrloch-Ende
  const top = Math.max(...Array.from({ length: 37 }, (_, i) => { const t = (i / 36) * Math.PI + Math.PI / 2; return toP([Rf * Math.cos(t), Rf * Math.sin(t), 0]).dz; }));
  return { a, Ro, Rf, hr, L, Xe, Hf, s0, rp, zT, zJ, zc0: zJ + delta, height: zJ + top, beta };
}

/** Langloch-Körper von x = 0 bis Lx: Halbmesser r0 bei z0, r1 bei z1 (Kegelstümpfe an den Enden, dazwischen Prisma) */
function frustum(r0: number, r1: number, z0: number, z1: number, Lx: number): Shape3D {
  const cone = (x: number) => revolveProfile([0, z0], [Lp(r0, z0), Lp(r1, z1), Lp(0, z1)]).translate([x, 0, 0]) as Shape3D;
  const prism = draw([-r0, z0]).lineTo([r0, z0]).lineTo([r1, z1]).lineTo([-r1, z1]).close().sketchOnPlane('YZ', 0).extrude(Lx) as unknown as Shape3D;
  return cone(0).fuse(cone(Lx)).fuse(prism) as Shape3D;
}

/** Wand → Druck: um y drehen (Hals senkrecht, zeigt nach unten), Halsachse auf x = y = 0, Schnittpunkt mit der Wand bei zJ */
export function toPrint<T extends Shape3D>(s: T, lay: DrillLayout): Shape3D {
  const phi = 180 - lay.beta;
  return s.rotate(phi, [0, 0, 0], [0, 1, 0]).translate([-lay.L * Math.cos(rad(phi)), 0, lay.zJ + lay.L * Math.sin(rad(phi))]) as Shape3D;
}

const boxW = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => makeBox([x0, y0, z0], [x1, y1, z1]) as unknown as Shape3D;

/** Fuß und Hals (ohne Übergang und Anschluss), im Druck-System. d: Ø innen des Halses. */
export function drillFoot(lay: DrillLayout, d: number): Shape3D {
  const { a, Ro, Rf, hr, L, Xe, Hf, rp, zT, zJ, zc0 } = lay;
  const big = 400;
  // Wand-System
  const foot = frustum(Ro, 0.3, 0, Hf, Xe).fuse(frustum(Rf, Rf, 0, DRILL.flangeH, Xe)) as Shape3D;
  // Bohrloch als Tropfen, Spitze zur Seite, die im Druck oben liegt (−x)
  const k = Math.SQRT1_2;
  const drop = draw([hr * k, hr * k]).lineTo([-hr * Math.SQRT2, 0]).lineTo([hr * k, -hr * k]).close().sketchOnPlane('XY', -1).extrude(Hf + 3) as unknown as Shape3D;
  const hole = cylZ(hr, -1, Hf + 2).fuse(drop) as Shape3D;
  // Dichtnut mit 45°-Flanken, mitten im Dichtrand
  const c = Ro + DRILL.flange / 2, gw = DRILL.grooveW, gd = DRILL.grooveD;
  const R1 = c + gw / 2 + gd, R2 = c - gw / 2 - gd;
  const groove = frustum(R1 + 1, R1 - gd, -1, gd, Xe).cut(frustum(R2 - 1, R2 + gd, -1, gd, Xe)) as Shape3D;
  const cavity = frustum(a + 1, 0.3, -1, a - 0.3, L);
  // Druck-System
  const outside = toPrint(boxW(-big, big, -big, big, 0, big), lay);
  const fillCone = revolveProfile([0, zc0], [Lp(rp, zc0), Lp(rp + big, zc0 + big), Lp(0, zc0 + big)]);
  // seitlich nicht breiter als der Dichtrand, oben nicht höher als der First
  const filler = fillCone.intersect(toPrint(boxW(L - 2, big, -Rf, Rf, 0, Hf), lay)) as Shape3D;
  const neck = cylZ(rp, zT, zJ + 3 * d).intersect(outside) as Shape3D;
  let body = toPrint(foot, lay).fuse(filler).fuse(neck) as Shape3D;
  body = body.cut(toPrint(cavity.fuse(hole).fuse(groove) as Shape3D, lay)).cut(cylZ(d / 2, zT - 1, zJ + 3 * d)) as Shape3D;
  return body;
}
