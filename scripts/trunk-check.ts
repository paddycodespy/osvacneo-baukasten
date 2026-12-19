/**
 * Prüfung der Saugrüssel-Teile: gültig, ein Körper, nicht umgestülpt (Fuse mit einem Würfel vergrößert das Volumen),
 * Gelenk schwenkt bis α ohne Anstoßen. usage: npx tsx scripts/trunk-check.ts
 */
import opencascade from 'replicad-opencascadejs';
import { setOC, makeBox, measureVolume, type Shape3D } from 'replicad';
import path from 'path';
import { fileURLToPath } from 'url';
import * as T from '../src/lib/osvac/trunk';
import { partsTrunk, partsProbe } from '../src/lib/osvac/assemblies';
import { deriveParams } from '../src/lib/osvac/params';
import { DEFAULT_PIPE } from '../src/lib/osvac/machine';

const here = path.dirname(fileURLToPath(import.meta.url));
const OC = await opencascade({ locateFile: (f: string) => path.join(here, '../node_modules/replicad-opencascadejs/dist/', f) });
setOC(OC);
let bad = 0;
function check(name: string, s: Shape3D) {
  const v = measureVolume(s);
  const bb = s.boundingBox.bounds;
  const an = new OC.BRepCheck_Analyzer((s as unknown as { wrapped: never }).wrapped, false, false);
  const valid = an.IsValid();
  an.delete();
  // Würfel an einer Ecke des Hüllquaders, halb außerhalb: Fuse muss größer werden als jedes einzelne
  const c = [bb[1][0], (bb[0][1] + bb[1][1]) / 2, (bb[0][2] + bb[1][2]) / 2];
  const box = makeBox([c[0] - 2, c[1] - 2, c[2] - 2], [c[0] + 2, c[1] + 2, c[2] + 2]) as unknown as Shape3D;
  const fused = measureVolume(s.clone().fuse(box));
  const ok = valid && v > 0 && fused > v - 1e-3 && fused <= v + 64.5 && bb[0][2] > -0.01 && bb[0][2] < 0.01;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FEHL'} ${name}: V ${v.toFixed(0)}, fuse ${fused.toFixed(0)}, z ${bb[0][2].toFixed(2)}…${bb[1][2].toFixed(1)}, valid ${valid}`);
}
for (const d of [15, 25, 32, 40]) {
  const g = T.segLayout(d, 0.15);
  const s = T.segment(g);
  check(`Glied d${d}`, s);
  // Schwenken: Napf von Glied 2 auf die Kugel von Glied 1
  const ball = s.clone().translate([0, 0, -(g.hm + g.L)]);
  for (const a of [0, T.SEG.alpha - 1]) {
    const sock = s.clone().translate([0, 0, -g.hm]).rotate(a, [0, 0, 0], [1, 0, 0]);
    console.log(`     Schwenk ${a}°: Überschneidung ${measureVolume(ball.clone().intersect(sock)).toFixed(0)} mm³`);
  }
  check(`Trichter d${d} Ø80`, T.funnel(g, 80, false));
  check(`Trichter d${d} Ø120 Bürste`, T.funnel(g, 120, true));
  check(`Bohrhaube d${d} Loch 40`, T.hood(g, 40, false));
  check(`Bohrhaube d${d} Loch 100 Bürste`, T.hood(g, 100, true));
  // eine Größe je Rüssel reicht (jede halbe Haube braucht viel Speicher, alle zusammen sprengen ihn)
  const hh = d <= 15 ? 40 : d <= 25 ? 60 : 100;
  check(`Halbe Haube d${d} ${hh}`, T.halfHood(g, hh));
  check(`Rohr d${d}`, T.openPipe(g, 50));
  check(`Stützscheibe d${d}`, T.ballSupport(g));
  check(`Kugel auf M32 d${d}`, T.ballOnPort(g, 16, 19));
  check(`Kugel auf M50 d${d}`, T.ballOnPort(g, 25, 28));
  check(`Kugel umgekehrt d${d} → F32`, T.invertedBall(g, 16, 23));
  check(`Kugel umgekehrt d${d} → M20`, T.invertedBall(g, 10, 13));
  check(`Napf oben d${d}`, T.socketUp(g).translate([0, 0, T.socketUpLayout(g).depth]));
  const nb = T.nozzleBall(g, -40).translate([0, 0, 40]);
  check(`Düsenkugel d${d}`, nb);
  for (const [col, gap] of [[45, 9], [60, 12], [75, 12], [97, 12], [150, 120]]) {
    const s2 = { ...T.DEFAULT_TRUNK, d, column: col, clampGap: Math.max(gap, T.clampGapMin(col)) };
    const lay = T.anchorLayout(g, 16, 23, s2, 24);
    check(`Anschluss d${d} F32`, T.anchorBody(g, lay, 16, 23));
    check(`Schelle d${d} Säule ${col} Abstand ${s2.clampGap}`, T.clampBody(g, lay, s2, 16, 23));
  }
}
// Schelle: über die ganze Spanne der Säule muss an den Kanten der Laschen genug Material über dem Dach der Spitze des
// Säulenlochs stehen (sonst schneidet das Dach einen dünnen Schlitz zwischen Ring und Lasche, Fehler bis 19.12.)
{
  const C = T.CLAMP;
  let worst = Infinity, at = 0;
  for (let col = 45; col <= 150; col += 0.5) {
    const RoS = col / 2 + C.play + T.clampWall(col);
    const peak = (col / 2 + C.play) * Math.SQRT2;
    const ce = T.clampEars(col, RoS);
    for (const e of [C.gap / 2 + C.earHead, C.gap / 2 + C.earNut]) {
      const edge = Math.max(e, ce.w > Math.min(C.gap / 2 + C.earHead, C.gap / 2 + C.earNut) ? ce.w : 0);
      const m = Math.sqrt(Math.max(0, RoS * RoS - edge * edge)) - (peak - edge);
      if (m < worst) { worst = m; at = col; }
    }
  }
  const ok = worst >= 1.9;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FEHL'} Schelle Ø45–150: Material über dem Dach an den Laschenkanten mindestens ${worst.toFixed(2)} mm (Säule ${at})`);
}

