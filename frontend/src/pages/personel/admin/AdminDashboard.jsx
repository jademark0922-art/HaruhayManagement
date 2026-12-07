// src/pages/admin/AdminDashboard.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import {
  formatCurrency,
  digitsOnly,
  extractRows,
  getApiError,
  utf8ByteLength,
} from '../../../utils/adminHelpers';

const PAGE_SIZE = 5;

const ADMIN_ROUTES = {
  properties: '/admin/properties',
  sales: '/admin/sales',
};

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
const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const getSaleTimestamp = (sale) => {
  const raw = sale?.sale_date ?? sale?.created_at ?? sale?.date ?? null;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const formatDateLabel = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatDateTimeLabel = (value) => {
  if (!value) return 'No expiry set';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getDeadlineBadge = (expiresAt) => {
  if (!expiresAt) return { label: 'No Expiry', cls: 'available' };
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diffMs)) return { label: 'Active', cls: 'reserved' };
  if (diffMs <= 0) return { label: 'Expired', cls: 'expense' };

  const hoursLeft = Math.ceil(diffMs / (1000 * 60 * 60));
  if (hoursLeft <= 24) return { label: `${hoursLeft}h left`, cls: 'expense' };

  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (daysLeft <= 3) return { label: `${daysLeft}d left`, cls: 'reserved' };

  return { label: `${daysLeft}d left`, cls: 'available' };
};

const usePagination = (items, page, setPage, pageSize = PAGE_SIZE) => {
  const totalItems = Array.isArray(items) ? items.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage, setPage]);

  const startIndex = (safePage - 1) * pageSize;
  const pageItems = useMemo(
    () => (Array.isArray(items) ? items.slice(startIndex, startIndex + pageSize) : []),
    [items, startIndex, pageSize]
  );

  return {
    pageItems,
    currentPage: safePage,
    totalPages,
    totalItems,
    startEntry: totalItems === 0 ? 0 : startIndex + 1,
    endEntry: Math.min(startIndex + pageSize, totalItems),
  };
};

