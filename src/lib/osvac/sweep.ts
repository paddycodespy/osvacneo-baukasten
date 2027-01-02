/**
 * Boden-Kehrdüse für HT50 mit Fußschieber: steht an der Wand auf dem Boden, Späne werden davor gekehrt und abgesaugt.
 * Vier Teile: Düse (Trichter mit Rückwand, unten offen, der Werkstattboden ist die Unterseite), Rohrmuffe mit dem Kanal
 * des Schiebers, Schieberplatte mit zwei Trittflächen und wahlweise ein loser Kamm als Gitter.
 *
 * Einbaulage: Boden z = 0, Wand y = −A, Rohrachse senkrecht durch den Ursprung, vorne +y. Die Platte gleitet entlang x,
 * von vorne gesehen liegt +x links. Gedruckt wird die Düse kopfüber auf dem Flansch (sweepBed), so braucht die breite
 * Öffnung keine Brücke; die Trichterseiten sind höchstens 45° geneigt.
 */
import { draw, makeLine, assembleWire, loft, type Drawing, type Shape3D, type Point } from 'replicad';
import { t, getLang } from '../i18n';
import { L, revolveProfile, type P2 } from './geom';
import { DEFAULT_GATE, box, cylZ, gateLayout, gateLower, sinkHole } from './gate';

/** ohne Gitter, mit Gitter, nur das Gitter (zum Nachrüsten: die Führungen sind immer an der Düse) */
export type SweepGrid = 'off' | 'with' | 'only';
export interface SweepSpec {
  /** lichte Breite der Öffnung */
  width: number;
  grid: SweepGrid;
  /** Spiel am Rohr je Seite */
  pipeGap: number;
}
export const DEFAULT_SWEEP: SweepSpec = { width: 236, grid: 'off', pipeGap: 0.4 };
export const SWEEP_LIMITS = { width: [150, 300], pipeGap: [0.1, 0.8] } as const;
/** Öffnung 25 mm hoch und tief, Flansch 9, Rückwand 3, Seiten 4 (waagerecht), Muffe 30 tief, Rohr Ø50 */
export const SWEEP = { pipe: 50, mouth: 25, flange: 9, back: 3, side: 4, depth: 30 } as const;
/** Schrauben: M3 × 14 mit Muttern im Flansch */
export const SWEEP_SCREW = 14;
/** Nut für die Moosgummi-Rundschnur Ø4: Grund, Außenwulst */
const NG = 28, NR = NG + 3;
/** Trittflächen: Dicke, Höhe, Tiefe der Ablage mit den Symbolen */
const PT = 6, PH = 42, SH = 15;
/** Gitter: Dicke, Luft, Höhe */
const KT = 4, KG = 0.3, KH = 33;

export function sweepLayout(s0: Partial<SweepSpec> = {}) {
  const s = { ...DEFAULT_SWEEP, ...s0 };
  const clamp = (v: number, [a, b]: readonly [number, number]) => Math.min(b, Math.max(a, v));
  s.width = clamp(s.width, SWEEP_LIMITS.width);
  s.pipeGap = clamp(s.pipeGap, SWEEP_LIMITS.pipeGap);
  // Kanal nur 0,2 mm höher als die Platte: sie liegt unten auf dem Flansch, oben drückt die Dichtlippe (0,4) 0,2 mm
  const gate = { ...DEFAULT_GATE, d: SWEEP.pipe, depth: SWEEP.depth, mount: 'none' as const, pipeGap: s.pipeGap, plateGap: 0.1 };
  const lay = gateLayout(gate), g = lay.g;
  const X = s.width / 2;
  /** Trichter: Seiten etwa 46° zur Waagerechten; mindestens 80 hoch, sonst stößt das Gitter beim Herausheben an */
  const U = Math.max(80, Math.round((X - g.Rm) / 0.95 / 0.2) * 0.2);
  const A = g.hy + 3, yB = -A + SWEEP.back, yF = yB + SWEEP.mouth;
  const zN = SWEEP.mouth + U, zT = zN + SWEEP.flange;
  /** Rückwand: bis hier volle Breite, darüber 45° bis ±72 */
  const zE = zT - 18 - (X + SWEEP.side - 72);
  /** Gitter: Rückseite, halbe Breite, Zahl der Zinken, lichte Weite */
  const ky = yF + 7 + KG, KX = X - 0.5, teeth = Math.round((s.width - 11) / 32.7) - 1;
  const gridGap = (2 * (KX - 5) - teeth * 4) / (teeth + 1);
  /** Platte: Enden in x bei „zu“ */
  const x1 = g.hx + 0.5 + 16, x0 = g.xs - 16;
  const holes: P2[] = [[60, zT - 16], [X - 10, zE - 14]];
  return { s, gate, lay, g, X, A, yB, yF, zN, zT, zE, ky, KX, teeth, gridGap, x0, x1, holes, treadTop: zT + PH, outer: 2 * (X + SWEEP.side) };
}
export type SweepLayout = ReturnType<typeof sweepLayout>;

