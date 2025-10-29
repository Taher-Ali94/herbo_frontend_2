import axios from "axios";

/**
 * Simplified API layer for Herbomark
 * - Single API client with Bearer Authorization and auto-refresh
 * - Clean error handling and consistent response format
 */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3500/api";
export const TOKEN_STORAGE_KEY = "token";

// Create a single API client
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add Bearer token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && config.headers) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

// Auto-refresh token on 401/403
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    const status = error?.response?.status;

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message);
      return Promise.reject({
        message: 'Network error. Please check your connection.',
        networkError: true
      });
    }

    if ((status === 401 || status === 403) && !original?._retry) {
      original._retry = true;
      try {
        const resp = await api.get("/users/refresh", { withCredentials: true });
        const newToken = resp?.data?.accessToken;
        if (newToken) {
          localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("auth:token", { detail: newToken })
            );
          }
          if (original.headers) {
            original.headers.set("Authorization", `Bearer ${newToken}`);
          }
          return api.request(original);
        }
      } catch (e) {
        // Token refresh failed, clear auth state
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("auth:token", { detail: null }));
          window.location.href = '/auth';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Authentication service
export const AuthService = {
  register: (username: string, password: string, fullName?: string) =>
    api.post("/users/register", { username, password, fullName }).then((r) => r.data),
  login: (username: string, password: string) =>
    api.post("/users/login", { username, password }).then((r) => r.data),
  logout: () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("auth:token", { detail: null }));
    }
    return api
      .post("/users/logout")
      .then((r) => r.data)
      .catch(() => undefined);
  },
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

// Product service
export const ProductService = {
  all: () => api.get("/products").then((r) => r.data),
  get: (id: string) => api.get(`/products/${id}`).then((r) => r.data),
  create: (payload: {
    title: string;
    description?: string;
    price: number;
    category?: string;
    qty?: number;
    imgSrc?: string;
  }) => api.post("/products", payload).then((r) => r.data),
  update: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      price: number;
      category: string;
      qty: number;
      imgSrc: string;
    }>
  ) => api.put(`/products/${id}`, payload).then((r) => r.data),
  remove: (id: string) => api.delete(`/products/${id}`).then((r) => r.data),
};

export type PaymentOrder = {
  orderId: string;
  amount: number;
  cartItems: unknown[];
  userShipping: Record<string, unknown> | unknown;
  userId?: string;
  payStatus: "created" | "paid" | string;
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

// Payment service
export const PaymentService = {
  key: () => api.get("/payments/key").then((r) => r.data.key || ""),
  checkout: (payload: {
    amount: number;
    cartItems: unknown[];
    userShipping: Record<string, unknown> | unknown;
  }) => api.post("/payments/checkout", payload).then((r) => r.data),
  verify: (payload: {
    orderId: string;
    paymentId: string;
    signature: string;
    amount: number;
    orderItems: unknown[];
    userShipping: Record<string, unknown> | unknown;
  }) => api.post("/payments/verify", payload).then((r) => r.data),
  cod: (payload: {
    amount: number;
    orderItems: unknown[];
    userShipping: Record<string, unknown> | unknown;
  }) => api.post("/payments/cod", payload).then((r) => r.data),
  my: () => api.get("/payments/my").then((r) => r.data),
  all: () => api.get("/payments").then((r) => r.data),
};

export type Customer = {
  _id?: string;
  username: string;
  roles: string[];
  active?: boolean;
};

// User service
export const UserService = {
  allCustomers: () =>
    api.get("/users/customers").then((r) => r.data?.users || r.data || []),
};

export type BackendCartItem = {
  productId: string;
  title: string;
  price: number;
  qty: number;
  imgSrc?: string;
};

export type BackendCart = {
  userId: string;
  items: BackendCartItem[];
};

// Cart service
export const CartService = {
  add: (payload: BackendCartItem) =>
      api.post("/cart/add", payload).then((r) => r.data),
  get: () => api.get("/cart/user").then((r) => r.data),
  remove: (productId: string) =>
      api.delete(`/cart/remove/${productId}`).then((r) => r.data),
  clear: () => api.delete("/cart/clear").then((r) => r.data),
  decrease: (payload: { productId: string; qty: number }) =>
      api.post("/cart/--qty", payload).then((r) => r.data),
};


export type Address = {
  _id?: string;
  userId?: string;
  fullName: string;
  address: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
  phoneNumber: string;
  createdAt?: string;
};

// Address service - Fixed to match backend endpoints
export const AddressService = {
  add: (payload: Omit<Address, '_id' | 'userId' | 'createdAt'>) =>
      api.post("/address/add", payload).then((r) => r.data),
  get: () =>
      api.get("/address/user").then((r) => r.data),
  getAll: () =>
      api.get("/address/all").then((r) => r.data),
  update: (id: string, payload: Partial<Omit<Address, '_id' | 'userId' | 'createdAt'>>) =>
      api.put(`/address/${id}`, payload).then((r) => r.data),
  remove: (id: string) =>
      api.delete(`/address/${id}`).then((r) => r.data),
};