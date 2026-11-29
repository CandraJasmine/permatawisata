import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict
import jwt
from flask import Blueprint, jsonify, request
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_db_connection
from security import JWT_ALGORITHM, JWT_SECRET


# ==========================================================
# BLUEPRINT
# ==========================================================
login_bp = Blueprint("login_bp", __name__)


# ==========================================================
# JWT CONFIGURATION (KADALUARSA 10 MENIT)
# ==========================================================
JWT_EXPIRES_MINUTES = int(os.getenv("JWT_EXPIRES_MINUTES", "10"))


# ==========================================================
# HELPER
# ==========================================================
def _close(cursor=None, conn=None):
    try:
        if cursor:
            cursor.close()
    except Exception:
        pass

    try:
        if conn:
            conn.close()
    except Exception:
        pass


def _normalize_phone(phone_str: str) -> str:
    if not phone_str:
        return ""
    digits = re.sub(r"\D", "", str(phone_str))
    if digits.startswith("62"):
        digits = "0" + digits[2:]
    return digits


def _get_recovery_pin(cursor) -> str:
    default_pin = str(os.getenv("RECOVERY_PIN", "123456")).strip()
    try:
        cursor.execute("SELECT setting_value FROM settings WHERE setting_key = 'recovery_pin' LIMIT 1")
        row = cursor.fetchone()
        if row and row.get("setting_value"):
            val = str(row["setting_value"]).strip()
            if val:
                return val
    except Exception as err:
        print("[RECOVERY_PIN GET ERROR]", err)
    return default_pin


def _set_recovery_pin(cursor, conn, new_pin: str):
    try:
        cursor.execute("CREATE TABLE IF NOT EXISTS settings (setting_key VARCHAR(100) PRIMARY KEY, setting_value TEXT)")
    except Exception:
        pass
    cursor.execute("SELECT setting_value FROM settings WHERE setting_key = 'recovery_pin' LIMIT 1")
    if cursor.fetchone() is not None:
        cursor.execute("UPDATE settings SET setting_value = %s WHERE setting_key = 'recovery_pin'", (new_pin,))
    else:
        cursor.execute("INSERT INTO settings (setting_key, setting_value) VALUES ('recovery_pin', %s)", (new_pin,))
    conn.commit()


# ==========================================================
# CREATE JWT TOKEN
# ==========================================================
def create_access_token(user_id: Any, username: str, role: str) -> str:
    now = datetime.now(timezone.utc)

    payload = {
        "user_id": user_id,
        "username": username,
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=JWT_EXPIRES_MINUTES)
    }

    token = jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return token


