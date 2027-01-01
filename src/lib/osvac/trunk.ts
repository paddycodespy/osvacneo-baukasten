/**
 * Saugrüssel für die Säulenbohrmaschine: zweiteilige Schelle um die Säule, Anschluss (Kupplung oder Stecker) mit Gabel,
 * Kette aus Kugelgliedern, vorne ein Endstück (Ringhaube, Sichelhaube, Trichter, Flachdüse).
 *
 * Alle Teile liegen hier in ihrer Drucklage: Achse z, Unterseite bei z = 0. Glied und Anschluss stehen auf dem Napf, die
 * flachen Hauben stehen hochkant (z = Richtung Rüssel, y = Höhe über dem Bohrtisch, y = 0 liegt auf dem Werkstück).
 * Nach unten zeigende Flächen stehen mindestens 45° steil; Ausnahme ist eine kurze Brücke oben im Bohrerloch der Hauben.
 *
 * Kugelgelenk: Kugel oben am Glied, Napf unten am nächsten. ±20° je Gelenk, ohne Engstelle beim Knicken; der Napf greift
 * 12° unter den Äquator und ist um `grip` kleiner als die Kugel, dadurch hält die Kette ihre Stellung.
 */
import { draw, drawCircle, drawRoundedRectangle, type Drawing, type Shape3D } from 'replicad';
import { drawPath, L, A, type P2, type Seg } from './geom';
import { cylZ } from './gate';

export type TrunkEnd = 'ring' | 'crescent' | 'funnel' | 'flat';
export interface TrunkSpec {
  /** Anschluss für den Schlauch: Kupplung (F) oder Stecker (M) */
  port: 'female' | 'male';
  /** Schelle für die Säule mitdrucken (sonst Anschluss ohne Gabel) */
  clamp: boolean;
  /** Ø der Säule in mm, 0 = noch nicht angegeben */
  column: number;
  /** zusätzlicher Abstand zwischen Säule und Rüssel */
  dist: number;
  /** Anzahl der Glieder */
  links: number;
  end: TrunkEnd;
  /** Ø des Lochs für Bohrer und Bohrfutter (Hauben) */
  hole: number;
  /** Ø des Trichters, Breite der Flachdüse */
  funnelD: number;
  flatW: number;
  /** Klemmung: Napf je Seite kleiner als die Kugel (negativ: Luft) */
  grip: number;
}
export const DEFAULT_TRUNK: TrunkSpec = { port: 'female', clamp: true, column: 0, dist: 0, links: 10, end: 'ring', hole: 60, funnelD: 100, flatW: 80, grip: 0.05 };
export const TRUNK_LIMITS = { column: [30, 150], dist: [0, 80], links: [2, 20], hole: [40, 100], funnelD: [60, 160], flatW: [45, 120], grip: [-0.15, 0.3] } as const satisfies Partial<Record<keyof TrunkSpec, readonly [number, number]>>;
/** Größen des Anschlusses, für die der Rüssel ausgelegt ist (Durchgang = Innen-Ø des Anschlusses) */
export const TRUNK_D: readonly [number, number] = [20, 50];

export const TRUNK = {
  /** Umgriff: so viele Grad greift der Napf unter die Mitte der Kugel (12: Testdruck 12/2026, mit nutzbar etwa 8 sprang das Glied am Anschlag heraus) */
  wrap: 12,
  /** Kugelwand, Napfwand, Wand der Hauben und des Trichters */
  ballWall: 1.8,
  cupWall: 2,
  hoodWall: 1.6,
  funnelWall: 2.2,
  /** Mindesthöhe der flachen Hauben am Bohrer; Rand der Haube neben dem Loch */
  hoodH: 14,
  hoodRim: 14,
  flatH: 14,
  /** Schelle: Höhe, Spalt zwischen den Hälften, Material zwischen Schraubenkopf bzw. Mutter und Spalt, Gummieinlage */
  clampH: 24,
  clampGap: 4,
  seat: 10,
  rubber: 1,
  /** Zunge an der Schelle, Spiel in der Gabel (gesamt), Lasche der Gabel, Halbmesser am Drehpunkt */
  tongue: 16,
  forkGap: 0.4,
  cheek: 6,
  eye: 9,
  /** Schrauben M5: Durchgang, Kopf, Mutter (SW) */
  bolt: 5.4,
  head: 9.4,
  nut: 8.3,
};

