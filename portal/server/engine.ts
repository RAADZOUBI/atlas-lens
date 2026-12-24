import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';

// The portal reads only the engine's published files (data/engine/) and takes dates and versions
// from engine-manifest.json. It never calculates a score. A file that does not match the manifest
// is reported as it is; nothing is repaired or filled in here.

export type EngineFileCheck = {
  file: string;
  area: string | null;
  rows: number | null;
  ok: boolean;
  problem: string | null;
};

export type EngineStatus = {
  ok: boolean;
  engine: string | null;
  data_as_of: string | null;
  rents_as_of: string | null;
  published: string | null;
  files: EngineFileCheck[];
  problem: string | null;
  checked_at: string;
};

type Manifest = {
  engine?: string;
  data_as_of?: string;
  rents_as_of?: string;
  published?: string;
  files?: { file: string; area?: string | null; rows?: number | null; bytes?: number; sha256?: string }[];
};

let cached: EngineStatus | null = null;

export function engineStatus(force = false): EngineStatus {
  if (cached && !force) return cached;
  const checked_at = new Date().toISOString();
  const manifestPath = path.join(config.engineDir, 'engine-manifest.json');
  let manifest: Manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Manifest;
  } catch (e) {
    cached = {
      ok: false,
      engine: null,
      data_as_of: null,
      rents_as_of: null,
      published: null,
      files: [],
      problem: 'The engine manifest could not be read, so no engine number is shown.',
      checked_at,
    };
    return cached;
  }
  const files: EngineFileCheck[] = (manifest.files || []).map((f) => {
    const p = path.join(config.engineDir, f.file);
    let problem: string | null = null;
    try {
      const buf = fs.readFileSync(p);
      if (typeof f.bytes === 'number' && buf.length !== f.bytes) problem = 'its size differs from the manifest';
      else if (f.sha256 && crypto.createHash('sha256').update(buf).digest('hex') !== f.sha256)
        problem = 'its checksum differs from the manifest';
    } catch {
      problem = 'the file is missing';
    }
    return { file: f.file, area: f.area ?? null, rows: f.rows ?? null, ok: !problem, problem };
  });
  cached = {
    ok: files.length > 0 && files.every((f) => f.ok),
    engine: manifest.engine ?? null,
    data_as_of: manifest.data_as_of ?? null,
    rents_as_of: manifest.rents_as_of ?? null,
    published: manifest.published ?? null,
    files,
    problem: files.length === 0 ? 'The manifest lists no files.' : null,
    checked_at,
  };
  return cached;
}

// Every building key the engine's map files know, with the engine's own name for it.
// Used to check that a listing or a deal points at a real building; no value is read from it here.
let keys: Map<string, { name: string; area: string | null; dld_project_no: string | null }> | null = null;

export function engineKeys(): Map<string, { name: string; area: string | null; dld_project_no: string | null }> {
  if (keys) return keys;
  const out = new Map<string, { name: string; area: string | null; dld_project_no: string | null }>();
  for (const f of engineStatus().files) {
    if (!f.file.endsWith('-map.geojson') || !f.ok) continue;
    const g = JSON.parse(fs.readFileSync(path.join(config.engineDir, f.file), 'utf8')) as {
      features?: { properties?: Record<string, unknown> }[];
    };
    for (const ft of g.features || []) {
      const p = ft.properties || {};
      const k = p.engine_building_key;
      if (typeof k === 'string')
        out.set(k, {
          name: typeof p.name === 'string' ? p.name : k,
          area: f.area,
          dld_project_no: p.dld_project_no == null ? null : String(p.dld_project_no),
        });
    }
  }
  keys = out;
  return out;
}

export function resetEngineCache(): void {
  cached = null;
  keys = null;
}
