#!/usr/bin/env bash
# Mengecek apakah back-end hidup. Pemakaian: ./healthcheck.sh [URL]
URL="${1:-http://localhost:5000/health}"
if curl -fsS --max-time 5 "$URL" > /dev/null; then
  echo "[OK]   $(date '+%H:%M:%S') Back-end hidup: $URL"
else
  echo "[FAIL] $(date '+%H:%M:%S') Back-end tidak merespons: $URL"
  exit 1
fi
