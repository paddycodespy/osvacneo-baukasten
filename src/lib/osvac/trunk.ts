/**
 * Saugrüssel: Kette aus Kugelgelenk-Gliedern, die in jeder Stellung stehen bleibt.
 *
 * Glied (Achse z, gedruckt mit dem Napf unten, Mund auf dem Druckbett):
 *  - oben eine Kugelzone Rb von −β bis +φ (oben flach abgeschnitten),
 *  - darunter direkt die Außenkugel des Napfs (Knick bei −β, dort etwa 45° nach außen),
 *  - unten der Napf: Innenkugel Rs = Rb − Übermaß, Mund bei −θ unter dem Äquator, ungeschlitzt (das Übermaß klemmt die
 *    Kugel, der Napf weitet sich beim Aufdrücken um den kleinen Hinterschnitt Rs·(1 − cos θ)),
 *  - innen durchgehend Ø d; über der Napfkugel (ab φ + α = 40°) ein 45°-Kegel auf Ø d.
 * Schwenkwinkel je Gelenk α = β − θ. Alle Überhänge ≤ 40°, stützenfrei.
 *
 * Kette: Anschluss A (Napf) ← Kugel Glied 1 … Napf Glied n → Kugel des Endstücks B.
 * Anschluss A: Kupplung oder Stecker (oben, wie gedruckt) mit Napf unten, wahlweise mit Schelle für eine runde Säule
 * (Rohr liegt dann quer neben der Säule, der Rüssel geht zur Seite); oder Rohrteil für einen Stutzen (unten) mit Napf
 * oben. Endstück B: Düse, Trichter, Bohrhaube, offenes Rohr, Stecker oder Kupplung, jeweils mit Kugel.
 *
 * Lokale Systeme: jede Funktion liefert das Teil so, wie es auf dem Druckbett steht (unten z = 0), Achse z durch x = y = 0.
 * Rotationsprofile mit Ring-Querschnitt: Punktreihenfolge wie hier, umgekehrt entsteht ein umgestülpter Körper
 * (BRepCheck meldet ihn gültig, Booleans gehen aber schief).
 */
import { draw, drawCircle, makeCylinder, makeBox, loft, assembleWire, makeLine, type Shape3D, type Drawing } from 'replicad';
import { t as tr } from '../i18n';
import { revolveProfile, L, A, type Seg, type P2 } from './geom';
import { textOnCylinder, engrave } from './text';

const rad = (g: number) => (g * Math.PI) / 180;

export type TrunkA = 'female' | 'male' | 'machine';
export type TrunkB = 'funnel' | 'hood' | 'half' | 'nozzle' | 'pipe' | 'male' | 'female';
export type TrunkNozzle = 'round' | 'crevice' | 'bent' | 'wide' | 'upholstery';

export interface TrunkSpec {
  /** Durchgang innen (mm) */
  d: number;
  /** Anzahl der Glieder */
  count: number;
  /** Übermaß der Kugel im Napf (radial, mm): Haltekraft der Gelenke */
  fit: number;
  a: TrunkA;
  /** Schelle für eine runde Säule am Anschluss (nur Kupplung/Stecker) */
  clamp: boolean;
  /** Durchmesser der Säule; 0 = noch nicht eingetragen */
  column: number;
  /** freie Luft zwischen Säule und Rohr bzw. Kupplung (engste Stelle) */
  clampGap: number;
  b: TrunkB;
  /** Trichter: Durchmesser der Öffnung */
  funnelD: number;
  /** Bohrhaube: Loch für den Bohrer (die Haube wird so groß wie nötig) */
  hole: number;
  /** Nut für eine Bürstenleiste am Rand von Trichter und Bohrhaube */
  brush: boolean;
  /** offenes Rohr: Länge unter der Kugel */
  pipeLen: number;
  /** Stecker bzw. Kupplung am Endstück: Größe von osVAC neo */
  bD: number;
  /** Düse: Art (Maße der Öffnung wie die Vorlage der Saugdüse) und Länge */
  nozzleKind: TrunkNozzle;
  nozzleLength: number;
}

export const DEFAULT_TRUNK: TrunkSpec = {
  d: 25,
  count: 10,
  fit: 0.15,
  a: 'female',
  clamp: false,
  column: 0,
  clampGap: 12,
  b: 'funnel',
  funnelD: 80,
  hole: 60,
  brush: false,
  pipeLen: 50,
  bD: 32,
  nozzleKind: 'crevice',
  nozzleLength: 150,
};

export const TRUNK_LIMITS = {
  d: [15, 40],
  count: [1, 30],
  fit: [0, 0.4],
  column: [45, 150],
  clampGap: [9, 120],
  funnelD: [50, 150],
  hole: [40, 100],
  pipeLen: [15, 150],
  bD: [15, 60],
  nozzleLength: [60, 300],
} as const;

export const TRUNK_A_LABELS: Record<TrunkA, string> = {
  get female() { return tr('Kupplung', 'Coupling'); },
  get male() { return tr('Stecker', 'Plug'); },
  get machine() { return tr('Stutzen', 'Port'); },
};
export const TRUNK_B_LABELS: Record<TrunkB, string> = {
  get funnel() { return tr('Trichter', 'Funnel'); },
  get hood() { return tr('Bohrhaube', 'Drill hood'); },
  get half() { return tr('Halbe Haube', 'Half hood'); },
  get nozzle() { return tr('Düse', 'Nozzle'); },
  get pipe() { return tr('Rohr', 'Pipe'); },
  get male() { return tr('Stecker', 'Plug'); },
  get female() { return tr('Kupplung', 'Coupling'); },
};

