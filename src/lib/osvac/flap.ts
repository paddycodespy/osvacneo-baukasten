/**
 * Absperrklappe (Drosselklappe): zweite Bauart des Schiebers einzeln. Statt einer Platte, die seitlich herausgleitet,
 * dreht sich eine runde Klappe im Rohr um 90°. Beim Bedienen braucht sie keinen Platz neben dem Gehäuse, und sie
 * kommt ohne Schrauben im Gehäuse aus.
 *
 * Teile:
 * - Gehäuse: ein Rohrstück mit den Muffen wie beim Schieber, in der Mitte die Bohrung (Rm), zwei halbe Anschlagringe
 *   für die geschlossene Klappe und zwei Lageraugen für die Welle. Optional Wandplatte oder Schlüssellöcher.
 * - Klappe: flache Scheibe mit Rippe für die Welle (D-Loch), wird flach gedruckt und durch die Muffe eingelegt.
 * - Welle mit Hebel: D-Profil, flach gedruckt; wird von rechts (+x) durch Lager und Klappe geschoben.
 * - Sicherungsclip: steckt links (−x) in der Nut der Welle und hält sie fest.
 *
 * Lage (wie beim Schieber): Rohrachse z, z = 0 Ende der unteren Muffe, Wand auf der Seite −y (Abstand A bis zur
 * Rohrmitte). Die Welle liegt auf der x-Achse in der Höhe zc, parallel zur Wand; der Hebel sitzt von vorne gesehen
 * rechts (Seite LS = −x, man schaut von +y auf das Gehäuse), der Clip links (+x).
 * Geschlossen liegt die Klappe waagerecht, der Hebel zeigt nach vorne (+y). Geöffnet ist alles um +90° um die x-Achse
 * gedreht: Klappe senkrecht, Hebel zeigt entlang des Rohrs (+z), wie beim Kugelhahn.
 *
 * Die Klappe sitzt nicht mittig auf der Welle: ihre Unterseite liegt bündig mit der Unterseite der Rippe, damit sie
 * flach auf dem Druckbett liegt. Damit sie beim Drehen nicht an die Bohrung stößt, gilt Rf² + rh² ≤ (Rm − Spiel)².
 * Geschlossen liegt die Hälfte y > 0 mit ihrer Unterseite auf einem flachen Anschlag, die Hälfte y < 0 drückt mit der
 * Oberkante gegen einen 45°-Kegel (beides ohne Stützen druckbar); dazwischen bleibt nur ein schmaler Spalt an den
 * Enden der Welle.
 */
import { makeCylinder, makeSphere, draw, type Drawing, type Shape3D } from 'replicad';
import { revolveProfile, L, tangentPlane } from './geom';
import { textOnCylinder } from './text';
import { STOP, SOCKET_WALL, SOCKET_CH, WALL_T, box, cylZ, sinkHole, gateLayout, gateClip, type GateSpec } from './gate';

/** Spiel der Klappe in der Bohrung (radial) */
export const FLAP_GAP = 0.3;
/** Dicke der Klappe (Raster 0,2 mm), Breite und Höhe der Anschläge */
const FLAP_T = 2.4, SEAT_W = 1.5, SEAT_T = 1.2;
/** Spiel der Welle im Lager (radial) und im D-Loch der Klappe */
const SHAFT_GAP = 0.25, HUB_GAP = 0.12;
/** Lageraugen: Wand um das Lager, so weit stehen sie außen über die Muffe */
const BOSS_WALL = 2.4, BOSS_OUT = 2;
/** Hebel: Dicke (entlang der Welle), Breite, Abstand zum Lagerauge */
const LEVER_T = 5, LEVER_W = 7, LEVER_GAP = 0.3;
/**
 * Rasten bei „zu“ und „offen“: im Hebelfuß eine Federzunge (1,2 mm dick, 7,5 mm lang, hinten ein Schlitz), auf ihr ein
 * Noppen zum Lagerauge; im Lagerauge zwei Mulden. Die Zunge biegt sich in der Schichtebene (Hebel liegt flach) und
 * federt um etwa 0,5 mm, daher hängt die Raste kaum vom axialen Spiel der Welle ab. Überschlag PETG: Dehnung ≈ 1,1 %,
 * etwa 1 N an der Hebelspitze zum Lösen.
 */
