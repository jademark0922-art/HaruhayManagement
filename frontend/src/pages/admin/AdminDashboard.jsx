// src/pages/admin/AdminDashboard.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';

// --- ICONS ---
const AuditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <polyline points="10 9 9 9 8 9" />
  </svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="21 8 21 21 3 21 3 8" />
    <rect x="1" y="3" width="22" height="5" />
    <line x1="10" y1="12" x2="14" y2="12" />
  </svg>
);
const AlertTriangleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);
const LogOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const KeyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
  </svg>
);
const ChartIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);
const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const AUDIT_PAGE_SIZE = 50;

const ARCHIVE_TABS = [
  { key: 'properties', label: 'Properties', listUrl: '/properties/archived', restoreUrl: (id) => `/properties/${id}/restore`, deleteUrl: (id) => `/properties/${id}` },
  { key: 'sales', label: 'Sales', listUrl: '/sales/archived', restoreUrl: null, deleteUrl: (id) => `/sales/${id}` },
  { key: 'clients', label: 'Clients', listUrl: '/clients/archived', restoreUrl: (id) => `/clients/${id}/restore`, deleteUrl: (id) => `/clients/${id}` },
  { key: 'agents', label: 'Agents', listUrl: '/agents/archived', restoreUrl: (id) => `/agents/${id}/restore`, deleteUrl: (id) => `/agents/${id}` },
  { key: 'staff', label: 'Staff', listUrl: '/staff/archived', restoreUrl: (id) => `/staff/${id}/restore`, deleteUrl: (id) => `/staff/${id}` },
];

const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
};

