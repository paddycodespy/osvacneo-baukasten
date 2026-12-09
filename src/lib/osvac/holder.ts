/**
 * Docks und Halter für die Wand:
 * - Dock für Stecker: Wandplatte mit einer oder mehreren Kupplungen (blind, unten geschlossen). Ein Schlauchende mit
 *   Stecker wird eingesteckt und verriegelt wie an einem Gerät.
 * - Dock für Kupplungen: Wandplatte mit Steckern (Spitze vorne). Hält z. B. ein Schlauchende mit Kupplung.
 * - Düsenköcher: oben offene Röhren mit Ablaufloch im Boden, hinten eine Wandplatte.
 * - Schlauchhaken: Haken für den aufgerollten Schlauch, Ablage so lang wie mehrere Windungen, vorne ein Rand.
 * - Kabelclip: großer Ring zum Aufschnappen auf den Saugschlauch, daneben ein kleiner für das Netzkabel des Werkzeugs.
 *   Nicht für die Wand; meist mehrere Stück, jeder ein eigenes Objekt im 3MF.
 *
 * Gedruckt:
 * - Docks liegen mit der Wandplatte auf dem Bett (Rückseite = Wandseite), Kupplungen bzw. Stecker stehen darauf.
 *   Senkungen oben, auf der Seite der Anschlüsse.
 * - Köcher stehen auf dem Boden, die Wandplatte steht hinten senkrecht (Seite −y), Schraublöcher waagerecht seitlich.
 * - Haken liegt auf der Seite: Profil in x (von der Wand weg) und y (nach oben), Breite in z. So liegen die Schichten in
 *   der Ebene, in der der Arm auf Biegung belastet wird.
 * - Kabelclip liegt flach: Profil in xy, Breite in z. Die Ringe biegen sich beim Aufschnappen in der Schichtebene.
 */
import { t as tr, getLang } from '../i18n';
import { makeBox, makeCylinder, draw, type Shape3D } from 'replicad';
import { revolveProfile, L } from './geom';

export type HolderType = 'female' | 'male' | 'quiver' | 'hook' | 'clip';

export interface HolderSpec {
  type: HolderType;
  /** Docks bzw. Röhren nebeneinander */
  count: number;
  /** Docks: Platz zwischen zwei Anschlüssen (mm), für dicke Schlauchenden oder breite Düsen größer */
  space: number;
  /** Köcher: Innen-Ø und Höhe der Röhre */
  quiverD: number;
  quiverH: number;
  /** Haken und Kabelclip: Schlauch außen; Haken: Windungen auf der Ablage, Breite */
  hoseOD: number;
  coils: number;
  hookW: number;
  /** Kabelclip: Ø des Netzkabels */
  cableD: number;
}

export const DEFAULT_HOLDER: HolderSpec = { type: 'female', count: 1, space: 6, quiverD: 50, quiverH: 120, hoseOD: 42, coils: 3, hookW: 30, cableD: 8 };

export const HOLDER_LIMITS = {
  count: { female: [1, 4], male: [1, 4], quiver: [1, 3], clip: [1, 10] } as Record<string, [number, number]>,
  space: [6, 150],
  quiverD: [20, 120],
  quiverH: [40, 220],
  hoseOD: [20, 80],
  coils: [1, 6],
  hookW: [15, 60],
  cableD: [3, 16],
} as const;

export const HOLDER_LABELS: Record<HolderType, string> = {
  get female() { return tr('Dock für Stecker', 'Dock for plugs'); },
  get male() { return tr('Dock für Kupplungen', 'Dock for couplings'); },
  get quiver() { return tr('Düsenköcher', 'Nozzle quiver'); },
  get hook() { return tr('Schlauchhaken', 'Hose hook'); },
  get clip() { return tr('Kabelclip', 'Cable clip'); },
};

/** Maße der Wandplatten und Schrauben (Senkkopf Ø4, wie beim Schieber) */
export const HOLD = { armMax: 40, armRef: 132, edge: 2.5, plate: 5, margin: 3, hole: 2.3, sink: 4.3, gap: 6, quiverWall: 2.4, quiverFloor: 2.4, quiverPlate: 4, tab: 14, hookPlate: 6, arm: 12, lip: 6, clipW: 10, clipGap: 5 };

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

// ---------------------------------------------------------------- Docks

