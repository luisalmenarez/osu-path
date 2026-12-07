#!/bin/sh
# Fails on high or critical advisories, except the justified ones listed in
# .github/audit-ignore.txt. Same command locally (`bun run audit`) and in CI.
set -eu

ignore_file=".github/audit-ignore.txt"
ignores=$(grep -oE '^GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}' "$ignore_file" | sed 's/^/--ignore=/' | tr '\n' ' ')

# shellcheck disable=SC2086 # word splitting is intended: one flag per ID
exec bun audit --audit-level=high $ignores
