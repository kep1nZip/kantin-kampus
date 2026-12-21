"""Back-end REST API Aplikasi Pemesanan Kantin Kampus (Flask).
Komunikasi dengan front-end lewat HTTP. Data disimpan di memori (data.py)."""
import secrets
import threading
from datetime import datetime
from functools import wraps

from flask import Flask, g, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

import config
import data

app = Flask(__name__)
if config.CORS_ORIGINS:
    CORS(app, origins=config.CORS_ORIGINS)

TOKENS = {}  # token -> user_id
LOCK = threading.RLock()  # data di memori: jaga checkout/batalkan tetap konsisten antar thread
_next = {"user": 4, "menu": 9, "order": 3}


# ---------- helper ----------
def err(msg, code=400):
    return jsonify({"error": msg}), code


def public_user(u):
    return {k: v for k, v in u.items() if k != "password"}


def auth_required(*roles):
    def deco(fn):
        @wraps(fn)
        def wrapper(*a, **kw):
            header = request.headers.get("Authorization", "")
            token = header[7:] if header.startswith("Bearer ") else ""
            uid = TOKENS.get(token)
            user = data.USERS.get(uid)
            if not user:
                return err("Silakan login terlebih dahulu", 401)
            if roles and user["role"] not in roles:
                return err("Anda tidak punya akses", 403)
            g.user = user
            return fn(*a, **kw)
        return wrapper
    return deco


def locked(fn):
    @wraps(fn)
    def wrapper(*a, **kw):
        with LOCK:
            return fn(*a, **kw)
    return wrapper


def to_int(value, name, minimum=0):
    try:
        n = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{name} harus berupa angka")
    if n < minimum:
        raise ValueError(f"{name} minimal {minimum}")
    return n


def clean_menu(body, partial=False):
    out = {}
    if not partial or "nama" in body:
        nama = str(body.get("nama", "")).strip()
        if not nama:
            raise ValueError("Nama menu wajib diisi")
        out["nama"] = nama
    if not partial or "kategori" in body:
        kat = str(body.get("kategori", "")).strip().lower()
        if kat not in data.KATEGORI:
            raise ValueError("Kategori harus: " + ", ".join(data.KATEGORI))
        out["kategori"] = kat
    if not partial or "harga" in body:
        out["harga"] = to_int(body.get("harga"), "Harga")
    if not partial or "stok" in body:
        out["stok"] = to_int(body.get("stok"), "Stok")
    return out


def restore_stock(order):
    for it in order["items"]:
        menu = data.MENUS.get(it["menu_id"])
        if menu:
            menu["stok"] += it["qty"]


# ---------- health ----------
@app.get("/health")
def health():
    return jsonify({"status": "ok", "env": config.APP_ENV, "time": datetime.now().isoformat(timespec="seconds")})


# ---------- auth (entitas User) ----------
@app.post("/api/auth/register")
def register():
    b = request.get_json(silent=True) or {}
    nama, email, pw = str(b.get("nama", "")).strip(), str(b.get("email", "")).strip().lower(), str(b.get("password", ""))
    if not nama or not email or not pw:
        return err("Nama, email, dan password wajib diisi")
    if "@" not in email:
        return err("Format email tidak valid")
    if len(pw) < 6:
        return err("Password minimal 6 karakter")
    if any(u["email"] == email for u in data.USERS.values()):
        return err("Email sudah terdaftar", 409)
    uid = _next["user"]; _next["user"] += 1
    data.USERS[uid] = {"id": uid, "nama": nama, "email": email,
                       "password": generate_password_hash(pw), "role": "customer"}
    return jsonify(public_user(data.USERS[uid])), 201


@app.post("/api/auth/login")
def login():
    b = request.get_json(silent=True) or {}
    email, pw = str(b.get("email", "")).strip().lower(), str(b.get("password", ""))
    user = next((u for u in data.USERS.values() if u["email"] == email), None)
    if not user or not check_password_hash(user["password"], pw):
        return err("Email atau password salah", 401)
    token = secrets.token_hex(16)
    TOKENS[token] = user["id"]
    return jsonify({"token": token, "user": public_user(user)})


@app.get("/api/auth/me")
@auth_required()
def me():
    return jsonify(public_user(g.user))


