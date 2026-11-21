// src/utils/constants.js

export const ROLES = {
  ADMIN: 'admin',
  TREASURER: 'treasurer',
  AGENT: 'agent',
};

// Where each role lands after login (matches AppRoutes.jsx)
export const ROLE_HOME = {
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.TREASURER]: '/treasurer/dashboard',
  [ROLES.AGENT]: '/agent/dashboard',
};

// Matches the account_id in the /api/payments body
export const ACCOUNT_IDS = {
  CASH_ON_HAND: 1,
  CASH_IN_BANK: 2,
};