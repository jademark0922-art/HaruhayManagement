// src/api/authService.js
import axiosClient from './axiosClient';

/**
 * Exchanges an access code for a JWT.
 * @param {string} code
 * @returns {Promise<{ token: string, role: string }>}
 */
export async function login(code) {
  const { data } = await axiosClient.post('/login', { code });
  return data;
}

/**
 * Blacklists the current token on the server. Best-effort:
 * even if the server call fails, the caller still clears local state.
 */
export async function logout() {
  try {
    await axiosClient.post('/logout');
  } catch {
    // Silent — local session is cleared by the caller regardless
  }
}