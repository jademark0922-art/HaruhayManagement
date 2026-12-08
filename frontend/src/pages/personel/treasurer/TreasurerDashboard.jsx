// src/pages/treasurer/TreasurerDashboard.jsx
import { useState, useEffect, useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import axiosClient from '../../../api/axiosClient';
import {
  formatPrice,
  formatDate,
  formatDateTime,
  getSaleTimestamp,
  extractList,
  formatApiError,
} from '../../../utils/treasurerHelpers';

const PAGE_SIZE = 5;

// --- ROUTE PATHS (matches src/pages/treasurer/* files) ---
// If your router uses full paths like "/treasurer/Properties", update these values here.
const TREASURER_ROUTES = {
  clients: '/treasurer/clients',
  properties: '/treasurer/properties',
  sales: '/treasurer/sales',
  payments: '/treasurer/payments',
  documents: '/treasurer/documents',
  staff: '/treasurer/staff',
  reports: '/treasurer/reports',
};

// --- KPI ICONS ---
const UsersIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);
const DocIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
);
const ChartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
);
const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
);
const WalletIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
);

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
    <div className="tr-pagination" style={{ marginTop: 'auto' }}>
      <div className="tr-pagination-info">
        Showing <strong>{startEntry}</strong>–<strong>{endEntry}</strong> of{' '}
        <strong>{totalItems}</strong> {label}
      </div>
      {totalPages > 1 && (
        <div className="tr-pagination-controls">
          <button
            type="button"
            className="tr-page-btn"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            Prev
          </button>
          {getPageNumbers().map((p, idx) =>
            p === '...' ? (
              <span key={`ellipsis-${idx}`} className="tr-page-ellipsis">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={`tr-page-btn ${p === currentPage ? 'active' : ''}`}
                onClick={() => onPageChange(p)}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            className="tr-page-btn"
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

export default function TreasurerDashboard() {
  const { profile } = useOutletContext() || { profile: { firstName: 'Treasurer' } };

  const [clients, setClients] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [resvPage, setResvPage] = useState(1);
  const [salesPage, setSalesPage] = useState(1);
  const [summaryStats, setSummaryStats] = useState({
    pending_docs: 0,
    amortizations: 0,
    expenses: 0,
    sales_this_month: null,
    sales_this_month_amount: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [sumRes, cliRes, salesRes, resvRes] = await Promise.all([
          axiosClient.get('/reports/summary').catch(() => ({ data: {} })),
          axiosClient.get('/clients').catch(() => ({ data: [] })),
          axiosClient.get('/sales').catch(() => ({ data: [] })),
          axiosClient
            .get('/properties/reservations', { params: { status: 'active' } })
            .catch(() => ({ data: [] })),
        ]);

        if (cancelled) return;

        const sumData = sumRes?.data?.data || sumRes?.data || {};
        setSummaryStats({
          pending_docs: sumData.pending_docs ?? 0,
          amortizations: sumData.amortizations ?? 0,
          expenses: sumData.expenses ?? 0,
          sales_this_month: sumData.sales_this_month ?? sumData.monthly_sales ?? null,
          sales_this_month_amount:
            sumData.sales_this_month_amount ?? sumData.monthly_sales_amount ?? null,
        });

        setClients(extractList(cliRes));
        setActiveSales(extractList(salesRes));
        setActiveReservations(extractList(resvRes));
      } catch (err) {
        if (!cancelled) {
          setError(formatApiError(err, 'Failed to load dashboard overview.'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      cancelled = true;
    };
  }, []);

  // --- SALES THIS MONTH ---
  const salesThisMonth = useMemo(() => {
    if (summaryStats.sales_this_month !== null && summaryStats.sales_this_month !== undefined) {
      return {
        count: Number(summaryStats.sales_this_month) || 0,
        total:
          summaryStats.sales_this_month_amount !== null &&
          summaryStats.sales_this_month_amount !== undefined
            ? Number(summaryStats.sales_this_month_amount) || 0
            : null,
      };
    }

    const now = new Date();
    let count = 0;
    let total = 0;
    activeSales.forEach((sale) => {
      const raw = sale.sale_date ?? sale.created_at ?? sale.date;
      if (!raw) return;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return;
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
        count += 1;
        total += Number(sale.sale_price) || 0;
      }
    });
    return { count, total };
  }, [activeSales, summaryStats]);

  // --- UPCOMING RESERVATION DEADLINES (Soonest expiry first) ---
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

  // --- RECENTLY COMPLETED SALES (Newest first) ---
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

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Treasurer Dashboard</div>
        <h1 className="tr-title">Welcome back, {profile.firstName}!</h1>
      </header>

      {error && (
        <div className="tr-error-banner" style={{ marginBottom: '20px' }}>
          {error}
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <div className="tr-stats-grid">
        <Link
          to={TREASURER_ROUTES.clients}
          className="tr-stat-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="tr-stat-header"><UsersIcon /> TOTAL CLIENTS</div>
          <div className="tr-stat-value">{clients.length}</div>
          <div className="tr-stat-sub">Registered in system</div>
        </Link>

        <Link
          to={TREASURER_ROUTES.documents}
          className="tr-stat-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="tr-stat-header"><DocIcon /> PENDING DOCUMENTS</div>
          <div className="tr-stat-value">{summaryStats.pending_docs ?? 0}</div>
          <div className="tr-stat-sub">Awaiting completion</div>
        </Link>

        <Link
          to={TREASURER_ROUTES.sales}
          className="tr-stat-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="tr-stat-header"><ChartIcon /> SALES THIS MONTH</div>
          <div className="tr-stat-value">{salesThisMonth.count}</div>
          <div className="tr-stat-sub">
            {salesThisMonth.total !== null
              ? `${formatPrice(salesThisMonth.total)} total value`
              : 'Sales recorded this month'}
          </div>
        </Link>

        <Link
          to={TREASURER_ROUTES.payments}
          className="tr-stat-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="tr-stat-header"><CalendarIcon /> FUTURE AMORTIZATIONS</div>
          <div className="tr-stat-value">{summaryStats.amortizations ?? 0}</div>
          <div className="tr-stat-sub">Due in the next 7 days</div>
        </Link>

        <Link
          to={TREASURER_ROUTES.payments}
          className="tr-stat-card"
          style={{ textDecoration: 'none', color: 'inherit' }}
        >
          <div className="tr-stat-header"><WalletIcon /> EXPENSES</div>
          <div className="tr-stat-value">{formatPrice(summaryStats.expenses)}</div>
          <div className="tr-stat-sub">This month&apos;s total</div>
        </Link>
      </div>

      {/* OVERVIEW PANELS: UPCOMING RESERVATION DEADLINES + RECENTLY COMPLETED SALES */}
      <div
        className="tr-dashboard-panels"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
          alignItems: 'stretch',
        }}
      >
        {/* UPCOMING RESERVATION DEADLINES */}
        <section
          className="tr-panel-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '360px',
            height: '100%',
          }}
        >
          <div className="tr-section-title">
            <span>Upcoming Reservation Deadlines</span>
            <Link to={TREASURER_ROUTES.properties} className="tr-btn-outline">
              View Properties
            </Link>
          </div>

          <div className="tr-table-wrapper" style={{ flex: 1 }}>
            <table className="tr-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Client</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center' }}>
                      Loading reservations...
                    </td>
                  </tr>
                ) : paginatedReservations.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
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
                        <td>
                          {resv.expires_at ? formatDateTime(resv.expires_at) : 'No expiry set'}
                        </td>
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

          {!loading && (
            <PaginationBar
              pagination={paginatedReservations}
              onPageChange={setResvPage}
              label="reservations"
            />
          )}
        </section>

        {/* RECENTLY COMPLETED SALES */}
        <section
          className="tr-panel-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '360px',
            height: '100%',
          }}
        >
          <div className="tr-section-title">
            <span>Recently Completed Sales</span>
            <Link to={TREASURER_ROUTES.sales} className="tr-btn-outline">
              View All Sales
            </Link>
          </div>

          <div className="tr-table-wrapper" style={{ flex: 1 }}>
            <table className="tr-table">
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
                {loading ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center' }}>
                      Loading recent sales...
                    </td>
                  </tr>
                ) : paginatedSales.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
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
                        <td>{formatDate(sale.sale_date ?? sale.created_at ?? sale.date)}</td>
                        <td className="tr-amount-in">{formatPrice(sale.sale_price)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && (
            <PaginationBar
              pagination={paginatedSales}
              onPageChange={setSalesPage}
              label="sales"
            />
          )}
        </section>
      </div>
    </div>
  );
}