/** Lage der Docks (x) und der Schrauben auf der Platte; env = Außenradius eines Docks mit Gegenstück */
export function dockLayout(count: number, env: number, space: number = HOLD.gap) {
  const pitch = 2 * env + Math.max(HOLD.gap, space);
  const xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * pitch);
  const half = (count - 1) * pitch / 2;
  const yH = env + HOLD.sink + 3;
  const holes: [number, number][] = count === 1 ? [[0, yH], [0, -yH]] : [[-half, yH], [half, yH], [-half, -yH], [half, -yH]];
  const X = half + env + HOLD.margin, Y = yH + HOLD.sink + 3;
  return { xs, holes, X, Y, width: 2 * X, height: 2 * Y };
}

/** Wandplatte der Docks: Oberseite bei zTop, Dicke HOLD.plate, Senklöcher von oben */
export function dockPlate(count: number, env: number, zTop: number, space: number = HOLD.gap): Shape3D {
  const L_ = dockLayout(count, env, space);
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
  const T = HOLD.hookPlate, lip = HOLD.lip;
  const reach = s.coils * s.hoseOD + 6; // Ablage zwischen Platte (bzw. Keil) und Rand
  // Armhöhe: Biegespannung σ = 6·F·L / (b·h²) wie beim Standard (Ablage 132 mm, 30 mm breit, 12 mm hoch):
  // h = 12 · √((L / 132) · (30 / b)), mindestens 12, höchstens 40 mm
  const A = Math.min(HOLD.armMax, Math.max(HOLD.arm, HOLD.arm * Math.sqrt((reach / HOLD.armRef) * (30 / s.hookW))));
  const gusset = Math.max(10, Math.round(A * 0.8));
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
  // Kanten der Ablage, auf denen der Schlauch liegt: oben (letzte Schichten) gerundet, am Druckbett 45° abgeschrägt
  // (eine Rundung dort finge waagerecht über dem Bett an)
  const x0 = T + gusset, x1 = armEnd, e = HOLD.edge;
  const round = box(x0, x1, A - e, A + 1, s.hookW - e, s.hookW + 1).cut(
    makeCylinder(e, x1 - x0 + 2, [x0 - 1, A - e, s.hookW - e], [1, 0, 0]) as unknown as Shape3D,
  ) as Shape3D;
  const bevel = draw([A + 1, -1]).lineTo([A - e - 1, -1]).lineTo([A + 1, e + 1]).close().sketchOnPlane('YZ', x0).extrude(x1 - x0) as unknown as Shape3D;
  body = body.cut(round).cut(bevel) as Shape3D;
  // Senklöcher durch die Platte (Achse x), Senkung vorne (Seite +x)
  for (const y of h.holeY) {
    const tool = sinkHoleZ(0, 0, 0, T).rotate(90, [0, 0, 0], [0, 1, 0]).translate([T, y, s.hookW / 2]) as Shape3D;
    body = body.cut(tool) as Shape3D;
  }
  return body;
}

// ---------------------------------------------------------------- Kabelclip

/**
 * Maße eines Kabelclips (Mitte des Schlauchrings im Ursprung, Kabelring bei +x):
 * - Schlauchring innen = Schlauch außen (der Schlauch gibt nach), Wand 6 % des Ø (2,4 … 3,6 mm), Öffnung nach −x.
 * - Kabelring innen = Kabel + 0,2 mm, Wand 25 % des Kabels (1,6 … 2,4 mm), Öffnung nach +x (nach außen).
 * - Öffnung zwischen den runden Enden: 80 % des Schlauchs bzw. des Kabels, damit der Clip einschnappt. Dehnung beim
 *   Aufspreizen (Überschlag gekrümmter Balken, ε ≈ Δ·t / (3π·r²)): Schlauchring 0,3–0,8 %, Kabelring höchstens ca. 1,6 %
 *   (vorher mit 70 % und Wand ab 2 mm bis 2,8 % – grenzwertig für PLA).
 * - Unten innen an beiden Ringen eine Fase CLIP_CHAMFER gegen den „Elefantenfuß“ der ersten Schicht.
 */
