/**
 * Innengewinde für Saugschläuche (osVAC neo "Hose"): linksgängig, Steigung 5 mm,
 * ca. 3,8 Umdrehungen + Auslauf, Konus −4°, Dreiecksprofil (Coil SectionSize 3 mm).
 * Vermessen am Fusion-Export H32/H36: Spitzen bei z = −4.5 − φ/72 (φ in Grad).
 * Andere Steigungen (p.hosePitch): eigene Rippe mit breiterem Fuß und längeres Schlauchteil, siehe pitchLayout.
 */
import { makeBSplineApproximation, assembleWire, draw, genericSweep, getOC, makePolygon, makeSolid, Plane, type Shape3D, type Point } from 'replicad';
import { deriveParams, type OsvacParams } from './params';
import { rad, deg } from './geom';

export const THREAD = {
  pitch: 5,
  /**
   * Sweep beginnt hier; die eigentliche Anschnittkante entsteht durch startCut
   * (H50: Ebene schneidet bei 46,9°, H60 bei 43,9°, daher früh genug beginnen)
   */
  startDeg: 40,
  startCut: { dist: 9.42, normalDeg: -62.6, refDeg: 55, aMin: 30, zTop: -1, zBot: -7.8 },
  /** Ende ohne Knickschutz: senkrechte Ebene wie am Anfang (Rippe läuft dort von voller Tiefe auf 0) */
  endCut: { dist: 10.55, distPerMm: 0.0057, normalDeg: 135.4, refDeg: 15, aMax: 45, zTop: -22.0, zBot: -28.5 },
  /**
   * Auslauf: Stützstellen der Profilskalierung. Gemessen am Original (H32/H36, 7 und 9 mm):
   * Tiefe fällt linear von 2,8 bei φ 1441,8° auf 0 bei φ 2127,6°. Die Werte hier sind so gewählt,
   * dass das gebaute Gewinde genau das ergibt (die Interpolation rundet den Knick etwas ab).
   */
  fullEndDeg: 1419.4,
  runoutEndDeg: 2124.8,
  /** Sweep-Ende ohne Knickschutz (MxxHyy); die eigentliche Endkante entsteht durch endCut */
  plainEndDeg: 1470,
  taperDeg: 4,
  /** Gewindegrund oben: r = H/2 + Einrückung bei z = −2.276 */
  rootZ0: -2.276,
  /** Spitze liegt 2.80 mm innerhalb des Grundes */
  depth: 2.8,
  /** Flankenlängen in z (oben/unten) am Grund */
  upper: 1.556,
  lower: 1.687,
};

/** Einstellbare Steigung des Schlauchgewindes (mm); 5 mm = Original */
export const PITCH_LIMITS: [number, number] = [5, 16];

/** Parameter mit eigener Steigung; bei 5 mm unverändert (gleiche Schlüssel und gleiche Form wie im Original) */
export function withPitch(p: OsvacParams, pitch?: number): OsvacParams {
  return pitch === undefined || pitch === THREAD.pitch ? p : { ...p, hosePitch: pitch };
}

/** Unterkante des Gewindekörpers im Original (darunter beginnt der Knickschutz) */
const BODY_END = -26.5;
/** Strecke, auf der die Rippe im Knickschutz ausläuft (wie im Original 1,9 Umdrehungen zu 5 mm) */
const RUNOUT_Z = 9.5;

/**
 * Gewinde mit eigener Steigung. Die Rille zwischen zwei Windungen der Schlauchspirale wird mit der Steigung breiter, die
 * Rippe also auch: am Fuß von 3,24 mm (Original) auf 7,7 mm bei 12,8 mm Steigung, die Spitze wird flach. Gemessen an
 * einem Schlauch Ø47 außen, Steigung 12,8 mm, Rille 4 mm tief: Die Rille ist dort auf halber Tiefe rund 6 mm breit, die
 * Rippe hat je Flanke gut 1 mm Luft. Umdrehungen: 4 bei 5 mm bis 2,5 ab 11 mm; das Schlauchteil wird um ext länger.
 */
