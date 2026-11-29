import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  User,
  ShieldCheck,
  Building2,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  KeyRound,
  X,
  Phone,
} from "lucide-react";
import Swal from "sweetalert2";

import API_BASE_URL from "../config";
import heroImg from "../assets/herovilla1.jpg";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [role, setRole] = useState("admin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // ==========================================================
  // STATE MODAL RESET PASSWORD MANDIRI
  // ==========================================================
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetRole, setResetRole] = useState("admin");
  const [resetUsername, setResetUsername] = useState("");
  const [resetPin, setResetPin] = useState("");
  const [resetPhone, setResetPhone] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPin, setShowResetPin] = useState(false);
  const [showResetNewPass, setShowResetNewPass] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // ==========================================================
  // LOGIN HANDLER
  // ==========================================================
  const handleLogin = async (e) => {
    e.preventDefault();

    const cleanUsername = username.trim();

    // Validasi input
    if (!cleanUsername || !password) {
      Swal.fire({
        icon: "warning",
        title: "Input Belum Lengkap",
        text: "Silakan isi username dan password Anda.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    setLoading(true);

    try {
      // ========================================================
      // REQUEST KE BACKEND
      // ========================================================
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: cleanUsername,
          password: password,
          role: role,
        }),
      });

      const data = await response.json();

      // ========================================================
      // LOGIN BERHASIL
      // ========================================================
      if (response.ok && data.status === "success") {
        // Bersihkan session lama
        sessionStorage.clear();
    sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        sessionStorage.removeItem("user");

        const loginRole = String(data.user?.role || role).toLowerCase();

        // Simpan token & user baru
        if (data.token) {
          sessionStorage.setItem("token", data.token);
        }
        sessionStorage.setItem("role", loginRole);

        if (data.user) {
          sessionStorage.setItem("user", JSON.stringify(data.user));
        }

        Swal.fire({
          icon: "success",
          title: "Login Berhasil!",
          text: `Selamat datang kembali, ${data.user?.username || loginRole}.`,
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          // Redirect berdasarkan role
          if (loginRole === "admin") {
            navigate("/admin/dashboard", { replace: true });
          } else if (loginRole === "owner") {
            navigate("/owner/dashboard", { replace: true });
          } else {
            Swal.fire({
              icon: "error",
              title: "Akses Ditolak",
              text: "Role pengguna tidak dikenali.",
              confirmButtonColor: "#0B3C5D",
            });
          }
        });

        return;
      }

      // LOGIN GAGAL
      Swal.fire({
        icon: "error",
        title: "Login Gagal",
        text: data.message || "Username, password, atau role salah!",
        confirmButtonColor: "#0B3C5D",
      });
    } catch (error) {
      console.error("ERROR LOGIN FRONTEND:", error);
      Swal.fire({
        icon: "error",
        title: "Koneksi Gagal",
        text: "Gagal terhubung ke server Backend. Pastikan Flask sedang berjalan.",
        confirmButtonColor: "#0B3C5D",
      });
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // BUKA MODAL RESET PASSWORD
  // ==========================================================
  const handleOpenResetModal = () => {
    setResetRole(role);
    setResetUsername(username.trim());
    setResetPin("");
    setResetPhone("");
    setResetNewPassword("");
    setResetConfirmPassword("");
    setShowResetPin(false);
    setShowResetNewPass(false);
    setShowResetModal(true);
  };

  // ==========================================================
  // SUBMIT RESET PASSWORD
  // ==========================================================
  const handleResetPassword = async (e) => {
    e.preventDefault();

    const cleanUser = resetUsername.trim();
    if (!cleanUser) {
      Swal.fire({
        icon: "warning",
        title: "Username Wajib Diisi",
        text: "Masukkan username akun yang ingin Anda reset kata sandinya.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (resetRole === "admin" && !resetPin.trim()) {
      Swal.fire({
        icon: "warning",
        title: "PIN Pemulihan Wajib Diisi",
        text: "Masukkan PIN Pemulihan Keamanan Sistem untuk mereset akun Admin (Default: 123456).",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (resetRole === "owner" && !resetPhone.trim() && !resetPin.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Verifikasi Keamanan Wajib Diisi",
        text: "Masukkan Nomor WhatsApp yang terdaftar pada pendaftaran villa Anda atau PIN Pemulihan Keamanan.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (!resetNewPassword) {
      Swal.fire({
        icon: "warning",
        title: "Password Baru Wajib Diisi",
        text: "Silakan masukkan password baru Anda.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (resetNewPassword.length < 6) {
      Swal.fire({
        icon: "warning",
        title: "Password Terlalu Pendek",
        text: "Password baru minimal terdiri dari 6 karakter.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (resetNewPassword !== resetConfirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Konfirmasi Password Tidak Cocok",
        text: "Pastikan password baru dan konfirmasi password sama persis.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    setResetLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: resetRole,
          username: cleanUser,
          recovery_pin: resetPin.trim(),
          phone: resetPhone.trim(),
          new_password: resetNewPassword,
          confirm_password: resetConfirmPassword,
        }),
      });

      const data = await response.json();

      if (response.ok && data.status === "success") {
        setShowResetModal(false);
        // Otomatis isikan ke form login agar user tinggal klik Masuk
        setRole(resetRole);
        setUsername(cleanUser);
        setPassword(resetNewPassword);

        Swal.fire({
          icon: "success",
          title: "Password Berhasil Direset!",
          text: data.message || "Kata sandi Anda berhasil diperbarui. Silakan langsung login menggunakan password baru.",
          confirmButtonColor: "#0B3C5D",
          confirmButtonText: "Masuk Sekarang",
        });
        return;
      }

      Swal.fire({
        icon: "error",
        title: "Gagal Reset Kata Sandi",
        text: data.message || "Terjadi kesalahan saat memverifikasi data akun.",
        confirmButtonColor: "#0B3C5D",
      });
    } catch (err) {
      console.error("ERROR RESET PASSWORD:", err);
      Swal.fire({
        icon: "error",
        title: "Koneksi Gagal",
        text: "Gagal terhubung ke server backend.",
        confirmButtonColor: "#0B3C5D",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="modern-login-page">
      <div className="login-split-container">
        {/* ====================================================
            LEFT HERO SHOWCASE (BRAND & HIGHLIGHTS)
        ==================================================== */}
        <div className="login-hero-side">
          <div
            className="login-hero-bg"
            style={{ backgroundImage: `url(${heroImg})` }}
          />
          <div className="login-hero-overlay" />

          <div className="login-hero-content">
            <div className="hero-brand">
              <img
                src="/images/logo-jogjavilla.png"
                alt="Jogja Villa"
                className="hero-logo-img"
              />
              <span className="hero-badge">
                <Sparkles size={14} /> Property Management System
              </span>
            </div>

            <div className="hero-text-block">
              <h1>
                {role === "admin"
                  ? "Kelola Destinasi Villa & Operasional Terpadu"
                  : "Pantau Okupansi & Kinerja Villa Anda Secara Real-Time"}
              </h1>
              <p>
                {role === "admin"
                  ? "Sistem manajemen terintegrasi untuk verifikasi transaksi, validasi pembayaran, dan pengelolaan data unit villa se-Yogyakarta."
                  : "Portal khusus mitra pemilik villa untuk memantau kalender reservasi, ketersediaan unit, dan pengajuan penyesuaian tarif harian."}
              </p>
            </div>

            <div className="hero-features-list">
              <div className="hero-feature-item">
                <div className="feature-icon-circle">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <strong>Autentikasi Terenkripsi</strong>
                  <span>Sesi terproteksi token JWT dengan keamanan multi-level</span>
                </div>
              </div>

              <div className="hero-feature-item">
                <div className="feature-icon-circle">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <strong>Sinkronisasi Instan</strong>
                  <span>Ketersediaan tanggal dan update status pemesanan otomatis</span>
                </div>
              </div>

              <div className="hero-feature-item">
                <div className="feature-icon-circle">
                  <KeyRound size={18} />
                </div>
                <div>
                  <strong>Hak Akses Khusus</strong>
                  <span>Panel terpisah antara Administrator dan Pemilik Villa</span>
                </div>
              </div>
            </div>

            <div className="hero-footer-note">
              <span>© 2026 jogjavilla.id • PT Permata Wisata Nusantara</span>
            </div>
          </div>
        </div>

        {/* ====================================================
            RIGHT FORM SIDE (INTERACTIVE AUTH AREA)
        ==================================================== */}
        <div className="login-form-side">
          <div className="login-form-inner">
            {/* BACK TO SITE LINK */}
            <div className="form-top-nav">
              <Link to="/" className="back-to-site-btn">
                <ArrowLeft size={16} />
                <span>Kembali ke Beranda</span>
              </Link>
            </div>

            {/* FORM HEADER */}
            <div className="form-heading">
              <h2>Masuk ke Akun Anda</h2>
              <p>Pilih peran portal Anda di bawah untuk melanjutkan</p>
            </div>

            {/* ROLE SWITCHER TABS */}
            <div className="modern-role-switch">
              <button
                type="button"
                className={`role-tab ${role === "admin" ? "active" : ""}`}
                onClick={() => setRole("admin")}
                disabled={loading}
              >
                <ShieldCheck size={18} className="role-tab-icon" />
                <div className="role-tab-text">
                  <span className="role-tab-title">Admin Portal</span>
                  <span className="role-tab-desc">Pengelola Sistem</span>
                </div>
              </button>

              <button
                type="button"
                className={`role-tab ${role === "owner" ? "active" : ""}`}
                onClick={() => setRole("owner")}
                disabled={loading}
              >
                <Building2 size={18} className="role-tab-icon" />
                <div className="role-tab-text">
                  <span className="role-tab-title">Villa Owner</span>
                  <span className="role-tab-desc">Mitra Pemilik</span>
                </div>
              </button>
            </div>

            {/* CONTEXTUAL ROLE BANNER */}
            <div className={`role-context-banner ${role}`}>
              {role === "admin" ? (
                <>
                  <ShieldCheck size={16} />
                  <span>Akses Administrator Penuh: Kelola villa, validasi pembayaran, & transaksi.</span>
                </>
              ) : (
                <>
                  <Building2 size={16} />
                  <span>Akses Mitra Pemilik: Pantau kalender unit, riwayat tamu, & pengajuan tarif.</span>
                </>
              )}
            </div>

            {/* LOGIN FORM */}
            <form onSubmit={handleLogin} className="auth-form">
              {/* USERNAME */}
              <div className="modern-input-group">
                <label htmlFor="login-username">Username</label>
                <div className="modern-input-wrapper">
                  <User size={18} className="input-leading-icon" />
                  <input
                    id="login-username"
                    type="text"
                    placeholder={
                      role === "admin"
                        ? "Masukkan username admin"
                        : "Masukkan username pemilik villa"
                    }
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="modern-input-group">
                <label htmlFor="login-password">Password</label>
                <div className="modern-input-wrapper">
                  <Lock size={18} className="input-leading-icon" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password Anda"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* FORGOT PASSWORD ROW */}
              <div className="login-form-options">
                <button
                  type="button"
                  className="forgot-password-btn"
                  onClick={handleOpenResetModal}
                  disabled={loading}
                >
                  Lupa Password?
                </button>
              </div>

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                className="modern-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="btn-loading-state">
                    <span className="btn-spinner" />
                    <span>Memverifikasi Akun...</span>
                  </span>
                ) : (
                  <span>Masuk sebagai {role === "admin" ? "Admin" : "Villa Owner"}</span>
                )}
              </button>
            </form>

            {/* OWNER REGISTER LINK */}
            {role === "owner" && (
              <div className="owner-register-card-hint">
                <p>Belum memiliki akun mitra terverifikasi?</p>
                <Link to="/owner/register" className="register-now-btn">
                  Daftarkan Villa Anda Sekarang →
                </Link>
              </div>
            )}

            {/* SECURITY BADGE */}
            <div className="security-guarantee-badge">
              <Lock size={13} />
              <span>Sesi aman terenkripsi • Masa aktif login 10 menit</span>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================
          MODAL RESET PASSWORD MANDIRI (SELF-SERVICE)
      ==================================================== */}
      {showResetModal && (
        <div
          className="login-modal-overlay"
          onClick={() => !resetLoading && setShowResetModal(false)}
        >
          <div
            className="login-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="login-modal-header">
              <div className="login-modal-title-box">
                <div className="login-modal-icon-badge">
                  <KeyRound size={20} />
                </div>
                <div>
                  <h3>Pusat Pemulihan Kata Sandi</h3>
                  <p>Reset kata sandi mandiri tanpa perlu menghubungi pihak lain</p>
                </div>
              </div>
              <button
                type="button"
                className="login-modal-close"
                onClick={() => setShowResetModal(false)}
                disabled={resetLoading}
                aria-label="Tutup modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="login-modal-body">
              {/* PILIH PERAN AKUN */}
              <div className="reset-role-switch">
                <button
                  type="button"
                  className={`reset-role-pill ${resetRole === "admin" ? "active" : ""}`}
                  onClick={() => setResetRole("admin")}
                  disabled={resetLoading}
                >
                  <ShieldCheck size={16} />
                  <span>Akun Admin</span>
                </button>
                <button
                  type="button"
                  className={`reset-role-pill ${resetRole === "owner" ? "active" : ""}`}
                  onClick={() => setResetRole("owner")}
                  disabled={resetLoading}
                >
                  <Building2 size={16} />
                  <span>Akun Villa Owner</span>
                </button>
              </div>

              {/* PETUNJUK VERIFIKASI SESUAI PERAN */}
              <div className={`reset-role-info ${resetRole}`}>
                {resetRole === "admin" ? (
                  <>
                    <ShieldCheck size={16} className="info-icon" />
                    <span>
                      Masukkan Username dan <strong>PIN Pemulihan Keamanan</strong> sistem pengelola properti (Default: <code>123456</code>).
                    </span>
                  </>
                ) : (
                  <>
                    <Building2 size={16} className="info-icon" />
                    <span>
                      Masukkan Username dan <strong>Nomor WhatsApp</strong> yang Anda gunakan saat mendaftar villa (atau gunakan PIN Pemulihan Keamanan).
                    </span>
                  </>
                )}
              </div>

              {/* USERNAME */}
              <div className="modern-input-group">
                <label htmlFor="reset-username">
                  Username Akun <span className="req-star">*</span>
                </label>
                <div className="modern-input-wrapper">
                  <User size={18} className="input-leading-icon" />
                  <input
                    id="reset-username"
                    type="text"
                    required
                    placeholder={
                      resetRole === "admin"
                        ? "Masukkan username admin"
                        : "Masukkan username pemilik villa"
                    }
                    value={resetUsername}
                    onChange={(e) => setResetUsername(e.target.value)}
                    disabled={resetLoading}
                  />
                </div>
              </div>

              {/* VERIFIKASI KEAMANAN (PIN / WHATSAPP) */}
              {resetRole === "admin" ? (
                <div className="modern-input-group">
                  <label htmlFor="reset-pin">
                    PIN Pemulihan Keamanan <span className="req-star">*</span>
                  </label>
                  <div className="modern-input-wrapper">
                    <KeyRound size={18} className="input-leading-icon" />
                    <input
                      id="reset-pin"
                      type={showResetPin ? "text" : "password"}
                      required
                      placeholder="Masukkan PIN Pemulihan (Default: 123456)"
                      value={resetPin}
                      onChange={(e) => setResetPin(e.target.value)}
                      disabled={resetLoading}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowResetPin(!showResetPin)}
                      tabIndex={-1}
                    >
                      {showResetPin ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <small className="field-hint-text">
                    PIN rahasia sistem pengelola (dapat diubah di menu Profil Admin).
                  </small>
                </div>
              ) : (
                <>
                  <div className="modern-input-group">
                    <label htmlFor="reset-phone">
                      Nomor WhatsApp Terdaftar
                    </label>
                    <div className="modern-input-wrapper">
                      <Phone size={18} className="input-leading-icon" />
                      <input
                        id="reset-phone"
                        type="text"
                        placeholder="Contoh: 08123456789 (nomor saat pendaftaran villa)"
                        value={resetPhone}
                        onChange={(e) => setResetPhone(e.target.value)}
                        disabled={resetLoading}
                      />
                    </div>
                  </div>

                  <div className="reset-separator-or">
                    <span>ATAU GUNAKAN PIN PEMULIHAN</span>
                  </div>

                  <div className="modern-input-group">
                    <label htmlFor="reset-owner-pin">PIN Pemulihan Keamanan</label>
                    <div className="modern-input-wrapper">
                      <KeyRound size={18} className="input-leading-icon" />
                      <input
                        id="reset-owner-pin"
                        type={showResetPin ? "text" : "password"}
                        placeholder="Masukkan PIN Pemulihan jika ada"
                        value={resetPin}
                        onChange={(e) => setResetPin(e.target.value)}
                        disabled={resetLoading}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowResetPin(!showResetPin)}
                        tabIndex={-1}
                      >
                        {showResetPin ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="reset-form-divider">
                <span>Buat Kata Sandi Baru</span>
              </div>

              {/* PASSWORD BARU */}
              <div className="modern-input-group">
                <label htmlFor="reset-new-password">
                  Password Baru <span className="req-star">*</span>
                </label>
                <div className="modern-input-wrapper">
                  <Lock size={18} className="input-leading-icon" />
                  <input
                    id="reset-new-password"
                    type={showResetNewPass ? "text" : "password"}
                    required
                    placeholder="Minimal 6 karakter"
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    disabled={resetLoading}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowResetNewPass(!showResetNewPass)}
                    tabIndex={-1}
                  >
                    {showResetNewPass ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* KONFIRMASI PASSWORD BARU */}
              <div className="modern-input-group">
                <label htmlFor="reset-confirm-password">
                  Konfirmasi Password Baru <span className="req-star">*</span>
                </label>
                <div className="modern-input-wrapper">
                  <Lock size={18} className="input-leading-icon" />
                  <input
                    id="reset-confirm-password"
                    type={showResetNewPass ? "text" : "password"}
                    required
                    placeholder="Ketik ulang password baru Anda"
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    disabled={resetLoading}
                  />
                </div>
              </div>

              {/* ACTIONS */}
              <div className="login-modal-actions">
                <button
                  type="button"
                  className="btn-reset-cancel"
                  onClick={() => setShowResetModal(false)}
                  disabled={resetLoading}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-reset-submit"
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <span className="btn-loading-state">
                      <span className="btn-spinner" />
                      <span>Mereset Password...</span>
                    </span>
                  ) : (
                    <span>Simpan & Reset Password</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
