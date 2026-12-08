"""Data hardcode (JSON/dict) sesuai ketentuan tugas: tanpa database."""
from werkzeug.security import generate_password_hash

USERS = {
    1: {"id": 1, "nama": "Admin Kantin", "email": "admin@kantin.ac.id",
        "password": generate_password_hash("admin123"), "role": "admin"},
    2: {"id": 2, "nama": "Budi Santoso", "email": "budi@student.ac.id",
        "password": generate_password_hash("budi123"), "role": "customer"},
    3: {"id": 3, "nama": "Sari Dewi", "email": "sari@student.ac.id",
        "password": generate_password_hash("sari123"), "role": "customer"},
}

MENUS = {
    1: {"id": 1, "nama": "Nasi Goreng", "kategori": "makanan", "harga": 15000, "stok": 20},
    2: {"id": 2, "nama": "Mie Ayam", "kategori": "makanan", "harga": 13000, "stok": 15},
    3: {"id": 3, "nama": "Ayam Geprek", "kategori": "makanan", "harga": 17000, "stok": 12},
    4: {"id": 4, "nama": "Es Teh", "kategori": "minuman", "harga": 5000, "stok": 35},
    5: {"id": 5, "nama": "Jus Jeruk", "kategori": "minuman", "harga": 8000, "stok": 18},
    6: {"id": 6, "nama": "Kopi Susu", "kategori": "minuman", "harga": 10000, "stok": 25},
    7: {"id": 7, "nama": "Keripik Singkong", "kategori": "snack", "harga": 6000, "stok": 30},
    8: {"id": 8, "nama": "Pisang Goreng", "kategori": "snack", "harga": 7000, "stok": 4},
}

ORDERS = {
    1: {"id": 1, "user_id": 2, "status": "selesai", "created_at": "2026-12-01T12:10:00",
        "items": [{"menu_id": 1, "nama": "Nasi Goreng", "harga": 15000, "qty": 2},
                  {"menu_id": 4, "nama": "Es Teh", "harga": 5000, "qty": 1}],
        "total": 35000, "catatan": ""},
    2: {"id": 2, "user_id": 3, "status": "siap", "created_at": "2026-12-02T11:40:00",
        "items": [{"menu_id": 2, "nama": "Mie Ayam", "harga": 13000, "qty": 1},
                  {"menu_id": 7, "nama": "Keripik Singkong", "harga": 6000, "qty": 1}],
        "total": 19000, "catatan": "Tanpa sambal"},
}

KATEGORI = ["makanan", "minuman", "snack"]
STATUS_AKTIF = ["pending", "diproses", "siap", "selesai"]