const BUMP_R = 1, BUMP_H = 0.8, DIMPLE_R = 1.1, DIMPLE_D = 0.6, TONGUE_T = 1.2, TONGUE_L = 7.5, SLOT_W = 0.8;

/** Sicherungsclip: Dicke, Tiefe der Nut in der Welle */
const CLIP_T = 2, GROOVE = 0.8;
/** Seite des Hebels (x-Vorzeichen): von vorne (+y) gesehen rechts */
export const LS = -1 as const;

/** Maße der Klappe (alles aus GateSpec, wie der Schieber) */
export function flapLayout(s: GateSpec) {
  const Rs = s.d / 2 + s.pipeGap, Rm = s.d / 2 - STOP, Ro = Rs + SOCKET_WALL;
  /** Welle: Ø5 ab Rohr Ø40, sonst Ø4; Abflachung 1 mm tief */
  const rS = s.d >= 40 ? 2.5 : 2, flat = rS - 1;
  /** Rippe der Klappe um die Welle */
  const rh = rS + HUB_GAP + 1.1;
  /** Radius der Klappe: dreht frei in der Bohrung */
  const Rf = Math.sqrt((Rm - FLAP_GAP) ** 2 - rh ** 2);
  /**
   * Halbe Länge des Mittelstücks (Welle bis Rohrende): geöffnet ragt die Klappe in die eingesteckten Rohre. Rohre mit
   * bis zu 1,5 mm dickerer Wand als der Anschlag (also bis etwa 3,8 mm Wand) berührt sie so nicht. Mindestens so lang,
   * dass das Lagerauge ganz auf dem Mittelstück sitzt.
   */
  /** Rasten: Abstand von Noppen und Mulden zur Welle; das Lagerauge ist groß genug für die Mulden */
  const rd = rS + SHAFT_GAP + 2.35;
  const rb = Math.max(rS + SHAFT_GAP + BOSS_WALL, rd + DIMPLE_R + 0.7);
  // … und so lang, dass der untere Anschlag (unten 45°) ganz über der Bohrung sitzt, nicht über dem Anschlag der Muffe
  const hc = Math.max(Math.sqrt(Rf ** 2 - (Rf - 1.5) ** 2) + 0.6, rb + 1.5, rh + SEAT_T + SEAT_W + 0.6 + (Rs - Rm));
  const zL = s.depth, zc = zL + hc, zU = zc + hc, H = zU + s.depth;
  /** Lageraugen bis x = ±xb; Hebel und Clip außerhalb */
  const xb = Ro + BOSS_OUT;
  const xLever = xb + LEVER_GAP, xLeverOut = xLever + LEVER_T;
  const xClipOut = xb + 0.05 + CLIP_T + 0.1;
  const leverLen = Math.max(24, Rm + 4);
  /** Wandplatte: Schrauben weiter außen als Hebel und Clip, damit man von vorne hinkommt */
  const lay = gateLayout(s);
  const minA = s.mount === 'clip' ? lay.minA : Ro + WALL_T;
  const A = Math.min(minA + (lay.maxA - lay.minA), Math.max(minA, s.wallDist));
  const holeX = s.mount === 'clip' ? lay.holeX : Math.max(xLeverOut, xClipOut) + 8;
  const holeZ = 7;
  const keyTurned = s.mount === 'keyhole' && s.orient === 'turned';
  const keyZ = 7.5, keyX = holeX;
  const pitch: [number, number] = s.mount === 'plate' ? [2 * holeX, H - 2 * holeZ] : keyTurned ? [0, H - 2 * keyZ] : s.mount === 'clip' ? lay.pitch : [2 * holeX, 0];
  return { Rs, Rm, Ro, rS, flat, rh, Rf, rb, rd, hc, zL, zc, zU, H, xb, xLever, xLeverOut, xClipOut, leverLen, minA, maxA: minA + (lay.maxA - lay.minA), A, holeX, holeZ, keyTurned, keyZ, keyX, pitch };
}
export type FlapLayout = ReturnType<typeof flapLayout>;