// ---------------------------------------------------------------- Glied

export const SEG = {
  /** Schwenkwinkel je Gelenk */
  alpha: 20,
  /** Mund unter dem Äquator des Napfs (Hinterschnitt) */
  theta: 10,
  /** Kugel oben flach abgeschnitten */
  phi: 20,
  /** Wand am Hals (zwischen Bohrung und Kugel am tiefsten Punkt) */
  neckWall: 2,
  /** Napfkugel bis hier, dann 45° auf den Durchgang (= φ + α) */
  top: 40,
  /** Fase am Mund innen (Einführung, gegen den breiten ersten Layer) und außen */
  chIn: 0.8,
  chOut: 0.4,
};

export interface SegLayout {
  d: number;
  r0: number;
  Rb: number;
  Rs: number;
  Rso: number;
  /** Teilung der Kette: Napfmitte bis Kugelmitte eines Glieds */
  L: number;
  beta: number;
  /** Mund bis Napfmitte */
  hm: number;
  /** Höhe eines Glieds */
  height: number;
  wall: number;
}

/** Kugel: groß genug für die Wand am Hals und dafür, dass die Napfkugel bei φ + α noch weiter als der Durchgang ist. */
export const ballR = (d: number) => {
  const beta = SEG.alpha + SEG.theta;
  return Math.max((d / 2 + SEG.neckWall) / Math.cos(rad(beta)), d / 2 / Math.cos(rad(SEG.top)) + 0.6);
};

export function segLayout(d: number, fit: number): SegLayout {
  const beta = SEG.alpha + SEG.theta;
  const wall = d <= 28 ? 2.2 : 2.4;
  const Rb = ballR(d);
  const Rs = Rb - fit;
  const Rso = Rs + wall;
  // Napfmitte so tief, dass der tiefste Punkt der Kugel (−β) genau auf der Außenkugel des Napfs liegt
  const Lk = Rb * Math.sin(rad(beta)) + Math.sqrt(Rso * Rso - (Rb * Math.cos(rad(beta))) ** 2);
  const hm = Rs * Math.sin(rad(SEG.theta));
  const height = hm + Lk + Rb * Math.sin(rad(SEG.phi));
  return { d, r0: d / 2, Rb, Rs, Rso, L: Lk, beta, hm, height, wall };
}

/** Napf innen, Mund bei z = 0: Startpunkt am Mund (nach der Fase), dann Napfkugel bis 40°, 45° auf den Durchgang. */
function socketInner(g: SegLayout) {
  const { Rs, hm, r0 } = g;
  const c = SEG.chIn;
  const mouth: P2 = [Rs * Math.cos(rad(SEG.theta)) + c, 0];
  const chEnd: P2 = [Math.sqrt(Rs * Rs - (hm - c) ** 2), c];
  const q: P2 = [Rs * Math.cos(rad(SEG.top)), hm + Rs * Math.sin(rad(SEG.top))];
  const bore: P2 = [r0, q[1] + (q[0] - r0)];
  return { mouth, chEnd, q, bore, zBore: bore[1] };
}

/** Napf außen am Mund: Fase, Punkt auf der Napfkugel */
function socketOuter(g: SegLayout) {
  const rMo = Math.sqrt(g.Rso * g.Rso - g.hm * g.hm);
  return { start: [rMo - SEG.chOut, 0] as P2, ch: [rMo, SEG.chOut] as P2 };
}

/**
 * Außenseite des Napfs über dem Äquator: senkrechtes Band Rso (dort steht die Schrift), dann 45° nach innen bis zum
 * tiefsten Punkt der Kugel (−β). Der Mund des nächsten Glieds bleibt beim Schwenken bis α frei (wie mit der Kugel).
 */
export function segBand(g: SegLayout) {
  const zB = g.hm + g.L;
  const pr = g.Rb * Math.cos(rad(g.beta)), pz = zB - g.Rb * Math.sin(rad(g.beta));
  const zK = pz - (g.Rso - pr); // Ende des Bands
  return { z0: g.hm, z1: zK, pr, pz };
}

/** Schrift am Glied: Durchgang und Klemmung, Zahlen mit Punkt */
export const segLabel = (g: SegLayout, fit: number) => `Ø${g.d} ${Math.round(fit * 100) / 100}`;

/** Ein Glied, Mund auf dem Druckbett. label: Gravur auf dem Band (ohne Schriftart: keine). */
export function segment(g: SegLayout, label?: string): Shape3D {
  const { Rb, r0, hm, L: Lk } = g;
  const zB = hm + Lk; // Kugelmitte
  const zTop = zB + Rb * Math.sin(rad(SEG.phi));
  const o = socketOuter(g);
  const i = socketInner(g);
  const b = segBand(g);
  const body = revolveProfile(o.start, [
    L(...o.ch),
    A(g.Rso, hm, 0, hm), // Napfkugel bis zum Äquator
    L(g.Rso, b.z1), // Band
    L(b.pr, b.pz), // 45° zum Knick
    A(Rb * Math.cos(rad(SEG.phi)), zTop, 0, zB), // Kugelzone
    L(r0, zTop),
    L(...i.bore),
    L(...i.q),
    A(...i.chEnd, 0, hm),
    L(...i.mouth),
  ]);
  if (!label) return body;
  const size = Math.min(3.5, (b.z1 - b.z0) * 0.5);
  return engrave(body, [textOnCylinder(g.Rso, { text: label, size, centerDeg: 0, baselineZ: (b.z0 + b.z1) / 2 - 0.36 * size }, 0.4)]);
}

