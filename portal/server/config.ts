import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The built server runs from portal/dist/server/index.js, so the portal folder is two levels up
// and the repo (with the Lens's index.html and data/) one more.
const here = path.dirname(fileURLToPath(import.meta.url));
const portalDir = process.env.ATLAS_PORTAL_DIR
  ? path.resolve(process.env.ATLAS_PORTAL_DIR)
  : path.resolve(here, '../..');
const repoDir = process.env.ATLAS_REPO_DIR ? path.resolve(process.env.ATLAS_REPO_DIR) : path.resolve(portalDir, '..');

// The host's build (portal/tools/host-build.sh) writes the commit it fetched into portal/.commit.
function builtCommit(): string {
  try {
    return fs.readFileSync(path.join(portalDir, '.commit'), 'utf8').trim();
  } catch {
    return '';
  }
}

export const config = {
  port: Number(process.env.PORT || 5000),
  prod: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL || '',
  // Secrets. None of them is ever written to a page, a log or the repo.
  sessionSecretEnv: process.env.SESSION_SECRET || '',
  mapboxToken: (process.env.MAPBOX_TOKEN || '').trim(),
  // What is running: the commit, when the host tells us.
  commit: (process.env.ATLAS_COMMIT || builtCommit()).slice(0, 7),
  portalDir,
  repoDir,
  root: portalDir,
  boardsDir: path.join(portalDir, 'dist', 'boards'),
  webDir: path.join(portalDir, 'dist', 'web'),
  migrationsDir: path.join(portalDir, 'server', 'migrations'),
  storyFile: path.join(portalDir, 'server', 'seed', 'story.json'),
  recordsFile: path.join(portalDir, 'server', 'seed', 'records.json'),
  demoAgencyFile: path.join(repoDir, 'data', 'desk', 'demo-agency.json'),
  dataDir: path.join(repoDir, 'data'),
  engineDir: path.join(repoDir, 'data', 'engine'),
  lensPage: path.join(repoDir, 'index.html'),
  sessionHours: 24,
};

export type Config = typeof config;
