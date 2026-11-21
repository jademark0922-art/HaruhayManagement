// src/contexts/AuthContext.jsx
import { createContext, useState, useCallback } from 'react';
import * as authService from '../api/authService';

export const AuthContext = createContext(null);

const TOKEN_KEY = 'haruhay_token';
const ROLE_KEY = 'haruhay_role';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY));

  const signIn = useCallback(async (code) => {
    const data = await authService.login(code);
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(ROLE_KEY, data.role);
    setToken(data.token);
    setRole(data.role);
    return data.role;
  }, []);

  const signOut = useCallback(async () => {
    await authService.logout();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    setToken(null);
    setRole(null);
  }, []);

  const value = {
    token,
    role,
    isAuthenticated: Boolean(token),
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}