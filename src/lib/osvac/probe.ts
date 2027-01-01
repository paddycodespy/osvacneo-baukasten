/**
 * Probestücke zum Einstellen der Passung (eigener Download im Schritt Download, wie die Lippendichtung).
 * Nur die Stellen, auf die es bei der Passung ankommt, mit wenig Material:
 * - Bajonett-Ring der Kupplung: die unteren 18 mm der Kupplung (Einführkanäle, Nut, Rastnasen, Dichtnut), auf dem Boden
 *   stehend wie im Adapter.
 * - Bajonett-Ring des Steckers: die vorderen 16 mm des Steckers mit den Nasen, Spitze oben (wie bei den Schlauch- und
 *   Stutzen-Adaptern, ohne Druckhilfe).
 * - Drehring (druckoptimiert oder wie im Original): beide Ringe wie im Adapter, unten ein Sockel statt des Schlauchteils,
 *   oben ein Bund zum Anfassen statt der Kupplung bzw. des Gehäuses.
 * - Rohrteil am Stutzen: das Rohrteil des Stutzen-Adapters ohne Anschluss von osVAC neo.
 * - Kugelgelenk des Saugrüssels: zwei Glieder.
 * - Geräteanschluss einer Freiform (aufgesteckt oder eingesteckt): Muffe bzw. Zapfen mit Fase, Rippen und Anschlagring,
 *   ohne Übergang und Formstücke; die Seite zum Adapter liegt auf dem Bett.
 * Auf jedem Stück steht das Spiel, damit sich mehrere Versuche unterscheiden lassen.
 * Lokales System je Stück: Achse z, unten z = 0 (der Export legt jedes Objekt einzeln aufs Druckbett).
 */
import { makeCylinder, type Shape3D } from 'replicad';
import { t as tr } from '../i18n';
import type { OsvacParams } from './params';
import { femaleRing } from './female';
import { maleTube } from './male';
import { swivelPrintTop, swivelPrintBottom, swivelPrintProfile, swivelOuter, swivelInner, swivelInnerPts, slipRingGapMax, INNER_BELOW_OUTER, SWIVEL_PRINT } from './hose';
import { revolveProfile, L } from './geom';
import { textOnCylinder, textWidth } from './text';
import { TEXT } from './grip';
import type { PipeSpec } from './machine';
import { planFree, type FreeSpec } from './freeform';
import { jointDims, trunkLink } from './trunk';

/**
 * Probestück: Kupplung (F) oder Stecker (M) der Größe d, Drehring (S) für Schlauch d (housed: im Gehäuse des Steckers,
 * orig: in der Form des Originals, sonst druckoptimiert), Rohrteil (P) am Stutzen
 */
export type ProbeRef =
  | { t: 'F'; d: number }
  | { t: 'M'; d: number }
  | { t: 'S'; d: number; housed: boolean; orig?: boolean }
  | { t: 'P'; pipe: PipeSpec }
  /** zwei Glieder des Saugrüssels (Kugelgelenk), Durchgang d, Klemmung grip */
  | { t: 'R'; d: number; grip: number }
  /** Geräteanschluss einer Freiform (Muffe oder Zapfen an Ende B bzw. C) */
  | { t: 'D'; free: FreeSpec; end: 'B' | 'C' };

export interface ProbeSpec {
  items: ProbeRef[];
}

/** Höhe der Bajonett-Ringe: Kupplung von unten bis über die Rastnasen (−17,3) und Einlaufschrägen, Stecker bis über die Nasen (−22) */
export const PROBE = { femaleH: 18, maleH: 16, base: 6, collar: 8 };