// ---------------------------------------------------------------- Kugel an Endstücken

/** Kugel mit Hals rn nach unten: Kugelmitte zB, Hals bis z0 hinunter. Voller Rotationskörper (ohne Bohrung). */
function ballSolid(g: SegLayout, rn: number, z0: number, zB: number): Shape3D {
  const zLow = zB - Math.sqrt(g.Rb ** 2 - rn ** 2);
  const zTop = zB + g.Rb * Math.sin(rad(SEG.phi));
  const neck = zLow - z0 > 1e-3 ? [L(rn, zLow)] : [];
  return revolveProfile([0, Math.min(z0, zLow)], [L(rn, Math.min(z0, zLow)), ...neck, A(g.Rb * Math.cos(rad(SEG.phi)), zTop, 0, zB), L(0, zTop)]);
}
/** Kugelmitte bis Oberkante, Kugelmitte bis zum Hals */
export const ballAbove = (g: SegLayout) => g.Rb * Math.sin(rad(SEG.phi));
export const ballBelow = (g: SegLayout, rn: number) => Math.sqrt(g.Rb ** 2 - rn ** 2);
/** Hals unter der Kugel: so dick wie die Wand am Glied */
export const neckR = (g: SegLayout) => g.r0 + SEG.neckWall;

const cylZ = (r: number, z0: number, z1: number, x = 0, y = 0) => makeCylinder(r, z1 - z0, [x, y, z0], [0, 0, 1]) as unknown as Shape3D;

/** Höhe des umgekehrten Kugelstücks bis zum Anschluss (siehe invertedBall) */
export function invertedBallLayout(g: SegLayout, rIn: number, rOut: number, neck = 4) {
  const rn = neckR(g);
  const zB = ballAbove(g);
  const zNeck = zB + ballBelow(g, rn) + neck;
  const zEnd = zNeck + Math.max(Math.abs(rOut - rn), Math.abs(rIn - g.r0), 1);
  return { rn, zB, zNeck, zEnd };
}

/**
 * Kugel umgekehrt auf dem Druckbett (flache Oberseite unten bei z = 0), Hals nach oben, dann 45°-Übergang auf
 * (rIn, rOut) bei zEnd. Für Endstücke mit Kupplung oder Stecker oben.
 */
export function invertedBall(g: SegLayout, rIn: number, rOut: number): Shape3D {
  const { rn, zB, zNeck, zEnd } = invertedBallLayout(g, rIn, rOut);
  const solid = ballSolid(g, rn, -(zNeck - zB) - 0.01, 0).rotate(180, [0, 0, 0], [1, 0, 0]).translate([0, 0, zB]) as Shape3D;
  const cone = revolveProfile([g.r0, zNeck], [L(rn, zNeck), L(rOut, zEnd), L(rIn, zEnd)]);
  return solid.cut(cylZ(g.r0, -1, zNeck + 1)).fuse(cone) as Shape3D;
}

/**
 * Stützscheibe für ein Endstück, das auf der flachen Oberseite seiner Kugel steht (schmaler Ring): flache Scheibe um
 * die Kugel, 0,3 mm Luft zur Kugel, mit sechs dünnen Stegen am Boden angebunden; nach dem Druck abbrechen.
 */
export function ballSupport(g: SegLayout): Shape3D {
  const H = 2;
  const zB = ballAbove(g);
  const rAt = (z: number) => Math.sqrt(g.Rb ** 2 - (zB - z) ** 2);
  const ri = rAt(H) + 0.3, ro = g.Rb + 14;
  let s = revolveProfile([ri, 0], [L(ro, 0), L(ro, H), L(ri, H)]);
  const rFace = g.Rb * Math.cos(rad(SEG.phi));
  for (let k = 0; k < 6; k++) s = s.fuse((makeBox([rFace - 1.2, -0.4, 0], [ri + 1, 0.4, 0.4]) as unknown as Shape3D).rotate(60 * k + 30, [0, 0, 0], [0, 0, 1])) as Shape3D;
  return s;
}
export const ballSupportR = (g: SegLayout) => g.Rb + 14;

/** Kugel aufrecht oben auf einem Hals, der bei z0 beginnt (Bohrung r0 ganz durch). zB: Kugelmitte. */
function uprightBall(g: SegLayout, z0: number, zB: number): Shape3D {
  return ballSolid(g, neckR(g), z0, zB).cut(cylZ(g.r0, z0 - 1, zB + g.Rb + 1)) as Shape3D;
}

/**
 * Kugel für die Düse in deren Freiform-Rahmen: Oberseite der Kugel bei z = 0 (liegt auf dem Druckbett), Hals nach
 * unten (−z) bis zStart, wo die Formstücke der Düse beginnen. Außen = Durchgang + 2 mm (Wand der Düse).
 */
export function nozzleBall(g: SegLayout, zStart: number): Shape3D {
  return ballSolid(g, neckR(g), zStart, -ballAbove(g)).cut(cylZ(g.r0, zStart - 1, 1)) as Shape3D;
}

// ---------------------------------------------------------------- Anschluss A

