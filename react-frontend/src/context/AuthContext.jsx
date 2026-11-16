import { createContext, useContext, useEffect, useState } from "react";
import { api, entity, jwtClaims, tokenStore } from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(tokenStore.get());
  const [loading, setLoading] = useState(true);
  const clear = () => {
    tokenStore.set(null);
    setToken(null);
    setUser(null);
  };
  useEffect(() => {
    let live = true;
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }
    api
      .get("auth/me")
      .then((response) => {
        if (live) setUser(entity(response));
      })
      .catch(() => {
        if (live) clear();
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    window.addEventListener("gourdian:unauthenticated", clear);
    return () => window.removeEventListener("gourdian:unauthenticated", clear);
  }, []);
  useEffect(() => {
    if (!token) return;
    const expiry = jwtClaims(token).exp;
    if (!expiry) return;
    const delay = expiry * 1000 - Date.now() - 60000;
    const timer = setTimeout(
      async () => {
        try {
          const response = entity(await api.post("auth/refresh"));
          if (!response?.access_token) throw new Error("Missing token");
          tokenStore.set(response.access_token);
          setToken(response.access_token);
        } catch {
          clear();
        }
      },
      Math.max(1000, delay),
    );
    return () => clearTimeout(timer);
  }, [token]);
  async function authenticate(path, values) {
    const response = entity(await api.post(path, values));
    if (!response?.access_token)
      throw new Error("The login response did not include an access token.");
    tokenStore.set(response.access_token);
    try {
      const me = entity(await api.get("auth/me"));
      setUser(me);
      setToken(response.access_token);
    } catch (error) {
      clear();
      throw error;
    }
  }
  async function logout() {
    try {
      await api.post("auth/logout", undefined, { timeout: 10000 });
    } finally {
      clear();
    }
  }
  const claims = jwtClaims(token || "");
  const role =
    user?.role?.role_name || user?.attributes?.roleName || user?.role_name;
  const owner = role === "owner";
  const can = (ability) =>
    Array.isArray(claims.abilities) && claims.abilities.includes(ability);
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        owner,
        can,
        login: (values) => authenticate("auth/login", values),
        register: (values) => authenticate("auth/register", values),
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
