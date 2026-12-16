/**
 * Schlauchverbinder (HxxHyy): zwei Schläuche mit eigenem Durchmesser, eigener Steigung und Drehrichtung, wahlweise mit
 * schrägem Kabelausgang. Vorbild sind die Schlauchpakete von Schleifmaschinen: Das Netzkabel läuft innen im langen
 * Schlauch (Seite A) und kommt am Verbinder heraus; daneben geht es mit dem kurzen Schlauch (Seite B) weiter.
 * Am anderen Ende des langen Schlauchs sitzt das gleiche Teil umgekehrt.
 *
 * Lage wie gedruckt: Achse Z, Seite A unten (Öffnung nach unten), Seite B oben (Öffnung nach oben, Rand bei z = 0).
 * Der Kabelausgang steigt auf der Seite +x schräg nach oben. Gewinde, Rändelung und Textfelder sind die des
 * Schlauchteils (hose.ts), der Körper ist ein eigener: kein Drehring, kein Knickschutz. Einteilig, gedacht für TPU.
 */
import type { Shape3D } from 'replicad';
import { deriveParams, type OsvacParams } from './params';
import { revolveProfile, L, rad, type P2 } from './geom';
import { withPitch, hoseExtra, rootRadius, THREAD } from './thread';

export interface LinkSpec {
  /** Seite B (kurzer Schlauch): Innendurchmesser, Drehrichtung, Steigung. Seite A steht in den Eingaben (H). */
  hoseB: number;
  handB: 'left' | 'right';
  pitchB: number;
  /** Kabelausgang */
  cable: boolean;
  cableD: number;
}
export const DEFAULT_LINK: LinkSpec = { hoseB: 27, handB: 'left', pitchB: THREAD.pitch, cable: true, cableD: 7.5 };
export const LINK_LIMITS: Record<'hoseB' | 'cableD', [number, number]> = { hoseB: [15, 60], cableD: [5, 10] };

export const LINK = {
  /** Neigung des Kabelausgangs gegen die Achse: druckt ohne Stützen, das Kabel macht nur einen flachen Bogen */
  tilt: 30,
  /** Luft um das Kabel je Seite (die Schelle drückt die Tülle an) */
  play: 0.2,
  /** Wand der Tülle, Rille für Schelle oder Kabelbinder (Breite, Tiefe) */
  wall: 3.4,
  groove: 10,
  grooveDepth: 1,
  /** Rand über der Rille: Schräge (Grad gegen die Tülle) und gerades Stück */
  rimDeg: 25,
  rim: 1.5,
  /** freier Platz zwischen Tülle und Schlauchteil in Höhe der Rille, damit die Schelle herumpasst */
  gap: 3.5,
  /** Wand zwischen Kabelkanal und Gewindegrund */
  web: 2.4,
  /** Schlauchteil ohne Verlängerung: Kopf bis Öffnung */
  cup: 27,
  /** Fase an den Rändern */
  edge: 0.5,
  /** kürzestes Mittelstück */
  midMin: 4,
};

/** Parameter der Seite B: wie die Eingaben, mit eigenem Schlauch und eigener Steigung */
export function linkParamsB(p: OsvacParams, s: LinkSpec): OsvacParams {
  const q = deriveParams({ hoseDiameterInner: s.hoseB, generalMaterialWidth: p.generalMaterialWidth, slipRingGapSize: p.slipRingGapSize });
  return withPitch(q, s.pitchB);
}

/** z im Schlauchteil-System, an dem Rändelung und Textfelder beginnen (wie hoseGripZone in hose.ts, Seite am Kopf) */
const gripTop = (W: number) => (W - 1.743) / (5.257 / 3.681) + 0.1;

/**
 * Maße des Verbinders. pA, pB: Parameter der beiden Seiten (mit Steigung). Das Mittelstück wird so lang wie nötig:
 * höchstens 45° Schräge zwischen den Durchmessern, und der Kabelkanal muss sich vom Schlauch gelöst haben, bevor das
 * Gewinde der Seite B beginnt.
 */