const cos = (g: number) => Math.cos((g * Math.PI) / 180), sin = (g: number) => Math.sin((g * Math.PI) / 180);
const K = Math.SQRT1_2;

/** Maße des Kugelgelenks. d: Durchgang, grip: Klemmung. z-Werte in Drucklage des Glieds (Napfrand auf dem Bett). */
export function jointDims(d: number, grip: number, wrap = TRUNK.wrap) {
  const r = d / 2;
  /** Hals der Kugel: 20° Schwenk + Umgriff + 1° Luft */
  const beta = 21 + wrap;
  // Kugel so klein wie möglich: Wand am Hals, und bei 20° Knick (Napf bis 40° offen) bleibt der volle Durchgang
  const rb = Math.max((r + TRUNK.ballWall) / cos(beta), r / cos(40) + 0.4);
  const ri = rb - TRUNK.ballWall, rn = rb * cos(beta), low = rb * sin(beta), bore = (rb - 0.15) * cos(40), up = rb * sin(20);
  const inner = Math.sqrt(ri * ri - bore * bore);
  // der Umgriff zählt ab der Kante über der Einführfase (0,8 mm), erst dort hält der Napf
  const rs = rb - grip, ro = rs + TRUNK.cupWall, zs = rs * sin(wrap) + 0.8;
  const dz = Math.sqrt(ro * ro - rn * rn);
  const zb = zs + Math.max(dz + 0.2 + low, Math.sqrt(rs * rs - bore * bore) + inner + 0.5);
  /** Napfmund innen (über der Einführfase) */
  const mouth = rs * cos(wrap);
  return { r, rb, ri, rn, low, bore, up, inner, rs, ro, zs, neck: zs + dz, zb, mouth, pitch: zb - zs, height: zb + up };
}
export type JointDims = ReturnType<typeof jointDims>;

const turn = (start: P2, segs: Seg[]) => drawPath(start, segs).sketchOnPlane('XZ').revolve() as Shape3D;
/** Zeichnung (x, z) von y0 bis y1 (Ebene XZ hat die Normale −y) */
const alongY = (g: Drawing, y0: number, y1: number) => g.sketchOnPlane('XZ', -y0).extrude(-(y1 - y0)) as unknown as Shape3D;
/** Zeichnung (y, z) von x0 bis x1 */
const alongX = (g: Drawing, x0: number, x1: number) => g.sketchOnPlane('YZ', x0).extrude(x1 - x0) as unknown as Shape3D;
const poly = (pts: P2[]) => drawPath(pts[0], pts.slice(1).map(([x, y]) => L(x, y)));

/** waagerechtes Loch als Tropfen mit gekappter Spitze (tip über der Mitte): druckt ohne Stützen */
const drop = (r: number, x: number, z: number, tip: number) =>
  drawPath([x + r * K, z + r * K], [L(x + 2 * r * K - tip, z + tip), L(x - 2 * r * K + tip, z + tip), L(x - r * K, z + r * K), { t: 'M', p: [x + r * K, z + r * K], m: [x, z - r] }]);
/** Tasche für die Mutter: Sechskant mit senkrechten Seiten, oben 45°-Dach statt 30° */
const nutHole = (x: number, z: number) => {
  const a = TRUNK.nut / 2, b = a * Math.tan(Math.PI / 6);
  return poly([[x, z - 2 * b], [x + a, z - b], [x + a, z + b], [x + 1, z + b + a - 1], [x - 1, z + b + a - 1], [x - a, z + b], [x - a, z - b]]);
};

/** Kugelzone außen vom Hals bis zur flachen Oberkante; Kugelmitte zb */
const ballOut = (j: JointDims, zb: number): Seg[] => [L(j.rn, zb - j.low), A(j.rb * cos(20), zb + j.up, 0, zb)];
const ballTopIn = (j: JointDims) => Math.sqrt(j.ri * j.ri - j.up * j.up);

