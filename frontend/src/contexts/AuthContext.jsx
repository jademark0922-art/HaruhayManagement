// src/contexts/AuthContext.jsx
import { createContext, useState, useCallback, useMemo } from 'react';
import * as authService from '../api/authService';

export const AuthContext = createContext(null);

const TOKEN_KEY = 'haruhay_token';
const ROLE_KEY = 'haruhay_role';
const AGENT_NAME_KEY = 'haruhay_agent_name';

function buildApiUrl(path) {
  const base =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
    '';
  const normalizedBase = String(base).replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (!normalizedBase) return normalizedPath;
  if (normalizedBase.endsWith('/api') && normalizedPath.startsWith('/api/')) {
    return `${normalizedBase}${normalizedPath.slice(4)}`;
  }
  return `${normalizedBase}${normalizedPath}`;
}

async function postJson(path, body) {
  const response = await fetch(buildApiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const err = new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    );
    err.status = response.status;
    err.data = data;
    err.error = data?.error;
    throw err;
  }

  return data;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY));
  const [agentName, setAgentName] = useState(() =>
    localStorage.getItem(AGENT_NAME_KEY)
  );

  const persistSession = useCallback(({ token: nextToken, role: nextRole, name }) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setToken(nextToken);
    }
    if (nextRole) {
      localStorage.setItem(ROLE_KEY, nextRole);
      setRole(nextRole);
    }
    if (typeof name === 'string') {
      localStorage.setItem(AGENT_NAME_KEY, name);
      setAgentName(name);
    }
  }, []);

  const signIn = useCallback(async (code) => {
    const data = await authService.login(code);
    persistSession({ token: data.token, role: data.role });
    return data.role;
  }, [persistSession]);

  const signInAgent = useCallback(async (contact_no, password) => {
    const data =
      typeof authService.loginAgent === 'function'
        ? await authService.loginAgent(contact_no, password)
        : typeof authService.agentLogin === 'function'
          ? await authService.agentLogin(contact_no, password)
          : await postJson('/agent-auth/login', { contact_no, password });

    const resolvedRole = data?.role || 'agent';
    persistSession({
      token: data?.token,
      role: resolvedRole,
      name: data?.name ?? '',
    });
    return resolvedRole;
  }, [persistSession]);

  const signUpAgent = useCallback(async (payload) => {
    if (typeof authService.signupAgent === 'function') {
      return authService.signupAgent(payload);
    }
    if (typeof authService.agentSignup === 'function') {
      return authService.agentSignup(payload);
    }
    return postJson('/agent-auth/signup', payload);
  }, []);

  const signOut = useCallback(async () => {
    if (typeof authService.logout === 'function') {
      await authService.logout();
    }
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(AGENT_NAME_KEY);
    setToken(null);
    setRole(null);
    setAgentName(null);
  }, []);

  const user = useMemo(
    () => (agentName ? { name: agentName, role } : role ? { role } : null),
    [agentName, role]
  );

  const value = useMemo(
    () => ({
      token,
      role,
      agentName,
      user,
      isAuthenticated: Boolean(token),
      signIn,
      signInAgent,
      signUpAgent,
      signOut,
    }),
    [token, role, agentName, user, signIn, signInAgent, signUpAgent, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}