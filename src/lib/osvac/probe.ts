/**
 * Probestücke zum Einstellen der Passung (eigener Download im Schritt Download, wie die Lippendichtung).
 * Nur die Stellen, auf die es bei der Passung ankommt, mit wenig Material:
 * - Bajonett-Ring der Kupplung: die unteren 18 mm der Kupplung (Einführkanäle, Nut, Rastnasen, Dichtnut), auf dem Boden
 *   stehend wie im Adapter.
 * - Bajonett-Ring des Steckers: die vorderen 16 mm des Steckers mit den Nasen, Spitze oben (wie bei den Schlauch- und
 *   Stutzen-Adaptern, ohne Druckhilfe).
 * - Drehring (druckoptimiert): beide Ringe wie im Adapter, unten ein Sockel statt des Schlauchteils, oben ein Bund zum
 *   Anfassen statt der Kupplung bzw. des Gehäuses.
 * - Muffe am Stutzen: das Rohrteil des Stutzen-Adapters ohne Anschluss von osVAC neo.
 * Auf jedem Stück steht das Spiel, damit sich mehrere Versuche unterscheiden lassen.
 * Lokales System je Stück: Achse z, unten z = 0 (der Export legt jedes Objekt einzeln aufs Druckbett).
 */
import { makeCylinder, type Shape3D } from 'replicad';
import type { OsvacParams } from './params';
import { femaleRing } from './female';
import { maleTube } from './male';
import { swivelPrintTop, swivelPrintBottom, swivelPrintProfile, SWIVEL_PRINT } from './hose';
import { revolveProfile, L } from './geom';
import { textOnCylinder, textWidth } from './text';
import { TEXT } from './grip';
import type { PipeSpec } from './machine';

/** Probestück: Kupplung (F) oder Stecker (M) der Größe d, Drehring (S) für Schlauch d, Muffe (P) am Stutzen */
export type ProbeRef = { t: 'F'; d: number } | { t: 'M'; d: number } | { t: 'S'; d: number; housed: boolean } | { t: 'P'; pipe: PipeSpec };

export interface ProbeSpec {
  items: ProbeRef[];
}

/** Höhe der Bajonett-Ringe: Kupplung von unten bis über die Rastnasen (−17,3) und Einlaufschrägen, Stecker bis über die Nasen (−22) */
export const PROBE = { femaleH: 18, maleH: 16, base: 6, collar: 5 };

/** Eindeutiger Schlüssel (Auswahl in der Oberfläche, doppelte Stücke weglassen) */
export function probeKey(r: ProbeRef): string {
  if (r.t === 'P') return `P${JSON.stringify(r.pipe)}`;
  if (r.t === 'S') return `S${r.d}${r.housed ? 'g' : ''}`;
  return `${r.t}${r.d}`;
}

const n = (v: number) => (Math.round(v * 100) / 100).toLocaleString('de-DE');

/** Kurzname für Dateinamen und Liste */
export function probeCode(r: ProbeRef): string {
  if (r.t === 'P') return `Muffe ${n(r.pipe.d2Inner)}-${n(r.pipe.d1Inner)}x${n(r.pipe.length)}`;
  if (r.t === 'S') return `Drehring H${n(r.d)}${r.housed ? ' Gehaeuse' : ''}`;
  return `${r.t}${n(r.d)}`;
}

/** Reihenfolge in Liste und Datei: Kupplungen, Stecker (je nach Größe), Drehringe, Muffen */
export function sortProbes(list: ProbeRef[]): ProbeRef[] {
  const order = { F: 0, M: 1, S: 2, P: 3 } as const;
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
  return label(ring, rFo, 2, [`F${n(p.femaleDiameterInner)}`, `Spiel ${n(p.maleFemaleGapSize)}`], Math.PI * rFo);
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
  return label(tube, rMo, 1, [`M${n(p.maleDiameterInner)}`, `Spiel ${n(p.maleFemaleGapSize)}`], Math.PI * rMo);
}

/**
 * Drehring (druckoptimiert): beide Ringe in Einbaulage. Unter dem unteren Ring ein Sockel (Platz des Schlauchteils), auf
 * dem oberen ein Bund von 5 mm (Platz der Kupplung bzw. des Gehäuses) zum Anfassen. Der Sockel ist so breit wie die
 * Hülse des unteren Rings, der Bund so breit wie die Oberkante des oberen Rings.
 * Rückgabe in Einbaulage verschoben: unten z = 0.
 */
export function swivelProbe(p: OsvacParams, housed: boolean): { top: Shape3D; bottom: Shape3D } {
  const rH = p.hoseDiameterInner / 2;
  const W = p.generalMaterialWidth;
  const g = Math.min(p.slipRingGapSize, SWIVEL_PRINT.gapMax);
  const prof = swivelPrintProfile(W, housed, g);
  const outer = Math.max(...prof.bottom.map(([x]) => x));
  const low = Math.min(...prof.bottom.map(([, z]) => z));
  const collar = housed ? W - 1.2 : W;
  const z0 = low - PROBE.base;
  const ring = (r0: number, r1: number, za: number, zb: number) => revolveProfile([r0, za], [L(r1, za), L(r1, zb), L(r0, zb)]);
  const top = swivelPrintTop(p, housed).fuse(ring(rH, rH + collar, -0.01, PROBE.collar)) as Shape3D;
  let bottom = swivelPrintBottom(p, housed).fuse(ring(rH, rH + outer, z0, -prof.below + 0.01)) as Shape3D;
  bottom = label(bottom, rH + outer, z0 + 1, [`H${n(p.hoseDiameterInner)}`, `Drehring ${n(g)}`], Math.PI * (rH + outer));
  return { top: top.translate([0, 0, -z0]) as Shape3D, bottom: bottom.translate([0, 0, -z0]) as Shape3D };
}

/** Außenradius eines Probestücks (Abstand auf dem Druckbett) */
export function probeRadius(p: OsvacParams, r: ProbeRef): number {
  if (r.t === 'F') return p.femaleDiameterOuter / 2;
  if (r.t === 'M') return p.maleDiameterOuter / 2 + p.bajonettNaseDicke;
  if (r.t === 'S') return r.d / 2 + Math.max(...swivelPrintProfile(p.generalMaterialWidth, r.housed, Math.min(p.slipRingGapSize, SWIVEL_PRINT.gapMax)).bottom.map(([x]) => x), p.generalMaterialWidth);
  return Math.max(r.pipe.d1Inner, r.pipe.d2Inner) / 2 + Math.max(r.pipe.wall, 2) + 1;
}