const prism = (pts: P2[], plane: 'XY' | 'XZ' | 'YZ', at: number, h: number): Shape3D => {
  let d = draw(pts[0]);
  for (const q of pts.slice(1)) d = d.lineTo(q);
  return d.close().sketchOnPlane(plane, at).extrude(h) as unknown as Shape3D;
};

/** Querschnitt aus vier Ecken mit je 12 Punkten; Kreis: Ecken ohne gerade Stücke dazwischen (gleich viele Punkte) */
function ring(x: number, y0: number, y1: number, r: number, circle: boolean): P2[] {
  const K = 12, out: P2[] = [];
  const c: P2[] = [[x - r, y1 - r], [-x + r, y1 - r], [-x + r, y0 + r], [x - r, y0 + r]];
  for (let q = 0; q < 4; q++)
    for (let i = 0; i < K; i++) {
      const a = ((q + (circle ? (i + 0.5) / K : i / (K - 1))) * Math.PI) / 2;
      out.push([c[q][0] + r * Math.cos(a), c[q][1] + r * Math.sin(a)]);
    }
  return out;
}
const wireAt = (p: P2[], z: number) => assembleWire(p.map((q, i) => makeLine([...q, z] as Point, [...p[(i + 1) % p.length], z] as Point)));
const funnel = (top: P2[], z0: number, bottom: P2[], z1: number) => loft([wireAt(top, z0), wireAt(bottom, z1)], { ruled: true }) as Shape3D;

/** Düse in Einbaulage */
export function sweepBody(l: SweepLayout): Shape3D {
  const { g, X, A, yB, yF, zN, zT, zE, ky } = l;
  const { mouth: MH, back: WB, side: W, flange: FL } = SWEEP;
  const { cut: c, hx, hy, Rm } = g;
  const inner = funnel(ring(Rm + 0.05, -Rm - 0.05, Rm + 0.05, Rm + 0.05, true), zN + 0.01, ring(X, yB, yF, 6, false), MH);
  let h = funnel(ring(Rm + 3.5, -Rm - 3.5, Rm + 3.5, Rm + 3.5, true), zN + 0.01, ring(X + W, yB - WB, yF + 3, 9, false), MH);
  h = h.fuse(prism([[hx, -A], [hx, c - hx], [c - hy, hy], [-(c - hy), hy], [-hx, c - hx], [-hx, -A]], 'XY', zN, FL));
  // Rückwand, Seitenwangen (halten die Späne zusammen), verstärkte Vorderkante (unten im Druck 45°)
  h = h.fuse(prism([[X + W, 0], [X + W, zE], [72, zT - 18], [72, zT], [-72, zT], [-72, zT - 18], [-X - W, zE], [-X - W, 0]], 'XZ', A, -WB));
  for (const sx of [1, -1]) h = h.fuse(prism([[-A, 0], [26, 0], [26, 5], [-11, 42], [-A, 42]], 'YZ', sx > 0 ? X : -X - W, W));
  h = h.fuse(prism([[yF - 3, MH], [yF + 7, MH], [yF + 7, MH + 5], [yF, MH + 13], [yF - 3, MH + 13]], 'YZ', -X - W / 2, 2 * X + W));
  h = h.cut(inner).cut(box(-X, X, yB, 60, -1, MH + 0.01)).cut(cylZ(Rm, zN - 0.5, zT + 1));
  // Schrauben von oben, Muttern seitlich in Schlitze (hinten von der Wandseite)
  for (const x of [g.sx, -g.sx])
    for (const sy of [1, -1]) {
      const y = sy * g.sy;
      h = h.cut(cylZ(1.7, zN + 0.8, zT + 1, x, y)).cut(box(x - 2.9, x + 2.9, y - sy * 3.35, sy > 0 ? hy + 1 : -A - 1, zT - 5.8, zT - 3));
    }
  for (const sx of [1, -1]) for (const [x, z] of l.holes) h = h.cut(sinkHole(sx * x, z, yB, WB));
  // Gleitfläche: Rillen entlang der Gleitrichtung, 2 mm breite Leisten; um die Bohrung bleibt ein Ring stehen
  let grooves = box(-hx - 1, hx + 1, -28, -24, zT - 0.6, zT + 1);
  for (let y = -18; y <= 26; y += 6) grooves = grooves.fuse(box(-hx - 1, hx + 1, y - 4, y, zT - 0.6, zT + 1)) as Shape3D;
  h = h.cut(grooves.cut(cylZ(Rm + 2, zT - 2, zT + 2)).intersect(box(-hx - 1, hx + 1, -g.yC, g.yC, zT - 2, zT + 2)) as Shape3D);
  // Führungen für das Gitter an den Wangen, 8 mm hoch
  for (const sx of [1, -1]) h = h.fuse(prism([[sx * (X + 1), 0], [sx * (X - 4), 0], [sx * (X - 4), 4], [sx * X, 8], [sx * (X + 1), 8]], 'XZ', -(ky + KT + KG), -3));
  return h;
}

