/**
 * Versionen der Geometrie-Module für den dauerhaften Zwischenspeicher im Browser (IndexedDB).
 *
 * Jedes Modul in src/lib/osvac bekommt eine Prüfsumme über sich selbst und alle Dateien, die es (auch über Umwege)
 * importiert, dazu die Schrift und package-lock.json (replicad/OpenCascade-Version). Ein gespeichertes Teil, das nur
 * aus Funktionen dieser Module entsteht, bleibt so über ein Update hinweg gültig, wenn sich keine dieser Dateien
 * geändert hat – auch wenn sich anderswo im Geometrie-Code etwas geändert hat (z. B. ein neuer Halter).
 *
 * Wird von vite.config.ts (Build) und scripts/check-keys.ts (Prüfung der Teile mit eigener Version) benutzt.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

export const GEOM_DIR = 'src/lib/osvac';

/** relative Importe einer Datei (import … from, export … from, import('…')), aufgelöst auf vorhandene .ts-Dateien */
export function importsOf(root: string, file: string): string[] {
  const src = readFileSync(path.join(root, file), 'utf8');
  const out = new Set<string>();
  for (const m of src.matchAll(/(?:from\s+|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
    for (const cand of [base, `${base}.ts`, `${base}/index.ts`]) {
      if (cand.endsWith('.ts') && existsSync(path.join(root, cand))) {
        out.add(cand);
        break;
      }
    }
  }
  return [...out];
}

/** Datei und alle (transitiv) importierten Dateien, sortiert */
export function closureOf(root: string, file: string): string[] {
  const seen = new Set<string>([file]);
  const todo = [file];
  while (todo.length) for (const f of importsOf(root, todo.pop()!)) if (!seen.has(f)) (seen.add(f), todo.push(f));
  return [...seen].sort();
}

/** Modulname (Dateiname ohne .ts) → Datei, für alle Module in src/lib/osvac */
export function geomModules(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of readdirSync(path.join(root, GEOM_DIR)).sort()) if (f.endsWith('.ts')) out[f.slice(0, -3)] = `${GEOM_DIR}/${f}`;
  return out;
}

/** Modulname → Prüfsumme (16 Hex-Zeichen) über die Import-Hülle, Schrift und package-lock.json */
export function geomModuleHashes(root: string): Record<string, string> {
  const shared = createHash('sha256')
    .update(readFileSync(path.join(root, 'public/fonts/LiberationSans-Regular.ttf')))
    .update(readFileSync(path.join(root, 'package-lock.json')))
    .digest('hex');
  const out: Record<string, string> = {};
  for (const [name, file] of Object.entries(geomModules(root))) {
    const h = createHash('sha256').update(shared);
    for (const f of closureOf(root, file)) h.update(f).update(readFileSync(path.join(root, f)));
    out[name] = h.digest('hex').slice(0, 16);
  }
  return out;
}
