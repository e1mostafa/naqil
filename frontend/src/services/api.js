// src/services/api.js
import axios from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// =============================================
// Request interceptor — إضافة JWT header
// ESM-safe: نستورد الـ store بعد التهيئة عبر getter function
// =============================================
api.interceptors.request.use(
  (config) => {
    // نستخدم dynamic import-time getter لتجنب circular dependency في ESM
    const authData = JSON.parse(localStorage.getItem('naqil-auth') || '{}');
    const token = authData?.state?.accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// =============================================
// Response interceptor — auto refresh token
// =============================================
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token);
  });
  failedQueue = [];
};

const getStoredState = () => {
  try {
    const raw = localStorage.getItem('naqil-auth');
    return raw ? JSON.parse(raw)?.state : null;
  } catch {
    return null;
  }
};

const updateStoredTokens = (accessToken, refreshToken) => {
  try {
    const raw = localStorage.getItem('naqil-auth');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    parsed.state.accessToken = accessToken;
    if (refreshToken) parsed.state.refreshToken = refreshToken;
    localStorage.setItem('naqil-auth', JSON.stringify(parsed));
  } catch {}
};

const clearStoredAuth = () => {
  try {
    const raw = localStorage.getItem('naqil-auth');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    parsed.state = {
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    };
    localStorage.setItem('naqil-auth', JSON.stringify(parsed));
  } catch {}
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const state = getStoredState();
        const refreshToken = state?.refreshToken;

        if (!refreshToken) throw new Error('No refresh token');

        const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = res.data.data;

        updateStoredTokens(accessToken, newRefreshToken);
        processQueue(null, accessToken);

        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearStoredAuth();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    const message = error.response?.data?.message || 'حدث خطأ، حاول مجددًا';
    if (error.response?.status !== 401) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

export default api;
