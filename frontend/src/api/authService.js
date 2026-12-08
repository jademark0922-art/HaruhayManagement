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
 * Authenticates an approved agent with contact number and password.
 * @param {string} contact_no
 * @param {string} password
 * @returns {Promise<{ token: string, role: string, name: string }>}
 */
export async function loginAgent(contact_no, password) {
  const { data } = await axiosClient.post('/agent-auth/login', {
    contact_no,
    password,
  });
  return data;
}

/**
 * Submits a new agent registration request (201 pending admin approval).
 * @param {{ name: string, address: string, contact_no: string, password: string }} payload
 * @returns {Promise<{ message: string }>}
 */
export async function signupAgent(payload) {
  const { data } = await axiosClient.post('/agent-auth/signup', payload);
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