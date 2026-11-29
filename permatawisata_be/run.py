import sys
import os
import socket

# Load .env lokal jika ada
env_path = os.path.join(os.path.dirname(__file__), ".env")
if os.path.exists(env_path):
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

os.environ.setdefault("APP_ENV", "development")

# Menambahkan path backend agar import di app.py (seperti from routes...) berfungsi
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), 'backend')))

from app import app


def is_port_in_use(port, host='0.0.0.0'):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind((host, port))
            return False
        except OSError:
            return True


def get_server_port(preferred_port=5000):
    port_env = os.environ.get("PORT")
    if port_env:
        try:
            return int(port_env)
        except ValueError:
            pass

    if not is_port_in_use(preferred_port):
        return preferred_port

    for candidate in [5001, 5002, 5050, 8000]:
        if not is_port_in_use(candidate):
            print(f"[PORT INFO] Port {preferred_port} sedang digunakan atau diblokir sistem (misal Windows service/HerdHelper).")
            print(f"[PORT INFO] Otomatis beralih ke port {candidate}.")
            return candidate

    return preferred_port


if __name__ == "__main__":
    if os.environ.get("APP_ENV", "").strip().lower() in {"prod", "production"}:
        raise RuntimeError("Gunakan WSGI server untuk menjalankan aplikasi di production.")
    
    port = get_server_port(5000)
    print(f"FLASK NYALA di http://localhost:{port}")
    try:
        app.run(host='0.0.0.0', debug=True, port=port)
    except OSError as e:
        print(f"[ERROR] Gagal menjalankan di port {port}: {e}")
        fallback_port = 5001 if port != 5001 else 5002
        print(f"Mencoba beralih ke port fallback: {fallback_port}...")
        app.run(host='0.0.0.0', debug=True, port=fallback_port)