export function pitchLayout(pitch: number) {
  const k = pitch - THREAD.pitch;
  const base = THREAD.upper + THREAD.lower + 0.57 * k;
  const tip = Math.min(2, 0.2 * k);
  const upper = (base * THREAD.upper) / (THREAD.upper + THREAD.lower);
  const lower = base - upper;
  const turns = Math.max(2.5, 4 - 0.25 * k);
  /** Rippenmitte am Anfang (hinten) und am Ende des vollen Gewindes */
  const zStart = -2.944 - upper;
  const zEnd = zStart - turns * pitch;
  /** Verlängerung des Schlauchteils gegenüber dem Original, auf 0,5 mm gerundet */
  const ext = Math.max(0, Math.ceil((-zEnd + lower + 0.3 + BODY_END) * 2 - 1e-6) / 2);
  return { pitch, base, tip, upper, lower, turns, zStart, zEnd, ext };
}

/** Verlängerung des Schlauchteils (mm); 0 beim Original */
export const hoseExtra = (p: OsvacParams): number => (p.hosePitch ? pitchLayout(p.hosePitch).ext : 0);

/** Gewindegrund. Bei längerem Schlauchteil ist der Konus flacher: gleicher Durchmesser hinten und am Eingang wie im Original. */
export function rootRadius(p: OsvacParams, z: number): number {
  const L0 = THREAD.rootZ0 - BODY_END;
  const tan = (Math.tan(rad(THREAD.taperDeg)) * L0) / (L0 + hoseExtra(p));
  return p.hoseDiameterInner / 2 + p.hoseAdapterThreadIndentation + (THREAD.rootZ0 - z) * tan;
}

/**
 * Profil der Rippe im Achsschnitt (x = radial, y = z, Ursprung auf dem Gewindegrund bei z0): Dreieck wie im Original, bei
 * eigener Steigung ein Trapez. ext: wie weit es in die Wand ragt.
 */
function ribProfile(p: OsvacParams, z0: number, ext: number): [number, number][] {
  const l = p.hosePitch ? pitchLayout(p.hosePitch) : { upper: THREAD.upper, lower: THREAD.lower, tip: 0 };
  const rR = rootRadius(p, z0);
  const zu = z0 + l.upper;
  const zd = z0 - l.lower;
  const tips: [number, number][] = l.tip > 0 ? [[-THREAD.depth, -l.tip / 2], [-THREAD.depth, l.tip / 2]] : [[-THREAD.depth, 0]];
  return [...tips, [rootRadius(p, zu) + ext - rR, zu - z0 + ext * 0.577], [rootRadius(p, zd) + ext - rR, zd - z0 - ext * 0.577]];
}

/**
 * Gewinderippe als Volumenkörper im Hose-System (Oberkante Hose = z 0).
 * ext: wie weit das Profil in die Wand ragt (0.5 für sicheres Verschmelzen, 0 für die Volumenberechnung).
 * runout: Auslauf im Trichter (Knickschutz) wie im Original – die Rippe läuft nach dem vollen Gewinde
 * über knapp 2 Umdrehungen linear auf Tiefe 0 aus. Ohne Knickschutz behält sie die volle Tiefe bis zur Endkante.
 */
export function hoseThread(p: OsvacParams, ext = 0.5, runout = false): Shape3D {
  if (p.hosePitch) return pitchThread(p, p.hosePitch, ext, runout);
  const s = THREAD.startCut;
  let t = threadSweep(p, ext, THREAD.startDeg, runout ? THREAD.runoutEndDeg : THREAD.plainEndDeg, runout);
  t = t.cut(planeCut(s.dist, s.normalDeg, s.refDeg, s.aMin, s.zTop, s.zBot)) as Shape3D;
  if (!runout) {
    const e = THREAD.endCut;
    // Lage der Endebene wächst leicht mit dem Schlauchdurchmesser (gemessen: H25 10,55, H36 10,613)
    const dist = e.dist + e.distPerMm * (p.hoseDiameterInner - 25);
    t = t.cut(planeCut(dist, e.normalDeg, e.refDeg, e.aMax, e.zTop, e.zBot)) as Shape3D;
  }
  return t;
}

