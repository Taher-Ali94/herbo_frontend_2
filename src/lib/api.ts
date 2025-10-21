import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig, isAxiosError } from 'axios';

/**
 * API layer for Herbomark
 * - api: legacy client that attaches `Auth` header (kept only for backward compatibility)
 * - authApi: primary client with Bearer Authorization, auto-refresh and normalized errors
 * - Services: AuthService, ProductService, PaymentService, UserService
 * - Errors: normalizeAxiosError returns a consistent Error shape
 */
// Base URL comes from environment or defaults to local API
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3500/api';

// Single source of truth for how we store the access token in localStorage
export const TOKEN_STORAGE_KEY = 'token';

const DEFAULT_TIMEOUT_MS = 10000;

export type NormalizedApiError = Error & {
  status?: number;
  code?: string;
  details?: unknown;
};

/**
 * Convert any Axios or generic error into a normalized Error object that carries HTTP status, code and details.
 * This ensures a consistent error shape across UI toasts and handlers.
 */
const normalizeAxiosError = (error: unknown): NormalizedApiError => {
  const err = new Error('Request failed') as NormalizedApiError;

  let status: number | undefined;
  let data: unknown;
  let code: string | undefined;
  let message = 'Something went wrong';

  if (isAxiosError(error)) {
    const ax = error as AxiosError<unknown> & { code?: string };
    status = ax.response?.status;
    data = ax.response?.data;
    code = ax.code;

    if (status) {
      const d = data as { message?: string; error?: string } | undefined;
      message = d?.message || d?.error || `Request failed with status ${status}`;
    } else if (code === 'ECONNABORTED') {
      message = 'Request timed out. Please try again.';
    } else if (code === 'ERR_NETWORK') {
      message = 'Network error. Check your connection and try again.';
    } else if (typeof ax.message === 'string') {
      message = ax.message;
    }
  } else {
    const maybe = error as { message?: unknown };
    if (typeof maybe?.message === 'string') {
      message = maybe.message as string;
    }
  }

  err.message = message;
  err.status = status;
  err.code = code;
  err.details = data;
  return err;
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach legacy Auth header (kept for compatibility with reference API if used anywhere)
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers = config.headers || {};
    (config.headers as Record<string, string>)['Auth'] = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeAxiosError(error))
);

// Auth API (main backend)
export const AUTH_BASE_URL = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3500';

export const authApi = axios.create({
  baseURL: AUTH_BASE_URL,
  withCredentials: true,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach Bearer token for main backend
authApi.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers = config.headers || {};
    (config.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh access token on 401/403 and retry once
authApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = (error?.config || {}) as (AxiosRequestConfig & { _retry?: boolean; url?: string });
    const status = error?.response?.status;

    // Do not try to refresh for refresh endpoint itself
    const isRefreshCall = typeof original?.url === 'string' && original.url.includes('/users/refresh');

    if ((status === 401 || status === 403) && !original._retry && !isRefreshCall) {
      original._retry = true;
      try {
        const resp = await authApi.get('/users/refresh', { withCredentials: true });
        const newToken = resp?.data?.accessToken;
        if (newToken) {
          localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try { window.dispatchEvent(new CustomEvent('auth:token', { detail: newToken })); } catch (e) { /* ignore: non-browser env or event dispatch not available */ }
          }
          original.headers = original.headers || {};
          original.headers['Authorization'] = `Bearer ${newToken}`;
          return authApi.request(original);
        }
      } catch (e) {
        // fall through to normalization below
      }
    }
    return Promise.reject(normalizeAxiosError(error));
  }
);

/**
 * Lightweight wrapper for authentication endpoints (register/login/logout).
 * Uses Bearer access token and relies on refresh cookie for auto-refresh.
 */
export const AuthService = {
  // Backend expects username & password. We will use email as username from the UI.
  register: (username: string, password: string) =>
    authApi.post('/users/register', { username, password }).then(r => r.data),
  login: (username: string, password: string) =>
    authApi.post('/users/login', { username, password }).then(r => r.data),
  logout: () => {
    try { localStorage.removeItem(TOKEN_STORAGE_KEY); } catch (e) { /* ignore storage errors (quota/denied) */ }
    if (typeof window !== 'undefined') {
      try { window.dispatchEvent(new CustomEvent('auth:token', { detail: null })); } catch (e) { /* ignore: non-browser env or event dispatch not available */ }
    }
    return authApi.post('/users/logout').then(r => r.data).catch(() => undefined);
  }
};

export type Product = {
  _id: string;
  title: string;
  description?: string;
  price: number;
  category?: string;
  qty?: number;
  imgSrc?: string;
};

/**
 * ProductService: CRUD operations for products on the main backend.
 * Admin endpoints (create/update/delete) require an Admin role.
 */
export const ProductService = {
  all: () => authApi.get('/api/products').then(r => r.data),
  get: (id: string) => authApi.get(`/api/products/${id}`).then(r => r.data),
  create: (payload: { title: string; description?: string; price: number; category?: string; qty?: number; imgSrc?: string; }) =>
    authApi.post('/api/products', payload).then(r => r.data),
  update: (id: string, payload: Partial<{ title: string; description: string; price: number; category: string; qty: number; imgSrc: string; }>) =>
    authApi.put(`/api/products/${id}`, payload).then(r => r.data),
  remove: (id: string) => authApi.delete(`/api/products/${id}`).then(r => r.data),
};


export type PaymentOrder = {
  orderId: string;
  amount: number;
  cartItems: unknown[];
  userShipping: Record<string, unknown> | unknown;
  userId?: string;
  payStatus: 'created' | 'paid' | string;
};

export type PaymentRecord = {
  _id?: string;
  orderId: string;
  paymentId?: string;
  signature?: string;
  amount: number;
  orderItems: unknown[];
  userShipping: Record<string, unknown> | unknown;
  userId?: string;
  payStatus: string;
  orderDate?: string;
};

/**
 * PaymentService: Initiate payments (Razorpay), verify, and list orders.
 * Also supports COD orders (records them so they appear in Orders).
 */
export const PaymentService = {
  key: () => authApi.get<{ key?: string }>('/api/payments/key').then(r => (r.data.key ?? '') as string),
  checkout: (payload: { amount: number; cartItems: unknown[]; userShipping: Record<string, unknown> | unknown; }) =>
    authApi.post<PaymentOrder>('/api/payments/checkout', payload).then(r => r.data),
  verify: (payload: { orderId: string; paymentId: string; signature: string; amount: number; orderItems: unknown[]; userShipping: Record<string, unknown> | unknown; }) =>
    authApi.post('/api/payments/verify', payload).then(r => r.data),
  cod: (payload: { amount: number; orderItems: unknown[]; userShipping: Record<string, unknown> | unknown; }) =>
    authApi.post('/api/payments/cod', payload).then(r => r.data),
  my: () => authApi.get<PaymentRecord[]>('/api/payments/my').then(r => r.data),
  all: () => authApi.get<PaymentRecord[]>('/api/payments').then(r => r.data),
};

export type Customer = {
  _id?: string;
  username: string;
  roles: string[];
  active?: boolean;
};

/**
 * UserService: Admin-only user listing helpers.
 */
export const UserService = {
  allCustomers: () => authApi.get('/users/all-customers').then(r => (r.data?.users ?? r.data ?? []) as Customer[]),
};
