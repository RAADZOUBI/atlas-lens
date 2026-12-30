import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { engineStatus } from './engine';

// The small numbers behind Asset, Pulse and Alpha, for the Engine page's "How it works": engine-parts.json with only what the
// page shows. Every value is the engine's own. Null when the file is missing or is not the one the manifest names.

const FILE = 'engine-parts.json';
type Part = { name: string; weight_set: number; weight_used: number | null; score: number | null; contrib: number | null; part_en: string | null; pending_reason: string | null };
type Score = { conf_pct: number | null; pending_reason: string | null; parts: Part[] };
type Row = { engine_building_key: string; asset: Score; pulse: Score; alpha: Score };
const lite = (s: Score) => ({ conf: s.conf_pct, why: s.pending_reason, parts: s.parts.map((p) => ({ n: p.name, w: p.weight_used ?? p.weight_set, s: p.score, c: p.contrib, en: p.part_en, why: p.pending_reason })) });

let held: string | null | undefined;
export function partsForPage(): string | null {
  if (held === undefined) {
    const ok = engineStatus().files.some((f) => f.file === FILE && f.ok);
    const rows = ok ? (JSON.parse(fs.readFileSync(path.join(config.engineDir, FILE), 'utf8')) as { buildings: Row[] }).buildings : null;
    held = rows ? JSON.stringify(Object.fromEntries(rows.map((b) => [b.engine_building_key, { asset: lite(b.asset), pulse: lite(b.pulse), alpha: lite(b.alpha) }]))) : null;
  }
  return held;
}
