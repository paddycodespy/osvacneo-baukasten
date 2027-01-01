/**
 * Saugrüssel: baut alle Teile in vielen Größen und prüft
 * - geschlossenes Netz, positives Volumen, Unterseite auf dem Bett,
 * - Überhang (steiler als 45°) je Teil,
 * - Kugelgelenk: Überschneidung von Napf und Kugel bei 0° und ±20° nur im Rahmen der Klemmung, auch an Haube, Trichter und Düse,
 * - Schraube und Mutter in der Schelle, Säule frei, Gabel auf der Zunge bei ±45°.
 * Aufruf: npm run test:ruessel
 */
import opencascade from 'replicad-opencascadejs';
import { setOC, measureVolume, type Shape3D } from 'replicad';
import path from 'node:path';
import { weld, meshTolerance } from '../src/lib/worker/threemf';
import { overhangArea } from '../src/lib/overhang';
import { cylZ } from '../src/lib/osvac/gate';
import { deriveParams } from '../src/lib/osvac/params';
import { partsTrunk, trunkDims } from '../src/lib/osvac/assemblies';
import { DEFAULT_TRUNK, TRUNK_LIMITS, type TrunkSpec, jointDims, socketDims, clampDims, hoodDims, funnelDims, flatDims, trunkLink, trunkSocket, trunkClamp, trunkHood, trunkFunnel, trunkFlat, TRUNK, type JointDims } from '../src/lib/osvac/trunk';

const OC = await opencascade({ locateFile: (f: string) => path.join(import.meta.dirname, '../node_modules/replicad-opencascadejs/dist/', f) } as never);
setOC(OC as never);
let bad = 0;
const fail = (t: string) => { bad++; console.log('  FEHLER', t); };

function check(name: string, s: Shape3D, maxOver: number) {
  const vol = measureVolume(s);
  const m = s.mesh({ tolerance: meshTolerance(name), angularTolerance: 0.1 });
  const w = weld({ name, vertices: new Float32Array(m.vertices), triangles: new Uint32Array(m.triangles) });
  const edges = new Map<string, number>();
  let mv = 0;
  const V = w.vertices, T = w.triangles;
  for (let i = 0; i < T.length; i += 3) {
    const t = [T[i], T[i + 1], T[i + 2]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1); }
    const [a, b, c] = t.map((q) => [V[3 * q], V[3 * q + 1], V[3 * q + 2]]);
    mv += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  let open = 0;
  for (const [k, n] of edges) { const [a, b] = k.split(','); if ((edges.get(`${b},${a}`) ?? 0) !== n) open++; }
  const z0 = s.boundingBox.bounds[0][2];
  const over = overhangArea([{ name, helper: false, positions: m.vertices, normals: m.normals, indices: m.triangles }], () => true, 25);
  const solids = ((s as unknown as { solids?: unknown[] }).solids ?? []).length;
  if (process.argv.includes('-v')) console.log(name, vol.toFixed(0), 'mm³ Netz', mv.toFixed(0), 'offen', open, 'Überhang', over.toFixed(0), 'z0', z0.toFixed(2));
  if (!(vol > 0) || !(mv > 0) || Math.abs(mv - vol) > 0.02 * vol) fail(`${name}: Volumen ${vol.toFixed(0)} / Netz ${mv.toFixed(0)}`);
  if (open) fail(`${name}: ${open} offene Kanten`);
  if (solids > 1) fail(`${name}: ${solids} Körper`);
  if (Math.abs(z0) > 0.05) fail(`${name}: Unterseite bei ${z0}`);
  if (over > maxOver) fail(`${name}: Überhang ${over.toFixed(0)} mm²`);
}
const common = (a: Shape3D, b: Shape3D) => { const v = measureVolume(a.intersect(b) as Shape3D); return Number.isFinite(v) ? v : 0; };