export const CLAMP = {
  width: 30,
  /** Spalt und Laschen: Lasche mit dem Schraubenkopf (Senkung + 4 mm darunter), Lasche mit der Mutter, Höhe */
  gap: 4,
  earHead: 9.5,
  earNut: 15,
  earH: 18,
  /** Spiel an der Säule (auf den Radius) */
  play: 0.3,
  /** Nut innen für einen Gummistreifen (z. B. Stück Fahrradschlauch) */
  rubberDepth: 0.8,
  rubberMargin: 4,
  /** Steg: zwei Rippen, Dicke und Höhe am Rohr (bis zum Übergang auf die Kupplung) */
  rib: 8,
  ribH: 36,
  /** Zylinderkopfschraube M5 (ISO 4762): Bohrung, Senkung für den Kopf (Ø8,5 × 5) */
  screwHole: 5.5,
  headD: 9.2,
  headDepth: 5.5,
  /**
   * Mutter M5 DIN 985 (SW 8, 5 hoch): Schlitz von oben, so breit wie die Schlüsselweite und so dick wie die Mutter,
   * innen in der Lasche (nutFar = Abstand der inneren Mutterfläche von der Außenseite): das Schraubenende bleibt in
   * der Lasche verborgen.
   */
  nutSW: 8.3,
  nutT: 5.4,
  nutFar: 11.5,
};
/** Wand des Rings: wächst ab Ø100 mit */
export const clampWall = (col: number) => Math.max(6, Math.round(col * 0.06 * 2) / 2);
/** kleinster Abstand zwischen Säule und Rohr/Kupplung: Ringwand + 3 mm Luft */
export const clampGapMin = (col: number) => clampWall(col || 60) + 3;
/**
 * Schraubenlänge M5 (Länge unter dem Kopf, auf 5 mm aufgerundet): Lasche unter dem Kopf, Spalt, bis zur Mutter,
 * Mutter samt Klemmring (5 mm), 1,5 mm Überstand. Kürzer als der Weg bis zur Außenseite der Mutter-Lasche.
 */
export const clampScrew = () => Math.ceil((CLAMP.earHead - CLAMP.headDepth + CLAMP.gap + CLAMP.earNut - CLAMP.nutFar + 5 + 1.5) / 5) * 5;

export interface AnchorLayout {
  /** Unterkante des Anschlusses von osVAC neo (Kupplung/Stecker sitzt darüber) */
  zPort: number;
  /** Beginn des 45°-Übergangs */
  zCone: number;
  /** Mitte der Säule (y < 0) und des Rings (z), Ring außen */
  yc: number;
  zc: number;
  RoS: number;
}

/**
 * Anschluss mit Kupplung oder Stecker: Napf unten (Mund auf dem Bett), Rohr, 45°-Übergang auf (rIn, rOut) des
 * Anschlusses bei zPort. rPort: größter Außenradius des Anschlusses (für den Abstand der Schelle).
 */
export function anchorLayout(g: SegLayout, rIn: number, rOut: number, s: TrunkSpec, rPort: number): AnchorLayout {
  // mit Schelle: Rohr so lang, dass die Rippen zur Schelle hoch genug sind (der Schlauch zieht oben an der Kupplung)
  const clamp = s.clamp && s.column > 0;
  const zCone = Math.max(socketInner(g).zBore + 4, clamp ? CLAMP.ribH : 0);
  const zPort = zCone + Math.max(Math.abs(rOut - g.Rso), Math.abs(rIn - g.r0), 1);
  const RoS = s.column / 2 + CLAMP.play + clampWall(s.column);
  const yc = -(Math.max(rPort, g.Rso) + s.clampGap + s.column / 2);
  return { zPort, zCone, yc, zc: RoS, RoS };
}

/** Vollkörper außen und innen des Anschlusses (Kupplung/Stecker), getrennt, damit die Schelle innen frei bleibt. */
function anchorRevolve(g: SegLayout, lay: AnchorLayout, rIn: number, rOut: number): { outer: Shape3D; inner: Shape3D } {
  const o = socketOuter(g);
  const i = socketInner(g);
  const outer = revolveProfile([0, 0], [L(...o.start), L(...o.ch), A(g.Rso, g.hm, 0, g.hm), L(g.Rso, lay.zCone), L(rOut, lay.zPort), L(0, lay.zPort)]);
  const inner = revolveProfile([0, -1], [L(i.mouth[0], -1), L(...i.mouth), L(...i.chEnd), A(...i.q, 0, g.hm), L(...i.bore), L(g.r0, lay.zCone), L(rIn, lay.zPort), L(rIn, lay.zPort + 1), L(0, lay.zPort + 1)]);
  return { outer, inner };
}

export function anchorBody(g: SegLayout, lay: AnchorLayout, rIn: number, rOut: number): Shape3D {
  const r = anchorRevolve(g, lay, rIn, rOut);
  return r.outer.cut(r.inner) as Shape3D;
}

/**
 * Schelle neben dem Rohr (Säulenachse = x, steht auf dem Bett), mit Steg aus zwei Rippen zum Rohr. Das Säulenloch hat
 * oben eine Spitze (Tropfenform, druckbar), dort liegt auch der Spalt. Zylinderkopfschraube M5 quer durch die Laschen,
 * der Kopf versenkt auf der Seite weg vom Rohr, die Mutter (DIN 985) in einem Schlitz in der Lasche zum Rohr hin; Kopf
 * und Schraubenende verschwinden in den Laschen. Innen eine flache Nut für einen Gummistreifen.
 */