/**
 * Rohrmuffe mit Kanal, wie gedruckt (Muffe unten, im Einbau umgedreht): Unterteil des Schiebers, dazu in der Muffe eine
 * Nut für eine Moosgummi-Rundschnur Ø4 (oben 45°) und außen ein Wulst. Die Muffe liegt auf der Saugseite des Schiebers,
 * ohne Dichtung zöge sie auch bei geschlossenem Schieber Falschluft.
 */
export function sweepSocket(l: SweepLayout): Shape3D {
  const { Ro, Rs } = l.lay;
  const m = gateLower(l.gate, false).fuse(revolveProfile([Ro - 1, 6], [L(Ro, 6), L(NR, 6 + NR - Ro), L(NR, 15), L(Ro, 15 + NR - Ro), L(Ro - 1, 15 + NR - Ro)])) as Shape3D;
  return m.cut(revolveProfile([Rs - 1, 9], [L(NG, 9), L(NG, 13.5), L(Rs, 13.5 + NG - Rs), L(Rs - 1, 13.5 + NG - Rs)])) as Shape3D;
}

/** Schloss (Form wie bei der Klappe), 12,8 mm hoch, aufrecht für den Blick von vorne (rechts = −x, oben = −y) */
function lock(open: boolean, z: number): Shape3D {
  const k = 2, bw = 4.6 * k, bh = 3.4 * k, ro = 1.75 * k, ri = ro - 1.6;
  const yt = bh / 2, yc = yt + 0.9 * k + (open ? 1.3 * k : 0), legL = yt - 0.3 * k, legR = open ? yt + 0.7 * k : legL;
  const ex = (d: Drawing) => d.sketchOnPlane('XY', z).extrude(2).rotate(180, [0, 0, 0], [0, 0, 1]) as unknown as Shape3D;
  const body = draw([-bw / 2, -yt]).hLineTo(bw / 2).vLineTo(yt).hLineTo(-bw / 2).close();
  const bow = draw([-ro, legL]).vLineTo(yc).threePointsArcTo([ro, yc], [0, yc + ro]).vLineTo(legR).hLineTo(ri).vLineTo(yc).threePointsArcTo([-ri, yc], [0, yc + ri]).vLineTo(legL).close();
  return ex(body).fuse(ex(bow)) as Shape3D;
}

/** Schieberplatte flach (z = 0 Unterseite), Lage „zu“: Fenster bei x = −P, an beiden Enden eine Trittfläche */
export function sweepPlate(l: SweepLayout): Shape3D {
  const { g, x0, x1 } = l;
  const T = g.T, pw = g.pw, b0 = T + 2.5;
  let pl = box(x0, x1, -pw, pw, 0, T);
  // dicke Enden: Anschläge bei „zu“ und „auf“
  pl = pl.fuse(box(g.hx + 0.5, x1, -pw, pw, 0, b0)).fuse(box(x0, g.xs, -pw, pw, 0, b0));
  for (const [e, o] of [[x1, 1], [x0, -1]] as const) {
    const q = (a: number, z: number): P2 => [e - o * a, z];
    // Trittfläche, unten Kehle, oben Ablage mit 45° unterbaut, dazu drei Rippen
    pl = pl.fuse(prism([q(0, 0), q(0, PH), q(SH, PH), q(SH, PH - 2), q(PT, PH - 2 - (SH - PT)), q(PT, b0 + 7), q(PT + 2, b0 + 2.8), q(PT + 3.6, b0 + 1.2), q(PT + 7, b0), q(PT + 7, 0)], 'XZ', pw, -2 * pw)) as Shape3D;
    for (const y of [-pw, -3, pw - 6]) pl = pl.fuse(prism([q(PT - 1, 2), q(PT - 1, PH - 4), q(SH - 2, PH - 4), q(SH, b0), q(SH, 2)], 'XZ', -y, -6)) as Shape3D;
  }
  // Fenster, Kanten beidseitig angefast
  const win = revolveProfile([0, -0.01], [L(g.Rm + 0.6, -0.01), L(g.Rm, 0.59), L(g.Rm, T - 0.59), L(g.Rm + 0.6, T + 0.01), L(0, T + 0.01)]);
  pl = pl.cut(win.translate([-g.P, 0, 0]) as Shape3D);
  // auf der Ablage Schloss und Pfeil in Trittrichtung (zur Mitte)
  for (const [e, o, open] of [[x1, 1, false], [x0, -1, true]] as const) {
    const cx = e - o * (SH / 2), z = PH - 0.6;
    pl = pl.cut(lock(open, z).translate([cx, -5, 0]) as Shape3D);
    pl = pl.cut(prism([[cx - o * 5.5, 15], [cx, 20], [cx, 16.5], [cx + o * 5.5, 16.5], [cx + o * 5.5, 13.5], [cx, 13.5], [cx, 10]], 'XY', z, 2));
  }
  return pl;
}

