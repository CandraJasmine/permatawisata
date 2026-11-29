import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  FaBell,
  FaReceipt,
  FaExchangeAlt,
  FaChevronRight,
  FaTimes,
  FaCheckCircle,
  FaUserCog,
  FaLock,
  FaUser,
  FaEye,
  FaEyeSlash,
  FaShieldAlt,
  FaKey,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import API_BASE_URL from "../config";
import "./css/AdminTopbar.css";

export default function AdminTopbar({ title, subtitle }) {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Data User saat ini dari localStorage
  const [currentUsername, setCurrentUsername] = useState(() => {
    try {
      const u = JSON.parse(sessionStorage.getItem("user") || "{}");
      return u.username || sessionStorage.getItem("username") || "Admin";
    } catch {
      return "Admin";
    }
  });

  // State Modal Pengaturan Akun
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    new_username: "",
    old_password: "",
    new_password: "",
    confirm_password: "",
    new_recovery_pin: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Ambil Header dengan Token Admin
  const getAdminHeaders = useCallback(() => {
    const token = sessionStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  // Fetch Ringkasan Notifikasi / Tugas dari Backend
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const list = [];

      // 1. Cek Validasi Pembayaran Pending
      try {
        const resPayments = await fetch(`${API_BASE_URL}/api/admin/payments`, {
          headers: getAdminHeaders(),
        });
        if (resPayments.ok) {
          const dataP = await resPayments.json();
          const paymentsArray = Array.isArray(dataP?.data) ? dataP.data : [];
          const pendingPayments = paymentsArray.filter(
            (p) =>
              p?.status === "Menunggu Verifikasi" ||
              p?.status === "Menunggu Pembayaran"
          );
          pendingPayments.forEach((item) => {
            list.push({
              id: `pay-${item.id}`,
              type: "payment",
              title: "Validasi Pembayaran",
              message: `${item.full_name || "Pelanggan"} (${item.villa_name || "Villa"})`,
              time: "Perlu ditinjau",
              targetPath: "/admin/payment",
              icon: <FaReceipt className="notif-icon payment" />,
            });
          });
        }
      } catch (errPayment) {
        console.warn("Gagal memuat notifikasi pembayaran:", errPayment);
      }

      // 2. Cek Pengajuan Perubahan Owner
      try {
        const resRequests = await fetch(
          `${API_BASE_URL}/api/admin/change-requests?status=Menunggu`,
          { headers: getAdminHeaders() }
        );
        if (resRequests.ok) {
          const dataR = await resRequests.json();
          const requestsArray = Array.isArray(dataR?.requests) ? dataR.requests : [];
          requestsArray.forEach((item) => {
            list.push({
              id: `req-${item.id}`,
              type: "request",
              title: "Pengajuan Perubahan Owner",
              message: `${item.villa_name || "Villa"} - ${item.owner_username || "Owner"
                }`,
              time: "Menunggu persetujuan",
              targetPath: "/admin/change-requests",
              icon: <FaExchangeAlt className="notif-icon request" />,
            });
          });
        }
      } catch (errReq) {
        console.warn("Gagal memuat notifikasi pengajuan:", errReq);
      }

      setNotifications(list);
    } catch (err) {
      console.error("Gagal memuat notifikasi topbar:", err);
    } finally {
      setLoading(false);
    }
  }, [getAdminHeaders]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Event listener untuk menutup dropdown saat mengklik di luar area
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotifClick = (targetPath) => {
    setShowDropdown(false);
    navigate(targetPath);
  };

  const handleOpenProfileModal = async () => {
    setProfileForm({
      new_username: currentUsername,
      old_password: "",
      new_password: "",
      confirm_password: "",
      new_recovery_pin: "",
    });
    setShowOldPass(false);
    setShowNewPass(false);
    setShowPin(false);
    setShowProfileModal(true);

    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/api/admin/settings/recovery-pin`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        if (d?.recovery_pin) {
          setProfileForm((prev) => ({
            ...prev,
            new_recovery_pin: d.recovery_pin,
          }));
        }
      }
    } catch (err) {
      console.warn("Gagal mengambil PIN pemulihan:", err);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!profileForm.old_password) {
      Swal.fire({
        icon: "warning",
        title: "Password Lama Wajib Diisi",
        text: "Masukkan password lama Anda untuk memverifikasi perubahan.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    if (profileForm.new_password) {
      if (profileForm.new_password.length < 6) {
        Swal.fire({
          icon: "warning",
          title: "Password Terlalu Pendek",
          text: "Password baru minimal terdiri dari 6 karakter.",
          confirmButtonColor: "#0B3C5D",
        });
        return;
      }

      if (profileForm.new_password !== profileForm.confirm_password) {
        Swal.fire({
          icon: "warning",
          title: "Konfirmasi Password Tidak Cocok",
          text: "Pastikan password baru dan konfirmasi password sama persis.",
          confirmButtonColor: "#0B3C5D",
        });
        return;
      }
    }

    if (profileForm.new_recovery_pin && profileForm.new_recovery_pin.length < 4) {
      Swal.fire({
        icon: "warning",
        title: "PIN Pemulihan Terlalu Pendek",
        text: "PIN Pemulihan Keamanan minimal terdiri dari 4 karakter.",
        confirmButtonColor: "#0B3C5D",
      });
      return;
    }

    setSavingProfile(true);
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileForm),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        throw new Error(data.message || data.error || "Gagal memperbarui profil.");
      }

      // Update Session Lokal
      if (data.token) {
        sessionStorage.setItem("token", data.token);
      }
      if (data.user) {
        sessionStorage.setItem("user", JSON.stringify(data.user));
        setCurrentUsername(data.user.username);
      }

      setShowProfileModal(false);

      Swal.fire({
        icon: "success",
        title: "Berhasil Diperbarui! 🎉",
        text: "Username atau password Admin Anda telah berhasil diperbarui.",
        confirmButtonColor: "#16a34a",
      });
    } catch (err) {
      console.error("Save profile error:", err);
      Swal.fire({
        icon: "error",
        title: "Gagal Menyimpan",
        text: err.message || "Terjadi kesalahan saat menyimpan perubahan profil.",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const unreadCount = notifications.length;

  return (
    <div className="admin-topbar-container">
      {/* JUDUL HALAMAN HARI INI */}
      <div className="topbar-page-info">
        {title ? (
          <>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </>
        ) : (
          <>
            <p className="welcome">Selamat datang kembali,</p>
            <h2>Administrator</h2>
          </>
        )}
      </div>

      {/* AREA KANAN: LONCENG NOTIFIKASI & PROFIL */}
      <div className="topbar-right-area" ref={dropdownRef}>
        {/* LONCENG NOTIFIKASI */}
        <div className="bell-wrapper">
          <button
            type="button"
            className={`bell-btn ${showDropdown ? "active" : ""}`}
            onClick={() => setShowDropdown(!showDropdown)}
            title="Notifikasi & Tugas"
          >
            <FaBell />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount}</span>
            )}
          </button>

          {/* DROPDOWN MENU NOTIFIKASI */}
          {showDropdown && (
            <div className="notif-dropdown">
              <div className="notif-dropdown-header">
                <div>
                  <h3>Aktivitas & Tugas</h3>
                  <p>{unreadCount} hal perlu tindakan Anda</p>
                </div>
                <button
                  type="button"
                  className="close-dropdown-btn"
                  onClick={() => setShowDropdown(false)}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="notif-dropdown-body">
                {loading ? (
                  <div className="notif-empty">Memuat aktivitas...</div>
                ) : notifications.length === 0 ? (
                  <div className="notif-empty">
                    <FaCheckCircle style={{ color: "#16a34a", fontSize: "24px" }} />
                    <p>Semua tugas telah selesai!</p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className="notif-item"
                      onClick={() => handleNotifClick(item.targetPath)}
                    >
                      <div className="notif-icon-box">{item.icon}</div>
                      <div className="notif-content">
                        <strong>{item.title}</strong>
                        <p>{item.message}</p>
                        <small>{item.time}</small>
                      </div>
                      <FaChevronRight className="notif-arrow" />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* PROFIL ADMIN (INTERAKTIF: KLIK UNTUK GANTI USERNAME/PASSWORD) */}
        <div
          className="admin-profile clickable"
          onClick={handleOpenProfileModal}
          title="Klik untuk ubah Username atau Password"
        >
          <div className="avatar">
            {currentUsername.charAt(0).toUpperCase() || "A"}
          </div>
          <div className="admin-info">
            <span className="admin-name">{currentUsername}</span>
            <span className="admin-status">
              <FaUserCog size={11} style={{ marginRight: "4px" }} />
              Ubah Sandi / Akun
            </span>
          </div>
        </div>
      </div>

      {/* ====================================================
          MODAL PENGATURAN PROFIL & PASSWORD ADMIN
      ==================================================== */}
      {showProfileModal && (
        <div
          className="profile-modal-overlay"
          onClick={() => !savingProfile && setShowProfileModal(false)}
        >
          <div
            className="profile-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="profile-modal-header">
              <div className="modal-title-box">
                <div className="modal-icon-badge">
                  <FaShieldAlt />
                </div>
                <div>
                  <h3>Pengaturan Akun Admin</h3>
                  <p>Ubah username atau password login Anda secara mandiri</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowProfileModal(false)}
                disabled={savingProfile}
              >
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="profile-modal-form">
              {/* USERNAME */}
              <div className="modal-input-group">
                <label>Username Admin</label>
                <div className="modal-input-box">
                  <FaUser className="modal-field-icon" />
                  <input
                    type="text"
                    required
                    value={profileForm.new_username}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        new_username: e.target.value,
                      })
                    }
                    placeholder="Masukkan username admin"
                    disabled={savingProfile}
                  />
                </div>
                <small className="field-hint">
                  Username yang digunakan untuk masuk ke halaman Admin.
                </small>
              </div>

              {/* PASSWORD LAMA (WAJIB) */}
              <div className="modal-input-group">
                <label>
                  Password Lama <span className="req-star">*</span>
                </label>
                <div className="modal-input-box">
                  <FaLock className="modal-field-icon" />
                  <input
                    type={showOldPass ? "text" : "password"}
                    required
                    value={profileForm.old_password}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        old_password: e.target.value,
                      })
                    }
                    placeholder="Masukkan password saat ini"
                    disabled={savingProfile}
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowOldPass(!showOldPass)}
                    tabIndex={-1}
                  >
                    {showOldPass ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                <small className="field-hint">
                  Wajib diisi sebagai verifikasi keamanan pemilik akun.
                </small>
              </div>

              {/* DIVIDER */}
              <div className="modal-form-divider">
                <span>Ganti Password Baru (Opsional)</span>
              </div>

              {/* PASSWORD BARU */}
              <div className="modal-input-group">
                <label>Password Baru</label>
                <div className="modal-input-box">
                  <FaLock className="modal-field-icon" />
                  <input
                    type={showNewPass ? "text" : "password"}
                    value={profileForm.new_password}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        new_password: e.target.value,
                      })
                    }
                    placeholder="Kosongkan jika tidak ingin mengubah password"
                    disabled={savingProfile}
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowNewPass(!showNewPass)}
                    tabIndex={-1}
                  >
                    {showNewPass ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* KONFIRMASI PASSWORD BARU */}
              {profileForm.new_password && (
                <div className="modal-input-group">
                  <label>Konfirmasi Password Baru</label>
                  <div className="modal-input-box">
                    <FaLock className="modal-field-icon" />
                    <input
                      type={showNewPass ? "text" : "password"}
                      value={profileForm.confirm_password}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          confirm_password: e.target.value,
                        })
                      }
                      placeholder="Ketik ulang password baru Anda"
                      disabled={savingProfile}
                    />
                  </div>
                </div>
              )}

              {/* DIVIDER PIN PEMULIHAN */}
              <div className="modal-form-divider">
                <span>PIN Pemulihan Keamanan (Reset Mandiri)</span>
              </div>

              {/* PIN PEMULIHAN */}
              <div className="modal-input-group">
                <label>PIN Pemulihan Sistem (Master Security PIN)</label>
                <div className="modal-input-box">
                  <FaKey className="modal-field-icon" />
                  <input
                    type={showPin ? "text" : "password"}
                    value={profileForm.new_recovery_pin}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        new_recovery_pin: e.target.value,
                      })
                    }
                    placeholder="Contoh: 123456"
                    disabled={savingProfile}
                  />
                  <button
                    type="button"
                    className="eye-toggle-btn"
                    onClick={() => setShowPin(!showPin)}
                    tabIndex={-1}
                  >
                    {showPin ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                <small className="field-hint">
                  Kunci keamanan rahasia untuk reset password mandiri di halaman login jika Admin atau Owner lupa password.
                </small>
              </div>

              {/* MODAL ACTIONS */}
              <div className="modal-action-footer">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowProfileModal(false)}
                  disabled={savingProfile}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-modal-save"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
