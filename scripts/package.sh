#!/usr/bin/env bash
# Build a clean source ZIP: no dependencies, no build output, no secrets.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

name="${1:-mirra-virtual-fitting-room.zip}"
rm -f "$name"

zip -r -q "$name" . \
  -x "node_modules/*" \
  -x ".git/*" \
  -x "dist/*" \
  -x ".env" \
  -x ".env.local" \
  -x ".env.*.local" \
  -x "*.zip" \
  -x "*.log" \
  -x ".DS_Store" \
  -x "coverage/*" \
  -x "verification/*" \
  -x ".vite/*" \
  -x "npm-debug.log*"

echo "Created $name ($(du -h "$name" | cut -f1))"
