/**
 * Halter und Parkplätze für die Wand:
 * - Parkplatz für Stecker: Wandplatte mit einer oder mehreren Kupplungen (blind, unten geschlossen). Ein Schlauchende mit
 *   Stecker wird eingesteckt und verriegelt wie an einem Gerät.
 * - Parkplatz für Kupplungen: Wandplatte mit Steckern (Spitze vorne). Hält z. B. ein Schlauchende mit Kupplung.
 * - Düsenköcher: oben offene Röhren mit Ablaufloch im Boden, hinten eine Wandplatte.
 * - Schlauchhaken: Haken für den aufgerollten Schlauch, Ablage so lang wie mehrere Windungen, vorne ein Rand.
 *
 * Gedruckt:
 * - Parkplätze liegen mit der Wandplatte auf dem Bett (Rückseite = Wandseite), Kupplungen bzw. Stecker stehen darauf.
 *   Senkungen oben, auf der Seite der Anschlüsse.
 * - Köcher stehen auf dem Boden, die Wandplatte steht hinten senkrecht (Seite −y), Schraublöcher waagerecht seitlich.
 * - Haken liegt auf der Seite: Profil in x (von der Wand weg) und y (nach oben), Breite in z. So liegen die Schichten in
 *   der Ebene, in der der Arm auf Biegung belastet wird.
 */
import { makeBox, makeCylinder, draw, type Shape3D } from 'replicad';
import { revolveProfile, L } from './geom';

export type HolderType = 'female' | 'male' | 'quiver' | 'hook';

export interface HolderSpec {
  type: HolderType;
  /** Parkplätze bzw. Röhren nebeneinander */
  count: number;
  /** Köcher: Innen-Ø und Höhe der Röhre */
  quiverD: number;
  quiverH: number;
  /** Haken: Schlauch außen, Windungen auf der Ablage, Breite */
  hoseOD: number;
  coils: number;
  hookW: number;
}

export const DEFAULT_HOLDER: HolderSpec = { type: 'female', count: 1, quiverD: 50, quiverH: 120, hoseOD: 42, coils: 3, hookW: 30 };

export const HOLDER_LIMITS = {
  count: { female: [1, 4], male: [1, 4], quiver: [1, 3] } as Record<string, [number, number]>,
  quiverD: [20, 120],
  quiverH: [40, 220],
  hoseOD: [20, 80],
  coils: [1, 6],
  hookW: [15, 60],
} as const;

export const HOLDER_LABELS: Record<HolderType, string> = {
  female: 'Parkplatz für Stecker',
  male: 'Parkplatz für Kupplungen',
  quiver: 'Düsenköcher',
  hook: 'Schlauchhaken',
};

/** Maße der Wandplatten und Schrauben (Senkkopf Ø4, wie beim Schieber) */
export const HOLD = { plate: 5, margin: 3, hole: 2.3, sink: 4.3, gap: 6, quiverWall: 2.4, quiverFloor: 2.4, quiverPlate: 4, tab: 14, hookPlate: 6, arm: 12, lip: 6 };

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  makeBox([Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)]) as unknown as Shape3D;
const cylZ = (r: number, z0: number, z1: number, x = 0, y = 0) => makeCylinder(r, z1 - z0, [x, y, z0], [0, 0, 1]) as unknown as Shape3D;

/** Senkloch, Achse z, Senkung oben bei zTop, durch die Dicke t (Werkzeug zum Abziehen) */
function sinkHoleZ(x: number, y: number, zTop: number, t: number): Shape3D {
  const { hole: hr, sink: sr } = HOLD;
  return revolveProfile([0, 0.02], [L(sr + 0.02, 0.02), L(hr, -(sr - hr)), L(hr, -t - 1), L(0, -t - 1)]).translate([x, y, zTop]) as Shape3D;
}

/** Abgerundete Platte in der Ebene xy, z0 … z1 */
function roundPlate(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r: number): Shape3D {
  return box(x0, x1, y0, y1, z0, z1).fillet(r, (e) => e.inDirection('Z')) as Shape3D;
}

// ---------------------------------------------------------------- Parkplätze

/** Lage der Parkplätze (x) und der Schrauben auf der Platte; env = Außenradius eines Platzes mit Gegenstück */
export function parkLayout(count: number, env: number) {
  const pitch = 2 * env + HOLD.gap;
  const xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * pitch);
  const half = (count - 1) * pitch / 2;
  const yH = env + HOLD.sink + 3;
  const holes: [number, number][] = count === 1 ? [[0, yH], [0, -yH]] : [[-half, yH], [half, yH], [-half, -yH], [half, -yH]];
  const X = half + env + HOLD.margin, Y = yH + HOLD.sink + 3;
  return { xs, holes, X, Y, width: 2 * X, height: 2 * Y };
}

/** Wandplatte der Parkplätze: Oberseite bei zTop, Dicke HOLD.plate, Senklöcher von oben */
export function parkPlate(count: number, env: number, zTop: number): Shape3D {
  const L_ = parkLayout(count, env);
  let pl = roundPlate(-L_.X, L_.X, -L_.Y, L_.Y, zTop - HOLD.plate, zTop, 6);
  for (const [x, y] of L_.holes) pl = pl.cut(sinkHoleZ(x, y, zTop, HOLD.plate)) as Shape3D;
  return pl;
}

// ---------------------------------------------------------------- Düsenköcher

