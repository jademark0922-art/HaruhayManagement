// src/api/axiosClient.js
import axios from 'axios';

const axiosClient = axios.create({
    baseURL: 'http://localhost:3000/api',
    headers: { 'Content-Type': 'application/json' },
});

// Request Interceptor: Attach the token
axiosClient.interceptors.request.use((config) => {
    const token = localStorage.getItem('haruhay_token'); // Use a specific key
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response Interceptor: Handle global auth/rate-limit errors
axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or blacklisted — force logout
            localStorage.removeItem('haruhay_token');
            localStorage.removeItem('haruhay_role');
            window.location.href = '/'; // Redirect to login
        }
        if (error.response?.status === 429) {
            // Rate limited — throw a user-friendly error for the UI to catch
            return Promise.reject(new Error('Too many attempts. Please wait 15 minutes.'));
        }
        return Promise.reject(error);
    }
);

export default axiosClient;