// ganze Aufbauten wie in der App
const p = deriveParams({});
const cases: [string, Partial<T.TrunkSpec>][] = [
  ['Standard', {}],
  ['Stecker + Schelle 60 + Bohrhaube 100 Bürste', { a: 'male', clamp: true, column: 60, b: 'hood', hole: 100, brush: true, count: 4 }],
  ['Kupplung + Schelle 150 + Düse gebogen', { clamp: true, column: 150, clampGap: 60, b: 'nozzle', nozzleKind: 'bent', nozzleLength: 180, count: 3 }],
  ['Stutzen + Stecker vorne', { a: 'machine', b: 'male', bD: 32, count: 2 }],
  ['Kupplung + Kupplung vorne d32', { d: 32, b: 'female', bD: 40, count: 2 }],
  ['Rohr, 30 Glieder', { b: 'pipe', count: 30 }],
  ['Breitdüse d15', { d: 15, b: 'nozzle', nozzleKind: 'wide', nozzleLength: 120, count: 1 }],
];
for (const [name, c] of cases) {
  const t0 = Date.now();
  const parts = partsTrunk(p, { trunk: { ...T.DEFAULT_TRUNK, ...c }, pipe: DEFAULT_PIPE, text: false, knurl: false });
  let v = 0, zmin = Infinity, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of parts) {
    const sh = q.make();
    v += measureVolume(sh);
    const b = sh.boundingBox.bounds;
    zmin = Math.min(zmin, b[0][2]); x0 = Math.min(x0, b[0][0]); x1 = Math.max(x1, b[1][0]); y0 = Math.min(y0, b[0][1]); y1 = Math.max(y1, b[1][1]);
  }
  const objs = new Set(parts.map((q) => q.object)).size;
  const ok = zmin > -0.05 && zmin < 0.05;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FEHL'} ${name}: ${parts.length} Körper, ${objs} Objekte, Bett ${(x1 - x0).toFixed(0)} × ${(y1 - y0).toFixed(0)} mm, z min ${zmin.toFixed(2)}, ${(Date.now() - t0) / 1000} s`);
}
const pr = partsProbe(p, { probe: { items: [{ t: 'R', d: 25, fit: 0.15 }] } });
console.log('Probestück', pr.map((q) => q.name).join(', '), measureVolume(pr[0].make()).toFixed(0));
console.log(bad ? `${bad} Fehler` : 'alles ok');
process.exit(bad ? 1 : 0);
