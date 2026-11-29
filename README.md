# 🏡 Permata Wisata (JogjaVilla.id)

[![React](https://img.shields.io/badge/Frontend-React_18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Flask](https://img.shields.io/badge/Backend-Flask_3.0-000000?logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL_8.0-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Website](https://img.shields.io/badge/Website-jogjavilla.id-0B3C5D?logo=googlechrome&logoColor=white)](https://jogjavilla.id)

Platform katalog dan pemesanan villa premium berbasis web di Yogyakarta. Dirancang untuk memberikan pengalaman reservasi penginapan yang mudah, cepat, dan transparan bagi wisatawan, serta sistem manajemen terpusat bagi pemilik villa (**Owner**) dan pengelola platform (**Admin**).

🌐 **Live Website**: [jogjavilla.id](https://jogjavilla.id)  
⚙️ **Backend API**: [api.jogjavilla.id](https://api.jogjavilla.id)

---

## 📑 Daftar Isi
- [Fitur Utama](#-fitur-utama)
  - [1. Pengunjung / Tamu (Guest)](#1-pengunjung--tamu-guest)
  - [2. Pemilik Villa (Owner)](#2-pemilik-villa-owner)
  - [3. Pengelola Platform (Super Admin)](#3-pengelola-platform-super-admin)
- [Arsitektur & Teknologi](#-arsitektur--teknologi)
- [Struktur Database](#-struktur-database)
- [Struktur Direktori Proyek](#-struktur-direktori-proyek)
- [Panduan Instalasi & Menjalankan Lokal](#-panduan-instalasi--menjalankan-lokal)
  - [Prasyarat](#prasyarat)
  - [1. Konfigurasi Backend (Flask)](#1-konfigurasi-backend-flask)
  - [2. Konfigurasi Frontend (React)](#2-konfigurasi-frontend-react)
- [Variabel Lingkungan (.env)](#-variabel-lingkungan-env)
- [Keamanan Sistem](#-keamanan-sistem)
- [Kontributor & Lisensi](#-kontributor--lisensi)

---

## ✨ Fitur Utama

### 1. Pengunjung / Tamu (Guest)
* 🔍 **Eksplorasi & Filter Villa:** Cari lebih dari 60+ villa premium di Jogja berdasarkan lokasi, jumlah tamu, jumlah kamar, dan tanggal *check-in* / *check-out*.
* 🖼️ **Detail Villa Komprehensif:** Informasi lengkap mencakup galeri foto multi-ruang, fasilitas utama & tambahan, jam check-in/out, peraturan penginapan, dan ulasan asli tamu.
* 💳 **Alur Pemesanan & Pembayaran QRIS:** Sistem pemesanan bertahap (*multi-step booking*) dengan kalkulasi harga otomatis, pemilihan layanan ekstra (*room add-ons*), dan pembayaran digital via QRIS.
* 🌐 **Dukungan Multi-Bahasa:** Tersedia tombol alih bahasa instan antara **Bahasa Indonesia (`🇮🇩 ID`)** dan **English (`🇬🇧 EN`)**.
* 📱 **Desain Responsif:** Tampilan optimal di semua perangkat (Desktop, Tablet, dan Smartphone).

### 2. Pemilik Villa (Owner)
* 📅 **Kalender Ketersediaan:** Kelola status ketersediaan unit kamar secara *real-time*.
* 📝 **Pengajuan Perubahan Data (Change Requests):** Fitur pengajuan revisi harga atau fasilitas ke admin untuk menjaga konsistensi data platform.
* 🤝 **Pendaftaran Mitra Mandiri:** Formulir pendaftaran calon mitra villa baru dengan verifikasi kontak WhatsApp dan dokumen properti.
* 🔒 **Pengaturan Akun Mandiri:** Fitur ubah username dan password dengan sistem pemulihan keamanan (PIN Recovery).

### 3. Pengelola Platform (Super Admin)
* 📊 **Dashboard Analitik Real-Time:** Pantau metrik omset kotor, total pendapatan komisi platform, jumlah villa aktif, dan transaksi harian.
* 💰 **Kontrol Komisi Dinamis:** Atur persentase bagi hasil platform secara terpusat yang berlaku otomatis ke seluruh katalog villa.
* 🏠 **Manajemen Villa Lengkap (CRUD):** Tambah, ubah, dan nonaktifkan villa, detail kamar, dan galeri foto.
* 📑 **Validasi Transaksi:** Verifikasi bukti transfer pembayaran tamu dengan opsi konfirmasi atau penolakan transaksi.
* 🛡️ **Verifikasi Pengajuan Mitra:** Setujui atau tolak permintaan perubahan data dan registrasi pemilik villa baru.
* 🔐 **Keamanan Session Per-Tab:** Token otentikasi ketat berbasis `sessionStorage` dengan masa kedaluwarsa JWT otomatis (10 menit).

---

## 🛠️ Arsitektur & Teknologi

| Komponen | Teknologi | Deskripsi |
| :--- | :--- | :--- |
| **Frontend** | React 18 (CRA) | Single Page Application (SPA) responsif & interaktif |
| **Routing** | React Router v6 | Manajemen navigasi rute halaman publik dan rute proteksi admin/owner |
| **Styling** | Custom Modern CSS | Desain clean, modular, dan dioptimalkan untuk mobile |
| **Icons & Animasi** | Lucide React, FontAwesome, AOS | Elemen UI visual modern dengan animasi transisi |
| **Backend API** | Python 3.10 + Flask 3.0 | RESTful API arsitektur Blueprint modular |
| **WSGI Server** | Phusion Passenger / Gunicorn | Standar produksi server web Python di hosting CloudLinux/LiteSpeed |
| **Database** | MySQL 8.0 / MariaDB | Relasional database dengan Connection Pooling (10 koneksi) |
| **Autentikasi** | PyJWT + Werkzeug | Token Bearer JWT (HS256) & enkripsi password Scrypt |

---

## 🗄️ Struktur Database

Sistem didukung oleh 10 tabel relasional yang bersih dan terindeks:

1. `villas` — Data identitas utama villa (nama, lokasi, harga dasar, kapasitas, status).
2. `villa_details` — Rincian kamar per villa (fasilitas, ranjang, foto kamar, tipe kamar).
3. `room_addons` — Layanan dan fasilitas tambahan yang dapat dipilih penyewa (ekstra bed, sarapan, dsb).
4. `bookings` — Data pemesanan tamu, jadwal menginap, status verifikasi, dan total tagihan.
5. `villa_reviews` — Ulasan dan rating bintang dari tamu yang telah divalidasi.
6. `users` — Data akun kredensial Admin dan Mitra Owner.
7. `owner_change_requests` — Antrean permohonan modifikasi data villa dari Owner kepada Admin.
8. `owner_registration_requests` — Berkas pendaftaran pemilik villa baru yang menunggu verifikasi.
9. `settings` — Pengaturan global sistem (persentase komisi platform, kontak pengelola).
10. `testimonials` — Ulasan kurasi pilihan yang ditampilkan pada landing page.

---

## 📂 Struktur Direktori Proyek

```plaintext
Permata-Wisata/
├── permatawisata_be/            # Backend (Python Flask)
│   ├── backend/
│   │   ├── routes/              # Blueprint endpoints (login, villas, booking, admin, owner, dll)
│   │   ├── app.py               # Inisialisasi aplikasi Flask & middleware CORS
│   │   ├── db.py                # Database pool connection manager
│   │   └── security.py          # Verifikasi token JWT & proteksi role admin/owner
│   ├── passenger_wsgi.py        # Entry point WSGI untuk deployment cPanel Passenger
│   ├── requirements.txt         # Daftar pustaka Python backend
│   └── run.py                   # Script eksekusi backend di lingkungan lokal
│
├── permatawisata_fe/            # Frontend (React.js)
│   ├── public/                  # Aset statis & konfigurasi web server (.htaccess)
│   └── src/
│       ├── admin/               # Halaman & komponen dashboard Admin
│       ├── auth/                # Halaman autentikasi login & reset password
│       ├── components/          # Komponen bersama (Navbar, Footer, ProtectedRoute)
│       ├── context/             # Konteks global (Bahasa/Translations ID & EN)
│       ├── owner/               # Halaman dashboard & kalender ketersediaan Owner
│       ├── pages/               # Halaman publik (Landingpage, Katalog Villas, Detail, Booking, dll)
│       ├── config.js            # Konfigurasi endpoint API
│       └── App.js               # Konfigurasi perutean aplikasi
│
├── .gitignore                   # Aturan pengecualian file Git
└── README.md                    # Dokumentasi utama proyek
```

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### Prasyarat
- Python 3.10 atau versi lebih baru
- Node.js v18+ dan npm
- MySQL Server (XAMPP / Laragon / Docker)

### 1. Konfigurasi Backend (Flask)
```bash
# 1. Masuk ke folder backend
cd permatawisata_be

# 2. Buat virtual environment (opsional namun disarankan)
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# 3. Install paket dependensi
pip install -r requirements.txt

# 4. Buat file konfigurasi .env dari template
copy .env.example .env

# 5. Import database SQL (menggunakan phpMyAdmin atau terminal)
# File database: permatawisata_be/permata_wisata_clean.sql -> import ke database lokal 'permata_wisata_v2'

# 6. Jalankan server backend lokal
python run.py
# Backend akan berjalan di http://localhost:5001
```

### 2. Konfigurasi Frontend (React)
```bash
# 1. Buka terminal baru dan masuk ke folder frontend
cd permatawisata_fe

# 2. Install dependensi modul Node.js
npm install

# 3. Jalankan server development
npm start
# Aplikasi web akan otomatis terbuka di http://localhost:3000
```

---

## 🔐 Variabel Lingkungan (.env)

Contoh isi konfigurasi file `permatawisata_be/.env`:

```env
APP_ENV=development
PORT=5001

# Rahasia JWT (Minimal 32 karakter untuk production)
JWT_SECRET=super_secret_jwt_key_permata_wisata_2026_dewaweb
JWT_EXPIRES_MINUTES=10

# Konfigurasi MySQL Database
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=permata_wisata_v2

# Alamat Frontend yang Diizinkan (CORS)
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3002

# PIN Pemulihan Keamanan Admin/Owner
RECOVERY_PIN=123456
```

---

## 🛡️ Keamanan Sistem

* **Perlindungan Injeksi SQL:** Seluruh interaksi database menggunakan query berparameter (*prepared statements*).
* **Enkripsi Kredensial:** Password pengguna di-hash menggunakan algoritma modern `scrypt` via pustaka *Werkzeug Security*.
* **Otentikasi Berbasis Token:** Akses API ke rute privat diverifikasi menggunakan tanda tangan digital JSON Web Token (JWT) yang memiliki batas kedaluwarsa 10 menit.
* **Perlindungan Session Per-Tab:** Penyimpanan status login di frontend menggunakan `sessionStorage` untuk mencegah akses tidak sah dari tab browser baru.
* **CORS Whitelist:** Batasan ketat domain asal yang diizinkan memanggil backend API.

---

## 👩‍💻 Kontributor & Lisensi
 
Proyek ini didistribusikan di bawah lisensi terbuka [MIT License](LICENSE).
