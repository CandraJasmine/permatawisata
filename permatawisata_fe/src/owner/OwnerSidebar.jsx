import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Home,
  CalendarDays,
  CircleDollarSign,
  LogOut,
  ChevronRight,
  Sparkles,
  Building2,
  KeyRound,
  User,
  Lock,
  Eye,
  EyeOff,
  X,
  ShieldCheck,
} from "lucide-react";
import Swal from "sweetalert2";

import API_BASE_URL from "../config";
import "./css/OwnerSidebar.css";

const OwnerSidebar = () => {
  const navigate = useNavigate();

  let storedUser = null;
  try {
    const userData = sessionStorage.getItem("user");
    if (userData) {
      storedUser = JSON.parse(userData);
    }
  } catch (error) {
    console.error("Gagal membaca data user:", error);
  }

  const [username, setUsername] = useState(
    storedUser?.username ||
      sessionStorage.getItem("owner_username") ||
      sessionStorage.getItem("username") ||
      "Villa Owner"
  );

  const villaName =
    sessionStorage.getItem("owner_villa_name") ||
    sessionStorage.getItem("villa_name") ||
    "Villa Anda";

  const avatarLetter =
    villaName?.trim()?.charAt(0)?.toUpperCase() ||
    username?.trim()?.charAt(0)?.toUpperCase() ||
    "V";

  // State Modal Pengaturan Akun Owner
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    new_username: "",
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const handleOpenProfileModal = () => {
    setProfileForm({
      new_username: username,
      old_password: "",
      new_password: "",
      confirm_password: "",
    });
    setShowOldPass(false);
    setShowNewPass(false);
    setShowProfileModal(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!profileForm.old_password) {
      Swal.fire({
        icon: "warning",
        title: "Password Lama Wajib Diisi",
        text: "Masukkan password lama Anda untuk memverifikasi identitas.",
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

    setSavingProfile(true);
    try {
      const token = sessionStorage.getItem("token") || sessionStorage.getItem("owner_token");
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
        sessionStorage.setItem("owner_token", data.token);
      }
      if (data.user) {
        sessionStorage.setItem("user", JSON.stringify(data.user));
        sessionStorage.setItem("owner_username", data.user.username);
        sessionStorage.setItem("username", data.user.username);
        setUsername(data.user.username);
      }

      setShowProfileModal(false);

      Swal.fire({
        icon: "success",
        title: "Berhasil Diperbarui! 🎉",
        text: "Username atau password Owner Anda telah berhasil diperbarui.",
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

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Konfirmasi Keluar",
      text: "Apakah Anda yakin ingin keluar dari halaman Owner?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e74c3c",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Keluar",
      cancelButtonText: "Batal",
    });

    if (!result.isConfirmed) {
      return;
    }

    // Session owner
    sessionStorage.removeItem("owner_token");
    sessionStorage.removeItem("owner_username");
    sessionStorage.removeItem("owner_villa_name");

    // Session umum
    sessionStorage.clear();
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("username");
    sessionStorage.removeItem("villa_name");
    sessionStorage.removeItem("user");

    navigate("/login", {
      replace: true,
    });
  };

  return (
    <aside className="owner-sidebar">
      <div className="owner-sidebar-decoration owner-sidebar-decoration-one" />
      <div className="owner-sidebar-decoration owner-sidebar-decoration-two" />

      <div className="owner-sidebar-brand">
        <div className="owner-brand-mark">
          <span className="owner-brand-leaf leaf-one" />
          <span className="owner-brand-leaf leaf-two" />
          <span className="owner-brand-leaf leaf-three" />
        </div>

        <div className="owner-brand-copy">
          <span className="owner-brand-text">JogjaVilla</span>
          <span className="owner-brand-subtitle">Property Management</span>
        </div>
      </div>

      <div className="owner-sidebar-label">
        <span className="owner-sidebar-status-dot" />
        <span>OWNER PANEL</span>
      </div>

      <nav className="owner-sidebar-nav">
        <NavLink
          to="/owner/dashboard"
          end
          className={({ isActive }) =>
            `owner-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="owner-nav-icon">
            <Home size={20} strokeWidth={2} />
          </span>
          <span className="owner-nav-text">Dashboard</span>
          <ChevronRight className="owner-nav-arrow" size={17} strokeWidth={2} />
        </NavLink>

        <NavLink
          to="/owner/availability"
          className={({ isActive }) =>
            `owner-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="owner-nav-icon">
            <CalendarDays size={20} strokeWidth={2} />
          </span>
          <span className="owner-nav-text">Ketersediaan</span>
          <ChevronRight className="owner-nav-arrow" size={17} strokeWidth={2} />
        </NavLink>

        <NavLink
          to="/owner/price-request"
          className={({ isActive }) =>
            `owner-nav-item ${isActive ? "active" : ""}`
          }
        >
          <span className="owner-nav-icon">
            <CircleDollarSign size={20} strokeWidth={2} />
          </span>
          <span className="owner-nav-text">Penyesuaian Harga</span>
          <ChevronRight className="owner-nav-arrow" size={17} strokeWidth={2} />
        </NavLink>
      </nav>

      <div className="owner-sidebar-info">
        <div className="owner-sidebar-info-icon">
          <Sparkles size={18} strokeWidth={2} />
        </div>
        <div className="owner-sidebar-info-content">
          <strong>Kelola villa Anda</strong>
          <span>Pantau booking, ketersediaan, dan penyesuaian harga villa dengan mudah.</span>
        </div>
      </div>

      <div className="owner-sidebar-spacer" />

      <div className="owner-sidebar-bottom">
        {/* PROFIL OWNER (INTERAKTIF: BISA DIKLIK UNTUK GANTI USERNAME/PASSWORD) */}
        <div
          className="owner-profile clickable"
          onClick={handleOpenProfileModal}
          title="Klik untuk ubah Username atau Password Owner"
        >
          <div className="owner-profile-avatar">{avatarLetter}</div>
          <div className="owner-profile-info">
            <strong>{username}</strong>
            <span className="owner-settings-hint">
              <KeyRound size={10} style={{ marginRight: "3px" }} />
              Ubah Sandi / Akun
            </span>
          </div>
          <span className="owner-profile-online" />
        </div>

        <div className="owner-profile-villa">
          <Building2 size={14} />
          <span title={villaName}>{villaName}</span>
        </div>

        <button
          type="button"
          className="owner-logout-button"
          onClick={handleLogout}
        >
          <LogOut size={18} strokeWidth={2} />
          <span>Keluar</span>
        </button>
      </div>

      {/* ====================================================
          MODAL PENGATURAN PROFIL & PASSWORD OWNER
      ==================================================== */}
      {showProfileModal && (
        <div
          className="owner-profile-modal-overlay"
          onClick={() => !savingProfile && setShowProfileModal(false)}
        >
          <div
            className="owner-profile-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="owner-modal-header">
              <div className="owner-modal-title-box">
                <div className="owner-modal-icon-badge">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3>Pengaturan Akun Owner</h3>
                  <p>Ubah username atau password login Anda secara mandiri</p>
                </div>
              </div>
              <button
                type="button"
                className="owner-modal-close-btn"
                onClick={() => setShowProfileModal(false)}
                disabled={savingProfile}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="owner-modal-form">
              {/* USERNAME */}
              <div className="owner-modal-input-group">
                <label>Username Owner</label>
                <div className="owner-modal-input-box">
                  <User size={16} className="modal-lead-icon" />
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
                    placeholder="Masukkan username owner"
                    disabled={savingProfile}
                  />
                </div>
              </div>

              {/* PASSWORD LAMA (WAJIB) */}
              <div className="owner-modal-input-group">
                <label>
                  Password Lama <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <div className="owner-modal-input-box">
                  <Lock size={16} className="modal-lead-icon" />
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
                    className="modal-eye-btn"
                    onClick={() => setShowOldPass(!showOldPass)}
                    tabIndex={-1}
                  >
                    {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <small className="owner-field-hint">
                  Wajib diisi sebagai verifikasi keamanan pemilik akun.
                </small>
              </div>

              {/* DIVIDER */}
              <div className="owner-modal-divider">
                <span>Ganti Password Baru (Opsional)</span>
              </div>

              {/* PASSWORD BARU */}
              <div className="owner-modal-input-group">
                <label>Password Baru</label>
                <div className="owner-modal-input-box">
                  <Lock size={16} className="modal-lead-icon" />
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
                    className="modal-eye-btn"
                    onClick={() => setShowNewPass(!showNewPass)}
                    tabIndex={-1}
                  >
                    {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* KONFIRMASI PASSWORD BARU */}
              {profileForm.new_password && (
                <div className="owner-modal-input-group">
                  <label>Konfirmasi Password Baru</label>
                  <div className="owner-modal-input-box">
                    <Lock size={16} className="modal-lead-icon" />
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

              {/* MODAL ACTIONS */}
              <div className="owner-modal-action-footer">
                <button
                  type="button"
                  className="owner-btn-modal-cancel"
                  onClick={() => setShowProfileModal(false)}
                  disabled={savingProfile}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="owner-btn-modal-save"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};

export default OwnerSidebar;
