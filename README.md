# Kantin Kampus - Aplikasi Pemesanan Kantin

Tugas Komputasi Awan dan Terdistribusi (CAK3EAB3), kelompok Cutesy Cloud, kelas IF-48-03.
Aplikasi web pemesanan kantin kampus: pembeli memesan menu dari ponsel, admin mengelola menu, pesanan, dan pengguna.

- **Front-end:** Vite + JavaScript (single page, hash routing) di folder `frontend/`
- **Back-end:** Flask REST API di folder `backend/`
- **Komunikasi:** HTTP (fetch + JSON), token Bearer
- **Data:** hardcode dict/JSON di `backend/data.py` (tanpa database sesuai ketentuan tugas)

## Entitas
| Entitas | Operasi |
|---|---|
| User | register, login, CRUD oleh admin |
| Menu | CRUD oleh admin, daftar + filter untuk pembeli |
| Order | checkout, riwayat, batalkan, update status |

Fitur lintas entitas: checkout pesanan (User, Menu, Order), batalkan pesanan (Order, Menu), dashboard (User, Menu, Order).

## Halaman Tentang Tim dan Vercel (Tugas 12)
Front-end punya halaman profil anggota di `#/tim` (data di `frontend/src/team.js`) dan di-deploy ke Vercel. Pengaturan deploy ada di `frontend/README.md`.

## Menjalankan secara lokal
**Back-end** (Python 3.10+):
```bash
cd backend
python3 -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # APP_ENV=development
python app.py                                          # http://localhost:5000
```
**Front-end** (Node.js 18+):
```bash
cd frontend
npm ci
npm run dev                                            # http://localhost:5173
```
Akun demo: `admin@kantin.ac.id / admin123` (admin), `budi@student.ac.id / budi123` (pembeli).

## Endpoint API
| Method | Path | Akses |
|---|---|---|
| GET | /health | publik |
| POST | /api/auth/register, /api/auth/login | publik |
| GET | /api/menus | publik |
| POST, PUT, DELETE | /api/menus, /api/menus/{id} | admin |
| GET, POST, PUT, DELETE | /api/users, /api/users/{id} | admin |
| POST | /api/orders (checkout) | login |
| GET | /api/orders (milik sendiri, admin: semua) | login |
| POST | /api/orders/{id}/cancel | pemilik / admin |
| PATCH | /api/orders/{id}/status | admin |
| GET | /api/dashboard | admin |

## Script Linux
- `scripts/info.sh` menampilkan info server (OS, CPU, RAM, disk, IP).
- `scripts/healthcheck.sh` mengecek endpoint `/health`.
- `scripts/setup-backend.sh` memasang dan menjalankan back-end di VM Ubuntu (systemd + gunicorn, 1 worker 4 thread).
- `scripts/setup-frontend.sh` build front-end, memasang Nginx, dan meneruskan `/api` ke back-end (aplikasi diakses di port 80).
- `scripts/nginx-kantin.conf` konfigurasi Nginx yang dipakai script di atas.

## Catatan
Data disimpan di memori proses. Saat server di-restart, data kembali ke isi `data.py`.
Karena data dan token login ada di memori, back-end harus dijalankan dengan **1 worker** (gunicorn `-w 1 --threads 4`). Lebih dari satu worker atau instance membuat tiap proses punya data dan sesi sendiri.

## Deploy ke VM (Azure, AWS, dan sejenisnya)
VM Ubuntu 24.04 dengan port 22 dan 80 terbuka:
```bash
git clone https://github.com/<username>/kantin-kampus.git && cd kantin-kampus
chmod +x scripts/*.sh
./scripts/setup-backend.sh
./scripts/setup-frontend.sh
```
Buka `http://<IP-publik-VM>`. Panduan lengkap ada di `Panduan_Deploy_Azure.md`.

## Twelve-Factor (Tugas 13)
- **Codebase:** satu repositori Git untuk front-end dan back-end, dipakai untuk semua deploy (lokal, VM, Vercel).
- **Dependencies:** Python memakai venv + `backend/requirements.txt` (semua versi dikunci); JavaScript memakai `package.json` + `package-lock.json` (`npm ci`).
- **Config:** back-end membaca environment variable lewat `backend/config.py` (`APP_ENV`, `HOST`, `PORT`, `FLASK_DEBUG`, `CORS_ORIGINS`). Front-end memakai `.env.development` dan `.env.production`.
