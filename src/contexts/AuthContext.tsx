import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthService, authApi, TOKEN_STORAGE_KEY } from '@/lib/api';

/**
 * AuthContext
 * Centralized JWT-based authentication for Herbomark.
 * - Persists short-lived accessToken in localStorage (key from TOKEN_STORAGE_KEY).
 * - Auto-refreshes on first load if a refresh cookie exists.
 * - Derives user and roles from the JWT payload (UserInfo.username, UserInfo.roles).
 * - Broadcasts token changes via a window CustomEvent('auth:token') so listeners can react.
 */
// Types for decoding our JWT payload
type JwtUserInfo = { username?: string; roles?: string[] | string };
type JwtPayload = { UserInfo?: JwtUserInfo };

// Minimal JWT decoder to extract roles from access token
const decodeJwt = (token: string): JwtPayload | null => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

const deriveFromToken = (t: string | null) => {
  if (!t) return { user: null as UserProfile, roles: [] as string[] };
  const decoded = decodeJwt(t);
  const info = decoded?.UserInfo || {};
  const rolesRaw = info?.roles ?? [];
  const roles = Array.isArray(rolesRaw) ? rolesRaw : [rolesRaw].filter(Boolean);
  const username = info?.username as string | undefined;
  const user: UserProfile = username ? { username, email: username, roles } : null;
  return { user, roles: roles.map((r) => String(r)) };
};

export type UserProfile = {
  username?: string;
  name?: string;
  email?: string;
  roles?: string[];
  [key: string]: unknown;
} | null;

interface AuthContextType {
  user: UserProfile;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  roles: string[];
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<UserProfile>(null);
  const [token, setToken] = useState<string | null>(null);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    const syncFromToken = (t: string | null) => {
      setToken(t);
      const { user, roles } = deriveFromToken(t);
      setUser(user);
      setRoles(roles);
    };

    const setAndBroadcastToken = (newToken: string | null) => {
      if (newToken) {
        try { localStorage.setItem(TOKEN_STORAGE_KEY, newToken); } catch { /* ignore */ }
      } else {
        try { localStorage.removeItem(TOKEN_STORAGE_KEY); } catch { /* ignore */ }
      }
      if (typeof window !== 'undefined') {
        try { window.dispatchEvent(new CustomEvent('auth:token', { detail: newToken })); } catch { /* ignore */ }
      }
      syncFromToken(newToken);
    };

    const tryRefresh = async () => {
      try {
        const resp = await authApi.get('/users/refresh', { withCredentials: true });
        const newToken = resp?.data?.accessToken as string | undefined;
        if (newToken) {
          try { localStorage.setItem(TOKEN_STORAGE_KEY, newToken); } catch (e) { /* ignore storage errors (quota/denied) */ }
          syncFromToken(newToken);
          if (typeof window !== 'undefined') {
            try { window.dispatchEvent(new CustomEvent('auth:token', { detail: newToken })); } catch (e) { /* ignore: non-browser env or event dispatch not available */ }
          }
        }
      } catch {
        // Silent: user may not have a refresh cookie; do nothing
      }
    };

    const t = localStorage.getItem('token');
    if (t) {
      syncFromToken(t);
    } else {
      // Attempt to get a fresh access token if refresh cookie exists
      tryRefresh();
    }

    const onToken = (e: Event) => {
      const ce = e as CustomEvent<string | null>;
      const newToken = ce?.detail ?? null;
      if (newToken) {
        try { localStorage.setItem('token', newToken); } catch (err) { /* ignore storage errors (quota/denied) */ }
        syncFromToken(newToken);
      } else {
        // token cleared
        syncFromToken(null);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('auth:token', onToken as EventListener);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('auth:token', onToken as EventListener);
      }
    };
  }, []);

  const register = async (name: string, email: string, password: string) => {
    try {
      // Use email as username for backend
      const data = await AuthService.register(email, password);
      const accessToken = data?.accessToken || data?.token;
      if (!accessToken) {
        throw new Error('No access token received from server');
      }
      localStorage.setItem('token', accessToken);
      setToken(accessToken);
      const { user, roles } = deriveFromToken(accessToken);
      setUser(user);
      setRoles(roles);
    } catch (err) {
      // Re-throw for UI to handle via toasts
      throw (err instanceof Error ? err : new Error(String(err)));
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const data = await AuthService.login(email, password);
      const accessToken = data?.accessToken || data?.token;
      if (!accessToken) {
        throw new Error('No access token received from server');
      }
      localStorage.setItem('token', accessToken);
      setToken(accessToken);
      const { user, roles } = deriveFromToken(accessToken);
      setUser(user);
      setRoles(roles);
    } catch (err) {
      throw (err instanceof Error ? err : new Error(String(err)));
    }
  };

  const refreshProfile = async () => {
    const t = localStorage.getItem('token');
    const { user, roles } = deriveFromToken(t);
    setUser(user);
    setRoles(roles);
  };

  const logout = async () => {
    try {
      await AuthService.logout();
    } finally {
      try { localStorage.removeItem('token'); } catch (e) { /* ignore storage errors (quota/denied) */ }
      if (typeof window !== 'undefined') {
        try { window.dispatchEvent(new CustomEvent('auth:token', { detail: null })); } catch (e) { /* ignore: non-browser env or event dispatch not available */ }
      }
      setToken(null);
      setUser(null);
      setRoles([]);
    }
  };

  const isAdmin = roles.some((r) => r.toLowerCase() === 'admin');

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, isAdmin, roles, register, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