export function clampBody(g: SegLayout, lay: AnchorLayout, s: TrunkSpec, rIn: number, rOut: number): Shape3D {
  const W = CLAMP.width;
  const Ri = s.column / 2 + CLAMP.play;
  const { yc, zc, RoS } = lay;
  const c45 = Math.SQRT1_2;
  const onX = (dr: Drawing, w = W) => dr.sketchOnPlane('YZ', -w / 2).extrude(w) as Shape3D;
  const poly = (pts: P2[]) => {
    let d = draw(pts[0]);
    for (const q of pts.slice(1)) d = d.lineTo(q);
    return d.close();
  };
  let ring = onX(drawCircle(RoS).translate(yc, zc));
  const t = zc - RoS * c45;
  ring = ring.fuse(onX(poly([[yc - RoS * c45, zc - RoS * c45], [yc - RoS * c45 + t, 0], [yc + RoS * c45 - t, 0], [yc + RoS * c45, zc - RoS * c45]]))) as Shape3D;
  const { gap, earHead, earNut, earH } = CLAMP;
  // Laschen über der Spitze des Säulenlochs, als ein Block. Bei großen Säulen ragt die Spitze über den Ring; dann ist der
  // Block so breit, dass ihre 45°-Dächer ganz in ihm liegen (sonst schneiden sie Schlitze zwischen Ring und Lasche). Die
  // zusätzliche Breite geht nach außen: Senkung für den Kopf tiefer, Mutter bleibt am selben Abstand vom Spalt
  const ce = clampEars(s.column, RoS);
  const zE = zc + ce.base, zEar1 = zE + earH;
  const yHead = yc - gap / 2 - earHead; // Kopf-Auflage + Senkung wie bei schmaler Lasche
  const yH = Math.min(yHead, yc - ce.w), yN = Math.max(yc + gap / 2 + earNut, yc + ce.w); // Außenseiten
  ring = ring.fuse(onX(poly([[yH, zc], [yN, zc], [yN, zEar1], [yH, zEar1]]))) as Shape3D;
  // Steg: zwei Rippen an den Rändern der Schelle, bis unter den Übergang
  // Rippen vom Bett bis zum Übergang auf die Kupplung; die Ecke an der Schelle liegt im Ring (Rest fällt mit dem
  // Säulenloch weg), oben waagerecht: druckbar ohne Stützen
  const zWeb = Math.min(lay.zCone, zc + RoS * 0.9);
  const rib = (x0: number) => poly([[yc, 0], [0, 0], [0, zWeb], [yc + RoS * 0.3, zWeb]]).sketchOnPlane('YZ', x0).extrude(CLAMP.rib) as Shape3D;
  ring = ring.fuse(rib(-W / 2)).fuse(rib(W / 2 - CLAMP.rib)) as Shape3D;
  // Ebene 'XZ' hat die Normale −y: sketchOnPlane('XZ', −y) liegt bei y, extrude(−t) geht nach +y
  // Säulenloch in Tropfenform und Nut für den Gummistreifen (auch tropfenförmig)
  const drop = (r: number, w: number) => onX(drawCircle(r).translate(yc, zc), w).fuse(onX(poly([[yc - r * c45, zc + r * c45], [yc, zc + r * Math.SQRT2], [yc + r * c45, zc + r * c45]]), w)) as Shape3D;
  ring = ring.cut(drop(Ri, W + 2)) as Shape3D;
  ring = ring.cut(drop(Ri + CLAMP.rubberDepth, W - 2 * CLAMP.rubberMargin)) as Shape3D;
  // Spalt
  ring = ring.cut(onX(poly([[yc - gap / 2, zc], [yc + gap / 2, zc], [yc + gap / 2, zEar1 + 1], [yc - gap / 2, zEar1 + 1]]), W + 2)) as Shape3D;
  // Schraube quer (y), Bohrung und Senkung in Tropfenform (druckbar)
  const zS = zE + earH / 2;
  const tearHole = (r: number, ya: number, yb: number) =>
    (makeCylinder(r, yb - ya, [0, ya, zS], [0, 1, 0]) as unknown as Shape3D).fuse(poly([[-r * c45, zS + r * c45], [0, zS + r * Math.SQRT2], [r * c45, zS + r * c45]]).sketchOnPlane('XZ', -ya).extrude(-(yb - ya)) as Shape3D) as Shape3D;
  ring = ring.cut(tearHole(CLAMP.screwHole / 2, yH - 1, yN + 1)) as Shape3D;
  ring = ring.cut(tearHole(CLAMP.headD / 2, yH - 1, yHead + CLAMP.headDepth)) as Shape3D;
  // Mutter: Schlitz von oben, Ecke unten (Flanken 30°), so dick wie die Mutter, innen in der Lasche
  const hr = CLAMP.nutSW / Math.sqrt(3);
  const yNut = yc + gap / 2 + earNut - CLAMP.nutFar;
  const nut = poly([[0, zS - hr], [CLAMP.nutSW / 2, zS - hr / 2], [CLAMP.nutSW / 2, zEar1 + 1], [-CLAMP.nutSW / 2, zEar1 + 1], [-CLAMP.nutSW / 2, zS - hr / 2]]);
  ring = ring.cut(nut.sketchOnPlane('XZ', -yNut).extrude(-CLAMP.nutT) as Shape3D) as Shape3D;
  // Rohr innen frei halten
  return ring.cut(anchorRevolve(g, lay, rIn, rOut).inner) as Shape3D;
}

/**
 * Laschen der Schelle: Unterkante (über der Ringmitte) über Ring und Spitze des Säulenlochs; Breite des Sockels (halbe),
 * bei der die Außenseite des Rings an der Sockelkante höher liegt als das Dach der Spitze.
 */