/** Zylinder entlang x (Achse y = 0, z = zc) zwischen x0 und x1 */
const cylX = (r: number, x0: number, x1: number, zc: number, y = 0) =>
  makeCylinder(r, Math.abs(x1 - x0), [Math.min(x0, x1), y, zc], [1, 0, 0]) as unknown as Shape3D;

/** Loch entlang x in Tropfenform (Spitze nach oben, +z): druckt im stehenden Gehäuse ohne Stützen */
function teardropX(r: number, x0: number, x1: number, zc: number): Shape3D {
  const k = r * Math.SQRT2;
  const tip = draw([-r / Math.SQRT2, r / Math.SQRT2]).lineTo([0, k]).lineTo([r / Math.SQRT2, r / Math.SQRT2]).close();
  const roof = tip.sketchOnPlane('YZ', Math.min(x0, x1)).extrude(Math.abs(x1 - x0)) as unknown as Shape3D;
  return cylX(r, x0, x1, 0).fuse(roof).translate([0, 0, zc]) as Shape3D;
}

/** Lagerauge entlang x auf der Seite sx von |x| = xIn bis xOut, unten 45° angeschrägt (kein Überhang) */
function boss(rb: number, sx: 1 | -1, xIn: number, xOut: number, zc: number): Shape3D {
  const xa = sx > 0 ? xIn : -xOut, xe = sx > 0 ? xOut : -xIn;
  const cyl = cylX(rb, xa, xe, zc);
  const k = draw([-rb, 0]).lineTo([0, -rb * Math.SQRT2]).lineTo([rb, 0]).close();
  const wedge = k.sketchOnPlane('YZ', xa).extrude(xe - xa).translate([0, 0, zc]) as unknown as Shape3D;
  return cyl.fuse(wedge) as Shape3D;
}

/**
 * Schloss-Symbol als Gravur-Werkzeug auf dem Zylinder mit Radius r (Mitte bei Winkel thDeg wie bei der Schrift,
 * 90° = vorne), Mitte des Schlosskörpers in der Höhe z. h = Höhe des ganzen Symbols. Offen: Bügel angehoben, das
 * rechte Bein endet über dem Körper. Linien mindestens 0,8 mm breit (zwei Bahnen einer 0,4-mm-Düse).
 */
function lockTool(r: number, thDeg: number, z: number, open: boolean, h: number, depth: number): Shape3D {
  const k = h / 6.4;
  const bw = 4.6 * k, bh = 3.4 * k, ro = 1.75 * k, ri = Math.max(0.95 * k, ro - 1.6), lift = open ? 1.3 * k : 0;
  const yb = -bh / 2, yt = bh / 2;
  const yc = yt + 0.9 * k + lift; // Mitte des Bügelbogens
  const legL = yt - 0.3 * k, legR = open ? yt + 0.7 * k : yt - 0.3 * k;
  const over = 0.2;
  const plane = tangentPlane(r + over, thDeg, z);
  const ex = (d: Drawing) => d.sketchOnPlane(plane).extrude(-(depth + over)) as unknown as Shape3D;
  const body = draw([-bw / 2, yb]).hLineTo(bw / 2).vLineTo(yt).hLineTo(-bw / 2).close();
  const bow = draw([-ro, legL])
    .vLineTo(yc)
    .threePointsArcTo([ro, yc], [0, yc + ro])
    .vLineTo(legR)
    .hLineTo(ri)
    .vLineTo(yc)
    .threePointsArcTo([-ri, yc], [0, yc + ri])
    .vLineTo(legL)
    .close();
  return ex(body).fuse(ex(bow)) as Shape3D;
}