# ---------- menu (entitas Menu) ----------
@app.get("/api/menus")
def list_menus():
    kategori = request.args.get("kategori", "").lower()
    q = request.args.get("q", "").lower()
    items = [m for m in data.MENUS.values()
             if (not kategori or m["kategori"] == kategori) and (not q or q in m["nama"].lower())]
    return jsonify(items)


@app.get("/api/menus/<int:mid>")
def get_menu(mid):
    m = data.MENUS.get(mid)
    return jsonify(m) if m else err("Menu tidak ditemukan", 404)


@app.post("/api/menus")
@auth_required("admin")
def create_menu():
    try:
        m = clean_menu(request.get_json(silent=True) or {})
    except ValueError as e:
        return err(str(e))
    mid = _next["menu"]; _next["menu"] += 1
    data.MENUS[mid] = {"id": mid, **m}
    return jsonify(data.MENUS[mid]), 201


@app.put("/api/menus/<int:mid>")
@auth_required("admin")
def update_menu(mid):
    if mid not in data.MENUS:
        return err("Menu tidak ditemukan", 404)
    try:
        data.MENUS[mid].update(clean_menu(request.get_json(silent=True) or {}, partial=True))
    except ValueError as e:
        return err(str(e))
    return jsonify(data.MENUS[mid])


@app.delete("/api/menus/<int:mid>")
@auth_required("admin")
def delete_menu(mid):
    if data.MENUS.pop(mid, None) is None:
        return err("Menu tidak ditemukan", 404)
    return jsonify({"message": "Menu dihapus"})


# ---------- pengguna (CRUD oleh admin) ----------
@app.get("/api/users")
@auth_required("admin")
def list_users():
    return jsonify([public_user(u) for u in data.USERS.values()])


@app.post("/api/users")
@auth_required("admin")
def create_user():
    b = request.get_json(silent=True) or {}
    nama, email, pw = str(b.get("nama", "")).strip(), str(b.get("email", "")).strip().lower(), str(b.get("password", ""))
    role = b.get("role", "customer")
    if not nama or not email or len(pw) < 6:
        return err("Nama, email, dan password (min. 6 karakter) wajib diisi")
    if role not in ("customer", "admin"):
        return err("Role harus customer atau admin")
    if any(u["email"] == email for u in data.USERS.values()):
        return err("Email sudah terdaftar", 409)
    uid = _next["user"]; _next["user"] += 1
    data.USERS[uid] = {"id": uid, "nama": nama, "email": email,
                       "password": generate_password_hash(pw), "role": role}
    return jsonify(public_user(data.USERS[uid])), 201


@app.put("/api/users/<int:uid>")
@auth_required("admin")
def update_user(uid):
    u = data.USERS.get(uid)
    if not u:
        return err("Pengguna tidak ditemukan", 404)
    b = request.get_json(silent=True) or {}
    if "nama" in b and str(b["nama"]).strip():
        u["nama"] = str(b["nama"]).strip()
    if "email" in b:
        email = str(b["email"]).strip().lower()
        if any(x["email"] == email and x["id"] != uid for x in data.USERS.values()):
            return err("Email sudah terdaftar", 409)
        u["email"] = email
    if "role" in b:
        if b["role"] not in ("customer", "admin"):
            return err("Role harus customer atau admin")
        u["role"] = b["role"]
    if b.get("password"):
        if len(str(b["password"])) < 6:
            return err("Password minimal 6 karakter")
        u["password"] = generate_password_hash(str(b["password"]))
    return jsonify(public_user(u))


@app.delete("/api/users/<int:uid>")
@auth_required("admin")
def delete_user(uid):
    if uid == g.user["id"]:
        return err("Tidak bisa menghapus akun sendiri")
    if data.USERS.pop(uid, None) is None:
        return err("Pengguna tidak ditemukan", 404)
    return jsonify({"message": "Pengguna dihapus"})