export function linkLayout(pA: OsvacParams, pB: OsvacParams, s: LinkSpec) {
  const W = pA.generalMaterialWidth;
  const rA = pA.hoseDiameterInner / 2, rB = pB.hoseDiameterInner / 2;
  const rOA = rA + W, rOB = rB + W;
  const lenA = LINK.cup + hoseExtra(pA), lenB = LINK.cup + hoseExtra(pB);
  const step = pA.hoseAdapterThreadIndentation; // vom Gewindegrund hinten auf die Bohrung, in 45°
  /** Ende der 45°-Schräge vor bzw. nach dem Mittelstück, ab dem Kopf des Schlauchteils */
  const cone = step + THREAD.rootZ0;
  const tan = Math.tan(rad(LINK.tilt)), cos = Math.cos(rad(LINK.tilt)), sin = Math.sin(rad(LINK.tilt));
  const c = s.cableD / 2 + LINK.play;
  const ro = c + LINK.wall;
  // linke Kante des Kabelkanals in Höhe des Kopfs von B: neben Gewindegrund und Rändelung bleibt genug Wand
  const left = Math.max(rB + step + LINK.web / cos + THREAD.rootZ0 * tan, rOB + 0.65 - gripTop(W) * tan);
  const axis = left + c / cos;
  const boreAt = (z: number, mid: number) => rB + ((rA - rB) * Math.min(1, Math.max(0, (-z - cone) / (mid - 2 * cone)))); // z ab Kopf B
  let mid = Math.max(LINK.midMin, 1.05 * Math.abs(rA - rB) + 2 * cone);
  if (s.cable)
    // unterste Stelle des Kanals an der Bohrung muss über der Schräge von A liegen
    for (; mid < 120; mid += 0.5) {
      const z = -mid + cone + 1;
      if (axis + c / cos + z * tan <= boreAt(z, mid)) break;
    }
  mid = Math.ceil(mid * 2 - 1e-6) / 2;
  const zB = -lenB, zA = zB - mid, zEnd = zA - lenA;
  /** Rille und Ende der Tülle, entlang ihrer Achse ab Höhe zB */
  const sGroove = Math.max((rOB + 0.5 + LINK.gap + ro * cos - axis) / sin, 12);
  const sRim = sGroove + LINK.groove;
  const sEnd = sRim + LINK.grooveDepth / Math.tan(rad(LINK.rimDeg)) + LINK.rim;
  // höchster Punkt der Tülle: Kante der 0,5-mm-Fase an ihrem Ende
  const top = s.cable ? Math.max(0, zB + sEnd * cos + (ro - LINK.edge) * sin) : 0;
  return { W, rA, rB, rOA, rOB, lenA, lenB, cone, c, ro, axis, mid, zA, zB, zEnd, sGroove, sRim, sEnd, height: top - zEnd };
}
export type LinkLayout = ReturnType<typeof linkLayout>;

const poly = (pts: P2[]): Shape3D => revolveProfile(pts[0], pts.slice(1).map((q) => L(q[0], q[1])));

/** Rotationskörper um die Achse des Kabelausgangs (z = 0 auf Höhe des Kopfs von B), an seinen Platz gekippt */
function onCableAxis(l: LinkLayout, pts: P2[]): Shape3D {
  return poly(pts).rotate(LINK.tilt, [0, 0, 0], [0, 1, 0]).translate([l.axis, 0, l.zB]) as Shape3D;
}

/** Körper des Verbinders ohne Gewinde, Rändelung und Schrift */
export function linkBody(pA: OsvacParams, pB: OsvacParams, s: LinkSpec): Shape3D {
  const l = linkLayout(pA, pB, s);
  const { rA, rB, rOA, rOB, zA, zB, zEnd, cone } = l;
  const e = LINK.edge;
  const eA = -(l.lenA - e), eB = -(l.lenB - e); // Gewindeende im Schlauchteil-System
  const top = THREAD.rootZ0;
  let body = poly([[0, zEnd], [rOA - e, zEnd], [rOA, zEnd + e], [rOA, zA], [rOB, zB], [rOB, -e], [rOB - e, 0], [0, 0]]);
  if (s.cable) {
    const { ro, sGroove, sRim, sEnd } = l;
    const start = (0.6 * Math.min(rA, rB) - l.axis) / Math.sin(rad(LINK.tilt)); // beginnt im Inneren des Körpers
    const d = LINK.grooveDepth;
    body = body.fuse(
      onCableAxis(l, [[0, start], [ro, start], [ro, sGroove], [ro - d, sGroove], [ro - d, sRim], [ro, sEnd - LINK.rim], [ro, sEnd - e], [ro - e, sEnd], [0, sEnd]]),
    ) as Shape3D;
  }
  // Bohrung: beide Gewindebecher, 45° auf die Bohrung, dazwischen der Übergang
  const rootA = rootRadius(pA, eA), rootB = rootRadius(pB, eB);
  body = body.cut(
    poly([
      [0, zEnd - 1], [rootA + e + 1, zEnd - 1], [rootA, zA + eA], [rootRadius(pA, top), zA + top], [rA, zA + cone],
      [rB, zB - cone], [rootRadius(pB, top), zB - top], [rootB, zB - eB], [rootB + e + 1, 1], [0, 1],
    ]),
  ) as Shape3D;
  if (s.cable) {
    const { c, sEnd } = l;
    const start = -l.axis / Math.sin(rad(LINK.tilt));
    body = body.cut(onCableAxis(l, [[0, start], [c, start], [c, sEnd - 0.6], [c + 1.6, sEnd + 1], [0, sEnd + 1]])) as Shape3D;
  }
  return body;
}