/** Gehäuse in Einbaulage (= Drucklage: steht auf der unteren Muffe) */
export function flapHousing(s: GateSpec, text = true): Shape3D {
  const f = flapLayout(s);
  const { Rs, Rm, Ro, rS, rh, rb, zL, zc, zU, H, xb, A, holeX, holeZ, keyTurned, keyZ, keyX } = f;
  let h = cylZ(Ro, 0, H);
  for (const sx of [1, -1] as const) h = h.fuse(boss(rb, sx, Rm + 0.5, xb, zc));
  // Anschlag für „offen“: der Hebel (Vorderkante, Seite −y) stößt bei senkrechtem Hebel daran
  const fl = f.flat;
  const nubY0 = -fl - 0.25 - 2.4, nubY1 = -fl - 0.25;
  const nubZ = zc + Math.min(f.leverLen - 4, rb + 6);
  {
    const x0 = Math.sqrt(Math.max(0, Ro ** 2 - nubY0 ** 2)) - 1, x1 = f.xLeverOut - 1;
    // Klötzchen mit 45°-Unterseite, auf der Seite des Hebels
    const prof = draw([nubY0, nubZ - 1.2]).lineTo([nubY1, nubZ - 1.2 - 2.4]).lineTo([nubY1, nubZ + 1.2]).lineTo([nubY0, nubZ + 1.2]).close();
    const xa = LS > 0 ? x0 : -x1;
    h = h.fuse(prof.sketchOnPlane('YZ', xa).extrude(x1 - x0) as unknown as Shape3D);
  }
  // Wandplatte bzw. Schlüssellöcher auf der Seite −y, über die ganze Höhe, Steg zur Muffe
  if (s.mount === 'plate' || s.mount === 'keyhole') {
    // Schlüssellöcher bei waagerechtem Rohr: beide auf der Seite +x, Schlitz nach +x → Platte dort länger
    const X = holeX + 6, Xp = keyTurned ? keyX + 12.5 : X;
    const yW = -A + WALL_T;
    h = h.fuse(box(-X, Xp, -A, yW, 0, H));
    const wc = Math.min(6, Ro * 0.5);
    h = h.fuse(box(-wc, wc, yW - 0.01, -Ro + 1, 0, H));
  }
  // Muffen mit Anschlag unter 45° und Einführfase, dazwischen die Bohrung
  h = h.cut(cylZ(Rm, -1, H + 1));
  const k = Rs - Rm, c = SOCKET_CH;
  for (const [z0, z1, s1] of [[-1, zL, -1], [zU, H + 1, 1]] as const) {
    h = h.cut(cylZ(Rs, z0, z1));
    const zs = s1 < 0 ? zL : zU;
    h = h.cut(s1 < 0 ? revolveProfile([0, zs - 0.01], [L(Rs, zs - 0.01), L(Rm, zs + k), L(0, zs + k)]) : revolveProfile([0, zs - k], [L(Rm, zs - k), L(Rs, zs + 0.01), L(0, zs + 0.01)]));
  }
  h = h.cut(revolveProfile([0, -0.01], [L(Rs + c, -0.01), L(Rs - 0.01, c + 0.01), L(0, c + 0.01)]));
  h = h.cut(revolveProfile([0, H - c - 0.01], [L(Rs - 0.01, H - c - 0.01), L(Rs + c, H + 0.01), L(0, H + 0.01)]));
  // Anschläge der geschlossenen Klappe (halbe Ringe, nicht im Bereich der Rippe)
  const zb = zc - rh, zt = zb + FLAP_T;
  const gapR = Rm - f.Rf;
  const keep = rh + 0.5;
  // y > 0: flache Auflage unter der Klappe, unten 45°
  const z0 = zb - SEAT_T - SEAT_W;
  const lower = revolveProfile([Rm + 0.5, z0 - 0.5], [L(Rm - SEAT_W, zb - SEAT_T), L(Rm - SEAT_W, zb), L(Rm + 0.5, zb)]).intersect(box(-Rm - 1, Rm + 1, keep, Rm + 1, z0 - 1, zb + 1));
  // y < 0: Kegel 45°, die Oberkante der Klappe liegt bei r = Rf an
  const z1 = zt - gapR;
  const upper = revolveProfile([Rm + 0.5, z1 - 0.5], [L(Rm - SEAT_W, z1 + SEAT_W), L(Rm - SEAT_W, z1 + SEAT_W + 0.8), L(Rm + 0.5, z1 + SEAT_W + 0.8)]).intersect(box(-Rm - 1, Rm + 1, -Rm - 1, -keep, z1 - 1, z1 + SEAT_W + 2));
  h = h.fuse(lower).fuse(upper);
  // Lager der Welle (durch beide Augen), Tropfenform nach oben
  h = h.cut(teardropX(rS + SHAFT_GAP, -xb - 1, xb + 1, zc));
  // Mulden der Rasten in der Stirnfläche des Lagerauges auf der Hebelseite: bei „zu“ (Noppen vorne, +y) und „offen“ (oben)
  for (const [y, z] of [[f.rd, zc], [0, zc + f.rd]] as const)
    // Kugel nur als Kappe abziehen (Pole und Naht der Kugel weit weg von der Stirnfläche, sonst kippt der Boolesche Schnitt)
    h = h.cut(makeSphere(DIMPLE_R).rotate(90, [0, 0, 0], [0, 1, 0]).translate([LS * (xb + DIMPLE_R - DIMPLE_D), y, z])
      .intersect(box(LS * (xb - DIMPLE_D - 0.1), LS * (xb + 0.5), y - 2, y + 2, z - 2, z + 2)) as Shape3D);
  // Schrauben der Wandplatte bzw. Schlüssellöcher
  if (s.mount === 'plate') for (const sx of [1, -1]) for (const z of [holeZ, H - holeZ]) h = h.cut(sinkHole(sx * holeX, z, -A + WALL_T, WALL_T));
  if (s.mount === 'keyhole') {
    const thru = (r: number, x: number, z: number) => makeCylinder(r, WALL_T + 2, [x, -A - 1, z], [0, 1, 0]) as unknown as Shape3D;
    const slot = (x0: number, x1: number, za: number, zb2: number) => box(x0, x1, -A - 1, -A + WALL_T + 1, za, zb2);
    if (keyTurned) for (const z of [keyZ, H - keyZ]) h = h.cut(thru(4.5, keyX, z)).cut(slot(keyX, keyX + 8, z - 2.2, z + 2.2)).cut(thru(2.2, keyX + 8, z));
    else
      for (const sx of [1, -1]) {
        const x = sx * holeX, zh = H / 2 - 4, ze = H / 2 + 5;
        h = h.cut(thru(4.5, x, zh)).cut(slot(x - 2.2, x + 2.2, zh, ze)).cut(thru(2.2, x, ze));
      }
  }
  // Rohr-Ø vorne auf dem Mittelstück, 0,4 mm tief
  if (text) {
    const fmt = (v: number) => String(Math.round(v * 10) / 10);
    const size = Math.min(5, 2 * f.hc - 4);
    const tool = textOnCylinder(Ro, { text: `Ø${fmt(s.d)}`, size, centerDeg: 90, baselineZ: zc - size * 0.36 }, 0.4);
    if (tool) h = h.cut(tool);
    // Schlösser auf der Seite des Hebels: geschlossen vorne neben der Hebelspitze bei „zu“ (Hebel nach vorne),
    // offen oben neben der Hebelspitze bei „offen“ (Hebel nach oben); der Hebel verdeckt sie nicht
    const lh = Math.min(6.4, 2 * f.hc - 3);
    const side = (deg: number) => (LS > 0 ? 180 - deg : deg); // Winkel auf der Seite des Hebels (−x: 90 … 180°)
    h = h.cut(lockTool(Ro, side(122), zc, false, lh, 0.4));
    h = h.cut(lockTool(Ro, side(156), Math.min(zc + f.leverLen - 6, H - lh / 2 - 3), true, lh, 0.4));
  }
  return h;
}

