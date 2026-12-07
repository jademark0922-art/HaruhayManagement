// src/utils/adminHelpers.js
export const AUDIT_PAGE_SIZE = 50;

export const ARCHIVE_TABS = [
  {
    key: 'properties',
    label: 'Properties',
    listUrl: '/properties/archived',
    restoreUrl: (id) => `/properties/${id}/restore`,
    deleteUrl: (id) => `/properties/${id}`,
  },
  {
    key: 'sales',
    label: 'Sales',
    listUrl: '/sales/archived',
    restoreUrl: null,
    deleteUrl: (id) => `/sales/${id}`,
  },
  {
    key: 'clients',
    label: 'Clients',
    listUrl: '/clients/archived',
    restoreUrl: (id) => `/clients/${id}/restore`,
    deleteUrl: (id) => `/clients/${id}`,
  },
  {
    key: 'agents',
    label: 'Agents',
    listUrl: '/agents/archived',
    restoreUrl: (id) => `/agents/${id}/restore`,
    deleteUrl: (id) => `/agents/${id}`,
  },
  {
    key: 'staff',
    label: 'Staff',
    listUrl: '/staff/archived',
    restoreUrl: (id) => `/staff/${id}/restore`,
    deleteUrl: (id) => `/staff/${id}`,
  },
];

export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatTimestamp = (value) => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const toDateInputValue = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
};

export const digitsOnly = (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
};

export function extractRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.agents)) return payload.agents;
  if (Array.isArray(payload?.logs)) return payload.logs;
  return [];
}

function formatPlainValue(val) {
  if (val === null || val === undefined || val === '') return 'None';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'object') {
    if (Array.isArray(val)) {
      return val.length === 0 ? 'None' : val.map((item) => formatPlainValue(item)).join(', ');
    }
    const pairs = Object.entries(val).map(
      ([k, v]) => `${String(k).replace(/_/g, ' ')}: ${formatPlainValue(v)}`
    );
    return pairs.length === 0 ? 'None' : pairs.join(', ');
  }
  return String(val);
}

export function formatPlainTextBlock(val) {
  if (val === null || val === undefined || val === '') return 'None';
  let parsed = val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return val;
      }
    } else {
      return val;
    }
  }
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return 'None';
    return parsed
      .map((item, i) =>
        typeof item === 'object' && item !== null
          ? `Item ${i + 1}:\n${formatPlainTextBlock(item)}`
          : `• ${formatPlainValue(item)}`
      )
      .join('\n\n');
  }
  if (typeof parsed === 'object' && parsed !== null) {
    const entries = Object.entries(parsed);
    if (entries.length === 0) return 'None';
    return entries
      .map(([k, v]) => `${String(k).replace(/_/g, ' ')}: ${formatPlainValue(v)}`)
      .join('\n');
  }
  return String(parsed);
}

function formatActor(row) {
  const name =
    row.changed_by ??
    row.actor ??
    row.user_name ??
    row.performed_by ??
    row.updated_by ??
    row.created_by ??
    null;
  const role = row.actor_role ?? row.user_role ?? row.role ?? row.app_role ?? null;

  if (name && role) return `${name} (${role})`;
  if (name) return String(name);
  if (role) return String(role);
  return 'Admin / Treasurer';
}

export function normalizeAuditRow(row, idx) {
  const schemaAndTable = row.schema_name
    ? `${row.schema_name}.${row.table_name}`
    : row.table_name || row.target || row.entity || '—';

  const timestamp = row.changed_at ?? row.created_at ?? row.logged_at ?? row.timestamp ?? null;

  const plainDetails =
    row.details ??
    row.description ??
    row.notes ??
    formatPlainTextBlock(row.changed_fields ?? row.new_data ?? row.old_data ?? row);

  return {
    id: row.id ?? row.log_id ?? row.change_id ?? idx,
    timestamp,
    dateKey: toDateInputValue(timestamp),
    actor: formatActor(row),
    action: row.operation ?? row.action ?? row.event ?? 'Change',
    target: schemaAndTable,
    plainDetails,
    oldData: row.old_data ?? null,
    newData: row.new_data ?? null,
    changedFields: row.changed_fields ?? null,
  };
}

export function getApiError(err, fallback = 'Something went wrong.') {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export function utf8ByteLength(value) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
}