/** Gitter in Einbaulage: senkrechte Zinken bis auf den Boden, oben Steg mit Griffleiste */
export function sweepGrid(l: SweepLayout): Shape3D {
  const { ky, KX, teeth, gridGap } = l;
  const top = SWEEP.mouth;
  let k = box(-KX, KX, ky, ky + KT, top, KH).fuse(box(-KX + 8, KX - 8, ky, ky + KT + 5, KH - 4, KH)) as Shape3D;
  for (const sx of [1, -1]) k = k.fuse(box(sx * (KX - 5), sx * KX, ky, ky + KT, 0, top + 1)) as Shape3D;
  for (let i = 0; i < teeth; i++) {
    const x = -KX + 5 + gridGap * (i + 1) + 4 * i;
    k = k.fuse(box(x, x + 4, ky, ky + KT, 0, top + 1)) as Shape3D;
  }
  return k;
}

/** Lage auf dem Druckbett: Düse kopfüber, davor (−y, zur Kamera) Muffe und Platte, davor flach das Gitter; only: nur das Gitter */
export function sweepBed(l: SweepLayout) {
  const only = l.s.grid === 'only', hy = l.g.hy, row = -(2 * hy + 12);
  const socket: [number, number, number] = [-80, row, 0];
  const plate: [number, number, number] = [42, row, 0];
  const grid: [number, number, number] = [0, only ? KH / 2 : row - hy - 9, 0];
  const width = only ? 2 * l.KX : Math.max(l.outer / 2, 42 + l.x1) + Math.max(l.outer / 2, 80 + NR);
  const depth = only ? KH : l.A - (l.s.grid === 'with' ? grid[1] - KH : row - hy);
  return {
    socket, plate, grid, width, depth,
    body: (sh: Shape3D) => sh.rotate(180, [0, 0, 0], [1, 0, 0]).translate([0, 0, l.zT]) as Shape3D,
    gridFlat: (sh: Shape3D) => sh.translate([0, -l.ky, 0]).rotate(90, [0, 0, 0], [1, 0, 0]).translate(grid) as Shape3D,
  };
}

/** Kurztext für Kopfzeile, Dateiname und Download */
export function sweepName(s: SweepSpec) {
  const f = (v: number) => (Math.round(v * 10) / 10).toLocaleString(getLang() === 'en' ? 'en-GB' : 'de-DE');
  const w = f(s.width);
  const only = s.grid === 'only';
  return {
    code: only ? t(`Gitter · ${w} mm`, `Grille · ${w} mm`) : `HT50 · ${w} mm`,
    file: only ? t(`Kehrduese Gitter ${w}`, `Floor sweep grille ${w}`) : `${t('Kehrduese', 'Floor sweep')} HT50 ${w}${s.grid === 'with' ? t(' mit Gitter', ' with grille') : ''}`,
    long: only
      ? t(`Nur das Gitter für die Kehrdüse mit ${w} mm breiter Öffnung`, `Only the grille for the floor sweep with a ${w} mm wide opening`)
      : t(`Kehrdüse für HT50 mit Fußschieber, Öffnung ${w} × ${SWEEP.mouth} mm, ${s.grid === 'with' ? 'mit' : 'ohne'} Gitter`, `Floor sweep for HT50 with foot-operated gate, opening ${w} × ${SWEEP.mouth} mm, ${s.grid === 'with' ? 'with' : 'without'} grille`),
  };
}
