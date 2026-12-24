#!/usr/bin/env bash
# The test host (the Replit app) runs this to get and build the portal. It takes the code from the
# "portal" branch on GitHub, never from "main", and holds no secret: those stay in the host's own store.
#
#   build:  bash host-build.sh            (kept in the Replit app as scripts/atlas-build.sh)
#   run:    cd atlas/portal && NODE_ENV=production node dist/server/index.js
set -euo pipefail
BRANCH="${ATLAS_BRANCH:-portal}"
rm -rf atlas
git clone --quiet --depth 1 --branch "$BRANCH" https://github.com/RAADZOUBI/atlas-lens.git atlas
git -C atlas rev-parse HEAD > atlas/portal/.commit
rm -rf atlas/.git
cd atlas/portal
npm ci --include=dev --no-audit --no-fund
npm run build
npm prune --omit=dev --no-audit --no-fund
echo "Atlas portal built from $BRANCH at $(cut -c1-7 .commit)"
