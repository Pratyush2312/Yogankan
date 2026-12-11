import { useState, useEffect } from "react";
import { Navigate, Outlet, useParams } from "react-router";

const URL = import.meta.env.VITE_BACKEND_URL;

export default function ProtectedRoute({ allowedRoles }) {


  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifyUser() {
      try {
        const res = await fetch(`${URL}/auth/me`, {
          credentials: "include",
        });

        if (!res.ok) return;

        const data = await res.json();
        setUser(data.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    verifyUser();
  }, []);

  if (loading) {
    return <div>Verifying access...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet context={{ user }} />;
}