/** Welle entlang x zwischen x0 und x1 mit Radius r, oben (+z) bei zc + a abgeflacht */
function dShaft(r: number, a: number, x0: number, x1: number, zc: number): Shape3D {
  return cylX(r, x0, x1, zc).cut(box(x0 - 1, x1 + 1, -r - 1, r + 1, zc + a, zc + r + 1)) as Shape3D;
}

/** Klappe in Einbaulage, geschlossen (Unterseite bei zc − rh, Rippe um die Welle) */
export function flapDisc(s: GateSpec): Shape3D {
  const f = flapLayout(s);
  const { Rf, rh, zc, rS, flat } = f;
  const zb = zc - rh;
  let d = cylZ(Rf, zb, zb + FLAP_T);
  d = d.fuse(cylX(rh, -Rf, Rf, zc).intersect(cylZ(Rf, zb - 1, zc + rh + 1)) as Shape3D);
  d = d.cut(dShaft(rS + HUB_GAP, flat + HUB_GAP, -Rf - 1, Rf + 1, zc));
  return d;
}

/** Welle mit Hebel in Einbaulage, geschlossen: Hebel zeigt nach +y, Abflachung oben; Nut für den Clip links */
export function flapShaft(s: GateSpec): Shape3D {
  const f = flapLayout(s);
  const { rS, flat, zc, xb, xLever, xLeverOut, leverLen } = f;
  // in Koordinaten u = x · LS (u > 0: Seite des Hebels) bauen und am Ende spiegeln, falls LS = −1
  const xEnd = -(f.xClipOut + 1);
  let w = dShaft(rS, flat, xEnd, xLever + 0.5, zc);
  // Nut für den Sicherungsclip, direkt außen am Lagerauge gegenüber dem Hebel
  w = w.cut(cylX(rS + 1, -(xb + 0.05 + CLIP_T + 0.1), -(xb + 0.05), zc).cut(cylX(rS - GROOVE, -xb - 10, -xb + 10, zc)) as Shape3D);
  // Hebel: Oberseite bündig mit der Abflachung (liegt beim Druck auf dem Bett), Ende gerundet
  const zTop = zc + flat, zBot = zTop - LEVER_W;
  let lv = box(xLever, xLeverOut, -LEVER_W / 2, leverLen - LEVER_W / 2, zBot, zTop);
  lv = lv.fillet(Math.min(2.4, LEVER_T / 2 - 0.2), (e) => e.inDirection('X').inBox([xLever - 1, leverLen - LEVER_W - 1, zBot - 1], [xLeverOut + 1, leverLen + 1, zTop + 1])) as Shape3D;
  // Federzunge: innen am Hebel (zum Lagerauge), frei zur Welle hin, angebunden weiter außen am Hebel
  const yFree = f.rd - 1.5, yRoot = yFree + TONGUE_L;
  lv = lv.cut(box(xLever - 1, xLever + TONGUE_T + SLOT_W, yFree - SLOT_W, yFree, zBot - 1, zTop + 1)) as Shape3D;
  lv = lv.cut(box(xLever + TONGUE_T, xLever + TONGUE_T + SLOT_W, yFree - SLOT_W, yRoot, zBot - 1, zTop + 1)) as Shape3D;
  // Noppen auf der Zunge, steht BUMP_H vor
  lv = lv.fuse(makeSphere(BUMP_R).translate([xLever + BUMP_R - BUMP_H, f.rd, zc]).intersect(box(xLever - BUMP_H - 0.1, xLever + 0.01, -10, 30, zc - 2, zc + 2)) as Shape3D) as Shape3D;
  w = w.fuse(lv) as Shape3D;
  return LS > 0 ? w : (w.mirror('YZ', [0, 0, 0]) as Shape3D);
}