/** Gewinderippe mit eigener Steigung: senkrechte Stirnflächen an den Enden, im Knickschutz Auslauf auf 0 */
function pitchThread(p: OsvacParams, pitch: number, ext: number, runout: boolean): Shape3D {
  const l = pitchLayout(pitch);
  const full = l.turns * 360;
  const end = runout ? full + (RUNOUT_Z / pitch) * 360 : full;
  const zSkirt = BODY_END - l.ext;
  const rSkirt = rootRadius(p, zSkirt);
  // Innenbogen des Knickschutzes (hoseSkirt): die Rippe folgt der Wand, sonst schwebte ihr Ende davor
  const Rin = SKIRT_R + p.hoseDiameterInner / 2 + p.generalMaterialWidth - rSkirt;
  return sweepRib(p, ext, 0, end, {
    z: (phi) => l.zStart - (pitch * phi) / 360,
    r: (z) => (z >= zSkirt ? rootRadius(p, z) : Math.max(rootRadius(p, z), rSkirt + Rin - Math.sqrt(Rin ** 2 - (z - zSkirt) ** 2))),
    scale: runout ? (phi) => Math.max(0.03, Math.min(1, (end - phi) / (end - full))) : null,
  });
}

/** Radius des Außenbogens am Knickschutz */
export const SKIRT_R = 64.875;

/**
 * Anschnitt am Gewindeanfang und (ohne Knickschutz) am Ende wie im Original: die Rippe ist von einer
 * senkrechten Ebene abgeschnitten. Die Anfangsebene hängt nicht von der Schlauchgröße ab, die Endebene
 * rückt mit dem Durchmesser leicht nach außen (gemessen an H25, H32 und H36, 7 und 9 mm). Weggeschnitten wird die Seite n·p > −dist. Das Werkzeug reicht vom Schnittpunkt der Ebene
 * mit dem Gewinde bis zum Winkel aFar und ist in z auf die betroffene Windung begrenzt.
 */
function planeCut(dist: number, normalDeg: number, refDeg: number, aFar: number, zTop: number, zBot: number): Shape3D {
  const nA = rad(normalDeg);
  const n: [number, number] = [Math.cos(nA), Math.sin(nA)];
  const dir: [number, number] = [-n[1], n[0]];
  const d0 = -dist;
  const onLine = (r: number): [number, number] => {
    const foot: [number, number] = [n[0] * d0, n[1] * d0];
    const t = Math.sqrt(Math.max(0, r * r - d0 * d0));
    const c1: [number, number] = [foot[0] + dir[0] * t, foot[1] + dir[1] * t];
    const c2: [number, number] = [foot[0] - dir[0] * t, foot[1] - dir[1] * t];
    const ang = (q: [number, number]) => Math.abs(((deg(Math.atan2(q[1], q[0])) - refDeg + 540) % 360) - 180);
    return ang(c1) < ang(c2) ? c1 : c2;
  };
  const pol = (r: number, a: number): [number, number] => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  const pts = [onLine(30), onLine(11), pol(11, aFar), pol(30, aFar)];
  // Umlaufsinn für makePolygon egal; ShapeFix richtet die Flächen aus
  const P = (q: [number, number], z: number): Point => [q[0], q[1], z];
  const top = pts.map((q) => P(q, zTop));
  const bot = pts.map((q) => P(q, zBot));
  const faces = [makePolygon(top), makePolygon([...bot].reverse())];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    faces.push(makePolygon([bot[i], bot[j], top[j], top[i]]));
  }
  return makeSolid(faces) as unknown as Shape3D;
}

/** Profilskalierung über φ: 1 bis fullEndDeg, dann linear auf 0 bei runoutEndDeg (min. 3 %). */
function scaleAt(phi: number): number {
  const f = (phi - THREAD.fullEndDeg) / (THREAD.runoutEndDeg - THREAD.fullEndDeg);
  return Math.max(0.03, Math.min(1, 1 - f));
}

const zOf = (phi: number) => -4.5 - (THREAD.pitch * phi) / 360;

/** Sweep der Rippe wie im Original zwischen phiA und phiB */
const threadSweep = (p: OsvacParams, ext: number, phiA: number, phiB: number, runout: boolean): Shape3D =>
  sweepRib(p, ext, phiA, phiB, { z: zOf, r: (z) => rootRadius(p, z), scale: runout ? scaleAt : null });

