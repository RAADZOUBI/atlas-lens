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

const usd = (v: string | undefined, or: number): number => (v !== undefined && v.trim() !== '' && Number(v) >= 0 ? Number(v) : or);

export const config = {
  port: Number(process.env.PORT || 5000),
  prod: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL || '',
  // Secrets. None of them is ever written to a page, a log or the repo.
  sessionSecretEnv: process.env.SESSION_SECRET || '',
  mapboxToken: (process.env.MAPBOX_TOKEN || '').trim(),
  // The AI's key. It lives in the host's secrets, goes to the AI's own address and nowhere else. Without it the ready
  // answers stay. The two limits are in US dollars, for the whole agency.
  aiKey: (process.env.ANTHROPIC_API_KEY || '').trim(),
  aiUrl: (process.env.NODE_ENV !== 'production' && process.env.ATLAS_AI_URL) || 'https://api.anthropic.com',
  aiMonthUsd: usd(process.env.AI_MONTH_USD, 50),
  aiDayUsd: usd(process.env.AI_DAY_USD, 5),
  // What is running: the commit, when the host tells us.
  commit: (process.env.ATLAS_COMMIT || builtCommit()).slice(0, 7),
  portalDir,
  repoDir,
  root: portalDir,
  webDir: path.join(portalDir, 'dist', 'web'),
  migrationsDir: path.join(portalDir, 'server', 'migrations'),
  storyFile: path.join(portalDir, 'server', 'seed', 'story.json'),
  recordsFile: path.join(portalDir, 'server', 'seed', 'records.json'),
  companyFile: path.join(portalDir, 'server', 'seed', 'company.json'),
  marketDaysFile: path.join(portalDir, 'server', 'seed', 'market-days.json'),
  demoAgencyFile: path.join(repoDir, 'data', 'desk', 'demo-agency.json'),
  dataDir: path.join(repoDir, 'data'),
  engineDir: path.join(repoDir, 'data', 'engine'),
  lensPage: path.join(repoDir, 'index.html'),
  sessionHours: 24,
};

export type Config = typeof config;
