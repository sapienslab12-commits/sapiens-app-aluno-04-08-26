import { createContext, useContext } from "react";

// Login has been permanently removed. The whole app is public and runs under a
// single shared "guest" identity. useAuth() keeps the same shape so existing
// components don't need to change.
const GUEST = {
  user_id: "guest",
  email: "guest@sapiens.com",
  name: "Convidado",
  is_admin: true,
  provider: "guest",
};

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const value = {
    user: GUEST,
    loading: false,
    login: async () => GUEST,
    signup: async () => GUEST,
    logout: async () => {},
    startGoogle: () => {},
    refresh: async () => {},
    setUser: () => {},
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
