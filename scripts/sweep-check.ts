/**
 * Kehrdüse (npm run test:kehrduese): Zusammenbau und Beweglichkeit über Breite und Spiel. Die Platte darf in keiner
 * Stellung die Düse berühren, an der Rohrmuffe nur die Dichtlippe (0,2 mm Pressung, höchstens 40 mm³); Düse und Muffe
 * berühren sich nur an der Trennfläche; das Gitter muss sich einsetzen und herausheben lassen; HT50 passt in die Muffe.
 */
import opencascade from 'replicad-opencascadejs';
import { setOC, measureVolume, type Shape3D } from 'replicad';
import path from 'node:path';
import { sweepBody, sweepGrid, sweepLayout, sweepPlate, sweepSocket, SWEEP } from '../src/lib/osvac/sweep';
import { cylZ } from '../src/lib/osvac/gate';

const root = path.resolve(import.meta.dirname, '..');
setOC(await opencascade({ locateFile: (f: string) => path.join(root, 'node_modules/replicad-opencascadejs/dist/', f) }));
let fail = 0;
for (const [width, pipeGap] of [[150, 0.8], [180, 0.4], [200, 0.1], [236, 0.4], [300, 0.4]]) {
  const l = sweepLayout({ width, pipeGap }), { g, zT, ky } = l;
  const body = sweepBody(l), plate = sweepPlate(l), grid = sweepGrid(l);
  const socket = sweepSocket(l).rotate(180, [0, 0, 0], [1, 0, 0]).translate([0, 0, zT + l.lay.zT]) as Shape3D;
  const common = (a: Shape3D, b: Shape3D) => measureVolume(a.clone().intersect(b.clone()) as Shape3D);
  const bad: string[] = [];
  const max = (what: string, v: number, lim: number) => void (v > lim && bad.push(`${what} ${v.toFixed(2)} mm³`));
  let lip = 0;
  for (let i = 0; i <= 6; i++) {
    const p = plate.clone().translate([(g.P * i) / 6, 0, zT]) as Shape3D;
    max(`Platte ${i}/6 in der Düse`, common(p, body), 0.01);
    const v = common(p, socket);
    lip = Math.max(lip, v);
    max(`Platte ${i}/6 in der Muffe`, v, 40);
    if (i === 0 || i === 6) if (v < 20) bad.push(`Dichtlippe liegt nicht an (${v.toFixed(2)} mm³)`);
  }
  max('Düse in der Muffe', common(body, socket), 0.01);
  const pipe = cylZ(SWEEP.pipe / 2, zT + l.lay.zT - SWEEP.depth, zT + 200);
  max('Rohr in der Muffe', common(pipe, socket), 0.01);
  for (let i = 0; i <= 6; i++) {
    const p = plate.clone().translate([(g.P * i) / 6, 0, zT]) as Shape3D;
    max(`Platte ${i}/6 am Rohr`, common(p, pipe), 0.01);
  }
  for (const [up, tilt] of [[0, 0], [4, -2], [8.5, -5]])
    max(`Gitter ${up} mm angehoben`, common(grid.clone().rotate(tilt, [0, ky + 4, 0], [1, 0, 0]).translate([0, 0, up]) as Shape3D, body), 0.01);
  if (bad.length) fail++;
  console.log(`${bad.length ? 'FEHLER' : 'ok    '} Breite ${width}, Spiel ${pipeGap}: Lippe ${lip.toFixed(1)} mm³, ${((measureVolume(body) + measureVolume(socket) + measureVolume(plate)) / 1000).toFixed(0)} cm³, Zinken ${l.gridGap.toFixed(1)} mm${bad.length ? ' — ' + bad.join(' / ') : ''}`);
}
if (fail) process.exit(1);
console.log('Kehrdüse geht zusammen, Platte und Gitter laufen frei');