/** Napfteil auf die Kugel (Mitte bei y, z) setzen, um g Grad gekippt in Richtung az */
const onBall = (cup: Shape3D, j: JointDims, y: number, z: number, g: number, az: number) =>
  cup.clone().translate([0, 0, -j.zs]).rotate(g, [0, 0, 0], [Math.cos((az * Math.PI) / 180), Math.sin((az * Math.PI) / 180), 0]).translate([0, y, z]) as Shape3D;

const quick = process.argv.includes('--kurz');
for (const d of quick ? [32] : [20, 25, 32, 36, 40, 50]) {
  const j = jointDims(d, DEFAULT_TRUNK.grip), rP = d / 2 + 7;
  console.log(`Ø${d}: Kugel Ø${(2 * j.rb).toFixed(1)}, außen Ø${(2 * j.ro).toFixed(1)}, Teilung ${j.pitch.toFixed(1)}`);
  if (j.bore < j.r - 0.01) fail(`Durchgang ${2 * j.bore} kleiner als ${d}`);
  const link = trunkLink(j);
  check(`Glied ${d}`, link, 0);
  for (const grip of TRUNK_LIMITS.grip) check(`Glied ${d} Klemmung ${grip}`, trunkLink(jointDims(d, grip)), 0);
  for (const port of ['female', 'male'] as const)
    for (const clamp of [true, false]) for (const W of quick ? [7] : [7, 9]) check(`Anschluss ${port} ${d} W${W} ${clamp ? 'Gabel' : 'ohne'}`, trunkSocket(j, port, d / 2 + W, port === 'female' ? d / 2 + W : d / 2 + 2.9, clamp), 0);
  // Gelenke: jede Kugel mit einem Glied darauf
  // 0,02 mm Luft statt genau gleicher Kugelflächen: deckungsgleiche Flächen ergeben beim Schneiden Zufallssplitter
  const loose = trunkLink(jointDims(d, -0.02));
  const balls: [string, Shape3D, number, number][] = [['Glied', link, 0, j.zb]];
  for (const hole of quick ? [60] : [40, 60, 100]) for (const c of [false, true]) {
    const h = trunkHood(j, hole, c), g = hoodDims(j, hole, c);
    check(`${c ? 'Sichelhaube' : 'Ringhaube'} ${d} Loch ${hole}`, h, 60);
    if (hole !== 100 || d === 32) balls.push([`${c ? 'Sichel' : 'Ring'} ${hole}`, h, g.yb, g.zb]);
    // Werkstück unter der Haube: der Napf darf es bei 20° nach unten nicht zwingend frei haben, gerade aber schon
    if (g.yb - j.ro < 2) fail(`Haube ${d}: Napf liegt auf`);
  }
  for (const D of [60, 100, 160]) if (D / 2 > j.rn + 3) { check(`Trichter ${d} Ø${D}`, trunkFunnel(j, D), 0); if (D === 60) balls.push(['Trichter 60', trunkFunnel(j, D), 0, funnelDims(j, D).zb]); }
  for (const w of [45, 80, 120]) if (w / 2 > 0) { check(`Flachdüse ${d} ${w}`, trunkFlat(j, w), 0); if (w === 80) balls.push(['Flachdüse', trunkFlat(j, w), 0, flatDims(j, w).zb]); }
  for (const [n, b, y, z] of balls)
    for (const [g, az] of [[0, 0], [20, 0], [20, 90], [20, 180], [20, 270]]) {
      const v = common(b, onBall(loose, j, y, z, g, az));
      if (v > 3) fail(`Gelenk ${n} Ø${d} bei ${g}°/${az}: ${v.toFixed(1)} mm³ Überschneidung`);
    }
}
for (const col of quick ? [65] : [30, 45, 65, 80, 100, 150]) for (const dist of col === 65 ? [0, 80] : [0]) {
  const c = clampDims(col, dist), f = trunkClamp('front', col, dist), b = trunkClamp('back', col, dist);
  check(`Schelle vorne ${col}/${dist}`, f, 60);
  check(`Schelle hinten ${col}/${dist}`, b, 60);
  const both = f.clone().fuse(b.clone()) as Shape3D;
  const col0 = common(both, cylZ(col / 2 + TRUNK.rubber, -1, 40));
  if (col0 > 0.1) fail(`Säule ${col}: ${col0.toFixed(1)} mm³`);
  // Schraube M5 × 30 mit Kopf (Ø8,5 × 5) und Mutter (SW 8, hier als Kreis Ø8 im Sechskant) je Seite; Weg für den Kopf nach außen
  for (const x of [-c.xs, c.xs]) {
    const along = (r: number, y0: number, y1: number) => cylZ(r, y0, y1).rotate(-90, [0, 0, 0], [1, 0, 0]).translate([x, 0, c.zs]) as Shape3D;
    const s = 2 + TRUNK.seat;
    for (const [n, q] of [['Schaft', along(2.5, -s, 30 - s)], ['Kopf', along(4.25, -s - 60, -s)], ['Mutter', along(4, s, s + 60)]] as const) { const v = common(both, q); if (v > 0.1) fail(`${n} Säule ${col}: ${v.toFixed(1)} mm³`); }
  }
  // Gabel auf der Zunge
  if (col === 65) for (const port of ['female', 'male'] as const) {
    const j = jointDims(32, DEFAULT_TRUNK.grip), sd = socketDims(j, port, 23, true), s = trunkSocket(j, port, 23, port === 'female' ? 23 : 18.9, true);
    const j2 = s.clone().fuse(cylZ(24.5, sd.zk, sd.zk + 33) ) as Shape3D;
    for (const g of [-45, 0, 45]) {
      // Gabelachse x → Säulenachse z; das Rohr liegt quer vor der Säule
      const placed = j2.clone().translate([0, -sd.yF, -sd.zF]).rotate(90, [0, 0, 0], [0, 1, 0]).rotate(g, [0, 0, 0], [0, 0, 1]);
      const bb = placed.boundingBox.bounds;
      const v = common(both, placed.translate([0, c.yP, 8]) as Shape3D);
      if (process.argv.includes('-v')) console.log('Gabel', port, g, v.toFixed(1), JSON.stringify(bb.map((q) => q.map((x) => Math.round(x)))));
      if (v > 1) fail(`Gabel ${port} ${g}°: ${v.toFixed(1)} mm³`);
    }
  }
}
// Druckbett: kein Teil über einem anderen (Grundrisse als Kasten), nötige Größe
for (const [W, o] of [[7, {}], [9, { port: 'male', end: 'crescent', hole: 100 }], [7, { column: 150, end: 'funnel', funnelD: 160 }], [7, { clamp: false, end: 'flat', links: 20 }], [7, { dist: 80 }]] as [number, Partial<TrunkSpec>][]) {
  const s = { ...DEFAULT_TRUNK, column: 65, ...o }, parts = partsTrunk(deriveParams({ generalMaterialWidth: W }), { text: false, knurl: false, trunk: s });
  const box = new Map<string, number[]>();
  for (const q of parts) {
    const [a, b] = q.make().boundingBox.bounds, k = q.object!, c = box.get(k) ?? [Infinity, Infinity, -Infinity, -Infinity];
    box.set(k, [Math.min(c[0], a[0]), Math.min(c[1], a[1]), Math.max(c[2], b[0]), Math.max(c[3], b[1])]);
  }
  const all = [...box.entries()];
  all.forEach(([n, a], i) => all.slice(i + 1).forEach(([m, b]) => { if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > -1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > -1) fail(`Bett: ${n} und ${m} zu nah`); }));
  const e = trunkDims(deriveParams({ generalMaterialWidth: W }), s).bed;
  console.log(`Bett ${JSON.stringify(o)}: ${e.width.toFixed(0)} × ${e.depth.toFixed(0)} mm`);
}
console.log(bad ? `${bad} Fehler` : 'Saugrüssel: alles in Ordnung');
process.exit(bad ? 1 : 0);