/** Napf außen vom Bett bis zum Hals */
const cupOut = (j: JointDims): Seg[] => [L(j.ro - 0.4, 0), L(j.ro, 0.4), L(j.ro, j.zs), A(j.rn, j.neck, 0, j.zs)];

/** Glied: ein dünnwandiges Drehteil */
export function trunkLink(j: JointDims): Shape3D {
  return turn([j.mouth + 0.8, 0], [
    ...cupOut(j),
    ...ballOut(j, j.zb),
    L(ballTopIn(j), j.zb + j.up),
    A(j.bore, j.zb - j.inner, 0, j.zb),
    L(j.bore, j.zs + Math.sqrt(j.rs * j.rs - j.bore * j.bore)),
    A(j.mouth, 0.8, 0, j.zs),
  ]);
}

/** Lage von Anschluss und Gabel. rPort: Außenhalbmesser der Kupplung (auch beim Stecker: die Kupplung am Schlauch braucht den Platz) */
export function socketDims(j: JointDims, port: 'female' | 'male', rPort: number, clamp: boolean) {
  const yF = rPort + 11, zF = 16 + yF - j.ro;
  // der Stecker beginnt erst über der Gabel, damit die Kupplung am Schlauch daran vorbeigeht
  // die Kupplung ist breiter als der Hals: 45°-Kegel dazwischen
  const low = Math.max(j.neck + 1, j.zs + Math.sqrt(j.rs * j.rs - j.bore * j.bore) + 2.5);
  const zk = port === 'female' ? Math.max(low, j.neck + Math.max(3, rPort - j.rn + 0.2)) : clamp ? Math.max(zF, low) : low;
  return { yF, zF, zk };
}

/** Anschlussstück unter Kupplung bzw. Stecker: Napf, Hals und (mit Schelle) Gabel; reicht bis z = zk. rTop: außen am Anschluss */
export function trunkSocket(j: JointDims, port: 'female' | 'male', rPort: number, rTop: number, clamp: boolean): Shape3D {
  const { yF, zF, zk } = socketDims(j, port, rPort, clamp);
  const rt = Math.max(rTop, j.rn);
  let body = turn([0, 0], [...cupOut(j), ...(rt > j.rn + 0.01 ? [L(rt, j.neck + rt - j.rn)] : []), L(rt, zk), L(0, zk)]);
  if (clamp) {
    const e = TRUNK.eye, c = e * K, h = (TRUNK.tongue + TRUNK.forkGap) / 2;
    const zLow = zF - 2 * c - yF + j.ro - 1.5;
    // Unterkante 45°; bei der Kupplung läuft der Arm außen an ihr hoch, beim Stecker endet er unter ihm
    const arm = port === 'female'
      ? poly([[yF + c, zF - c], [yF - c, zF + c], [j.r + 4, zF + 16], [j.r - 3, zF + 16], [j.r - 3, zLow], [j.ro - 1.5, zLow]])
      : poly([[yF + c, zF - c], [yF - 7.8, zF + 4.5], [yF - 8.5, zF - 1.5], [j.r - 3, zF - 1.5], [j.r - 3, zLow], [j.ro - 1.5, zLow]]);
    const plan = arm.fuse(drawCircle(e).translate(yF, zF));
    let fork = alongX(plan, h, h + TRUNK.cheek).fuse(alongX(plan, -h - TRUNK.cheek, -h)) as Shape3D;
    fork = fork.cut(alongX(drop(TRUNK.bolt / 2, yF, zF, 3), -40, 40)) as Shape3D;
    // Sechskanttasche hält die selbstsichernde Mutter
    fork = fork.cut(alongX(nutHole(yF, zF), -h - TRUNK.cheek - 1, -h - TRUNK.cheek + 3)) as Shape3D;
    // an der Kupplung nur 0,4 mm in die Wand greifen (dahinter liegt das Bajonett)
    if (port === 'female') fork = fork.cut(cylZ(rPort - 0.4, zk, zk + 60)) as Shape3D;
    body = body.fuse(fork) as Shape3D;
  }
  const top = port === 'male' ? [L(j.bore, zk - 2), L(j.r, zk), L(j.r, zk + 1), L(0, zk + 1)] : [L(j.bore, zk + 1), L(0, zk + 1)];
  return body.cut(turn([0, -1], [L(j.mouth + 1.8, -1), L(j.mouth, 0.8), A(j.bore, j.zs + Math.sqrt(j.rs * j.rs - j.bore * j.bore), 0, j.zs), ...top])) as Shape3D;
}