export function clampEars(col: number, RoS: number) {
  const Ri = col / 2 + CLAMP.play;
  const peak = Ri * Math.SQRT2;
  const base = Math.max(RoS, peak + 1.5);
  // von der schmaleren Lasche (Kopfseite) aus; an der Sockelkante mindestens 2 mm Material über dem Dach der Spitze
  let w = CLAMP.gap / 2 + Math.min(CLAMP.earHead, CLAMP.earNut);
  while (w < RoS - 1 && Math.sqrt(RoS * RoS - w * w) < peak - w + 2) w += 0.5;
  return { base, w };
}

/** Größe der Schelle auf dem Bett (für die Anordnung): y von … bis, Höhe */
export function clampExtent(lay: AnchorLayout, col: number) {
  return { y0: lay.yc - lay.RoS, height: lay.zc + clampEars(col, lay.RoS).base + CLAMP.earH };
}

/** Stutzen: Napf oben (Mund oben bei z = 0), darunter Rohr bis −depth; Übergang und Rohrteil hängen darunter. */
export function socketUpLayout(g: SegLayout) {
  return { depth: socketInner(g).zBore + 3 };
}
export function socketUp(g: SegLayout): Shape3D {
  const { depth } = socketUpLayout(g);
  const o = socketOuter(g);
  const i = socketInner(g);
  const outer = revolveProfile([0, 0], [L(...o.start), L(...o.ch), A(g.Rso, g.hm, 0, g.hm), L(g.Rso, depth), L(0, depth)]);
  const inner = revolveProfile([0, -1], [L(i.mouth[0], -1), L(...i.mouth), L(...i.chEnd), A(...i.q, 0, g.hm), L(...i.bore), L(g.r0, depth + 1), L(0, depth + 1)]);
  return outer.cut(inner).rotate(180, [0, 0, 0], [1, 0, 0]) as Shape3D; // Mund oben bei z = 0, Rohr bis −depth
}

// ---------------------------------------------------------------- Endstücke

export const HOOD = {
  /** Wand der Hauben (dünn: das Endstück hängt ganz vorne am Rüssel) */
  wall: 1.8,
  /** Krempe auf dem Druckbett */
  brim: 8,
  brimH: 2.4,
  /** Kragen ums Bohrloch: Dicke, Höhe über der Haube (oben rund) */
  collarT: 2,
  collarH: 10,
  /** Bürstennut wie an den Düsen: 2 breit, 4 tief, Rand darum */
  brushW: 2,
  brushD: 4,
  brushRim: 6,
};
const TS = () => HOOD.wall * Math.SQRT2; // senkrechte Dicke der 45°-Wand

/** Griffnase an der Krempe */
function tab(rOut: number, a: number): Shape3D {
  const w = 16, len = 14;
  const s = draw([rOut - 4, -w / 2]).lineTo([rOut + len - w / 2, -w / 2]).threePointsArcTo([rOut + len - w / 2, w / 2], [rOut + len, 0]).lineTo([rOut - 4, w / 2]).close();
  return (s.sketchOnPlane('XY').extrude(HOOD.brimH) as Shape3D).rotate(a, [0, 0, 0], [0, 0, 1]);
}

/** Rand mit Bürstennut (offen nach unten), um r = R (Innenkante der Öffnung) */
function brushRim(R: number): { add: Shape3D; cut: Shape3D } {
  const H = HOOD.brushD + 2;
  const r1 = R + HOOD.brushRim;
  const add = revolveProfile([R - 0.5, 0], [L(r1, 0), L(r1, H), L(R - 0.5, H)]);
  const g0 = R + (HOOD.brushRim - HOOD.brushW) / 2;
  // Nut oben spitz (45°): keine waagerechte Decke, druckt ohne Stützen; der Rücken der Bürste sitzt auf den Schrägen
  const w = HOOD.brushW;
  const cut = revolveProfile([g0, -1], [L(g0 + w, -1), L(g0 + w, HOOD.brushD - w / 2), L(g0 + w / 2, HOOD.brushD), L(g0, HOOD.brushD - w / 2)]);
  return { add, cut };
}

export function funnelLayout(g: SegLayout, D: number) {
  const R = D / 2;
  const zi = R - g.r0; // Innenkegel 45° erreicht den Durchgang
  const zB = zi + TS() + 6 + ballBelow(g, neckR(g));
  return { R, zi, zB, height: zB + ballAbove(g), radius: R + HOOD.brim, tab: 14 };
}

/** Trichter: Rand unten (Krempe auf dem Bett), 45°-Wand, Kugel mittig oben. */
export function funnel(g: SegLayout, D: number, brush: boolean): Shape3D {
  const { R, zi, zB } = funnelLayout(g, D);
  const ts = TS();
  const rn = neckR(g);
  let s = revolveProfile([R, 0], [L(R + HOOD.brim, 0), L(R + HOOD.brim, HOOD.brimH), L(R + ts - HOOD.brimH, HOOD.brimH), L(rn, R + ts - rn), L(0, R + ts - rn), L(0, 0)]);
  s = s.fuse(ballSolid(g, rn, zi, zB)).fuse(tab(R + HOOD.brim, 0)) as Shape3D;
  const b = brush ? brushRim(R) : null;
  if (b) s = s.fuse(b.add) as Shape3D;
  s = s.cut(revolveProfile([0, -1], [L(R, -1), L(R, 0), L(g.r0, zi), L(g.r0, zB + g.Rb), L(0, zB + g.Rb)])) as Shape3D;
  if (b) s = s.cut(b.cut) as Shape3D;
  return s;
}

