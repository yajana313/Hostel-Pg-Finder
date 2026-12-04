import { useState } from "react";
import AdminAuthContext from "./adminAuthContextInstance";

// Separate storage key from the regular user/owner session (campusnest_user),
// so an admin can be logged in at the same time as a student/owner on the
// same browser without either one logging the other out.
const STORAGE_KEY = "campusnest_admin";

function readStoredAdmin() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function AdminAuthProvider({ children }) {
  const [admin, setAdminState] = useState(readStoredAdmin);

  const setUser = (nextAdmin) => {
    setAdminState(nextAdmin);
    try {
      if (nextAdmin) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAdmin));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // storage unavailable — ignore, session just won't persist
    }
  };

  const logout = () => setUser(null);

  return (
    <AdminAuthContext.Provider value={{ user: admin, setUser, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}
