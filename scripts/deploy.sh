#!/usr/bin/env bash
# Publica o build estático em agenciaafrica.com.br (DirectAdmin, sem Node no servidor).
# Uso: BUILD_TARGET=static npm run build && FTP_HOST=... FTP_USER=... FTP_PASS=... scripts/deploy.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/.output/public"
REMOTE_PATH="${REMOTE_PATH:-/domains/agenciaafrica.com.br/public_html}"
REMOTE_PATH="/${REMOTE_PATH#/}"
: "${FTP_HOST:?defina FTP_HOST}" "${FTP_USER:?defina FTP_USER}" "${FTP_PASS:?defina FTP_PASS}"

BASE="ftp://${FTP_HOST}${REMOTE_PATH}"
CURL=(curl -sS --ssl-reqd --ftp-create-dirs -u "${FTP_USER}:${FTP_PASS}")

[ -f "$SRC/_shell.html" ] || { echo "sem .output/public/_shell.html: rode BUILD_TARGET=static npm run build" >&2; exit 1; }

put() {
  "${CURL[@]}" -T "$1" "$BASE/$2"
}

# O host serve index.html como fallback do SPA; ele é o próprio shell.
put "$SRC/_shell.html" "_shell.html"
put "$SRC/_shell.html" "index.html"

while IFS= read -r rel; do
  put "$SRC/$rel" "$rel"
done < <(cd "$SRC" && find . -type f ! -name "_headers" ! -name "_shell.html" ! -name "index.html" | sed 's|^\./||')

# Remove bundles de builds anteriores para o diretório de assets não crescer sem limite.
for remote in $("${CURL[@]}" "$BASE/assets/" --list-only 2>/dev/null || true); do
  case "$remote" in .|..) continue ;; esac
  [ -e "$SRC/assets/$remote" ] || "${CURL[@]}" -Q "DELE ${REMOTE_PATH}/assets/${remote}" "$BASE/" >/dev/null
done

echo "deploy ok -> ${FTP_HOST}${REMOTE_PATH}"