/** Sicherungsclip (flach, Dicke entlang x), in Einbaulage links an der Welle, Öffnung nach unten (−z) */
export function flapClip(s: GateSpec): Shape3D {
  const f = flapLayout(s);
  const { rS, zc, xb } = f;
  // gegenüber dem Hebel: bei LS = −1 auf der Seite +x
  const x0 = LS > 0 ? -(xb + 0.05 + CLIP_T) : xb + 0.05, x1 = x0 + CLIP_T;
  const r = rS - GROOVE;
  const W = r + 3.5, Htop = r + 3.5, Hbot = r + 5;
  let c = box(x0, x1, -W, W, zc - Hbot, zc + Htop).fillet(1.5, (e) => e.inDirection('X')) as Shape3D;
  // Schlitz von unten bis zur Welle: etwas enger als die Nut (schnappt ein), unten Einführschräge
  const sw = r - 0.1;
  c = c.cut(cylX(r + 0.05, x0 - 1, x1 + 1, zc)).cut(box(x0 - 1, x1 + 1, -sw, sw, zc - Hbot - 1, zc));
  const flare = draw([-sw - 1.2, zc - Hbot - 0.01]).lineTo([sw + 1.2, zc - Hbot - 0.01]).lineTo([sw, zc - Hbot + 1.2]).lineTo([-sw, zc - Hbot + 1.2]).close();
  c = c.cut(flare.sketchOnPlane('YZ', x0 - 1).extrude(x1 - x0 + 2) as unknown as Shape3D);
  return c;
}