/** Maße der Schelle */
export function clampDims(column: number, dist: number) {
  const ri = column / 2 + 0.2 + TRUNK.rubber, wall = Math.max(7, column * 0.065), ra = ri + wall;
  /** Schrauben neben dem Ring */
  const xs = ra + 4.8;
  return { ri, ra, wall, xs, zs: 11, yP: -(ra + 11 + dist), w: 2 * xs + 14 };
}

/**
 * Schelle, eine Hälfte, liegend gedruckt (Säulenachse = z). 'front' (−y) trägt die Zunge für die Gabel und die Senkungen für
 * die Schraubenköpfe, 'back' (+y) die Sechskanttaschen der Muttern.
 */
export function trunkClamp(side: 'front' | 'back', column: number, dist: number): Shape3D {
  const { ri, ra, xs, zs, yP } = clampDims(column, dist);
  const s = side === 'front' ? -1 : 1, H = TRUNK.clampH, g = TRUNK.clampGap / 2, big = 4 * ra;
  const wedge = poly([[-xs - 6.5, 0], [-xs - 6.5, s * 15], [-ra * 0.62, s * ra * 0.78], [ra * 0.62, s * ra * 0.78], [xs + 6.5, s * 15], [xs + 6.5, 0]]);
  const half = drawRoundedRectangle(big, big, 0).translate(0, s * (big / 2 + g));
  const plan = drawCircle(ra).fuse(drawRoundedRectangle(2 * xs + 14, 34, 2.5)).fuse(wedge).cut(drawCircle(ri)).intersect(half);
  let body = plan.sketchOnPlane('XY').extrude(H) as unknown as Shape3D;
  if (side === 'front') {
    const e = TRUNK.eye;
    const arm = poly([[-e, yP], [e, yP], [e, -ra - 1.5], [ra * 0.62, -ra * 0.78], [-ra * 0.62, -ra * 0.78], [-e, -ra - 1.5]]);
    const tongue = arm.fuse(drawCircle(e).translate(0, yP)).cut(drawCircle(ri + 1)).sketchOnPlane('XY').extrude(TRUNK.tongue) as unknown as Shape3D;
    body = body.fuse(tongue).cut(cylZ(TRUNK.bolt / 2, -1, H, 0, yP)) as Shape3D;
  }
  const span = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
  for (const x of [-xs, xs]) {
    const seat = side === 'front' ? drop(TRUNK.head / 2, x, zs, 5.3) : nutHole(x, zs);
    body = body.cut(alongY(drop(TRUNK.bolt / 2, x, zs, 3), -30 - ra, 30 + ra)).cut(alongY(seat, ...span(g + TRUNK.seat, g + TRUNK.seat + 30))) as Shape3D;
  }
  return body;
}

/** Übergang Rechteck (Breite w, Höhe h, Mitte y0) bei z0 → Kreis (Halbmesser r, Mitte y1) bei z1, gerade Mantellinien; corner: Winkel, bei dem die Ecken auf dem Kreis ankommen */
function rectToRound(w: number, h: number, y0: number, z0: number, r: number, y1: number, z1: number, corner = 45): Shape3D {
  const a = w / 2, b = h / 2, k = r * cos(corner), q = r * sin(corner);
  const rect = draw([-a, y0 - b]).lineTo([a, y0 - b]).lineTo([a, y0 + b]).lineTo([-a, y0 + b]).close();
  // Kreis aus vier Bögen: jede Seite des Rechtecks geht in einen Bogen über
  const round = draw([-k, y1 - q]).threePointsArcTo([k, y1 - q], [0, y1 - r]).threePointsArcTo([k, y1 + q], [r, y1]).threePointsArcTo([-k, y1 + q], [0, y1 + r]).threePointsArcTo([-k, y1 - q], [-r, y1]).close();
  const from = rect.sketchOnPlane('XY', z0) as unknown as { loftWith: (o: unknown, c: { ruled: boolean }) => Shape3D };
  return from.loftWith(round.sketchOnPlane('XY', z1), { ruled: true });
}