/** Bohrhaube: kleinster Radius, damit der Napf des letzten Glieds neben den Kragen ums Loch passt */
export function hoodLayout(g: SegLayout, hole: number) {
  const rh = hole / 2;
  const rn = neckR(g);
  const R = Math.ceil(rh + HOOD.collarT + 1 + g.Rso + rn - 1.5);
  const ts = TS();
  const H = R - rh; // Innenhöhe bis zum Loch (45°)
  const xp = R - rn + 1.5; // Stutzen mit Kugel möglichst weit außen
  const zB = R - xp + ts + 8 + ballBelow(g, rn);
  return { rh, R, H, xp, zB, height: Math.max(zB + ballAbove(g), H + ts + HOOD.collarH), radius: R + HOOD.brim, tab: 14 };
}

/**
 * Bohrhaube: Ringhaube mit Loch in der Mitte (der Bohrer geht durch), Kragen mit runder Oberkante ums Loch, Kugel
 * seitlich auf einem senkrechten Stutzen am Rand. Rand unten auf dem Bett.
 */
export function hood(g: SegLayout, hole: number, brush: boolean): Shape3D {
  const { rh, R, H, xp, zB } = hoodLayout(g, hole);
  const ts = TS();
  const ct = HOOD.collarT, ch = HOOD.collarH;
  let s = revolveProfile([R, 0], [L(rh, H), L(rh, H + ts), L(rh + ts, H), L(R + ts - HOOD.brimH, HOOD.brimH), L(R + HOOD.brim, HOOD.brimH), L(R + HOOD.brim, 0)]);
  // Kragen, oben rund
  const zc = H + ts + ch - ct / 2;
  s = s.fuse(revolveProfile([rh, H], [L(rh, zc), { t: 'M', p: [rh + ct, zc], m: [rh + ct / 2, zc + ct / 2] }, L(rh + ct, H)])) as Shape3D;
  // Stutzen mit Kugel (Naht des Rotationskörpers nicht in die Naht der Haube legen)
  s = s.fuse(ballSolid(g, neckR(g), 0.5, zB).rotate(90, [0, 0, 0], [0, 0, 1]).translate([xp, 0, 0])) as Shape3D;
  s = s.fuse(tab(R + HOOD.brim, 180)) as Shape3D;
  const b = brush ? brushRim(R) : null;
  if (b) s = s.fuse(b.add) as Shape3D;
  // innen frei: Raum unter der Haube, Bohrung des Stutzens, Loch
  s = s.cut(revolveProfile([rh, -1], [L(R + 0.01, -1), L(R + 0.01, 0), L(rh, R - rh)])) as Shape3D;
  s = s.cut(cylZ(g.r0, -1, zB + g.Rb + 5, xp, 0)) as Shape3D;
  s = s.cut(cylZ(rh, -1, H + ts + ch + 5)) as Shape3D;
  if (b) s = s.cut(b.cut) as Shape3D;
  return s;
}

/**
 * Halbe Haube als schlanker Saugschuh: die Öffnung unten ist eine Sichel um den Bohrer (Innenradius = halber Ausschnitt,
 * 120°, Enden rund), so tief, dass ihre Fläche etwa das 2,5-Fache des Durchgangs hat: die Luft wird an der Öffnung
 * kaum langsamer als im Rüssel. Von der Sichel geht die Wand ohne Kanten (Regelfläche) auf den runden Hals hinter der
 * Sichel über, nirgends flacher als 45° (druckbar), oben die Kugel. Unten eine schmale Krempe (Halt auf dem Bett).
 */
export const HALF = { angle: 120, wall: 1.6, flange: 3, flangeH: 1.6, n: 96, areaFactor: 2.5 };

export function halfLayout(g: SegLayout, hole: number) {
  const rh = hole / 2;
  const th = rad(HALF.angle);
  // Tiefe der Sichel: (θ/2)·(ro² − rh²) = Faktor · π r0², dazu die Fläche der runden Enden ≈ vernachlässigt
  const ro = Math.sqrt(rh * rh + (2 * HALF.areaFactor * Math.PI * g.r0 * g.r0) / th);
  const t = ro - rh;
  const xc = rh + t / 2 + 2; // Mitte des Halses: über der Mitte der Sichel, etwas nach hinten
  return { rh, ro, t, th, xc };
}

/** Umriss der Sichel (gegen den Uhrzeigersinn, Start hinten bei Winkel 0), um d nach außen versetzt, n Punkte */
function crescent(rh: number, ro: number, th: number, d: number, n: number): P2[] {
  const rc = (ro - rh) / 2 + d, rm = (rh + ro) / 2; // runde Enden
  const a2 = th / 2;
  const segs: { len: number; at: (u: number) => P2 }[] = [];
  const arc = (r: number, a0: number, a1: number) => ({ len: Math.abs(a1 - a0) * r, at: (u: number): P2 => [r * Math.cos(a0 + (a1 - a0) * u), r * Math.sin(a0 + (a1 - a0) * u)] });
  const cap = (aC: number, b0: number, b1: number) => ({ len: Math.abs(b1 - b0) * rc, at: (u: number): P2 => [rm * Math.cos(aC) + rc * Math.cos(b0 + (b1 - b0) * u), rm * Math.sin(aC) + rc * Math.sin(b0 + (b1 - b0) * u)] });
  segs.push(arc(ro + d, 0, a2));
  segs.push(cap(a2, a2, a2 + Math.PI));
  segs.push(arc(rh - d, a2, -a2));
  segs.push(cap(-a2, -a2 + Math.PI, -a2 + 2 * Math.PI));
  segs.push(arc(ro + d, -a2, 0));
  const total = segs.reduce((x, q) => x + q.len, 0);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    let L0 = (i / n) * total;
    for (const q of segs) {
      if (L0 <= q.len + 1e-9) { pts.push(q.at(q.len ? L0 / q.len : 0)); break; }
      L0 -= q.len;
    }
  }
  return pts;
}