/** Drehung eines Teils in die Stellung „offen“ (+90° um die Welle) */
export const openPose = (sh: Shape3D, zc: number) => sh.rotate(90, [0, 0, zc], [1, 0, 0]) as Shape3D;

/** Anteil der Bohrung, der offen frei bleibt (schmalste Stelle: Rippe mit Welle und halber oberer Anschlag) */
export function flapOpenRatio(s: GateSpec): number {
  const f = flapLayout(s);
  const band = 4 * f.rh * f.Rm, seat = (Math.PI * (f.Rm ** 2 - (f.Rm - SEAT_W) ** 2)) / 2;
  return Math.max(0, 1 - (band + seat) / (Math.PI * f.Rm ** 2));
}

/**
 * Lage auf dem Druckbett: Gehäuse steht im Ursprung (wie eingebaut), rechts daneben die Klappe flach, dahinter die
 * Welle mit Hebel (Abflachung unten), daneben der Clip flach; der Wandhalter (eigenes Teil) liegt vor dem Gehäuse.
 * Liefert je Teil die Funktion vom Einbau aufs Bett und den Punkt für den Schnitt in der Vorschau.
 */
export function flapBed(s: GateSpec) {
  const f = flapLayout(s);
  const lay = gateLayout(s);
  const right = (s.mount === 'plate' || s.mount === 'keyhole' ? (f.keyTurned ? f.keyX + 12.5 : f.holeX + 6) : s.mount === 'clip' ? Math.max(f.xLeverOut, lay.holeX + 6) : f.xLeverOut) + 8;
  const discP: [number, number, number] = [right + f.Rf, 0, -(f.zc - f.rh)];
  const shaftP: [number, number, number] = [right + f.xLeverOut, f.Rf + 8 + f.leverLen - LEVER_W / 2, f.zc + f.flat];
  const r = f.rS - GROOVE, clipH = 2 * r + 8.5;
  const clipP: [number, number, number] = [right + 2 * f.Rf + 8 + f.zc + r + 3.5, 0, -(f.xb + 0.05)];
  const wallP: [number, number, number] = [0, f.Ro + 8 + lay.A, 0];
  return {
    disc: (sh: Shape3D) => sh.translate(discP) as Shape3D,
    // um 180° um x: Abflachung und Oberseite des Hebels liegen unten
    shaft: (sh: Shape3D) => sh.rotate(180, [0, 0, 0], [1, 0, 0]).translate(shaftP) as Shape3D,
    // um −90° um y: liegt flach
    clip: (sh: Shape3D) => sh.rotate(-90, [0, 0, 0], [0, 1, 0]).translate(clipP) as Shape3D,
    wall: (sh: Shape3D) => sh.translate(wallP) as Shape3D,
    cuts: {
      disc: [discP[0], 0, 0] as [number, number, number],
      shaft: [shaftP[0], shaftP[1], 0] as [number, number, number],
      clip: [clipP[0] - clipH / 2, 0, 0] as [number, number, number],
      wall: [0, wallP[1], 0] as [number, number, number],
    },
    keys: { right, wallY: wallP[1] },
  };
}

/** Teile der Klappe in Einbaulage (Skripte, Prüfungen) */
export const flapParts = (s: GateSpec) => ({ housing: flapHousing(s), disc: flapDisc(s), shaft: flapShaft(s), clip: flapClip(s), wallClip: s.mount === 'clip' ? gateClip(s) : null });