# ---------- pesanan (entitas Order; melibatkan User + Menu + Order) ----------
@app.post("/api/orders")
@auth_required()
@locked
def checkout():
    b = request.get_json(silent=True) or {}
    raw = b.get("items")
    if not isinstance(raw, list) or not raw:
        return err("Keranjang kosong")
    wanted = {}
    try:
        for it in raw:
            mid = to_int(it.get("menu_id"), "menu_id", 1)
            wanted[mid] = wanted.get(mid, 0) + to_int(it.get("qty"), "Jumlah", 1)
    except (ValueError, AttributeError) as e:
        return err(str(e))
    # 1) validasi stok semua item dulu
    for mid, qty in wanted.items():
        m = data.MENUS.get(mid)
        if not m:
            return err(f"Menu #{mid} tidak ditemukan", 404)
        if m["stok"] < qty:
            return err(f"Stok {m['nama']} tidak cukup (sisa {m['stok']})", 409)
    # 2) kurangi stok, hitung total, buat pesanan
    items, total = [], 0
    for mid, qty in wanted.items():
        m = data.MENUS[mid]
        m["stok"] -= qty
        items.append({"menu_id": mid, "nama": m["nama"], "harga": m["harga"], "qty": qty})
        total += m["harga"] * qty
    oid = _next["order"]; _next["order"] += 1
    data.ORDERS[oid] = {"id": oid, "user_id": g.user["id"], "items": items, "total": total,
                        "status": "pending", "catatan": str(b.get("catatan", "")).strip()[:200],
                        "created_at": datetime.now().isoformat(timespec="seconds")}
    return jsonify(data.ORDERS[oid]), 201


def order_view(o):
    u = data.USERS.get(o["user_id"])
    return {**o, "pemesan": u["nama"] if u else "(dihapus)"}


@app.get("/api/orders")
@auth_required()
def list_orders():
    orders = data.ORDERS.values()
    if g.user["role"] != "admin":
        orders = [o for o in orders if o["user_id"] == g.user["id"]]
    return jsonify([order_view(o) for o in sorted(orders, key=lambda o: o["id"], reverse=True)])


@app.patch("/api/orders/<int:oid>/status")
@auth_required("admin")
def update_status(oid):
    o = data.ORDERS.get(oid)
    if not o:
        return err("Pesanan tidak ditemukan", 404)
    status = (request.get_json(silent=True) or {}).get("status")
    if status not in data.STATUS_AKTIF:
        return err("Status harus: " + ", ".join(data.STATUS_AKTIF))
    if o["status"] == "dibatalkan":
        return err("Pesanan sudah dibatalkan", 409)
    o["status"] = status
    return jsonify(order_view(o))


@app.post("/api/orders/<int:oid>/cancel")
@auth_required()
@locked
def cancel_order(oid):
    o = data.ORDERS.get(oid)
    if not o:
        return err("Pesanan tidak ditemukan", 404)
    if g.user["role"] != "admin" and o["user_id"] != g.user["id"]:
        return err("Anda tidak punya akses", 403)
    allowed = ["pending"] if g.user["role"] != "admin" else ["pending", "diproses", "siap"]
    if o["status"] not in allowed:
        return err(f"Pesanan berstatus '{o['status']}' tidak bisa dibatalkan", 409)
    restore_stock(o)
    o["status"] = "dibatalkan"
    return jsonify(order_view(o))


# ---------- dashboard (User + Menu + Order) ----------
@app.get("/api/dashboard")
@auth_required("admin")
def dashboard():
    sold = {}
    for o in data.ORDERS.values():
        if o["status"] == "dibatalkan":
            continue
        for it in o["items"]:
            sold[it["nama"]] = sold.get(it["nama"], 0) + it["qty"]
    top = sorted(sold.items(), key=lambda x: x[1], reverse=True)[:5]
    status_count = {s: 0 for s in data.STATUS_AKTIF + ["dibatalkan"]}
    for o in data.ORDERS.values():
        status_count[o["status"]] += 1
    return jsonify({
        "total_pesanan": len(data.ORDERS),
        "total_menu": len(data.MENUS),
        "total_pengguna": len(data.USERS),
        "pendapatan": sum(o["total"] for o in data.ORDERS.values() if o["status"] == "selesai"),
        "status_pesanan": status_count,
        "menu_terlaris": [{"nama": n, "terjual": q} for n, q in top],
        "stok_menipis": [{"nama": m["nama"], "stok": m["stok"]} for m in data.MENUS.values() if m["stok"] <= 5],
    })


if __name__ == "__main__":
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
