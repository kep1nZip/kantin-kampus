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

## Menjalankan secara lokal
**Back-end** (Python 3.10+):
```bash
cd backend
python3 -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python app.py                                          # http://localhost:5000
```
**Front-end** (Node.js 18+):
```bash
cd frontend
npm install
cp .env.example .env                                   # atur VITE_API_URL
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
- `scripts/setup-backend.sh` memasang dan menjalankan back-end di EC2 Ubuntu (systemd + gunicorn).

## Catatan
Data disimpan di memori proses. Saat server di-restart, data kembali ke isi `data.py`.
Jika back-end dijalankan lebih dari satu instance, tiap instance memiliki salinan datanya sendiri.
