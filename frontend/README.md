# Front-end Kantin Kampus (di-deploy ke Vercel)

Vite + JavaScript (single page, hash routing). Kode inilah yang di-deploy ke PaaS **Vercel** untuk Tugas 12.

## Halaman
Login, Register, Daftar Menu, Keranjang, Riwayat (pembeli), Dashboard, Kelola Menu, Kelola Pesanan, Kelola Pengguna (admin),
dan **Tentang Tim** (`#/tim`, khusus Tugas 12, data di `src/team.js`).

## Menjalankan lokal
```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev              # http://localhost:5173
```

## Pengaturan deploy di Vercel
| Pengaturan | Nilai |
|---|---|
| Framework Preset | Vite |
| Root Directory | `frontend` (jika yang di-import adalah repo `kantin-kampus`) |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Environment Variable | `VITE_API_URL` = alamat back-end (belum diperlukan untuk Tugas 12) |

Catatan: back-end tidak ikut di-deploy ke Vercel. Tanpa back-end, halaman yang berfungsi penuh hanya tampilan Login, Register, dan Tentang Tim.
Nilai `VITE_API_URL` tertanam saat build, jadi deploy ulang setelah mengubahnya.
