import axios from 'axios';
import { getAuthToken, notifyUnauthorized } from './tokenStore.js';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/reset-password');

    if (status === 401 && !isAuthEndpoint && getAuthToken()) {
      notifyUnauthorized();
    }
    return Promise.reject(error);
  }
);

export function resolveAssetUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  if (rawUrl.startsWith('https://') || rawUrl.startsWith('http://')) {
    return rawUrl;
  }
  if (rawUrl.startsWith('/')) {
    return `${SERVER_ORIGIN}${rawUrl}`;
  }
  return '';
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (
    !error?.response &&
    typeof window !== 'undefined' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname) &&
    /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(API_BASE_URL)
  ) {
    return 'Frontend is calling localhost:5000 from a deployed domain. Set VITE_API_URL in your Vercel Frontend Environment Variables to your deployed backend URL (e.g. https://your-backend.vercel.app/api) and redeploy.';
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export default api;
