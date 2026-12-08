#!/usr/bin/env bash
# Menyiapkan dan menjalankan back-end di EC2 Ubuntu (jalankan dari folder repo).
# Pemakaian: chmod +x scripts/setup-backend.sh && ./scripts/setup-backend.sh
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)/backend"

echo ">> Memasang paket sistem"
sudo apt-get update -y
sudo apt-get install -y python3 python3-venv python3-pip curl

echo ">> Membuat virtual environment dan memasang dependensi"
cd "$APP_DIR"
python3 -m venv venv
./venv/bin/pip install --upgrade pip
./venv/bin/pip install -r requirements.txt
[ -f .env ] || cp .env.example .env

echo ">> Membuat service systemd (gunicorn, port 5000)"
sudo tee /etc/systemd/system/kantin-backend.service > /dev/null << UNIT
[Unit]
Description=Kantin Kampus Back-end
After=network.target

[Service]
User=$USER
WorkingDirectory=$APP_DIR
ExecStart=$APP_DIR/venv/bin/gunicorn -w 2 -b 0.0.0.0:5000 app:app
Restart=always

[Install]
WantedBy=multi-user.target
UNIT

sudo systemctl daemon-reload
sudo systemctl enable --now kantin-backend
sleep 2
curl -fsS http://localhost:5000/health && echo && echo ">> Back-end berjalan."
