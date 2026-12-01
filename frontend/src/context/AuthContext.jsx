import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem("maharani_token");
    localStorage.removeItem("maharani_user");
    setUser(null);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      const savedToken = localStorage.getItem("maharani_token");
      if (!savedToken) {
        setLoading(false);
        return;
      }
      try {
        const res = await axiosClient.get("/auth/me");
        setUser(res.data.data);
        localStorage.setItem("maharani_user", JSON.stringify(res.data.data));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };

    verifySession();
    window.addEventListener("auth:unauthorized", logout);
    return () => window.removeEventListener("auth:unauthorized", logout);
  }, [logout]);

  const login = async (email, password) => {
    const res = await axiosClient.post("/auth/login", { email, password });
    const { token, user: userData } = res.data.data;
    localStorage.setItem("maharani_token", token);
    localStorage.setItem("maharani_user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
};