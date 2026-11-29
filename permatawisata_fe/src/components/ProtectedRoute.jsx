import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRole }) {
  const token = sessionStorage.getItem("token");
  const storedRole = sessionStorage.getItem("role");
  const userData = sessionStorage.getItem("user");

  // 1. Jika tidak ada token, langsung lempar ke halaman login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 2. Validasi apakah token JWT sudah kadaluarsa (Expired / 10 Menit)
  try {
    const tokenParts = token.split(".");
    if (tokenParts.length === 3) {
      const payload = JSON.parse(atob(tokenParts[1]));
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        // Token kadaluarsa: bersihkan session dan arahkan ke login
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        sessionStorage.removeItem("user");
        return <Navigate to="/login" replace />;
      }
    }
  } catch (err) {
    // Jika token rusak / corrupt, bersihkan dan minta login ulang
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("user");
    return <Navigate to="/login" replace />;
  }

  // 3. Validasi Role Pengguna (Admin vs Owner)
  let userRole = (storedRole || "").toLowerCase();
  if (!userRole && userData) {
    try {
      const user = JSON.parse(userData);
      userRole = String(user?.role || "").toLowerCase();
    } catch (e) {
      userRole = "";
    }
  }

  if (allowedRole && userRole !== String(allowedRole).toLowerCase()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;