export function clipLayout(s: HolderSpec) {
  const R = s.hoseOD / 2;
  const t = Math.min(3.6, Math.max(2.4, 0.06 * s.hoseOD));
  const rc = (s.cableD + 0.2) / 2;
  const tc = Math.min(2.4, Math.max(1.6, 0.25 * s.cableD));
  const xc = R + t + rc; // Kabelring innen berührt den Schlauchring außen
  const gap = CLIP_OPEN * s.hoseOD, gapC = CLIP_OPEN * s.cableD;
  // halber Öffnungswinkel: Abstand der runden Enden (Mitte auf der Wandmitte, Radius = halbe Wand) = gap
  const a = Math.asin(Math.min(0.95, (gap + t) / (2 * R + t)));
  const b = Math.asin(Math.min(0.95, (gapC + tc) / (2 * rc + tc)));
  // äußerste Punkte: an der Öffnung reicht der Ring nur bis zu seinen Enden
  const x0 = -(R + t) * Math.cos(a), x1 = xc + (rc + tc) * Math.cos(b), y = R + t;
  return { R, t, rc, tc, xc, gap, gapC, a, b, x0, x1, width: x1 - x0, depth: 2 * y, W: HOLD.clipW as number };
}

/** Öffnung der Clip-Ringe im Verhältnis zum Ø, Fase unten innen, größtes Druckbett für die Anordnung */
export const CLIP_OPEN = 0.8;
export const CLIP_CHAMFER = 0.4;
export const CLIP_BED = 220;

/** Anzahl der Clips (ganze Zahl im erlaubten Bereich, auch wenn im Feld gerade etwas anderes steht) */
export const clipCount = (s: HolderSpec) => Math.min(HOLDER_LIMITS.count.clip[1], Math.max(1, Math.round(s.count)));

/**
 * Spalten und Reihen der Clips: möglichst quadratisch, aber höchstens CLIP_BED breit; wenn die Reihen zu tief werden, mehr
 * Spalten (solange sie passen). perBed = wie viele Clips auf ein Bett von CLIP_BED × CLIP_BED passen.
 */
export function clipGrid(s: HolderSpec) {
  const c = clipLayout(s), n = clipCount(s), g = HOLD.clipGap;
  const fit = (size: number) => Math.max(1, Math.floor((CLIP_BED + g) / (size + g)));
  const maxCols = fit(c.width), maxRows = fit(c.depth);
  let cols = Math.min(maxCols, Math.ceil(Math.sqrt(n)));
  while (cols < maxCols && Math.ceil(n / cols) > maxRows) cols++;
  cols = Math.min(cols, n);
  const rows = Math.ceil(n / cols);
  return { cols, rows, perBed: maxCols * maxRows, width: cols * c.width + (cols - 1) * g, depth: rows * c.depth + (rows - 1) * g };
}

/** Lage der Clips auf dem Druckbett (x, y der Schlauchring-Mitte), Mitte des Ganzen im Ursprung */
export function clipPlaces(s: HolderSpec): [number, number][] {
  const c = clipLayout(s), { cols, rows } = clipGrid(s);
  const px = c.width + HOLD.clipGap, py = c.depth + HOLD.clipGap;
  const ox = -c.x0 - c.width / 2; // Clip mittig um seine Breite
  return Array.from({ length: clipCount(s) }, (_, i) => [ox + ((i % cols) - (cols - 1) / 2) * px, ((rows - 1) / 2 - Math.floor(i / cols)) * py]);
}

/** Abmessungen aller Clips zusammen auf dem Bett */
export const clipBed = (s: HolderSpec) => clipGrid(s);

/** Bohrung r durch die Höhe h, unten mit 45°-Fase CLIP_CHAMFER (Kegelstumpf, unter das Bett verlängert) */
function bore(r: number, h: number, x: number, y: number): Shape3D {
  const c = CLIP_CHAMFER, e = 1;
  const cone = draw([0, -e])
    .hLineTo(r + c + e)
    .lineTo([r, c])
    .lineTo([0, c])
    .close()
    .sketchOnPlane('XZ')
    .revolve() as unknown as Shape3D;
  return cylZ(r, -e, h + e).fuse(cone).translate([x, y, 0]) as Shape3D;
}

/** Keil (Prisma, z −1 … h + 1) vom Mittelpunkt (cx, 0) in Richtung dir (±1 in x), halber Öffnungswinkel a, Reichweite r */
function wedge(cx: number, dir: number, a: number, r: number, h: number): Shape3D {
  const far = (r * 1.5) / Math.cos(a);
  return draw([cx, 0])
    .lineTo([cx + dir * far * Math.cos(a), far * Math.sin(a)])
    .lineTo([cx + dir * far * Math.cos(a), -far * Math.sin(a)])
    .close()
    .sketchOnPlane('XY', -1)
    .extrude(h + 2) as unknown as Shape3D;
}