const formatTimestamp = (value) => {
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

const toDateInputValue = (value) => {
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

const digitsOnly = (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
};

function extractRows(payload) {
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

function formatPlainTextBlock(val) {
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
  const role =
    row.actor_role ??
    row.user_role ??
    row.role ??
    row.app_role ??
    null;

  if (name && role) return `${name} (${role})`;
  if (name) return String(name);
  if (role) return String(role);
  return 'Admin / Treasurer';
}

function normalizeAuditRow(row, idx) {
  const schemaAndTable = row.schema_name
    ? `${row.schema_name}.${row.table_name}`
    : row.table_name || row.target || row.entity || '—';

  const timestamp =
    row.changed_at ?? row.created_at ?? row.logged_at ?? row.timestamp ?? null;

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

function getApiError(err, fallback = 'Something went wrong.') {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

function utf8ByteLength(value) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
}

/* ---------------- Chart Stubs ---------------- */

export function SalesTrendChart({ rows = [] }) {
  const maxVal = useMemo(
    () => Math.max(1, ...rows.map((r) => Number(r.total_revenue ?? r.properties_sold ?? 0))),
    [rows]
  );

  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title"><ChartIcon /> Monthly Sales Trend</h3>
        <span className="ad-panel-meta">{rows.length} periods</span>
      </div>
      {rows.length === 0 ? (
        <div className="ad-empty">No monthly sales data yet.</div>
      ) : (
        <div className="ad-bar-list">
          {rows.map((r, idx) => {
            const val = Number(r.total_revenue ?? r.properties_sold ?? 0);
            const pct = Math.max(8, Math.round((val / maxVal) * 100));
            const isLast = idx === rows.length - 1;
            return (
              <div key={r.sales_month ?? idx} className="ad-bar-item">
                <div className="ad-bar-top">
                  <span className="ad-bar-label">{r.sales_month || `Month ${idx + 1}`}</span>
                  <span className="ad-bar-val">
                    {r.properties_sold ?? 0} sold · {formatCurrency(r.total_revenue)}
                  </span>
                </div>
                <div className="ad-bar-track">
                  <div className={`ad-bar-fill${isLast ? ' gold' : ''}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AgentLeaderboard({ rows = [] }) {
  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title">Agent Leaderboard</h3>
        <span className="ad-panel-meta">{rows.length} agents</span>
      </div>
      {rows.length === 0 ? (
        <div className="ad-empty">No agent commission data yet.</div>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Agent</th>
                <th>Total Sales</th>
                <th>Commission</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.agent_id ?? idx}>
                  <td>{idx + 1}</td>
                  <td style={{ fontWeight: 600 }}>{row.agent_name}</td>
                  <td>{formatCurrency(row.total_sales)}</td>
                  <td style={{ fontWeight: 700, color: '#118249' }}>
                    {formatCurrency(row.total_commission)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CashBalanceChart({ rows = [] }) {
  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title">Cash & Account Balances</h3>
        <span className="ad-panel-meta">{rows.length} accounts</span>
      </div>
      {rows.length === 0 ? (
        <div className="ad-empty">No ledger account balances available.</div>
      ) : (
        <div className="ad-balance-list">
          {rows.map((acc) => (
            <div key={acc.id ?? acc.account_name} className="ad-balance-row">
              <span className="ad-balance-name">{acc.account_name}</span>
              <span className="ad-balance-amt">{formatCurrency(acc.current_balance)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExpenseBreakdownChart({ expenses = [] }) {
  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of expenses) {
      const cat = String(item.category || item.expense_category || 'Uncategorized').trim();
      const amt = Number(item.amount ?? item.total ?? 0);
      map.set(cat, (map.get(cat) || 0) + amt);
    }
    return Array.from(map.entries()).map(([category, total]) => ({ category, total }));
  }, [expenses]);

  const maxExpense = useMemo(
    () => Math.max(1, ...grouped.map((g) => g.total)),
    [grouped]
  );

  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title">Expense Breakdown</h3>
        <span className="ad-panel-meta">{grouped.length} categories</span>
      </div>
      {grouped.length === 0 ? (
        <div className="ad-empty">No expense data to group yet.</div>
      ) : (
        <div className="ad-bar-list">
          {grouped.map((g) => {
            const pct = Math.max(8, Math.round((g.total / maxExpense) * 100));
            return (
              <div key={g.category} className="ad-bar-item">
                <div className="ad-bar-top">
                  <span className="ad-bar-label" style={{ textTransform: 'capitalize' }}>
                    {g.category}
                  </span>
                  <span className="ad-bar-val">{formatCurrency(g.total)}</span>
                </div>
                <div className="ad-bar-track">
                  <div className="ad-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- Main Admin Dashboard ---------------- */

export default function AdminDashboard() {
  const { signOut, agentName, role } = useAuth();

  const displayName = agentName || 'Admin';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'AD';

  // Summary & Charts state
  const [summary, setSummary] = useState({});
  const [salesTrend, setSalesTrend] = useState([]);
  const [agentCommissions, setAgentCommissions] = useState([]);
  const [ledgerBalances, setLedgerBalances] = useState([]);
  const [expenses, setExpenses] = useState([]);

  // Pending agents & All agents state
  const [pendingAgents, setPendingAgents] = useState([]);
  const [allAgents, setAllAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [busyPendingId, setBusyPendingId] = useState(null);

  // Edit Agent modal state
  const [editingAgent, setEditingAgent] = useState(null);
  const [savingAgent, setSavingAgent] = useState(false);

  // Change Agent Password modal state
  const [passwordAgent, setPasswordAgent] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Audit Log modal state
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [auditError, setAuditError] = useState('');
  const [auditDateFilter, setAuditDateFilter] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);

  // Feedback banners
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Modal state: null | 'audit' | 'archive' | 'danger' | 'editAgent' | 'password'
  const [activeModal, setActiveModal] = useState(null);

  // Confirmation modal (matching TreasurerDashboard)
  const [confirmModal, setConfirmModal] = useState(null);

  // Archive modal state
  const [archiveTab, setArchiveTab] = useState('properties');
  const [archivedRows, setArchivedRows] = useState([]);
  const [loadingArchive, setLoadingArchive] = useState(false);
  const [busyArchiveKey, setBusyArchiveKey] = useState('');
  const [archiveError, setArchiveError] = useState('');

  // Danger Zone modal state
  const [dangerConfirmText, setDangerConfirmText] = useState('');
  const [purging, setPurging] = useState(false);
  const [purgeError, setPurgeError] = useState('');
  const [purgeResult, setPurgeResult] = useState(null);

  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const loadAuditLogs = useCallback(async () => {
    setLoadingAudit(true);
    setAuditError('');
    try {
      const res = await axiosClient.get('/admin/audit-logs').catch(() =>
        axiosClient.get('/audit-logs')
      );
      const rows = extractRows(res?.data).map(normalizeAuditRow);
      setAuditLogs(rows);
      setAuditPage(1);
    } catch (err) {
      setAuditError(getApiError(err, 'Failed to load audit logs from audit.change_log.'));
      setAuditLogs([]);
      setAuditPage(1);
    } finally {
      setLoadingAudit(false);
    }
  }, []);

  const filteredAuditLogs = useMemo(() => {
    if (!auditDateFilter) return auditLogs;
    return auditLogs.filter((log) => log.dateKey === auditDateFilter);
  }, [auditLogs, auditDateFilter]);

  const totalAuditPages = Math.max(1, Math.ceil(filteredAuditLogs.length / AUDIT_PAGE_SIZE));
  const safeAuditPage = Math.min(auditPage, totalAuditPages);

  const paginatedAuditLogs = useMemo(() => {
    const start = (safeAuditPage - 1) * AUDIT_PAGE_SIZE;
    return filteredAuditLogs.slice(start, start + AUDIT_PAGE_SIZE);
  }, [filteredAuditLogs, safeAuditPage]);

  const loadPendingAndAgents = useCallback(async () => {
    setLoadingAgents(true);
    try {
      const [pendingRes, agentsRes] = await Promise.all([
        axiosClient.get('/agents/pending'),
        axiosClient.get('/agents'),
      ]);
      setPendingAgents(extractRows(pendingRes.data));
      setAllAgents(extractRows(agentsRes.data));
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err, 'Failed to load agents.') });
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  const loadReportsAndCharts = useCallback(async () => {
    const [sumRes, salesRes, commRes, balRes, expRes] = await Promise.allSettled([
      axiosClient.get('/reports/summary'),
      axiosClient.get('/reports/monthly-sales'),
      axiosClient.get('/reports/agent-commissions'),
      axiosClient.get('/ledger/balances'),
      axiosClient.get('/expenses'),
    ]);

    if (sumRes.status === 'fulfilled') {
      const d = sumRes.value.data;
      setSummary(d && typeof d === 'object' && !Array.isArray(d) ? d.data || d : {});
    }
    if (salesRes.status === 'fulfilled') {
      setSalesTrend(extractRows(salesRes.value.data));
    }
    if (commRes.status === 'fulfilled') {
      setAgentCommissions(extractRows(commRes.value.data));
    }
    if (balRes.status === 'fulfilled') {
      setLedgerBalances(extractRows(balRes.value.data));
    }
    if (expRes.status === 'fulfilled') {
      setExpenses(extractRows(expRes.value.data));
    }
  }, []);

  const loadArchivedTab = useCallback(async (tabKey) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === tabKey);
    if (!cfg) return;
    setLoadingArchive(true);
    setArchiveError('');
    try {
      const { data } = await axiosClient.get(cfg.listUrl);
      setArchivedRows(extractRows(data));
    } catch (err) {
      setArchiveError(getApiError(err, `Failed to load archived ${cfg.label.toLowerCase()}.`));
      setArchivedRows([]);
    } finally {
      setLoadingArchive(false);
    }
  }, []);

  useEffect(() => {
    loadReportsAndCharts();
    loadPendingAndAgents();
  }, [loadReportsAndCharts, loadPendingAndAgents]);

  useEffect(() => {
    if (activeModal === 'archive') {
      loadArchivedTab(archiveTab);
    } else if (activeModal === 'audit') {
      loadAuditLogs();
    }
  }, [activeModal, archiveTab, loadArchivedTab, loadAuditLogs]);

  const handlePendingAction = async (agent, action) => {
    const id = agent.id;
    setFeedback(null);
    setBusyPendingId(id);
    try {
      await axiosClient.put(`/agents/${id}/${action}`);
      setFeedback({
        type: 'success',
        text: action === 'approve' ? 'Agent approved.' : 'Agent rejected.',
      });
      await loadPendingAndAgents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiError(err, `Failed to ${action} agent.`),
      });
    } finally {
      setBusyPendingId(null);
    }
  };

  // --- EDIT & ARCHIVE AGENTS ---
  const openEditAgentModal = (agent) => {
    setEditingAgent(agent);
    setActiveModal('editAgent');
  };

  const handleSaveAgent = async (e) => {
    e.preventDefault();
    if (!editingAgent) return;

    const form = e.target;
    const payload = {
      name: form.name.value.trim(),
      contact_no: form.contact_no.value.trim(),
      address: form.address.value.trim(),
    };

    setSavingAgent(true);
    setFeedback(null);
    try {
      await axiosClient.put(`/agents/${editingAgent.id}`, payload);
      setFeedback({ type: 'success', text: `Agent ${payload.name} updated successfully.` });
      closeModal();
      await loadPendingAndAgents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiError(err, 'Failed to update agent.'),
      });
    } finally {
      setSavingAgent(false);
    }
  };

  const handleArchiveAgent = (agent) => {
    askConfirm(
      'Archive Agent',
      `Are you sure you want to archive ${agent.name}? They will be moved to Archived Data and can be restored there.`,
      async () => {
        setFeedback(null);
        try {
          await axiosClient.put(`/agents/${agent.id}/archive`);
          if (passwordAgent && String(passwordAgent.id) === String(agent.id)) {
            setPasswordAgent(null);
          }
          setFeedback({ type: 'success', text: `${agent.name} has been archived.` });
          await loadPendingAndAgents();
        } catch (err) {
          setFeedback({
            type: 'error',
            text: getApiError(err, 'Unable to archive agent.'),
          });
        }
      },
      'Archive'
    );
  };

  // --- PASSWORD MODAL ---
  const openPasswordModal = (agent) => {
    setPasswordAgent(agent);
    setNewPassword('');
    setConfirmPassword('');
    setActiveModal('password');
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const agentId = passwordAgent ? String(passwordAgent.id).trim() : '';
    if (!agentId) {
      setFeedback({ type: 'error', text: 'No agent selected.' });
      return;
    }
    if (newPassword.length < 8 || utf8ByteLength(newPassword) > 72) {
      setFeedback({
        type: 'error',
        text: 'Password must be between 8 and 72 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await axiosClient.put(`/agents/${agentId}/password`, { password: newPassword });
      setFeedback({
        type: 'success',
        text: `Password updated for ${passwordAgent?.name || `Agent #${agentId}`}.`,
      });
      setNewPassword('');
      setConfirmPassword('');
      closeModal();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiError(err, 'Failed to set agent password.'),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const getRecordId = (row) =>
    row?.id ?? row?.sale_id ?? row?.agent_id ?? row?.property_id ?? row?.client_id ?? row?.staff_id;

  const handleRestoreArchived = async (row) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === archiveTab);
    const id = getRecordId(row);
    if (!cfg || id == null) return;

    setArchiveError('');
    setBusyArchiveKey(`restore-${id}`);
    try {
      if (archiveTab === 'sales') {
        await axiosClient.put('/sales/restore', { sale_id: id });
      } else if (cfg.restoreUrl) {
        await axiosClient.put(cfg.restoreUrl(id));
      }
      await loadArchivedTab(archiveTab);
      if (archiveTab === 'agents') {
        await loadPendingAndAgents();
      }
    } catch (err) {
      setArchiveError(getApiError(err, 'Failed to restore record.'));
    } finally {
      setBusyArchiveKey('');
    }
  };

  const handlePermanentDelete = (row) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === archiveTab);
    const id = getRecordId(row);
    if (!cfg || id == null) return;

    askConfirm(
      'Permanently Delete Record',
      `Permanently delete this archived ${cfg.label.slice(0, -1).toLowerCase()} (ID: ${id})? This cannot be undone.`,
      async () => {
        setArchiveError('');
        setBusyArchiveKey(`delete-${id}`);
        try {
          await axiosClient.delete(cfg.deleteUrl(id));
          await loadArchivedTab(archiveTab);
        } catch (err) {
          setArchiveError(
            getApiError(err, 'Cannot delete record because it may still be in use.')
          );
        } finally {
          setBusyArchiveKey('');
        }
      },
      'Delete Permanently'
    );
  };

  const handlePurgeArchive = async (e) => {
    e.preventDefault();
    if (dangerConfirmText !== 'DELETE') return;

    setPurgeError('');
    setPurgeResult(null);
    setPurging(true);
    try {
      const { data } = await axiosClient.post('/admin/purge-archive', {
        confirm: 'DELETE',
      });
      setPurgeResult(data);
      setDangerConfirmText('');
      if (activeModal === 'archive') {
        await loadArchivedTab(archiveTab);
      }
    } catch (err) {
      setPurgeError(getApiError(err, 'Failed to purge archive.'));
    } finally {
      setPurging(false);
    }
  };

  const closeModal = () => {
    setActiveModal(null);
    setEditingAgent(null);
    setPasswordAgent(null);
    setSelectedAuditLog(null);
    setNewPassword('');
    setConfirmPassword('');
    setArchiveError('');
    setPurgeError('');
    setAuditError('');
  };

  const latestSales = salesTrend[salesTrend.length - 1];
  const totalCash = useMemo(
    () => ledgerBalances.reduce((sum, a) => sum + Number(a.current_balance || 0), 0),
    [ledgerBalances]
  );

  return (
    <div className="admin-dashboard-wrapper">
      <style>{`
        .admin-dashboard-wrapper {
          --primary: #118249;
          --primary-dark: #0d693a;
          --gold: #b8934a;
          --bg: #f4f8f0;
          --card-bg: #ffffff;
          --text-dark: #1f2937;
          --text-light: #6b7280;
          --border: #e5e7eb;
          min-height: 100vh;
          background-color: var(--bg);
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
          color: var(--text-dark);
        }

        /* --- NAVBAR --- */
        .ad-navbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: var(--card-bg);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
          gap: 16px;
          flex-wrap: wrap;
        }
        .ad-nav-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ad-logo-img {
          height: 50px;
          display: block;
          object-fit: contain;
        }
        .ad-brand-text {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          line-height: 1.1;
        }
        .ad-brand-title {
          font-size: 24px;
          font-weight: 900;
          color: #103b26;
          letter-spacing: -0.5px;
        }
        .ad-brand-subtitle {
          font-size: 18px;
          font-weight: 700;
          color: var(--gold);
          letter-spacing: 2px;
        }
        .ad-nav-right {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .ad-corner-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 14px;
          border-radius: 8px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }
        .ad-corner-btn.audit {
          background: #f3f6f0;
          color: #103b26;
          border: 1px solid #dce2d7;
        }
        .ad-corner-btn.audit:hover {
          background: #e6eee1;
        }
        .ad-corner-btn.archive {
          background: #eaf2e6;
          color: var(--primary);
          border: 1px solid #cfe0c7;
        }
        .ad-corner-btn.archive:hover {
          background: #dce9d6;
        }
        .ad-corner-btn.danger {
          background: #fef2f2;
          color: #b91c1c;
          border: 1px solid #fecaca;
        }
        .ad-corner-btn.danger:hover {
          background: #fee2e2;
        }
        .ad-badge-count {
          background: var(--primary);
          color: #ffffff;
          font-size: 11px;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 999px;
        }
        .ad-profile {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #eaf2e6;
          padding: 6px 16px 6px 6px;
          border-radius: 8px;
        }
        .ad-avatar {
          width: 36px;
          height: 36px;
          background: var(--primary);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
        }
        .ad-user-info {
          display: flex;
          flex-direction: column;
          text-align: left;
        }
        .ad-user-name {
          font-weight: 600;
          font-size: 14px;
          line-height: 1.2;
        }
        .ad-user-role {
          font-size: 12px;
          color: var(--text-light);
          text-transform: capitalize;
        }
        .ad-signout {
          display: flex;
          align-items: center;
          gap: 8px;
          background: none;
          border: none;
          color: var(--primary);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          font-family: inherit;
          padding: 6px 8px;
        }
        .ad-signout:hover {
          text-decoration: underline;
        }

        /* --- MAIN CONTAINER --- */
        .ad-main {
          max-width: 1200px;
          margin: 0 auto;
          padding: 32px 24px 48px;
          box-sizing: border-box;
          text-align: left;
        }
        .ad-header {
          margin-bottom: 24px;
          text-align: left;
        }
        .ad-subtitle {
          font-size: 13px;
          font-weight: 700;
          color: #8e9983;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
        .ad-title {
          font-size: 28px;
          font-weight: 800;
          color: var(--primary);
          margin: 0;
        }

        /* --- KPI STATS GRID --- */
        .ad-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 24px;
        }
        .ad-stat-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
          border: 1px solid var(--border);
          text-align: left;
        }
        .ad-stat-card.featured {
          background: var(--primary);
          border-color: var(--primary);
          color: #ffffff;
        }
        .ad-stat-label {
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          color: var(--text-light);
          margin-bottom: 12px;
        }
        .ad-stat-card.featured .ad-stat-label {
          color: rgba(255, 255, 255, 0.88);
        }
        .ad-stat-value {
          font-size: 30px;
          font-weight: 800;
          color: #103b26;
          margin-bottom: 4px;
        }
        .ad-stat-card.featured .ad-stat-value {
          color: #ffffff;
        }
        .ad-stat-sub {
          font-size: 12px;
          color: var(--primary);
        }
        .ad-stat-card.featured .ad-stat-sub {
          color: rgba(255, 255, 255, 0.85);
        }

        /* --- SECTIONS & CARDS --- */
        .ad-section-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
          border: 1px solid var(--border);
          margin-bottom: 24px;
          text-align: left;
        }
        .ad-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          padding-bottom: 12px;
          margin-bottom: 20px;
          border-bottom: 1px solid var(--border);
        }
        .ad-section-title {
          margin: 0;
          font-size: 18px;
          font-weight: 700;
          color: var(--text-dark);
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }

        /* --- CHARTS GRID & INDIVIDUAL CHART CARDS --- */
        .ad-charts-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
          align-items: stretch;
        }
        .ad-panel-card {
          min-width: 0;
          background: #f9fbf8;
          border: 1px solid #e0e7db;
          border-radius: 12px;
          padding: 20px;
          display: flex;
          flex-direction: column;
        }
        .ad-panel-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e0e7db;
        }
        .ad-panel-title {
          margin: 0;
          font-size: 15px;
          font-weight: 700;
          color: var(--primary);
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .ad-panel-meta {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-light);
        }
        .ad-bar-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .ad-bar-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .ad-bar-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          font-size: 13px;
        }
        .ad-bar-label {
          font-weight: 600;
          color: var(--text-dark);
        }
        .ad-bar-val {
          font-weight: 600;
          color: var(--text-light);
        }
        .ad-bar-track {
          height: 10px;
          background: #e6eee1;
          border-radius: 999px;
          overflow: hidden;
        }
        .ad-bar-fill {
          height: 100%;
          background: var(--primary);
          border-radius: 999px;
        }
        .ad-bar-fill.gold {
          background: var(--gold);
        }
        .ad-balance-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .ad-balance-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #ffffff;
          border: 1px solid #e0e7db;
          border-radius: 8px;
          padding: 12px 16px;
          font-size: 14px;
        }
        .ad-balance-name {
          font-weight: 600;
          color: var(--text-dark);
        }
        .ad-balance-amt {
          font-weight: 800;
          color: var(--primary);
        }

        /* --- TABLES & BUTTONS --- */
        .ad-table-wrap {
          overflow-x: auto;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: #ffffff;
        }
        .ad-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .ad-table th {
          background: #f9fafb;
          padding: 12px 16px;
          font-size: 12px;
          font-weight: 700;
          color: var(--text-light);
          text-transform: uppercase;
          border-bottom: 1px solid var(--border);
          white-space: nowrap;
        }
        .ad-table td {
          padding: 12px 16px;
          font-size: 14px;
          border-bottom: 1px solid #f3f4f6;
          vertical-align: middle;
        }
        .ad-table tr:last-child td {
          border-bottom: none;
        }
        .ad-table tr:hover {
          background: #f9fafb;
        }
        .ad-btn-group {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .ad-btn-primary {
          background: var(--primary);
          color: #ffffff;
          border: none;
          padding: 8px 14px;
          border-radius: 8px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 0.2s;
        }
        .ad-btn-primary:hover:not(:disabled) {
          background: var(--primary-dark);
        }
        .ad-btn-outline {
          background: #ffffff;
          color: var(--primary);
          border: 1px solid #dce2d7;
          padding: 6px 12px;
          border-radius: 6px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 0.2s;
        }
        .ad-btn-outline:hover:not(:disabled) {
          background: #eaf2e6;
        }
        .ad-btn-neutral {
          background: #f3f4f6;
          color: #374151;
          border: 1px solid #d1d5db;
          padding: 6px 12px;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          font-size: 13px;
          transition: background 0.2s;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .ad-btn-neutral:hover:not(:disabled) {
          background: #e5e7eb;
        }
        .ad-btn-danger {
          background: #fee2e2;
          color: #b91c1c;
          border: 1px solid #fca5a5;
          padding: 6px 12px;
          border-radius: 6px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 0.2s;
        }
        .ad-btn-danger:hover:not(:disabled) {
          background: #fecaca;
        }
        .ad-btn-purge {
          background: #b91c1c;
          color: #ffffff;
          border: none;
          padding: 10px 16px;
          border-radius: 8px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .ad-btn-purge:hover:not(:disabled) {
          background: #991b1b;
        }
        .ad-btn-primary:disabled,
        .ad-btn-outline:disabled,
        .ad-btn-neutral:disabled,
        .ad-btn-danger:disabled,
        .ad-btn-purge:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .ad-form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 16px;
        }
        .ad-form-group:last-child {
          margin-bottom: 0;
        }
        .ad-form-label {
          font-size: 13px;
          font-weight: 600;
          color: var(--primary);
        }
        .ad-input, .ad-select {
          padding: 10px 12px;
          border: 1px solid #dce2d7;
          border-radius: 8px;
          font-family: inherit;
          font-size: 14px;
          background: #ffffff;
          color: var(--text-dark);
          width: 100%;
          box-sizing: border-box;
        }
        .ad-input:focus, .ad-select:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15);
        }

        .ad-banner {
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
          font-weight: 600;
        }
        .ad-banner.success {
          background: #eaf2e6;
          color: #118249;
          border: 1px solid #c3dcc0;
        }
        .ad-banner.error {
          background: #fee2e2;
          color: #b91c1c;
          border: 1px solid #fca5a5;
        }
        .ad-empty {
          text-align: center;
          padding: 24px 16px;
          color: var(--text-light);
          font-size: 14px;
        }

        /* --- AUDIT FILTER, PAGINATION & PLAIN TEXT DETAIL --- */
        .ad-audit-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 16px;
          background: #f9fbf8;
          border: 1px solid #e0e7db;
          border-radius: 10px;
          padding: 12px 14px;
        }
        .ad-audit-date-group {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .ad-audit-date-input {
          width: auto;
          padding: 7px 10px;
          font-size: 13px;
        }
        .ad-pagination-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 14px;
        }
        .ad-plain-box {
          background: #f9fbf8;
          border: 1px solid #e0e7db;
          border-radius: 8px;
          padding: 12px 14px;
          font-family: inherit;
          font-size: 13px;
          line-height: 1.6;
          color: var(--text-dark);
          white-space: pre-line;
          word-break: break-word;
          max-height: 220px;
          overflow-y: auto;
        }

        /* --- MODALS --- */
        .ad-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 999;
          padding: 20px;
        }
        .ad-modal-overlay.top-layer {
          z-index: 1100;
        }
        .ad-modal {
          background: #ffffff;
          border-radius: 16px;
          width: 100%;
          max-width: 920px;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          text-align: left;
        }
        .ad-modal.medium {
          max-width: 480px;
        }
        .ad-modal.narrow {
          max-width: 560px;
        }
        .ad-modal.small {
          max-width: 400px;
        }
        .ad-modal-header {
          padding: 20px;
          border-bottom: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ad-modal-title {
          margin: 0;
          font-size: 18px;
          font-weight: 800;
          color: var(--primary);
        }
        .ad-modal-title.danger {
          color: #b91c1c;
        }
        .ad-modal-close {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
        }
        .ad-modal-body {
          padding: 20px;
          overflow-y: auto;
        }
        .ad-modal-footer {
          padding: 20px;
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: flex-end;
          gap: 12px;
        }
        .ad-subtabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 16px;
        }
        .ad-subtab {
          padding: 7px 14px;
          border-radius: 8px;
          border: 1px solid #dce2d7;
          background: #f9fafb;
          color: var(--text-light);
          font-family: inherit;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .ad-subtab.active {
          background: #eaf2e6;
          color: var(--primary);
          border-color: var(--primary);
        }
        .ad-purge-box {
          display: flex;
          gap: 10px;
          margin-top: 12px;
          flex-wrap: wrap;
        }
        .ad-purge-summary {
          margin-top: 16px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .ad-summary-card {
          background: #f9fbf8;
          border: 1px solid #e0e7db;
          border-radius: 10px;
          padding: 12px 14px;
          font-size: 13px;
        }
        .ad-summary-card ul {
          margin: 6px 0 0;
          padding-left: 18px;
        }

        @media (max-width: 1024px) {
          .ad-stats-grid { grid-template-columns: repeat(2, 1fr); }
          .ad-charts-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 768px) {
          .ad-navbar { padding: 12px 16px; }
          .ad-brand-title { font-size: 20px; }
          .ad-brand-subtitle { font-size: 14px; }
          .ad-stats-grid { grid-template-columns: 1fr; }
          .ad-purge-summary { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* NAVBAR */}
      <nav className="ad-navbar">
        <div className="ad-nav-left">
          <img src="/logo.png" alt="Haruhay Logo" className="ad-logo-img" />
          <div className="ad-brand-text">
            <span className="ad-brand-title">HARUHAY</span>
            <span className="ad-brand-subtitle">REALTY</span>
          </div>
        </div>

        <div className="ad-nav-right">
          <button
            type="button"
            className="ad-corner-btn audit"
            onClick={() => setActiveModal('audit')}
          >
            <AuditIcon />
            <span>Audit Log</span>
          </button>

          <button
            type="button"
            className="ad-corner-btn archive"
            onClick={() => setActiveModal('archive')}
          >
            <ArchiveIcon />
            <span>Archived Data</span>
          </button>

          <button
            type="button"
            className="ad-corner-btn danger"
            onClick={() => setActiveModal('danger')}
          >
            <AlertTriangleIcon />
            <span>Danger Zone</span>
          </button>

          <div className="ad-profile">
            <div className="ad-avatar">{initials}</div>
            <div className="ad-user-info">
              <span className="ad-user-name">{displayName}</span>
              <span className="ad-user-role">{role || 'admin'}</span>
            </div>
          </div>

          <button type="button" className="ad-signout" onClick={signOut}>
            <LogOutIcon />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      <main className="ad-main">
        <header className="ad-header">
          <div className="ad-subtitle">Admin Dashboard</div>
          <h1 className="ad-title">Welcome back, {displayName}!</h1>
        </header>

        {feedback && (
          <div className={`ad-banner ${feedback.type}`} role="alert">
            {feedback.text}
          </div>
        )}

        {/* KPI SUMMARY ROW */}
        <div className="ad-stats-grid">
          <div className="ad-stat-card">
            <div className="ad-stat-label">Pending Agents</div>
            <div className="ad-stat-value">{pendingAgents.length}</div>
            <div className="ad-stat-sub">Awaiting approval</div>
          </div>
          <div className="ad-stat-card">
            <div className="ad-stat-label">Active Agents</div>
            <div className="ad-stat-value">{allAgents.length}</div>
            <div className="ad-stat-sub">Registered agents</div>
          </div>
          <div className="ad-stat-card">
            <div className="ad-stat-label">Total Account Balance</div>
            <div className="ad-stat-value">{formatCurrency(totalCash)}</div>
            <div className="ad-stat-sub">{ledgerBalances.length} ledger accounts</div>
          </div>
          <div className="ad-stat-card featured">
            <div className="ad-stat-label">Latest Monthly Revenue</div>
            <div className="ad-stat-value">
              {formatCurrency(latestSales?.total_revenue ?? summary?.total_revenue ?? 0)}
            </div>
            <div className="ad-stat-sub">
              {latestSales?.sales_month ? `Period: ${latestSales.sales_month}` : 'Monthly sales'}
            </div>
          </div>
        </div>

        {/* 1. CHARTS & ANALYTICS */}
        <section className="ad-section-card" aria-label="Reports and Charts">
          <div className="ad-section-header">
            <h2 className="ad-section-title">Report Summary & Charts</h2>
            <button
              type="button"
              className="ad-btn-outline"
              onClick={loadReportsAndCharts}
            >
              Refresh Reports
            </button>
          </div>

          <div className="ad-charts-grid">
            <SalesTrendChart rows={salesTrend} />
            <AgentLeaderboard rows={agentCommissions} />
            <CashBalanceChart rows={ledgerBalances} />
            <ExpenseBreakdownChart expenses={expenses} />
          </div>
        </section>

        {/* 2. PENDING AGENTS */}
        <section className="ad-section-card" aria-label="Pending Agents">
          <div className="ad-section-header">
            <h2 className="ad-section-title">
              Pending Agents <span className="ad-badge-count">{pendingAgents.length}</span>
            </h2>
            <button
              type="button"
              className="ad-btn-outline"
              onClick={loadPendingAndAgents}
              disabled={loadingAgents}
            >
              {loadingAgents ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>

          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Contact No.</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingAgents ? (
                  <tr>
                    <td colSpan="6" className="ad-empty">Loading pending agents…</td>
                  </tr>
                ) : pendingAgents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="ad-empty">No pending agents waiting for approval.</td>
                  </tr>
                ) : (
                  pendingAgents.map((agent) => {
                    const busy = busyPendingId === agent.id;
                    return (
                      <tr key={agent.id}>
                        <td>AG-{String(agent.id).padStart(4, '0')}</td>
                        <td style={{ fontWeight: 600 }}>{agent.name}</td>
                        <td>{agent.contact_no}</td>
                        <td>{agent.address}</td>
                        <td>{agent.status}</td>
                        <td>
                          <div className="ad-btn-group">
                            <button
                              type="button"
                              className="ad-btn-primary"
                              disabled={busy}
                              onClick={() => handlePendingAction(agent, 'approve')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="ad-btn-danger"
                              disabled={busy}
                              onClick={() => handlePendingAction(agent, 'reject')}
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. ALL AGENTS (EDIT / PASSWORD / ARCHIVE) */}
        <section className="ad-section-card" aria-label="All Agents">
          <div className="ad-section-header">
            <h2 className="ad-section-title">All Agents ({allAgents.length})</h2>
          </div>

          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Agent ID</th>
                  <th>Name</th>
                  <th>Contact No.</th>
                  <th>Address</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loadingAgents ? (
                  <tr>
                    <td colSpan="5" className="ad-empty">Loading agents…</td>
                  </tr>
                ) : allAgents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="ad-empty">No agents found.</td>
                  </tr>
                ) : (
                  allAgents.map((agent) => (
                    <tr key={agent.id}>
                      <td>AG-{String(agent.id).padStart(4, '0')}</td>
                      <td style={{ fontWeight: 600 }}>{agent.name}</td>
                      <td>{agent.contact_no || 'N/A'}</td>
                      <td>{agent.address || 'N/A'}</td>
                      <td>
                        <div className="ad-btn-group">
                          <button
                            type="button"
                            className="ad-btn-neutral"
                            onClick={() => openEditAgentModal(agent)}
                            title="Edit Agent"
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="ad-btn-outline"
                            onClick={() => openPasswordModal(agent)}
                            title="Change Agent Password"
                          >
                            <KeyIcon />
                            <span>Password</span>
                          </button>
                          <button
                            type="button"
                            className="ad-btn-danger"
                            onClick={() => handleArchiveAgent(agent)}
                            title="Archive Agent"
                          >
                            <ArchiveIcon />
                            <span>Archive</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* EDIT AGENT MODAL */}
      {activeModal === 'editAgent' && editingAgent && (
        <div className="ad-modal-overlay" onClick={closeModal}>
          <div className="ad-modal medium" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">Edit Agent</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSaveAgent}>
              <div className="ad-modal-body">
                <div className="ad-form-group">
                  <label className="ad-form-label">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="ad-input"
                    defaultValue={editingAgent.name || ''}
                    disabled={savingAgent}
                  />
                </div>
                <div className="ad-form-group">
                  <label className="ad-form-label">Contact Number</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    name="contact_no"
                    required
                    className="ad-input"
                    placeholder="e.g. 09123456789"
                    onInput={digitsOnly}
                    defaultValue={editingAgent.contact_no || ''}
                    disabled={savingAgent}
                  />
                </div>
                <div className="ad-form-group">
                  <label className="ad-form-label">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="ad-input"
                    defaultValue={editingAgent.address || ''}
                    disabled={savingAgent}
                  />
                </div>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-btn-outline" onClick={closeModal} disabled={savingAgent}>
                  Cancel
                </button>
                <button type="submit" className="ad-btn-primary" disabled={savingAgent}>
                  {savingAgent ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE AGENT PASSWORD MODAL */}
      {activeModal === 'password' && passwordAgent && (
        <div className="ad-modal-overlay" onClick={closeModal}>
          <div className="ad-modal medium" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">
                Change Password — {passwordAgent.name} (AG-{String(passwordAgent.id).padStart(4, '0')})
              </h2>
              <button type="button" className="ad-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSetPassword}>
              <div className="ad-modal-body">
                <div className="ad-form-group">
                  <label className="ad-form-label" htmlFor="modalNewAgentPw">
                    New Password (8–72 characters)
                  </label>
                  <input
                    id="modalNewAgentPw"
                    type="password"
                    className="ad-input"
                    placeholder="Enter new password"
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={savingPassword}
                    required
                  />
                </div>

                <div className="ad-form-group">
                  <label className="ad-form-label" htmlFor="modalConfirmAgentPw">
                    Confirm New Password
                  </label>
                  <input
                    id="modalConfirmAgentPw"
                    type="password"
                    className="ad-input"
                    placeholder="Re-enter new password"
                    minLength={8}
                    maxLength={72}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={savingPassword}
                    required
                  />
                </div>
              </div>
              <div className="ad-modal-footer">
                <button type="button" className="ad-btn-outline" onClick={closeModal} disabled={savingPassword}>
                  Cancel
                </button>
                <button type="submit" className="ad-btn-primary" disabled={savingPassword}>
                  {savingPassword ? 'Saving…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUDIT LOG MODAL OVERLAY */}
      {activeModal === 'audit' && (
        <div className="ad-modal-overlay" onClick={closeModal}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">System Audit Log</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>

            <div className="ad-modal-body">
              {auditError && (
                <div className="ad-banner error" role="alert">
                  {auditError}
                </div>
              )}

              <div className="ad-audit-toolbar">
                <div className="ad-audit-date-group">
                  <label htmlFor="auditDateSearch" className="ad-form-label" style={{ margin: 0 }}>
                    Search by Date:
                  </label>
                  <input
                    id="auditDateSearch"
                    type="date"
                    className="ad-input ad-audit-date-input"
                    value={auditDateFilter}
                    onChange={(e) => {
                      setAuditDateFilter(e.target.value);
                      setAuditPage(1);
                    }}
                  />
                  {auditDateFilter && (
                    <button
                      type="button"
                      className="ad-btn-neutral"
                      onClick={() => {
                        setAuditDateFilter('');
                        setAuditPage(1);
                      }}
                    >
                      Clear Date
                    </button>
                  )}
                </div>
                <span className="ad-panel-meta">
                  {filteredAuditLogs.length} total entries · Page {safeAuditPage} of {totalAuditPages}
                </span>
              </div>

              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>User / Role</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>Action / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingAudit ? (
                      <tr>
                        <td colSpan="5" className="ad-empty">Loading audit logs…</td>
                      </tr>
                    ) : paginatedAuditLogs.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="ad-empty">
                          {auditDateFilter
                            ? `No audit log entries found for ${auditDateFilter}.`
                            : 'No committed changes recorded yet.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedAuditLogs.map((log, idx) => (
                        <tr key={log.id ?? idx}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {formatTimestamp(log.timestamp)}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {log.actor}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                            {log.action}
                          </td>
                          <td>{log.target}</td>
                          <td>
                            <button
                              type="button"
                              className="ad-btn-outline"
                              onClick={() => setSelectedAuditLog(log)}
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {filteredAuditLogs.length > 0 && (
                <div className="ad-pagination-bar">
                  <span className="ad-panel-meta">
                    Showing {(safeAuditPage - 1) * AUDIT_PAGE_SIZE + 1}–
                    {Math.min(safeAuditPage * AUDIT_PAGE_SIZE, filteredAuditLogs.length)} of{' '}
                    {filteredAuditLogs.length}
                  </span>
                  <div className="ad-btn-group">
                    <button
                      type="button"
                      className="ad-btn-outline"
                      disabled={safeAuditPage <= 1}
                      onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="ad-btn-outline"
                      disabled={safeAuditPage >= totalAuditPages}
                      onClick={() => setAuditPage((p) => Math.min(totalAuditPages, p + 1))}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={loadAuditLogs} disabled={loadingAudit}>
                Refresh
              </button>
              <button type="button" className="ad-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOG DETAIL MODAL (PLAIN TEXT) */}
      {selectedAuditLog && (
        <div className="ad-modal-overlay top-layer" onClick={() => setSelectedAuditLog(null)}>
          <div className="ad-modal narrow" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">Audit Log Details</h2>
              <button type="button" className="ad-modal-close" onClick={() => setSelectedAuditLog(null)}>
                <CloseIcon />
              </button>
            </div>
            <div className="ad-modal-body">
              <div className="ad-form-group">
                <span className="ad-form-label">Timestamp</span>
                <div>{formatTimestamp(selectedAuditLog.timestamp)}</div>
              </div>
              <div className="ad-form-group">
                <span className="ad-form-label">User / Role</span>
                <div>{selectedAuditLog.actor}</div>
              </div>
              <div className="ad-form-group">
                <span className="ad-form-label">Action & Target</span>
                <div>{selectedAuditLog.action} · {selectedAuditLog.target}</div>
              </div>
              {selectedAuditLog.oldData != null && (
                <div className="ad-form-group">
                  <span className="ad-form-label">Previous Values</span>
                  <div className="ad-plain-box">
                    {formatPlainTextBlock(selectedAuditLog.oldData)}
                  </div>
                </div>
              )}
              {selectedAuditLog.newData != null && (
                <div className="ad-form-group">
                  <span className="ad-form-label">New Values</span>
                  <div className="ad-plain-box">
                    {formatPlainTextBlock(selectedAuditLog.newData)}
                  </div>
                </div>
              )}
              {selectedAuditLog.changedFields != null && (
                <div className="ad-form-group">
                  <span className="ad-form-label">Changed Fields</span>
                  <div className="ad-plain-box">
                    {formatPlainTextBlock(selectedAuditLog.changedFields)}
                  </div>
                </div>
              )}
              {selectedAuditLog.oldData == null &&
                selectedAuditLog.newData == null &&
                selectedAuditLog.changedFields == null && (
                  <div className="ad-form-group">
                    <span className="ad-form-label">Details</span>
                    <div className="ad-plain-box">
                      {formatPlainTextBlock(selectedAuditLog.plainDetails)}
                    </div>
                  </div>
                )}
            </div>
            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={() => setSelectedAuditLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED DATA MODAL OVERLAY */}
      {activeModal === 'archive' && (
        <div className="ad-modal-overlay" onClick={closeModal}>
          <div className="ad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">Archived Data</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>

            <div className="ad-modal-body">
              <div className="ad-subtabs" role="tablist">
                {ARCHIVE_TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={archiveTab === t.key}
                    className={`ad-subtab${archiveTab === t.key ? ' active' : ''}`}
                    onClick={() => setArchiveTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {archiveError && (
                <div className="ad-banner error" role="alert">
                  {archiveError}
                </div>
              )}

              <div className="ad-table-wrap">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Details</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingArchive ? (
                      <tr>
                        <td colSpan="3" className="ad-empty">Loading archived records…</td>
                      </tr>
                    ) : archivedRows.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="ad-empty">No archived records found.</td>
                      </tr>
                    ) : (
                      archivedRows.map((row, idx) => {
                        const id = getRecordId(row) ?? idx;
                        const label =
                          row.name ||
                          row.title_no ||
                          row.title ||
                          row.full_name ||
                          row.client_name ||
                          `Record #${id}`;
                        const isRestoring = busyArchiveKey === `restore-${id}`;
                        const isDeleting = busyArchiveKey === `delete-${id}`;
                        return (
                          <tr key={id}>
                            <td>{id}</td>
                            <td style={{ fontWeight: 600 }}>{label}</td>
                            <td>
                              <div className="ad-btn-group">
                                <button
                                  type="button"
                                  className="ad-btn-outline"
                                  disabled={isRestoring || isDeleting}
                                  onClick={() => handleRestoreArchived(row)}
                                >
                                  {isRestoring ? 'Restoring…' : 'Restore'}
                                </button>
                                <button
                                  type="button"
                                  className="ad-btn-danger"
                                  disabled={isRestoring || isDeleting}
                                  onClick={() => handlePermanentDelete(row)}
                                >
                                  {isDeleting ? 'Deleting…' : 'Delete'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DANGER ZONE MODAL OVERLAY */}
      {activeModal === 'danger' && (
        <div className="ad-modal-overlay" onClick={closeModal}>
          <div className="ad-modal narrow" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title danger">Danger Zone — Purge Archive</h2>
              <button type="button" className="ad-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>

            <div className="ad-modal-body">
              <p style={{ marginTop: 0, fontSize: 14, color: '#4b5563' }}>
                This permanently deletes archived records that are no longer referenced. Type{' '}
                <strong>DELETE</strong> to enable purging.
              </p>

              <form onSubmit={handlePurgeArchive}>
                <div className="ad-purge-box">
                  <input
                    type="text"
                    className="ad-input"
                    style={{ flex: 1, minWidth: 180 }}
                    placeholder='Type "DELETE"'
                    value={dangerConfirmText}
                    onChange={(e) => setDangerConfirmText(e.target.value)}
                    disabled={purging}
                  />
                  <button
                    type="submit"
                    className="ad-btn-purge"
                    disabled={dangerConfirmText !== 'DELETE' || purging}
                  >
                    {purging ? 'Purging…' : 'Purge Archive'}
                  </button>
                </div>
              </form>

              {purgeError && (
                <div className="ad-banner error" style={{ marginTop: 14 }} role="alert">
                  {purgeError}
                </div>
              )}

              {purgeResult && (
                <div style={{ marginTop: 14 }}>
                  <div className="ad-banner success">
                    {purgeResult.message || 'Archive purge complete.'}
                  </div>
                  <div className="ad-purge-summary">
                    <div className="ad-summary-card">
                      <strong>Deleted</strong>
                      {purgeResult.summary?.deleted &&
                      Object.keys(purgeResult.summary.deleted).length > 0 ? (
                        <ul>
                          {Object.entries(purgeResult.summary.deleted).map(([k, v]) => (
                            <li key={k}>
                              {k}: {String(v)}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div style={{ marginTop: 6, color: '#6b7280' }}>None</div>
                      )}
                    </div>

                    <div className="ad-summary-card">
                      <strong>Kept Because Still in Use</strong>
                      {purgeResult.summary?.kept_because_still_in_use &&
                      Object.keys(purgeResult.summary.kept_because_still_in_use).length > 0 ? (
                        <ul>
                          {Object.entries(purgeResult.summary.kept_because_still_in_use).map(
                            ([k, v]) => (
                              <li key={k}>
                                {k}: {String(v)}
                              </li>
                            )
                          )}
                        </ul>
                      ) : (
                        <div style={{ marginTop: 6, color: '#6b7280' }}>None</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModal && (
        <div className="ad-modal-overlay top-layer" onClick={() => setConfirmModal(null)}>
          <div className="ad-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">{confirmModal.title}</h2>
              <button type="button" className="ad-modal-close" onClick={() => setConfirmModal(null)}>
                <CloseIcon />
              </button>
            </div>
            <div className="ad-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: 'var(--text-dark)' }}>
                {confirmModal.message}
              </p>
            </div>
            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={() => setConfirmModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="ad-btn-danger"
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await action();
                }}
              >
                {confirmModal.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}