/** Kreis um (xc, 0), gegen den Uhrzeigersinn, Start bei Winkel 0 (nach hinten), n Punkte (je Punkt der Sichel einer) */
const circlePts = (xc: number, r: number, n: number): P2[] => Array.from({ length: n }, (_, i) => [xc + r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)] as P2);

function polyWire(pts: P2[], z: number) {
  const p3 = pts.map(([x, y]) => [x, y, z] as [number, number, number]);
  return assembleWire(p3.map((p, i) => makeLine(p, p3[(i + 1) % p3.length])));
}

/** Höhe des Übergangs: größter waagerechter Weg eines Punkts von der Sichel zum Kreis (45°) + 2 mm */
function halfRise(g: SegLayout, hole: number) {
  const L = halfLayout(g, hole);
  const a = crescent(L.rh, L.ro, L.th, HALF.wall, HALF.n), b = circlePts(L.xc, neckR(g), HALF.n);
  return Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1]))) + 2;
}

export function halfHoodLayout(g: SegLayout, hole: number) {
  const L = halfLayout(g, hole);
  const H = halfRise(g, hole);
  const zB = H + 3 + ballBelow(g, neckR(g));
  const f = crescent(L.rh, L.ro, L.th, HALF.wall + HALF.flange, 48);
  const xs = f.map((p) => p[0]), ys = f.map((p) => p[1]);
  return { ...L, H, zB, height: zB + ballAbove(g), box: [Math.min(...xs), Math.max(...xs, L.xc + g.Rb), Math.min(...ys), Math.max(...ys)] as [number, number, number, number] };
}

export function halfHood(g: SegLayout, hole: number): Shape3D {
  const L = halfHoodLayout(g, hole);
  const n = HALF.n, H = L.H;
  const rn = neckR(g);
  const outer = loft([polyWire(crescent(L.rh, L.ro, L.th, HALF.wall, n), 0), polyWire(circlePts(L.xc, rn, n), H)], { ruled: true }) as unknown as Shape3D;
  // innen: über das Bett hinaus und bis über den Hals verlängert (gleiche Neigung), damit keine Flächen zusammenfallen
  const ci = crescent(L.rh, L.ro, L.th, 0, n), ki = circlePts(L.xc, g.r0, n);
  const ext = (k: number) => ci.map((p, i): P2 => [p[0] + (ki[i][0] - p[0]) * k, p[1] + (ki[i][1] - p[1]) * k]);
  const inner = loft([polyWire(ext(-1 / H), -1), polyWire(ext(1 + 1 / H), H + 1)], { ruled: true }) as unknown as Shape3D;
  // Krempe: Ring um die Sichel, unten auf dem Bett, überlappt die Wand
  const fo = crescent(L.rh, L.ro, L.th, HALF.wall + HALF.flange, n), fi = crescent(L.rh, L.ro, L.th, HALF.wall / 2, n);
  const polyD = (pts: P2[]) => {
    let d = draw(pts[0]);
    for (const p of pts.slice(1)) d = d.lineTo(p);
    return d.close();
  };
  const flange = polyD(fo).cut(polyD(fi)).sketchOnPlane('XY').extrude(HALF.flangeH) as Shape3D;
  let s = outer.fuse(flange).fuse(ballSolid(g, rn, H - 0.01, L.zB).translate([L.xc, 0, 0])) as Shape3D;
  s = s.cut(inner).cut(cylZ(g.r0, H - 1, L.zB + g.Rb + 1, L.xc, 0)) as Shape3D;
  return s;
}

/** Offenes Rohr: Rohrende unten auf dem Bett, Kugel oben. */
export function openPipe(g: SegLayout, len: number): Shape3D {
  const rn = neckR(g);
  const zB = len + ballBelow(g, rn);
  const tube = revolveProfile([g.r0, 0], [L(rn - 0.4, 0), L(rn, 0.4), L(rn, len + 1), L(g.r0, len + 1)]);
  return tube.fuse(uprightBall(g, len - 0.5, zB)) as Shape3D;
}
export const pipeHeight = (g: SegLayout, len: number) => len + ballBelow(g, neckR(g)) + ballAbove(g);

/** Querschnitt des Durchgangs im Verhältnis zu einem anderen Innen-Ø (Engstelle) */
export const areaRatio = (d: number, other: number) => (d * d) / (other * other);

/** Kugel aufrecht auf einem Anschluss (Stecker unten): 45° von (rIn, rOut) bei z = 0 auf den Hals, Hals, Kugel. */
export function ballOnPortLayout(g: SegLayout, rIn: number, rOut: number) {
  const rn = neckR(g);
  const h = Math.max(Math.abs(rOut - rn), Math.abs(rIn - g.r0), 1);
  const zB = h + 4 + ballBelow(g, rn);
  return { h, zB, height: zB + ballAbove(g) };
}
export function ballOnPort(g: SegLayout, rIn: number, rOut: number): Shape3D {
  const { h, zB } = ballOnPortLayout(g, rIn, rOut);
  const cone = revolveProfile([rIn, 0], [L(rOut, 0), L(neckR(g), h), L(g.r0, h)]);
  return cone.fuse(uprightBall(g, h - 0.01, zB)) as Shape3D;
}
