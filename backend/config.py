"""Konfigurasi dibaca dari environment variable (Twelve-Factor: Config).
APP_ENV=development (bawaan) atau production."""
import os

from dotenv import load_dotenv

load_dotenv()  # .env hanya untuk mesin lokal/VM; tidak ikut di-commit

APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
if APP_ENV not in ("development", "production"):
    raise RuntimeError("APP_ENV harus development atau production")
IS_DEV = APP_ENV == "development"

HOST = os.getenv("HOST", "127.0.0.1" if IS_DEV else "0.0.0.0")
PORT = int(os.getenv("PORT", "5000"))
# Debug tidak pernah aktif di production
DEBUG = IS_DEV and os.getenv("FLASK_DEBUG", "1") == "1"

# Development: izinkan Vite dev server. Production: kosong = tanpa akses lintas origin.
_default_origins = "http://localhost:5173,http://127.0.0.1:5173" if IS_DEV else ""
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", _default_origins).split(",") if o.strip()]
