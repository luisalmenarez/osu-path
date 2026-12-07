#!/bin/sh
# Production build. Migrates first only with MIGRATE_ON_BUILD=true: on a
# platform that builds with access to the database and has no release step
# (Vercel: set it on the Production environment only). Everywhere else the
# build never touches a database, and migrations run as their own release
# step with `bun run db:deploy` (scripts/migrate.ts). Locally and in CI the
# variable is unset.
#
# Run it through `bun run build`: that puts node_modules/.bin on PATH, where
# `prisma` and `next` live. A bare `sh scripts/build.sh` fails with
# "command not found".
set -eu

if [ "${MIGRATE_ON_BUILD:-}" = "true" ]; then
  # A build that is going to fail must not touch the database first.
  bun scripts/migrate.ts
else
  echo "Skipping migrations (MIGRATE_ON_BUILD is not true): run bun run db:deploy as a release step"
fi

exec next build
