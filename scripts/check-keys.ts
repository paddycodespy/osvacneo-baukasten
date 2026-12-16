/**
 * Prüft die Zwischenspeicher-Schlüssel: Körper mit gleichem Schlüssel aus verschiedenen Adaptertypen
 * müssen identisch sein (npm run test:keys).
 */
import opencascade from 'replicad-opencascadejs';
import { setOC, measureVolume } from 'replicad';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { deriveParams } from '../src/lib/osvac/params';
import { initFont } from '../src/lib/osvac/text';
import { KINDS } from '../src/lib/osvac/catalog';
import { TEMPLATES } from '../src/lib/osvac/freeform';
import { GEOM_DIR, closureOf, geomModules } from './lib/geom-modules';
const here = path.dirname(fileURLToPath(import.meta.url));
setOC(await opencascade({ locateFile: (f: string) => path.join(here, '../node_modules/replicad-opencascadejs/dist/', f) }));
await initFont(fs.readFileSync(path.join(here, '../public/fonts/LiberationSans-Regular.ttf')).buffer as ArrayBuffer);
const p = deriveParams({ maleDiameterInner: 25, femaleDiameterInner: 32, hoseDiameterInner: 36 });
const pipe = { d1Inner: 29.3, d2Inner: 33.3, length: 30, wall: 3, transition: 8, screwHoles: true };
const by = new Map<string, { kind: string; make: () => any }[]>();
for (const o of [{ text: false, knurl: false, supports: true }, { text: true, knurl: true, supports: true }, { text: false, knurl: false, supports: true, swivel: 'print' as const }, { text: true, knurl: true, supports: true, swivel: 'print' as const, hosePitch: 12.8 }])
  for (const k of KINDS) for (const q of k.parts!(p, { ...o, pipe })) { const a = by.get(q.key) ?? []; a.push({ kind: k.id, make: q.make }); by.set(q.key, a); }
let bad = 0;
for (const [key, a] of by) {
  const kinds = [...new Set(a.map((x) => x.kind))];
  if (kinds.length < 2) continue;
  const sig = kinds.map((kd) => { const s = a.find((x) => x.kind === kd)!.make(); const b = s.boundingBox.bounds.flat().map((v: number) => v.toFixed(2)).join(','); const v = measureVolume(s).toFixed(0); s.delete(); return v + '|' + b; });
  const same = sig.every((x) => x === sig[0]);
  if (!same) bad++;
  console.log(same ? 'gleich ' : 'FEHLER ', JSON.parse(key)[0], kinds.join(','), same ? '' : sig.join('  '));
}
console.log('Kollisionen', bad);

// --- Herkunft der Teile (Part.origin, dauerhafter Zwischenspeicher über Updates) ---
// Ein Teil mit Herkunft bleibt im Browser gespeichert, solange sich seine Module (samt Importen) und der Quelltext von
// make nicht ändern. Das ist nur richtig, wenn make keine anderen Funktionen aufruft: Jeder Aufruf im Quelltext muss
// eine Funktion sein, die assemblies.ts aus einem dieser Module (oder ihren Importen) importiert, oder eine Methode
// (.translate(), .make() einer Hülle …). Lokale Hilfsfunktionen in assemblies.ts sind nicht erlaubt: ändert man sie,
// bliebe der Schlüssel gleich und der Browser zeigte veraltete Geometrie.
const root = path.join(here, '..');
const mods = geomModules(root);
const asmSrc = fs.readFileSync(path.join(root, GEOM_DIR, 'assemblies.ts'), 'utf8');
const imported = new Map<string, string>(); // Name in assemblies.ts → Datei
for (const m of asmSrc.matchAll(/import\s*\{([^}]*)\}\s*from\s*'(\.{1,2}\/[^']+)'/g)) {
  const file = path.posix.normalize(path.posix.join(GEOM_DIR, m[2])) + '.ts';
  for (const raw of m[1].split(',')) {
    const t = raw.trim().replace(/^type\s+/, '');
    if (!t) continue;
    const [orig, alias] = t.split(/\s+as\s+/);
    imported.set((alias ?? orig).trim(), file);
  }
}
const GLOBALS = new Set(['Math', 'Number', 'String', 'Boolean', 'Array', 'Object', 'JSON']);
const KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'return', 'typeof', 'function', 'catch', 'new']);
const callsIn = (code: string) => {
  const noStr = code.replace(/`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"/g, "''");
  return [...noStr.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[2]).filter((n) => !KEYWORDS.has(n));
};
const opts = [
  { text: true, knurl: true, supports: true, pipe },
  { text: true, knurl: true, supports: true, swivel: 'print' as const, pipe, hoseHand: 'right' as const, hosePitch: 12.8 },
  ...TEMPLATES.map((t) => ({ text: true, knurl: true, supports: true, free: t.make() })),
];
let originBad = 0, withOrigin = 0, unwrapped = 0;
const seenCode = new Set<string>();
for (const o of opts)
  for (const k of KINDS) {
    let parts;
    try { parts = k.parts!(p, o); } catch { continue; }
    for (const q of parts) {
      if (!q.origin) continue;
      if (q.origin.make !== q.make) { unwrapped++; continue; } // make ersetzt ohne rewrap: globale Version, sicher
      withOrigin++;
      const sig = q.name + '|' + q.origin.mods.join(',') + '|' + q.origin.code.join('|');
      if (seenCode.has(sig)) continue;
      seenCode.add(sig);
      const missing = q.origin.mods.filter((m) => !mods[m]);
      const allowed = new Set(q.origin.mods.filter((m) => mods[m]).flatMap((m) => closureOf(root, mods[m])));
      const problems = [...missing.map((m) => `unbekanntes Modul ${m}`)];
      for (const code of q.origin.code)
        for (const n of callsIn(code)) {
          if (GLOBALS.has(n)) continue;
          const f = imported.get(n);
          if (!f) problems.push(`${n}() ist keine importierte Funktion (lokale Hilfsfunktion?)`);
          else if (!allowed.has(f)) problems.push(`${n}() kommt aus ${f}, nicht aus ${q.origin.mods.join(', ')} oder deren Importen`);
        }
      if (problems.length) {
        originBad++;
        console.log('FEHLER  Herkunft', k.id, q.name, '–', [...new Set(problems)].join('; '), '\n        ', q.origin.code.join(' | '));
      }
    }
  }
console.log(`Herkunft: ${withOrigin} Teile mit eigener Version (${seenCode.size} verschiedene), ${unwrapped} ohne (Hülle ohne rewrap), Fehler ${originBad}`);
process.exit(bad || originBad ? 1 : 0);
