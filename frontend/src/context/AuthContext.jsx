import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  parkingApi,
  setStoredSession,
  setUnauthorizedHandler
} from "../services/parkingApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearStoredSession();
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setInitializing(false);
      return;
    }
    let active = true;
    parkingApi
      .me()
      .then(profile => {
        if (!active) return;
        setUser(profile);
        setStoredSession(existingToken, profile);
      })
      .catch(err => {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          logout();
        }
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => { active = false; };
  }, [logout]);

  const login = useCallback(async (email, password, expectedRole = null) => {
    const payload = expectedRole ? { email, password, expectedRole } : { email, password };
    const data = await parkingApi.login(payload);
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (fullName, email, password) => {
    const data = await parkingApi.register({ fullName, email, password });
    setStoredSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const isAdmin = user?.role === "ADMIN";

  return (
    <AuthContext.Provider value={{ user, token, isAdmin, initializing, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
