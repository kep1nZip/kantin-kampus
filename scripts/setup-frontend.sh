#!/usr/bin/env bash
# Build front-end, pasang Nginx, dan arahkan /api ke back-end (gunicorn :5000).
# Pemakaian: ./scripts/setup-frontend.sh
# Jika dist/ sudah dibuild di laptop dan di-upload: SKIP_BUILD=1 ./scripts/setup-frontend.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB_DIR=/var/www/kantin

echo ">> Memasang Nginx"
sudo apt-get update -y
sudo apt-get install -y nginx curl

if [ "${SKIP_BUILD:-0}" != "1" ]; then
  echo ">> Memeriksa Node.js (butuh versi 18 atau lebih baru)"
  NODE_MAJOR=0
  command -v node > /dev/null && NODE_MAJOR=$(node -v | sed 's/v\([0-9]*\).*/\1/')
  if [ "$NODE_MAJOR" -lt 18 ]; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
  fi

  echo ">> Build front-end (VITE_API_URL kosong = API lewat alamat yang sama)"
  cd "$ROOT/frontend"
  npm ci
  npm run build
fi

[ -d "$ROOT/frontend/dist" ] || { echo "Folder frontend/dist tidak ada"; exit 1; }

echo ">> Menyalin hasil build ke $WEB_DIR"
sudo mkdir -p "$WEB_DIR"
sudo rm -rf "${WEB_DIR:?}"/*
sudo cp -r "$ROOT"/frontend/dist/* "$WEB_DIR"/

echo ">> Mengatur Nginx"
sudo cp "$ROOT/scripts/nginx-kantin.conf" /etc/nginx/sites-available/kantin
sudo ln -sf /etc/nginx/sites-available/kantin /etc/nginx/sites-enabled/kantin
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx

curl -fsS -o /dev/null http://localhost/ && echo ">> Front-end berjalan. Buka http://<IP-publik-VM>"
