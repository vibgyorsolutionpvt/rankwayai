#!/usr/bin/env bash
# Restore the custom Hostinger .htaccess files from deploy/htaccess.
# Safe to run after every deploy. Does not touch .env or uploads.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ROOT_SRC="$ROOT/deploy/htaccess/root.htaccess"
PUBLIC_SRC="$ROOT/deploy/htaccess/public.htaccess"

if [[ ! -f "$ROOT_SRC" || ! -f "$PUBLIC_SRC" ]]; then
  echo "ERROR: missing deploy/htaccess restore copies"
  exit 1
fi

cp "$ROOT_SRC" "$ROOT/.htaccess"
cp "$PUBLIC_SRC" "$ROOT/public/.htaccess"

echo "Restored .htaccess and public/.htaccess from deploy/htaccess"
