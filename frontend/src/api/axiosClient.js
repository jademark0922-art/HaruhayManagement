// src/api/axiosClient.js
import axios from 'axios';

// Changed 3000 to 5000 and updated the fallback path
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'haruhay_token';
const ROLE_KEY = 'haruhay_role';

const axiosClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ... rest of the file stays exactly the same

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ROLE_KEY);
      // Hard redirect so all React state is dropped — safe against stale tokens
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }

    if (error.response?.status === 429) {
      return Promise.reject(
        new Error('Too many login attempts. Please wait 15 minutes and try again.')
      );
    }

    // Surface backend error messages when available
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'Something went wrong.';
    return Promise.reject(new Error(message));
  }
);

export default axiosClient;