export function quiverLayout(s: HolderSpec) {
  const R = s.quiverD / 2, t = HOLD.quiverWall;
  const pitch = 2 * R + t; // Wände benachbarter Röhren fallen zusammen
  const xs = Array.from({ length: s.count }, (_, i) => (i - (s.count - 1) / 2) * pitch);
  const half = ((s.count - 1) * pitch) / 2;
  const yW = -(R + t); // Wandseite
  const tabX = half + R + t + HOLD.tab; // Außenkante der Laschen
  const holeX = half + R + t + HOLD.tab / 2;
  const H = s.quiverH;
  const holeZ = [Math.min(15, H / 4), H - Math.min(15, H / 4)];
  return { R, t, xs, yW, tabX, holeX, holeZ, H, width: 2 * tabX, depth: 2 * (R + t) };
}

/** Düsenköcher: Röhren stehen auf dem Bett (z = 0), Wandplatte hinten, Laschen mit waagerechten Senklöchern */
export function quiver(s: HolderSpec): Shape3D {
  const q = quiverLayout(s);
  const { R, t, yW, H } = q;
  let body = box(-q.tabX, q.tabX, yW, yW + HOLD.quiverPlate, 0, H).fillet(4, (e) => e.inDirection('Y')) as Shape3D;
  for (const x of q.xs) body = body.fuse(cylZ(R + t, 0, H, x, 0)) as Shape3D;
  // innen hohl, Boden mit Ablaufloch (Staub und Späne fallen durch)
  const drain = Math.min(10, R) / 2;
  for (const x of q.xs) body = body.cut(cylZ(R, HOLD.quiverFloor, H + 1, x, 0)).cut(cylZ(drain, -1, HOLD.quiverFloor + 1, x, 0)) as Shape3D;
  // Senklöcher in den Laschen, Achse y, Senkung vorne
  for (const sx of [1, -1])
    for (const z of q.holeZ) {
      const tool = sinkHoleZ(0, 0, 0, HOLD.quiverPlate).rotate(-90, [0, 0, 0], [1, 0, 0]).translate([sx * q.holeX, yW + HOLD.quiverPlate, z]) as Shape3D;
      body = body.cut(tool) as Shape3D;
    }
  return body;
}

// ---------------------------------------------------------------- Schlauchhaken

export function hookLayout(s: HolderSpec) {
  const T = HOLD.hookPlate, A = HOLD.arm, lip = HOLD.lip;
  const reach = s.coils * s.hoseOD + 6; // Ablage zwischen Platte (bzw. Keil) und Rand
  const gusset = 10;
  const armEnd = T + gusset + reach;
  const lipH = A + Math.max(15, 0.5 * s.hoseOD);
  const plateH = A + gusset + 36;
  const holeY = [A + gusset + 9, plateH - 9];
  return { T, A, lip, reach, gusset, armEnd, lipH, plateH, holeY, depth: armEnd + lip, height: Math.max(plateH, lipH) };
}

/** Schlauchhaken, auf der Seite liegend: Profil in xy (x von der Wand weg, y nach oben), Breite hookW in z */
export function hook(s: HolderSpec): Shape3D {
  const h = hookLayout(s);
  const { T, A, lip, armEnd, lipH, plateH, gusset } = h;
  const r = lip / 2; // Rand oben rund
  const prof = draw([0, 0])
    .lineTo([armEnd + lip, 0])
    .lineTo([armEnd + lip, lipH - r])
    .threePointsArcTo([armEnd + lip - 2 * r, lipH - r], [armEnd + lip - r, lipH])
    .lineTo([armEnd, A])
    .lineTo([T + gusset, A])
    .lineTo([T, A + gusset])
    .lineTo([T, plateH])
    .lineTo([0, plateH])
    .close();
  let body = prof.sketchOnPlane('XY').extrude(s.hookW) as unknown as Shape3D;
  // Senklöcher durch die Platte (Achse x), Senkung vorne (Seite +x)
  for (const y of h.holeY) {
    const tool = sinkHoleZ(0, 0, 0, T).rotate(90, [0, 0, 0], [0, 1, 0]).translate([T, y, s.hookW / 2]) as Shape3D;
    body = body.cut(tool) as Shape3D;
  }
  return body;
}

/** Kurzname und Dateiname */
export function holderName(s: HolderSpec, size: number): { code: string; file: string; long: string } {
  const f = (v: number) => (Math.round(v * 10) / 10).toLocaleString('de-DE');
  const cnt = s.count > 1 ? ` x${s.count}` : '';
  if (s.type === 'female') return { code: `Park F${f(size)}${cnt}`, file: `Parkplatz F${f(size)}${cnt}`, long: `${s.count} × Kupplung F${f(size)} auf Wandplatte, für Stecker M${f(size)}` };
  if (s.type === 'male') return { code: `Park M${f(size)}${cnt}`, file: `Parkplatz M${f(size)}${cnt}`, long: `${s.count} × Stecker M${f(size)} auf Wandplatte, für Kupplungen F${f(size)}` };
  if (s.type === 'quiver') return { code: `Köcher ${f(s.quiverD)}${cnt}`, file: `Duesenkoecher ${f(s.quiverD)}x${f(s.quiverH)}${cnt}`, long: `${s.count} × Röhre Ø${f(s.quiverD)} mm innen, ${f(s.quiverH)} mm hoch` };
  return { code: `Haken ${f(s.hoseOD)}`, file: `Schlauchhaken ${f(s.hoseOD)}x${s.coils}`, long: `für Schlauch Ø${f(s.hoseOD)} mm außen, ${s.coils} Windungen, ${f(s.hookW)} mm breit` };
}