/**
 * Nötige Höhe des Übergangs, damit außen und innen keine Fläche flacher als 45° nach unten zeigt, und der günstigste Winkel
 * für die Ecken. Gerechnet an den Mantellinien: waagerechte Geschwindigkeit der Kontur quer zu sich selbst.
 */
function loftRise(w: number, h: number, y0: number, r: number, bore: number, y1: number, wall: number) {
  let best = { rise: Infinity, corner: 45 };
  for (let corner = 6; corner <= 60; corner += 2) {
    let rise = 0;
    for (const inner of [false, true]) {
      const a = w / 2 - (inner ? wall : 0), b = h / 2 - (inner ? wall : 0), R = inner ? bore : r;
      const c = (corner * Math.PI) / 180;
      // vier Seiten gegen den Uhrzeigersinn: Ecken des Rechtecks und Winkel auf dem Kreis
      const sides: [P2, P2, number, number][] = [
        [[-a, y0 - b], [a, y0 - b], c - Math.PI, -c], [[a, y0 - b], [a, y0 + b], -c, c],
        [[a, y0 + b], [-a, y0 + b], c, Math.PI - c], [[-a, y0 + b], [-a, y0 - b], Math.PI - c, Math.PI + c],
      ];
      for (const [p, q, g0, g1] of sides)
        for (let i = 0; i <= 12; i++) for (let k = 0; k <= 8; k++) {
          const u = i / 12, t = k / 8, g = g0 + (g1 - g0) * u;
          const dx = R * Math.cos(g) - (p[0] + (q[0] - p[0]) * u), dy = y1 + R * Math.sin(g) - (p[1] + (q[1] - p[1]) * u);
          const tx = (1 - t) * (q[0] - p[0]) - t * R * Math.sin(g) * (g1 - g0), ty = (1 - t) * (q[1] - p[1]) + t * R * Math.cos(g) * (g1 - g0);
          const v = (dx * ty - dy * tx) / Math.hypot(tx, ty);
          rise = Math.max(rise, inner ? -v : v);
        }
    }
    if (rise < best.rise) best = { rise, corner };
  }
  return { rise: best.rise * 1.02 + 0.5, corner: best.corner };
}

/** Kugel mit Hals ab zh, außen voll bzw. der Hohlraum darin; Achse bei y */
const ballSolid = (j: JointDims, zh: number, zb: number, y: number) => turn([0, zh], [L(j.rn, zh), ...ballOut(j, zb), L(0, zb + j.up)]).translate([0, y, 0]) as Shape3D;
const ballHollow = (j: JointDims, zh: number, zb: number, y: number) =>
  turn([0, zh], [L(j.bore, zh), L(j.bore, zb - j.inner), A(ballTopIn(j), zb + j.up, 0, zb), L(ballTopIn(j), zb + j.up + 1), L(0, zb + j.up + 1)]).translate([0, y, 0]) as Shape3D;

/** Maße der flachen Hauben: 'ring' umschließt das Loch, 'crescent' ist vorne offen */
export function hoodDims(j: JointDims, hole: number, crescent: boolean) {
  const rl = hole / 2, ra = rl + TRUNK.hoodRim;
  // so flach wie möglich, aber der Kanal zum Rüssel bleibt so groß wie der Durchgang
  const h = Math.max(TRUNK.hoodH, Math.ceil((Math.PI * j.r * j.r) / (2 * (ra - TRUNK.hoodWall)) + 2 * TRUNK.hoodWall));
  /** Lochmitte über dem Druckbett */
  const zc = crescent ? 8 : ra;
  const z1 = zc + rl - 2;
  // Kugelachse so hoch, dass der Napf des letzten Glieds 3 mm über dem Werkstück bleibt
  const yb = j.rb + 5;
  const { rise, corner } = loftRise(2 * ra, h, h / 2, j.rn, j.bore, yb, TRUNK.hoodWall);
  const zh = z1 + rise;
  const zb = zh + 3 + j.low;
  return { rl, ra, h, zc, z1, yb, zh, zb, corner, height: zb + j.up, depth: yb + j.ro, width: 2 * ra };
}