# ==========================================================
# LOGIN (SUPPORT DUA ENDPOINT)
# ==========================================================
@login_bp.route("/api/login", methods=["POST"])
@login_bp.route("/api/auth/login", methods=["POST"])
def login():
    conn = None
    cursor = None

    try:
        # ======================================================
        # AMBIL DATA REQUEST
        # ======================================================
        data = request.get_json(silent=True) or {}

        username = str(data.get("username", "")).strip()
        password = str(data.get("password", ""))
        role = str(data.get("role", "")).strip().lower()

        # ======================================================
        # NORMALISASI ROLE
        # ======================================================
        if role in ["owner", "villa owner", "villa_owner"]:
            role = "owner"
        elif role in ["admin", "administrator"]:
            role = "admin"

        # ======================================================
        # VALIDASI INPUT
        # ======================================================
        if not username or not password or not role:
            return jsonify({
                "status": "error",
                "message": "Username, password, dan role wajib diisi."
            }), 400

        if role not in ["admin", "owner"]:
            return jsonify({
                "status": "error",
                "message": "Role tidak valid."
            }), 400

        # ======================================================
        # DATABASE CONNECTION & SEARCH USER
        # ======================================================
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT
                id,
                username,
                password,
                role
            FROM users
            WHERE username = %s
              AND LOWER(role) = %s
            LIMIT 1
            """,
            (username, role)
        )

        user = cursor.fetchone()

        # ======================================================
        # USER TIDAK DITEMUKAN / PENGECEKAN TIPE DATA SAFE
        # ======================================================
        if not user or not isinstance(user, dict):
            return jsonify({
                "status": "error",
                "message": "Username, Password, atau Role salah!"
            }), 401

        user_id = user.get("id")
        user_name = str(user.get("username") or "")
        user_role = str(user.get("role") or "").lower().strip()
        stored_password = str(user.get("password") or "")

        # ======================================================
        # CEK PASSWORD HASH
        # ======================================================
        try:
            if stored_password.startswith("pbkdf2:") or stored_password.startswith("scrypt:"):
                password_valid = check_password_hash(stored_password, password)
            else:
                password_valid = (stored_password == password)
        except Exception as hash_error:
            print("ERROR PASSWORD HASH:", hash_error)
            return jsonify({
                "status": "error",
                "message": "Format password pada database tidak valid."
            }), 500

        if not password_valid:
            return jsonify({
                "status": "error",
                "message": "Username, Password, atau Role salah!"
            }), 401

        # ======================================================
        # BUAT JWT & RESPONSE
        # ======================================================
        token = create_access_token(user_id, user_name, user_role)

        return jsonify({
            "status": "success",
            "message": f"Login sebagai {user_role} berhasil!",
            "token": token,
            "user": {
                "id": user_id,
                "username": user_name,
                "role": user_role
            }
        }), 200

    except Exception as e:
        print("ERROR LOGIN:", e)
        return jsonify({
            "status": "error",
            "message": "Terjadi kesalahan pada server.",
            "error": str(e)
        }), 500

    finally:
        _close(cursor, conn)


# ==========================================================
# UPDATE PROFILE (GANTI USERNAME & PASSWORD MANDIRI)
# ==========================================================
@login_bp.route("/api/auth/profile", methods=["PUT"])
def update_profile():
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header.lower().startswith("bearer "):
        return jsonify({"status": "error", "message": "Token tidak valid atau belum login."}), 401

    token = auth_header.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id") or payload.get("id")
        user_role = str(payload.get("role", "")).lower().strip()
    except Exception:
        return jsonify({"status": "error", "message": "Sesi telah berakhir. Silakan login kembali."}), 401

    if not user_id:
        return jsonify({"status": "error", "message": "Pengguna tidak teridentifikasi."}), 401

    data = request.get_json(silent=True) or {}
    new_username = str(data.get("new_username") or "").strip()
    old_password = str(data.get("old_password") or "")
    new_password = str(data.get("new_password") or "")
    confirm_password = str(data.get("confirm_password") or "")

    if not old_password:
        return jsonify({"status": "error", "message": "Password lama wajib diisi untuk verifikasi keamanan."}), 400

    conn = cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("SELECT id, username, password, role FROM users WHERE id = %s LIMIT 1", (user_id,))
        user = cursor.fetchone()
        if not user:
            return jsonify({"status": "error", "message": "Akun tidak ditemukan."}), 404

        stored_password = str(user.get("password") or "")
        # Verifikasi password lama
        if stored_password.startswith("pbkdf2:") or stored_password.startswith("scrypt:"):
            is_valid = check_password_hash(stored_password, old_password)
        else:
            is_valid = (stored_password == old_password)

        if not is_valid:
            return jsonify({"status": "error", "message": "Password lama yang Anda masukkan salah!"}), 400

        updated_username = user.get("username")
        updated_password = stored_password

        # Validasi username baru jika diisi
        if new_username and new_username != user.get("username"):
            if len(new_username) < 3:
                return jsonify({"status": "error", "message": "Username minimal terdiri dari 3 karakter."}), 400

            cursor.execute("SELECT id FROM users WHERE username = %s AND id != %s LIMIT 1", (new_username, user_id))
            if cursor.fetchone():
                return jsonify({"status": "error", "message": "Username tersebut sudah digunakan oleh akun lain."}), 400

            updated_username = new_username

        # Validasi password baru jika diisi
        if new_password:
            if len(new_password) < 6:
                return jsonify({"status": "error", "message": "Password baru minimal terdiri dari 6 karakter."}), 400
            if confirm_password and new_password != confirm_password:
                return jsonify({"status": "error", "message": "Konfirmasi password baru tidak cocok."}), 400

            updated_password = generate_password_hash(new_password)

        cursor.execute(
            "UPDATE users SET username = %s, password = %s WHERE id = %s",
            (updated_username, updated_password, user_id)
        )

        # Update PIN Pemulihan Sistem (Khusus Admin jika diisi)
        new_recovery_pin = str(data.get("new_recovery_pin") or "").strip()
        if user_role == "admin" and new_recovery_pin:
            if len(new_recovery_pin) < 4:
                return jsonify({"status": "error", "message": "PIN Pemulihan minimal terdiri dari 4 karakter."}), 400
            _set_recovery_pin(cursor, conn, new_recovery_pin)

        conn.commit()

        # Buat token baru dengan username terupdate
        new_token = create_access_token(user_id, updated_username, user_role)

        res_data = {
            "status": "success",
            "message": "Profil dan kata sandi berhasil diperbarui!",
            "token": new_token,
            "user": {
                "id": user_id,
                "username": updated_username,
                "role": user_role
            }
        }
        if user_role == "admin":
            res_data["recovery_pin"] = _get_recovery_pin(cursor)

        return jsonify(res_data), 200

    except Exception as e:
        if conn:
            try:
                conn.rollback()
            except Exception:
                pass
        return jsonify({"status": "error", "message": f"Terjadi kesalahan: {e}"}), 500
    finally:
        _close(cursor, conn)


# ==========================================================
# RESET PASSWORD MANDIRI (UNTUK ADMIN & OWNER SAAT LUPA PW)
# ==========================================================
@login_bp.route("/api/auth/reset-password", methods=["POST"])
@login_bp.route("/api/reset-password", methods=["POST"])
def reset_password():
    conn = cursor = None
    try:
        data = request.get_json(silent=True) or {}
        role = str(data.get("role", "")).strip().lower()
        username = str(data.get("username", "")).strip()
        recovery_pin = str(data.get("recovery_pin", "")).strip()
        phone = str(data.get("phone", "")).strip()
        new_password = str(data.get("new_password", ""))
        confirm_password = str(data.get("confirm_password", ""))

        # Normalisasi role
        if role in ["admin", "administrator"]:
            role = "admin"
        elif role in ["owner", "villa owner", "villa_owner"]:
            role = "owner"
        else:
            return jsonify({"status": "error", "message": "Role pengguna tidak valid."}), 400

        if not username:
            return jsonify({"status": "error", "message": "Username akun wajib diisi."}), 400

        if not new_password:
            return jsonify({"status": "error", "message": "Password baru wajib diisi."}), 400

        if len(new_password) < 6:
            return jsonify({"status": "error", "message": "Password baru minimal terdiri dari 6 karakter."}), 400

        if new_password != confirm_password:
            return jsonify({"status": "error", "message": "Konfirmasi password baru tidak cocok."}), 400

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Cari user berdasarkan username & role
        cursor.execute(
            """
            SELECT id, username, role
            FROM users
            WHERE username = %s AND LOWER(role) = %s
            LIMIT 1
            """,
            (username, role)
        )
        user = cursor.fetchone()
        if not user or not isinstance(user, dict):
            return jsonify({
                "status": "error",
                "message": f"Akun {role} dengan username '{username}' tidak ditemukan dalam sistem."
            }), 404

        stored_pin = _get_recovery_pin(cursor)

        # Verifikasi keamanan
        if role == "admin":
            if not recovery_pin:
                return jsonify({
                    "status": "error",
                    "message": "PIN Pemulihan Keamanan wajib diisi untuk verifikasi reset akun Admin."
                }), 400
            if recovery_pin != stored_pin:
                return jsonify({
                    "status": "error",
                    "message": "PIN Pemulihan Keamanan salah! Silakan masukkan PIN yang valid."
                }), 401
        else:
            # Role Owner: Verifikasi nomor WhatsApp terdaftar ATAU PIN Pemulihan Keamanan
            verified = False

            # Cek PIN Pemulihan jika diisi
            if recovery_pin and recovery_pin == stored_pin:
                verified = True

            # Cek kecocokan nomor WhatsApp
            if not verified and phone:
                norm_input = _normalize_phone(phone)
                cursor.execute(
                    """
                    SELECT phone FROM owner_registration_requests
                    WHERE username = %s
                    ORDER BY id DESC LIMIT 1
                    """,
                    (username,)
                )
                reg_row = cursor.fetchone()
                if reg_row and reg_row.get("phone"):
                    norm_db = _normalize_phone(str(reg_row["phone"]))
                    if norm_input and norm_db and (norm_input == norm_db or norm_input.endswith(norm_db[-8:])):
                        verified = True

            if not verified:
                return jsonify({
                    "status": "error",
                    "message": "Verifikasi gagal! Masukkan nomor WhatsApp yang terdaftar pada pendaftaran villa Anda atau PIN Pemulihan Keamanan yang valid."
                }), 401

        # Hash password baru dan simpan
        hashed_password = generate_password_hash(new_password)
        cursor.execute(
            "UPDATE users SET password = %s WHERE id = %s",
            (hashed_password, user["id"])
        )
        conn.commit()

        return jsonify({
            "status": "success",
            "message": f"Kata sandi akun '{username}' berhasil direset! Silakan login menggunakan kata sandi baru Anda."
        }), 200

    except Exception as err:
        print("[RESET PASSWORD ERROR]", err)
        if conn:
            try:
                conn.rollback()
            except Exception:
                pass
        return jsonify({"status": "error", "message": f"Gagal mereset kata sandi: {err}"}), 500
    finally:
        _close(cursor, conn)


# ==========================================================
# GET & UPDATE RECOVERY PIN (KHUSUS ADMIN)
# ==========================================================
@login_bp.route("/api/admin/settings/recovery-pin", methods=["GET"])
def get_admin_recovery_pin():
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header.lower().startswith("bearer "):
        return jsonify({"status": "error", "message": "Token tidak valid."}), 401
    token = auth_header.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        role = str(payload.get("role", "")).lower().strip()
        if role != "admin":
            return jsonify({"status": "error", "message": "Akses khusus Administrator."}), 403
    except Exception:
        return jsonify({"status": "error", "message": "Sesi tidak valid."}), 401

    conn = cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        pin = _get_recovery_pin(cursor)
        return jsonify({"status": "success", "recovery_pin": pin}), 200
    except Exception as err:
        return jsonify({"status": "error", "message": str(err)}), 500
    finally:
        _close(cursor, conn)


@login_bp.route("/api/admin/settings/recovery-pin", methods=["PUT"])
def update_admin_recovery_pin():
    auth_header = request.headers.get("Authorization", "").strip()
    if not auth_header.lower().startswith("bearer "):
        return jsonify({"status": "error", "message": "Token tidak valid."}), 401
    token = auth_header.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        role = str(payload.get("role", "")).lower().strip()
        if role != "admin":
            return jsonify({"status": "error", "message": "Akses khusus Administrator."}), 403
    except Exception:
        return jsonify({"status": "error", "message": "Sesi tidak valid."}), 401

    data = request.get_json(silent=True) or {}
    new_pin = str(data.get("recovery_pin", "")).strip()
    if len(new_pin) < 4:
        return jsonify({"status": "error", "message": "PIN Pemulihan minimal terdiri dari 4 karakter."}), 400

    conn = cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        _set_recovery_pin(cursor, conn, new_pin)
        return jsonify({
            "status": "success",
            "message": "PIN Pemulihan Keamanan berhasil diperbarui!",
            "recovery_pin": new_pin
        }), 200
    except Exception as err:
        if conn:
            try:
                conn.rollback()
            except Exception:
                pass
        return jsonify({"status": "error", "message": str(err)}), 500
    finally:
        _close(cursor, conn)