function PaginationBar({ pagination, onPageChange, label = 'entries' }) {
  const { currentPage, totalPages, totalItems, startEntry, endEntry } = pagination;
  if (totalItems === 0) return null;

  const getPageNumbers = () => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = [1];
    if (currentPage > 3) pages.push('...');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (currentPage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
        paddingTop: '12px',
        marginTop: 'auto',
        borderTop: '1px solid var(--border-color, #e5e7eb)',
        fontSize: '13px',
        color: 'var(--text-light)',
      }}
    >
      <div>
        Showing <strong>{startEntry}</strong>–<strong>{endEntry}</strong> of{' '}
        <strong>{totalItems}</strong> {label}
      </div>
      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="ad-btn-outline"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Prev
          </button>
          {getPageNumbers().map((p, idx) =>
            p === '...' ? (
              <span key={`ellipsis-${idx}`} style={{ padding: '0 4px' }}>
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={p === currentPage ? 'ad-btn-primary' : 'ad-btn-outline'}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            className="ad-btn-outline"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const outletCtx = useOutletContext() || {};
  const displayName = outletCtx.displayName || 'Admin';

  const [summary, setSummary] = useState({});
  const [salesTrend, setSalesTrend] = useState([]);
  const [ledgerBalances, setLedgerBalances] = useState([]);

  const [activeSales, setActiveSales] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [resvPage, setResvPage] = useState(1);
  const [salesPage, setSalesPage] = useState(1);

  const [pendingAgents, setPendingAgents] = useState([]);
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [busyPendingId, setBusyPendingId] = useState(null);

  const [editingAgent, setEditingAgent] = useState(null);
  const [savingAgent, setSavingAgent] = useState(false);

  const [passwordAgent, setPasswordAgent] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [feedback, setFeedback] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const loadKpiData = useCallback(async () => {
    const [sumRes, salesRes, balRes] = await Promise.allSettled([
      axiosClient.get('/reports/summary'),
      axiosClient.get('/reports/monthly-sales'),
      axiosClient.get('/ledger/balances'),
    ]);

    if (sumRes.status === 'fulfilled') {
      const d = sumRes.value.data;
      setSummary(d && typeof d === 'object' && !Array.isArray(d) ? d.data || d : {});
    }
    if (salesRes.status === 'fulfilled') {
      setSalesTrend(extractRows(salesRes.value.data));
    }
    if (balRes.status === 'fulfilled') {
      setLedgerBalances(extractRows(balRes.value.data));
    }
  }, []);

  const loadActivityData = useCallback(async () => {
    setLoadingActivity(true);
    try {
      const [salesRes, resvRes] = await Promise.allSettled([
        axiosClient.get('/sales'),
        axiosClient.get('/properties/reservations', { params: { status: 'active' } }),
      ]);

      if (salesRes.status === 'fulfilled') {
        setActiveSales(extractRows(salesRes.value.data));
      }
      if (resvRes.status === 'fulfilled') {
        setActiveReservations(extractRows(resvRes.value.data));
      }
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  const loadPendingAgents = useCallback(async () => {
    setLoadingAgents(true);
    try {
      const pendingRes = await axiosClient.get('/agents/pending');
      setPendingAgents(extractRows(pendingRes.data));
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err, 'Failed to load pending agents.') });
    } finally {
      setLoadingAgents(false);
    }
  }, []);

  useEffect(() => {
    loadKpiData();
    loadActivityData();
    loadPendingAgents();
  }, [loadKpiData, loadActivityData, loadPendingAgents]);

  const closeModal = () => {
    setActiveModal(null);
    setEditingAgent(null);
    setPasswordAgent(null);
    setNewPassword('');
    setConfirmPassword('');
  };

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
      await loadPendingAgents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiError(err, `Failed to ${action} agent.`),
      });
    } finally {
      setBusyPendingId(null);
    }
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
      await loadPendingAgents();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err, 'Failed to update agent.') });
    } finally {
      setSavingAgent(false);
    }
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
      setFeedback({ type: 'error', text: getApiError(err, 'Failed to set agent password.') });
    } finally {
      setSavingPassword(false);
    }
  };

  const latestSales = salesTrend[salesTrend.length - 1];
  const totalCash = useMemo(
    () => ledgerBalances.reduce((sum, a) => sum + Number(a.current_balance || 0), 0),
    [ledgerBalances]
  );

  const sortedReservations = useMemo(() => {
    return [...activeReservations].sort((a, b) => {
      const expA = a.expires_at ? new Date(a.expires_at).getTime() : Number.POSITIVE_INFINITY;
      const expB = b.expires_at ? new Date(b.expires_at).getTime() : Number.POSITIVE_INFINITY;
      if (expA !== expB) return expA - expB;
      const resA = a.reserved_at ? new Date(a.reserved_at).getTime() : 0;
      const resB = b.reserved_at ? new Date(b.reserved_at).getTime() : 0;
      return resB - resA;
    });
  }, [activeReservations]);

  const sortedSales = useMemo(() => {
    return [...activeSales].sort((a, b) => {
      const tsA = getSaleTimestamp(a);
      const tsB = getSaleTimestamp(b);
      if (tsA !== tsB) return tsB - tsA;
      return (Number(b.sale_id ?? b.id) || 0) - (Number(a.sale_id ?? a.id) || 0);
    });
  }, [activeSales]);

  const paginatedReservations = usePagination(
    sortedReservations,
    resvPage,
    setResvPage,
    PAGE_SIZE
  );
  const paginatedSales = usePagination(
    sortedSales,
    salesPage,
    setSalesPage,
    PAGE_SIZE
  );

  return (
    <>
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Admin Dashboard</div>
          <h1 className="ad-title">Welcome back, {displayName}!</h1>
        </div>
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

      {/* PENDING AGENTS */}
      <section className="ad-section-card" aria-label="Pending Agents">
        <div className="ad-section-header">
          <h2 className="ad-section-title">
            Pending Agents <span className="ad-badge-count">{pendingAgents.length}</span>
          </h2>
          <button
            type="button"
            className="ad-btn-outline"
            onClick={loadPendingAgents}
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
                  <td colSpan="6" className="ad-empty">
                    Loading pending agents…
                  </td>
                </tr>
              ) : pendingAgents.length === 0 ? (
                <tr>
                  <td colSpan="6" className="ad-empty">
                    No pending agents waiting for approval.
                  </td>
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
                          <button
                            type="button"
                            className="ad-btn-neutral"
                            disabled={busy}
                            onClick={() => {
                              setEditingAgent(agent);
                              setActiveModal('editAgent');
                            }}
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="ad-btn-outline"
                            disabled={busy}
                            onClick={() => {
                              setPasswordAgent(agent);
                              setNewPassword('');
                              setConfirmPassword('');
                              setActiveModal('password');
                            }}
                          >
                            <KeyIcon />
                            <span>Password</span>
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

      {/* UPCOMING RESERVATION DEADLINES + RECENTLY COMPLETED SALES */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
          alignItems: 'stretch',
        }}
      >
        {/* UPCOMING RESERVATION DEADLINES */}
        <section
          className="ad-section-card"
          aria-label="Upcoming Reservation Deadlines"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '360px',
            height: '100%',
            marginBottom: 0,
          }}
        >
          <div className="ad-section-header">
            <h2 className="ad-section-title">Upcoming Reservation Deadlines</h2>
            <Link to={ADMIN_ROUTES.properties} className="ad-btn-outline" style={{ textDecoration: 'none' }}>
              View Properties
            </Link>
          </div>

          <div className="ad-table-wrap" style={{ flex: 1 }}>
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Client</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingActivity ? (
                  <tr>
                    <td colSpan="4" className="ad-empty">
                      Loading reservations…
                    </td>
                  </tr>
                ) : paginatedReservations.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="ad-empty">
                      No active property reservations.
                    </td>
                  </tr>
                ) : (
                  paginatedReservations.pageItems.map((resv, idx) => {
                    const propCode = resv.property_id
                      ? `PR-${String(resv.property_id).padStart(4, '0')}`
                      : '—';
                    const badge = getDeadlineBadge(resv.expires_at);
                    return (
                      <tr key={resv.id ?? resv.property_id ?? idx}>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {resv.title_no || resv.property_title || propCode}
                          </div>
                          {resv.agent_name && (
                            <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                              Agent: {resv.agent_name}
                            </div>
                          )}
                        </td>
                        <td>{resv.client_name || `Client #${resv.client_id}`}</td>
                        <td>{formatDateTimeLabel(resv.expires_at)}</td>
                        <td>
                          <span className={`tr-badge ${badge.cls}`}>{badge.label}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loadingActivity && (
            <PaginationBar
              pagination={paginatedReservations}
              onPageChange={setResvPage}
              label="reservations"
            />
          )}
        </section>

        {/* RECENTLY COMPLETED SALES */}
        <section
          className="ad-section-card"
          aria-label="Recently Completed Sales"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '360px',
            height: '100%',
            marginBottom: 0,
          }}
        >
          <div className="ad-section-header">
            <h2 className="ad-section-title">Recently Completed Sales</h2>
            <Link to={ADMIN_ROUTES.sales} className="ad-btn-outline" style={{ textDecoration: 'none' }}>
              View All Sales
            </Link>
          </div>

          <div className="ad-table-wrap" style={{ flex: 1 }}>
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Sale ID</th>
                  <th>Client</th>
                  <th>Property</th>
                  <th>Date</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {loadingActivity ? (
                  <tr>
                    <td colSpan="5" className="ad-empty">
                      Loading recent sales…
                    </td>
                  </tr>
                ) : paginatedSales.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="ad-empty">
                      No sales recorded yet.
                    </td>
                  </tr>
                ) : (
                  paginatedSales.pageItems.map((sale) => {
                    const idVal = sale.sale_id ?? sale.id;
                    return (
                      <tr key={idVal}>
                        <td>SL-{String(idVal).padStart(4, '0')}</td>
                        <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                        <td>{sale.property_title || sale.title_no || '—'}</td>
                        <td>{formatDateLabel(sale.sale_date ?? sale.created_at ?? sale.date)}</td>
                        <td>{formatCurrency(sale.sale_price)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loadingActivity && (
            <PaginationBar
              pagination={paginatedSales}
              onPageChange={setSalesPage}
              label="sales"
            />
          )}
        </section>
      </div>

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
                <button
                  type="button"
                  className="ad-btn-outline"
                  onClick={closeModal}
                  disabled={savingAgent}
                >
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
                <button
                  type="button"
                  className="ad-btn-outline"
                  onClick={closeModal}
                  disabled={savingPassword}
                >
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
    </>
  );
}