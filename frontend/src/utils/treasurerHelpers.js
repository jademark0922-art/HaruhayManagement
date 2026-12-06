// src/utils/treasurerHelpers.js
export const formatPrice = (amount) => {
  if (!amount && amount !== 0) return '₱0';
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const getSaleTimestamp = (sale) => {
  const raw = sale?.sale_date ?? sale?.created_at ?? sale?.date ?? null;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

export const getPaymentTimestamp = (item) => {
  const raw =
    item?.payment_date ?? item?.expense_date ?? item?.created_at ?? item?.date ?? null;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

export const extractList = (res) => {
  const root = res?.data;
  if (!root) return [];
  if (Array.isArray(root)) return root;
  const candidates = [
    root.data,
    root.properties,
    root.items,
    root.rows,
    root.records,
    root.results,
    root.staff,
    root.clients,
    root.agents,
    root.sales,
    root.payments,
    root.expenses,
    root.documents,
    root.accounts,
    root.reservations,
    root.data?.data,
  ];
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

export const formatApiError = (err, fallback) => {
  const status = err?.response?.status;
  const apiErrors = err?.response?.data?.errors;
  if (apiErrors && typeof apiErrors === 'object') {
    return Object.entries(apiErrors)
      .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
      .join(' | ');
  }
  const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || fallback;
  return status === 404 ? `API Endpoint not found (404): ${msg}` : msg;
};