/** Sweep der Rippe; Spine auf dem Gewindegrund (z und r über φ bzw. z), Profil mit scale(φ) skaliert. */
function sweepRib(p: OsvacParams, ext: number, phiA: number, phiB: number, path: { z: (phi: number) => number; r: (z: number) => number; scale: ((phi: number) => number) | null }): Shape3D {
  const { scale } = path;
  const steps = Math.max(8, Math.ceil(((phiB - phiA) / 360) * 36));
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const phi = phiA + ((phiB - phiA) * i) / steps;
    const z = path.z(phi);
    const r = path.r(z);
    pts.push([r * Math.cos(rad(phi)), r * Math.sin(rad(phi)), z]);
  }
  const spineEdge = makeBSplineApproximation(pts, { tolerance: 1e-4, degMax: 5 });
  const spine = assembleWire([spineEdge]);
  // Hilfsspine (radial nach außen versetzt) für stabile Profilausrichtung
  const aux: [number, number, number][] = pts.map(([x, y, z]) => {
    const r = Math.hypot(x, y);
    const k = (r + 10) / r;
    return [x * k, y * k, z];
  });
  const auxSpine = assembleWire([makeBSplineApproximation(aux, { tolerance: 1e-4, degMax: 5 })]);

  // Profil in der Ebene durch die Achse bei phiA, Ursprung auf dem Gewindegrund (x = radial, y = z)
  const z0 = path.z(phiA);
  const rR = rootRadius(p, z0);
  const [first, ...rest] = ribProfile(p, z0, ext);
  const prof = rest.reduce((d, q) => d.lineTo(q), draw(first)).close();
  const a = rad(phiA);
  const plane = new Plane([rR * Math.cos(a), rR * Math.sin(a), z0], [Math.cos(a), Math.sin(a), 0], [Math.sin(a), -Math.cos(a), 0]);
  const sk = prof.sketchOnPlane(plane);
  const wire = (sk as unknown as { wire: Parameters<typeof genericSweep>[0] }).wire;
  let law = null;
  if (scale) {
    // Interpolierte Skalierung über dem Spine-Parameter (Stützstellen gleichmäßig in φ)
    const oc = getOC();
    const ad = (spineEdge.curve as unknown as { wrapped: { FirstParameter(): number; LastParameter(): number } }).wrapped;
    const u0 = ad.FirstParameter();
    const u1 = ad.LastParameter();
    const n = Math.ceil((phiB - phiA) / 10);
    const arr = new oc.NCollection_Array1_gp_Pnt2d(1, n + 1);
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      arr.SetValue(i + 1, new oc.gp_Pnt2d(u0 + f * (u1 - u0), scale(phiA + f * (phiB - phiA))));
    }
    const li = new oc.Law_Interpol();
    li.Set(arr, false);
    law = li;
  }
  return genericSweep(wire, spine, { auxiliarySpine: auxSpine, transitionMode: 'right', law }) as Shape3D;
}

/**
 * Verhältnis Volumen ohne / mit Überlappung (ext) der Gewinderippe – über die Profilfläche,
 * damit für die Filamentschätzung kein zweites Gewinde gebaut werden muss.
 */
export function threadNetVolumeFactor(p: OsvacParams, ext = 0.5): number {
  const area = (e: number) => {
    const P = ribProfile(p, 0, e);
    return Math.abs(P.reduce((sum, [x, y], i) => sum + x * (P[(i + 1) % P.length][1] - P[(i + P.length - 1) % P.length][1]), 0) / 2);
  };
  return area(0) / area(ext);
}

/**
 * Durchmesser des Schlauchgewindes zur Anzeige (Schritt 2). Der Grund wird durch den Konus zum
 * Eingang hin weiter: hinten (oberste Windung, z = rootZ0) Ø H + 6,5, am Eingang (letzte volle
 * Windung, φ 1440°) etwa H + 9,6. Die Spitze liegt jeweils 2,8 mm innerhalb.
 */
export function threadDiameters(hoseDiameterInner: number, pitch = THREAD.pitch) {
  const p = withPitch(deriveParams({ hoseDiameterInner }), pitch);
  const zIn = p.hosePitch ? pitchLayout(p.hosePitch).zEnd : -4.5 - 1440 / 72;
  const back = 2 * rootRadius(p, THREAD.rootZ0);
  const entry = 2 * rootRadius(p, zIn);
  return { rootBack: back, rootEntry: entry, tipBack: back - 2 * THREAD.depth, tipEntry: entry - 2 * THREAD.depth };
}