export function trunkHood(j: JointDims, hole: number, crescent: boolean): Shape3D {
  const { rl, ra, h, zc, z1, yb, zh, zb, corner } = hoodDims(j, hole, crescent), w = TRUNK.hoodWall;
  // Umriss, um a nach innen versetzt: Kreis, unten mit flachem Boden und 45°-Schrägen (Ring) bzw. am Bett abgeschnitten (Sichel)
  const outline = (a: number, top: number) => {
    const R = ra - a, t = R * (Math.SQRT2 - 1);
    if (crescent) {
      const x = Math.sqrt(R * R - (zc - a) ** 2);
      return drawPath([-x, a], [L(x, a), A(R, zc, 0, zc), L(R, top), L(-R, top), L(-R, zc), A(-x, a, 0, zc)]);
    }
    return drawPath([-t, zc - R], [L(t, zc - R), L(R * K, zc - R * K), A(R, zc, 0, zc), L(R, top), L(-R, top), L(-R, zc), A(-R * K, zc - R * K, 0, zc)]);
  };
  let body = alongY(outline(0, z1), 0, h).fuse(rectToRound(2 * ra, h, h / 2, z1, j.rn, yb, zh, corner)).fuse(ballSolid(j, zh, zb, yb)) as Shape3D;
  body = body.cut(alongY(outline(w, z1), w, h - w)) as Shape3D;
  body = body.cut(rectToRound(2 * (ra - w), h - 2 * w, h / 2, z1, j.bore, yb, zh, corner)) as Shape3D;
  body = body.cut(ballHollow(j, zh, zb, yb)) as Shape3D;
  // Bohrerloch, zum Rüssel hin zugespitzt (im Druck oben)
  const k = rl * K, tip = Math.min(6.5, rl * (Math.SQRT2 - 1.2)), zt = zc + 2 * k - tip;
  const drill = drawPath([k, zc + k], [L(tip, zt), L(-tip, zt), L(-k, zc + k), { t: 'M', p: [k, zc + k], m: [0, zc - rl] }]);
  return body.cut(alongY(drill, -1, yb + ra)) as Shape3D;
}

export function funnelDims(j: JointDims, D: number) {
  const ru = D / 2, w = TRUNK.funnelWall, zh = 4 + ru - j.rn;
  const zb = zh + 3 + j.low + Math.max(0, j.inner + j.rn - w - j.bore - j.low - 2.5);
  return { ru, zh, zb, height: zb + j.up };
}
export function trunkFunnel(j: JointDims, D: number): Shape3D {
  const { ru, zh, zb } = funnelDims(j, D), w = TRUNK.funnelWall;
  return turn([ru - 1.6, 0], [L(ru, 0), L(ru, 4), L(j.rn, zh), ...ballOut(j, zb), L(ballTopIn(j), zb + j.up), A(j.bore, zb - j.inner, 0, zb), L(j.bore, zh + j.rn - w - j.bore), L(ru - 1.6, 4 + 1.6 - w)]);
}

export function flatDims(j: JointDims, W: number) {
  const z1 = 8, { rise, corner } = loftRise(W, TRUNK.flatH, 0, j.rn, j.bore, 0, TRUNK.hoodWall), zh = z1 + rise, zb = zh + 3 + j.low;
  return { z1, zh, zb, corner, height: zb + j.up };
}
export function trunkFlat(j: JointDims, W: number): Shape3D {
  const { z1, zh, zb, corner } = flatDims(j, W), h = TRUNK.flatH, w = TRUNK.hoodWall;
  const box = (a: number, b: number, z0: number) => drawRoundedRectangle(a, b, 0).sketchOnPlane('XY', z0).extrude(z1 - z0) as unknown as Shape3D;
  let body = box(W, h, 0).fuse(rectToRound(W, h, 0, z1, j.rn, 0, zh, corner)).fuse(ballSolid(j, zh, zb, 0)) as Shape3D;
  body = body.cut(box(W - 2 * w, h - 2 * w, -1)) as Shape3D;
  body = body.cut(rectToRound(W - 2 * w, h - 2 * w, 0, z1, j.bore, 0, zh, corner)) as Shape3D;
  return body.cut(ballHollow(j, zh, zb, 0)) as Shape3D;
}

