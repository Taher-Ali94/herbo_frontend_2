import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthService, TOKEN_STORAGE_KEY } from '@/lib/api';

/**
 * Simplified AuthContext for Herbomark
 * - Manages user authentication state
 * - Handles login/logout with JWT tokens
 * - Auto-refreshes tokens when needed
 */

// JWT token decoder
const decodeJwt = (token: string) => {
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

const getUserFromToken = (token: string | null) => {
  if (!token) return { user: null, roles: [] };

  const decoded = decodeJwt(token);
  const userInfo = decoded?.UserInfo || {};
  const roles = Array.isArray(userInfo.roles) ? userInfo.roles : [userInfo.roles].filter(Boolean);
  const username = userInfo.username;

  return {
    user: username ? { username, email: username, roles } : null,
    roles: roles.map(String)
  };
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
  register: (email: string, password: string, fullName?: string) => Promise<void>;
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
    // Initialize from localStorage
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (savedToken) {
      const { user, roles } = getUserFromToken(savedToken);
      setToken(savedToken);
      setUser(user);
      setRoles(roles);
    }

    // Listen for token changes
    const handleTokenChange = (e: CustomEvent) => {
      const newToken = e.detail;
      if (newToken) {
        localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
        const { user, roles } = getUserFromToken(newToken);
        setToken(newToken);
        setUser(user);
        setRoles(roles);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
        setRoles([]);
      }
    };

    window.addEventListener('auth:token', handleTokenChange as EventListener);
    return () => window.removeEventListener('auth:token', handleTokenChange as EventListener);
  }, []);

  const register = async (email: string, password: string, fullName?: string) => {
    const data = await AuthService.register(email, password);
    const accessToken = data?.accessToken;
    if (!accessToken) {
      throw new Error('No access token received from server');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    const { user, roles } = getUserFromToken(accessToken);
    setToken(accessToken);
    setUser(user);
    setRoles(roles);
    
    // Dispatch custom event to ensure all components are notified of auth state change
    window.dispatchEvent(new CustomEvent('auth:token', { detail: accessToken }));
    window.dispatchEvent(new CustomEvent('auth:login', { detail: { user, roles } }));
  };

  const login = async (email: string, password: string) => {
    const data = await AuthService.login(email, password);
    const accessToken = data?.accessToken;
    if (!accessToken) {
      throw new Error('No access token received from server');
    }
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    const { user, roles } = getUserFromToken(accessToken);
    setToken(accessToken);
    setUser(user);
    setRoles(roles);
    
    // Dispatch custom event to ensure all components are notified of auth state change
    window.dispatchEvent(new CustomEvent('auth:token', { detail: accessToken }));
    window.dispatchEvent(new CustomEvent('auth:login', { detail: { user, roles } }));
  };

  const refreshProfile = async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const { user, roles } = getUserFromToken(token);
    setUser(user);
    setRoles(roles);
  };

  const logout = async () => {
    await AuthService.logout();
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('auth:token', { detail: null }));
    setToken(null);
    setUser(null);
    setRoles([]);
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
