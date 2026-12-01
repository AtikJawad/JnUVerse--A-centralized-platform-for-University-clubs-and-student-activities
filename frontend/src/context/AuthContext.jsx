import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../services/api";
import tokenStore from "../services/tokenStore";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Logout helper
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // Listen to logout events triggered by api interceptors on refresh failure
  useEffect(() => {
    const handleAuthLogout = () => {
      logout();
    };
    window.addEventListener("auth:logout", handleAuthLogout);
    return () => window.removeEventListener("auth:logout", handleAuthLogout);
  }, [logout]);

  // Initial user fetch if token exists
  useEffect(() => {
    const initializeAuth = async () => {
      const token = tokenStore.get("access_token");
      const refresh = tokenStore.get("refresh_token");

      if (!token && !refresh) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/api/auth/me/");
        setUser(response.data);
        tokenStore.set("user", JSON.stringify(response.data));
      } catch (error) {
        // Token is invalid/expired and refresh failed in interceptor
        logout();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [logout]);

  // Login method: accepts identifier (email or student_id) and password.
  // remember = false keeps the session only until the browser closes ("Remember me", showcase Phase 6).
  const login = async (identifier, password, remember = true) => {
    const response = await api.post("/api/auth/login/", {
      identifier: identifier.trim(),
      password,
    });

    const { access, refresh, user: userData } = response.data;

    tokenStore.start({ access, refresh, remember });

    // Since the Week 9 backend, the login response includes `club` for club operators.
    // /api/auth/me/ is only a fallback (e.g. an older backend without that field).
    if (userData && (userData.role !== "club_operator" || userData.club)) {
      setUser(userData);
      tokenStore.set("user", JSON.stringify(userData));
      return userData;
    }

    const meResponse = await api.get("/api/auth/me/");
    setUser(meResponse.data);
    tokenStore.set("user", JSON.stringify(meResponse.data));
    return meResponse.data;
  };

  // Register student method
  const register = async (studentData) => {
    const response = await api.post("/api/auth/register/student/", studentData);
    return response.data;
  };

  // Re-fetch /api/auth/me/ (e.g. after an operator changes the club logo)
  const refreshUser = useCallback(async () => {
    const response = await api.get("/api/auth/me/");
    setUser(response.data);
    tokenStore.set("user", JSON.stringify(response.data));
    return response.data;
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    register,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export default AuthContext;