/** Grundriss eines Teils auf dem Bett, relativ zu seinem Ursprung */
interface Foot { x0: number; x1: number; y0: number; y1: number }
export interface Placed { x: number; y: number }

/** Teile auf dem Druckbett: in Reihen, so dass das nötige Bett möglichst klein bleibt */
export function trunkBed(s: TrunkSpec, j: JointDims, rPort: number) {
  const gap = 6;
  const feet: { id: string; f: Foot }[] = [];
  const clamp = s.clamp && s.column > 0;
  const { yF } = socketDims(j, s.port, rPort, s.clamp);
  const r = Math.max(rPort + 1, j.ro);
  feet.push({ id: 'socket', f: { x0: -r, x1: r, y0: -r, y1: s.clamp ? yF + TRUNK.eye : r } });
  if (s.end === 'funnel') feet.push({ id: 'end', f: { x0: -s.funnelD / 2, x1: s.funnelD / 2, y0: -s.funnelD / 2, y1: s.funnelD / 2 } });
  else if (s.end === 'flat') { const m = Math.max(j.rb, TRUNK.flatH / 2); feet.push({ id: 'end', f: { x0: -Math.max(s.flatW / 2, j.rb), x1: Math.max(s.flatW / 2, j.rb), y0: -m, y1: m } }); }
  else { const g = hoodDims(j, s.hole, s.end === 'crescent'); feet.push({ id: 'end', f: { x0: -g.ra, x1: g.ra, y0: 0, y1: g.yb + j.rb } }); }
  if (clamp) {
    const c = clampDims(s.column, s.dist);
    feet.push({ id: 'back', f: { x0: -c.w / 2, x1: c.w / 2, y0: 0, y1: Math.max(c.ra, 17) } });
    feet.push({ id: 'front', f: { x0: -c.w / 2, x1: c.w / 2, y0: c.yP - TRUNK.eye, y1: 0 } });
  }
  for (let i = 0; i < s.links; i++) feet.push({ id: `link${i}`, f: { x0: -j.ro, x1: j.ro, y0: -j.ro, y1: j.ro } });
  // hohe Teile zuerst, jedes in die erste Reihe, in der es noch Platz hat; die Reihenbreite mit dem kleinsten Bett gewinnt
  const order = [...feet].sort((a, b) => b.f.y1 - b.f.y0 - (a.f.y1 - a.f.y0));
  const pack = (max: number) => {
    const rows: { x: number; y: number }[] = [], at: Record<string, Placed> = {};
    let width = 0, depth = 0;
    for (const { id, f } of order) {
      const w = f.x1 - f.x0;
      let row = rows.find((r) => r.x + w <= max);
      if (!row) {
        row = { x: 0, y: depth ? depth + gap : 0 };
        rows.push(row);
        depth = row.y + f.y1 - f.y0;
      }
      at[id] = { x: row.x - f.x0, y: row.y - f.y0 };
      width = Math.max(width, row.x + w);
      row.x += w + gap;
    }
    return { at, width, depth };
  };
  let best = pack(180);
  for (let max = 185; max <= 330; max += 5) {
    const q = pack(max);
    if (Math.max(q.width, q.depth) < Math.max(best.width, best.depth) - 0.01) best = q;
  }
  // Anschluss steht auf dem Ursprung
  const o = best.at.socket, at: Record<string, Placed> = {};
  for (const [k, q] of Object.entries(best.at)) at[k] = { x: q.x - o.x, y: q.y - o.y };
  return { at, width: best.width, depth: best.depth };
}