/** Ein Kabelclip, flach auf dem Bett (z = 0 … Breite), Schlauchring um den Ursprung */
export function cableClip(s: HolderSpec): Shape3D {
  const c = clipLayout(s);
  const { R, t, rc, tc, xc, a, b, W } = c;
  const webH = Math.max(3, 1.2 * (rc + tc));
  let body = cylZ(R + t, 0, W)
    .fuse(cylZ(rc + tc, 0, W, xc, 0))
    .fuse(box(R + t / 2, xc, -webH / 2, webH / 2, 0, W)) as Shape3D;
  body = body.cut(bore(R, W, 0, 0)).cut(bore(rc, W, xc, 0)) as Shape3D;
  body = body.cut(wedge(0, -1, a, R + t, W)).cut(wedge(xc, 1, b, rc + tc, W)) as Shape3D;
  // Enden an den Öffnungen rund (Einführhilfe beim Aufschnappen): senkrechte Kanten der Schnittflächen
  const ends: [number, number, number][] = [];
  for (const sy of [1, -1]) {
    for (const r of [R, R + t]) ends.push([-r * Math.cos(a), sy * r * Math.sin(a), 0.45 * t]);
    for (const r of [rc, rc + tc]) ends.push([xc + r * Math.cos(b), sy * r * Math.sin(b), 0.45 * tc]);
  }
  for (const [x, y, f] of ends) {
    try {
      body = body.fillet(f, (e) => e.inDirection('Z').containsPoint([x, y, W / 2])) as Shape3D;
    } catch {
      /* Kante bleibt eckig */
    }
  }
  return body;
}

/** Kurzname und Dateiname */
export function holderName(s: HolderSpec, size: number): { code: string; file: string; long: string } {
  const f = (v: number) => (Math.round(v * 10) / 10).toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE');
  const cnt = s.count > 1 ? ` x${s.count}` : '';
  if (s.type === 'female') return { code: `Dock F${f(size)}${cnt}`, file: `Dock F${f(size)}${cnt}`, long: tr(`${s.count} × Kupplung F${f(size)} auf Wandplatte, für Stecker M${f(size)}`, `${s.count} × coupling F${f(size)} on wall plate, for plugs M${f(size)}`) };
  if (s.type === 'male') return { code: `Dock M${f(size)}${cnt}`, file: `Dock M${f(size)}${cnt}`, long: tr(`${s.count} × Stecker M${f(size)} auf Wandplatte, für Kupplungen F${f(size)}`, `${s.count} × plug M${f(size)} on wall plate, for couplings F${f(size)}`) };
  if (s.type === 'quiver') return { code: tr(`Köcher ${f(s.quiverD)}${cnt}`, `Quiver ${f(s.quiverD)}${cnt}`), file: tr(`Duesenkoecher ${f(s.quiverD)}x${f(s.quiverH)}${cnt}`, `Nozzle quiver ${f(s.quiverD)}x${f(s.quiverH)}${cnt}`), long: tr(`${s.count} × Röhre Ø${f(s.quiverD)} mm innen, ${f(s.quiverH)} mm hoch`, `${s.count} × tube Ø${f(s.quiverD)} mm inside, ${f(s.quiverH)} mm high`) };
  if (s.type === 'clip') return { code: tr(`Kabelclip ${f(s.hoseOD)}`, `Cable clip ${f(s.hoseOD)}`), file: tr(`Kabelclip ${f(s.hoseOD)}-${f(s.cableD)}${cnt}`, `Cable clip ${f(s.hoseOD)}-${f(s.cableD)}${cnt}`), long: tr(`${s.count} × für Schlauch Ø${f(s.hoseOD)} mm außen und Kabel Ø${f(s.cableD)} mm`, `${s.count} × for hose Ø${f(s.hoseOD)} mm outside and cable Ø${f(s.cableD)} mm`) };
  return { code: tr(`Haken ${f(s.hoseOD)}`, `Hook ${f(s.hoseOD)}`), file: tr(`Schlauchhaken ${f(s.hoseOD)}x${s.coils}`, `Hose hook ${f(s.hoseOD)}x${s.coils}`), long: tr(`für Schlauch Ø${f(s.hoseOD)} mm außen, ${s.coils} Windungen, ${f(s.hookW)} mm breit`, `for hose Ø${f(s.hoseOD)} mm outside, ${s.coils} coils, ${f(s.hookW)} mm wide`) };
}