const dKeys = new WeakMap<object, string>();
/** FNV-1a, 32 Bit, als Hex */
function hash(t: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

/** Eindeutiger Schlüssel (Auswahl in der Oberfläche, doppelte Stücke weglassen) */
export function probeKey(r: ProbeRef): string {
  if (r.t === 'P') return `P${JSON.stringify(r.pipe)}`;
  if (r.t === 'D') {
    // Freiform-Aufbau kann groß sein (Kontur mit Bild): Schlüssel je Objekt nur einmal bilden, als kurzer Hash
    let k = dKeys.get(r);
    if (!k) dKeys.set(r, (k = `D${r.end}${hash(JSON.stringify(r.free))}`));
    return k;
  }
  if (r.t === 'R') return `R${r.d}/${r.grip}`;
  if (r.t === 'S') return `S${r.d}${r.housed ? 'g' : ''}${r.orig ? 'o' : ''}`;
  return `${r.t}${r.d}`;
}

const n = (v: number) => (Math.round(v * 100) / 100).toLocaleString('de-DE');
/** Zahl in der Schrift auf dem Stück: immer mit Punkt wie auf den Teilen im Original (F34.5); die Wörter folgen der Sprache */
const nl = (v: number) => String(Math.round(v * 100) / 100);

/** Kurzname für Dateinamen und Liste */
export function probeCode(r: ProbeRef): string {
  if (r.t === 'D') return `Geraeteanschluss ${r.end}`;
  if (r.t === 'R') return `Gelenk ${n(r.d)} Klemmung ${n(r.grip)}`;
  if (r.t === 'P') return `Rohrteil ${n(r.pipe.d1Inner)}-${n(r.pipe.d2Inner)}x${n(r.pipe.length)}`;
  if (r.t === 'S') return `Drehring H${n(r.d)}${r.housed ? ' Gehaeuse' : ''}${r.orig ? ' Original' : ''}`;
  return `${r.t}${n(r.d)}`;
}

/** Reihenfolge in Liste und Datei: Kupplungen, Stecker (je nach Größe), Drehringe, Rohrteile */
export function sortProbes(list: ProbeRef[]): ProbeRef[] {
  const order = { R: -1, F: 0, M: 1, S: 2, P: 3, D: 4 } as const;
  return [...list].sort((a, b) => order[a.t] - order[b.t] || ('d' in a && 'd' in b ? a.d - b.d : 0));
}

const cylZ = (r: number, z0: number, z1: number) => makeCylinder(r, z1 - z0, [0, 0, z0], [0, 0, 1]) as unknown as Shape3D;

/** Text außen auf dem Zylinder r, Grundlinie z; zu lang für den Bogen: nur der zweite Teil (das Spiel), sonst gar nicht */
function label(body: Shape3D, r: number, z: number, parts: [string, string], arc: number, deg = 90): Shape3D {
  const size = TEXT.small;
  for (const text of [parts.join(' '), parts[1]]) {
    if (textWidth(text, size) > arc) continue;
    const tool = textOnCylinder(r, { text, size, centerDeg: deg, baselineZ: z }, 0.4);
    return tool ? (body.cut(tool) as Shape3D) : body;
  }
  return body;
}

/** Bajonett-Ring der Kupplung: unten z = 0, oben 18 mm (Einführkanäle offen) */
export function femaleProbe(p: OsvacParams): Shape3D {
  const H = p.femaleHeight;
  const rFo = p.femaleDiameterOuter / 2;
  const ring = femaleRing(p, { text: false }).intersect(cylZ(rFo + 1, -H - 1, -H + PROBE.femaleH)).translate([0, 0, H]) as Shape3D;
  // Grundlinie über der 1-mm-Fase unten; Schrift außen, die Kanäle liegen innen
  return label(ring, rFo, 2, [`F${nl(p.femaleDiameterInner)}`, tr(`Spiel ${nl(p.maleFemaleGapSize)}`, `Clearance ${nl(p.maleFemaleGapSize)}`)], Math.PI * rFo);
}

/**
 * Bajonett-Ring des Steckers: Spitze oben, unten z = 0 (Schnittfläche auf dem Bett). Schrift im Band unter den Nasen
 * (beim Stecker zwischen Schnitt und Nasen 6 mm frei, ringsum).
 */
export function maleProbe(p: OsvacParams): Shape3D {
  const H = p.maleHeight;
  const rMo = p.maleDiameterOuter / 2;
  const cut = -H + PROBE.maleH;
  const tube = maleTube(p, { text: false })
    .intersect(cylZ(rMo + p.bajonettNaseDicke + 1, -H - 1, cut))
    .rotate(180, [0, 0, 0], [1, 0, 0])
    .translate([0, 0, cut]) as Shape3D;
  return label(tube, rMo, 1, [`M${nl(p.maleDiameterInner)}`, tr(`Spiel ${nl(p.maleFemaleGapSize)}`, `Clearance ${nl(p.maleFemaleGapSize)}`)], Math.PI * rMo);
}

/**
 * Sockel unter dem Ring am Schlauchteil: folgt dessen Unterseite (die drei letzten Punkte des Profils, absolut:
 * außen am Konus, Fuß des Konus, an der Bohrung), wo im Adapter der Schlauchteil ansetzt, und reicht bis z0. Oben flach
 * wäre falsch: Die Flanschspitze des anderen Rings reicht tiefer als der flache Teil der Unterseite.
 */
function baseUnder(under: [number, number][], z0: number): Shape3D {
  const [[xo, zo], [x1, z1], [xi, zi]] = under;
  const e = 0.01; // etwas in den Ring hinein, damit der Slicer verschmilzt
  return revolveProfile([xi, zi + e], [L(x1, z1 + e), L(xo, zo + e), L(xo, z0), L(xi, z0)]);
}

/** Spiel am Drehring, mit dem das Probestück gebaut wird (wie im Adapter begrenzt) */
export function probeSwivelGap(p: OsvacParams, housed: boolean, orig: boolean): number {
  return Math.min(p.slipRingGapSize, orig ? slipRingGapMax(p.generalMaterialWidth, housed) : SWIVEL_PRINT.gapMax);
}

/**
 * Drehring wie im Original: Außenring (an der Kupplung bzw. im Gehäuse) mit Bund, Innenring (am Schlauchteil, 1,367 mm
 * tiefer wie im Stapel) mit Sockel. Rückgabe in Einbaulage verschoben: unten z = 0.
 */
function swivelProbeOriginal(p: OsvacParams, housed: boolean): { top: Shape3D; bottom: Shape3D } {
  const rH = p.hoseDiameterInner / 2;
  const W = p.generalMaterialWidth;
  const g = probeSwivelGap(p, housed, true);
  const pts = swivelInnerPts(rH, W, housed, g).map(([x, z]): [number, number] => [x, z - INNER_BELOW_OUTER]);
  const outer = Math.max(...pts.map(([x]) => x)) - rH;
  const low = Math.min(...pts.map(([, z]) => z));
  const collar = housed ? W - 1.2 : W;
  const z0 = low - PROBE.base;
  const ring = (r0: number, r1: number, za: number, zb: number) => revolveProfile([r0, za], [L(r1, za), L(r1, zb), L(r0, zb)]);
  const top = swivelOuter(p, housed).fuse(ring(rH, rH + collar, -0.01, PROBE.collar)) as Shape3D;
  // swivelInnerPts endet mit außen am Konus, Fuß des Konus (q12), Bohrung
  let bottom = swivelInner(p, housed).translate([0, 0, -INNER_BELOW_OUTER]).fuse(baseUnder(pts.slice(-3) as [number, number][], z0)) as Shape3D;
  bottom = label(bottom, rH + outer, z0 + 1, [`H${nl(p.hoseDiameterInner)}`, tr(`Drehring ${nl(g)}`, `Swivel ${nl(g)}`)], Math.PI * (rH + outer));
  return { top: top.translate([0, 0, -z0]) as Shape3D, bottom: bottom.translate([0, 0, -z0]) as Shape3D };
}

/**
 * Drehring (druckoptimiert): beide Ringe in Einbaulage. Unter dem unteren Ring ein Sockel (Platz des Schlauchteils), auf
 * dem oberen ein Bund von 5 mm (Platz der Kupplung bzw. des Gehäuses) zum Anfassen. Der Sockel ist so breit wie die
 * Hülse des unteren Rings, der Bund so breit wie die Oberkante des oberen Rings.
 * Rückgabe in Einbaulage verschoben: unten z = 0.
 */
export function swivelProbe(p: OsvacParams, housed: boolean, orig = false): { top: Shape3D; bottom: Shape3D } {
  if (orig) return swivelProbeOriginal(p, housed);
  const rH = p.hoseDiameterInner / 2;
  const W = p.generalMaterialWidth;
  const g = probeSwivelGap(p, housed, false);
  const prof = swivelPrintProfile(W, housed, g);
  const outer = Math.max(...prof.bottom.map(([x]) => x));
  const low = Math.min(...prof.bottom.map(([, z]) => z));
  const collar = housed ? W - 1.2 : W;
  const z0 = low - PROBE.base;
  const ring = (r0: number, r1: number, za: number, zb: number) => revolveProfile([r0, za], [L(r1, za), L(r1, zb), L(r0, zb)]);
  const top = swivelPrintTop(p, housed).fuse(ring(rH, rH + collar, -0.01, PROBE.collar)) as Shape3D;
  // prof.bottom endet mit außen am Konus, Fuß des Konus, Bohrung (x ab Bohrung)
  const under = prof.bottom.slice(-3).map(([x, z]): [number, number] => [rH + x, z]);
  let bottom = swivelPrintBottom(p, housed).fuse(baseUnder(under, z0)) as Shape3D;
  bottom = label(bottom, rH + outer, z0 + 1, [`H${nl(p.hoseDiameterInner)}`, tr(`Drehring ${nl(g)}`, `Swivel ${nl(g)}`)], Math.PI * (rH + outer));
  return { top: top.translate([0, 0, -z0]) as Shape3D, bottom: bottom.translate([0, 0, -z0]) as Shape3D };
}

/**
 * Glied des Saugrüssels mit Durchgang und Klemmung außen am Napf. Erhaben (0,4 mm) statt graviert: Der Napfrand dehnt sich
 * beim Aufdrücken, eine Gravur würde ihn dort schwächen.
 */
export function linkProbe(d: number, grip: number): Shape3D {
  const j = jointDims(d, grip), body = trunkLink(j);
  const tool = textOnCylinder(j.ro + 0.2, { text: `Ø${nl(d)} ${nl(grip)}`, size: TEXT.small, centerDeg: 270, baselineZ: 0.8 }, 0.5);
  return tool ? (body.fuse(tool) as Shape3D) : body;
}

/** Außenradius eines Probestücks (Abstand auf dem Druckbett) */
export function probeRadius(p: OsvacParams, r: ProbeRef): number {
  if (r.t === 'F') return p.femaleDiameterOuter / 2;
  if (r.t === 'M') return p.maleDiameterOuter / 2 + p.bajonettNaseDicke;
  if (r.t === 'S') return r.d / 2 + p.generalMaterialWidth; // beide Bauarten: nichts reicht weiter als Schlauch + Wand
  if (r.t === 'R') return 2 * jointDims(r.d, r.grip).ro + 3;
  if (r.t === 'D') return Math.max(10, ...planFree(r.free).bodies.filter((q) => q.device?.end === r.end).map((q) => q.device!.r)) + 1;
  return Math.max(r.pipe.d1Inner, r.pipe.d2Inner) / 2 + Math.max(r.pipe.wall, 2) + 1;
}
