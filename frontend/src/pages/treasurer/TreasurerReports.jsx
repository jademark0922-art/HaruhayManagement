// src/pages/treasurer/TreasurerReports.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  formatPrice,
  formatDate,
  extractList,
  formatApiError,
} from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
);
const SmallCalendarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
);
const ChartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
);

const PAGE_SIZE = 20;

const REPORT_TYPES = [
  { id: 'sales', label: 'Sales Report', endpoint: '/reports/sales' },
  { id: 'collections', label: 'Collections Report', endpoint: '/reports/collections' },
  { id: 'expenses', label: 'Expenses Report', endpoint: '/reports/expenses' },
  { id: 'inventory', label: 'Inventory Report', endpoint: '/reports/inventory' },
];

const toInputDateString = (dateObj) => {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getDefaultDateRange = () => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    from: toInputDateString(startOfMonth),
    to: toInputDateString(now),
  };
};

const escapeCsvCell = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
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
    <div className="tr-pagination">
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

export default function TreasurerReports() {
  const defaultRange = useMemo(() => getDefaultDateRange(), []);
  const [reportType, setReportType] = useState('sales');
  const [dateFrom, setDateFrom] = useState(defaultRange.from);
  const [dateTo, setDateTo] = useState(defaultRange.to);
  const [reportSearch, setReportSearch] = useState('');
  const [reportRows, setReportRows] = useState([]);
  const [reportMeta, setReportMeta] = useState(null);
  const [reportsPage, setReportsPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);

  const openDatePicker = (inputRef) => {
    const el = inputRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
      } else {
        el.focus();
        el.click();
      }
    } catch (err) {
      el.focus();
    }
  };

  const fetchReport = useCallback(async (type, fromDate, toDate) => {
    setLoading(true);
    setError(null);
    const meta = REPORT_TYPES.find((r) => r.id === type) || REPORT_TYPES[0];
    try {
      if (type !== 'inventory' && fromDate && toDate && fromDate > toDate) {
        throw new Error('The From date cannot be later than the To date.');
      }
      const params = {};
      if (type !== 'inventory') {
        if (fromDate) {
          params.from = fromDate;
          params.start_date = fromDate;
        }
        if (toDate) {
          params.to = toDate;
          params.end_date = toDate;
        }
      }
      const res = await axiosClient.get(meta.endpoint, { params });
      const rawData = res?.data;
      const list = extractList(res);
      setReportRows(list);
      setReportMeta(
        rawData && !Array.isArray(rawData) && typeof rawData === 'object' ? rawData : null
      );
    } catch (err) {
      setError(formatApiError(err, `Failed to load ${meta.label.toLowerCase()}.`));
      setReportRows([]);
      setReportMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport(reportType, dateFrom, dateTo);
  }, [reportType, dateFrom, dateTo, fetchReport]);

  useEffect(() => {
    setReportsPage(1);
  }, [reportType, dateFrom, dateTo, reportSearch]);

  const filteredRows = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    if (!q) return reportRows;
    return reportRows.filter((row) =>
      Object.values(row || {}).some((val) => {
        if (val === null || val === undefined) return false;
        if (typeof val === 'object') return JSON.stringify(val).toLowerCase().includes(q);
        return String(val).toLowerCase().includes(q);
      })
    );
  }, [reportRows, reportSearch]);

  const paginatedRows = usePagination(filteredRows, reportsPage, setReportsPage);

  const summaryCards = useMemo(() => {
    if (reportType === 'sales') {
      const totalAmount = filteredRows.reduce(
        (sum, r) => sum + (Number(r.sale_price ?? r.amount ?? r.total) || 0),
        0
      );
      const totalCommission = filteredRows.reduce(
        (sum, r) => sum + (Number(r.commission_amount) || 0),
        0
      );
      return [
        {
          label: 'TOTAL SALES',
          value: filteredRows.length,
          sub: 'Records in selected range',
        },
        {
          label: 'SALES REVENUE',
          value: formatPrice(reportMeta?.total_sales ?? totalAmount),
          sub: 'Gross sales value',
        },
        {
          label: 'TOTAL COMMISSION',
          value: formatPrice(totalCommission),
          sub: 'Agent & staff commissions',
        },
      ];
    }
    if (reportType === 'collections') {
      const totalCollected = filteredRows.reduce(
        (sum, r) => sum + (Number(r.amount ?? r.total_paid) || 0),
        0
      );
      return [
        {
          label: 'PAYMENTS COUNT',
          value: filteredRows.length,
          sub: 'Recorded incoming payments',
        },
        {
          label: 'TOTAL COLLECTED',
          value: formatPrice(reportMeta?.total_collections ?? totalCollected),
          sub: 'Collections in selected range',
        },
      ];
    }
    if (reportType === 'expenses') {
      const totalSpent = filteredRows.reduce(
        (sum, r) => sum + (Number(r.amount ?? r.total) || 0),
        0
      );
      return [
        {
          label: 'EXPENSES COUNT',
          value: filteredRows.length,
          sub: 'Recorded disbursements',
        },
        {
          label: 'TOTAL EXPENSES',
          value: formatPrice(reportMeta?.total_expenses ?? totalSpent),
          sub: 'Expenses in selected range',
        },
      ];
    }
    const availableCount = filteredRows.filter(
      (r) => String(r.status || 'available').toLowerCase() === 'available'
    ).length;
    const reservedCount = filteredRows.filter(
      (r) => String(r.status || '').toLowerCase() === 'reserved'
    ).length;
    const totalValue = filteredRows.reduce(
      (sum, r) => sum + (Number(r.asking_price ?? r.price) || 0),
      0
    );
    return [
      {
        label: 'AVAILABLE LOTS',
        value: availableCount,
        sub: 'Ready for reservation or sale',
      },
      {
        label: 'RESERVED LOTS',
        value: reservedCount,
        sub: 'Currently held on reservation',
      },
      {
        label: 'INVENTORY VALUE',
        value: formatPrice(totalValue),
        sub: `${filteredRows.length} total property lot${filteredRows.length === 1 ? '' : 's'}`,
      },
    ];
  }, [reportType, filteredRows, reportMeta]);

  const handleExportCsv = () => {
    const activeLabel =
      REPORT_TYPES.find((r) => r.id === reportType)?.label.replace(/\s+/g, '_') || 'Report';
    const rangeSuffix =
      reportType === 'inventory' ? '' : `_${dateFrom || 'all'}_to_${dateTo || 'all'}`;
    const filename = `Haruhay_${activeLabel}${rangeSuffix}.csv`;

    let headers = [];
    let csvRows = [];

    if (reportType === 'sales') {
      headers = [
        'Sale ID',
        'Client Name',
        'Title No.',
        'Agent Name',
        'Staff Name',
        'Payment Type',
        'Sale Date',
        'Sale Price',
        'Commission',
      ];
      csvRows = filteredRows.map((r) => {
        const idVal = r.sale_id ?? r.id ?? '';
        return [
          idVal ? `SL-${String(idVal).padStart(4, '0')}` : '',
          r.client_name || '',
          r.property_title || r.title_no || '',
          r.agent_name || '',
          r.staff_name || '',
          r.payment_type || '',
          formatDate(r.sale_date ?? r.created_at ?? r.date),
          Number(r.sale_price ?? r.amount ?? 0) || 0,
          Number(r.commission_amount) || 0,
        ];
      });
    } else if (reportType === 'collections') {
      headers = [
        'Payment ID',
        'Sale ID',
        'Client Name',
        'Date',
        'Amount',
      ];
      csvRows = filteredRows.map((r) => {
        const idVal = r.payment_id ?? r.id ?? '';
        return [
          idVal ? `PY-${String(idVal).padStart(4, '0')}` : '',
          r.sale_id ? `SL-${String(r.sale_id).padStart(4, '0')}` : '',
          r.client_name || '',
          formatDate(r.payment_date ?? r.created_at ?? r.date),
          Number(r.amount) || 0,
        ];
      });
    } else if (reportType === 'expenses') {
      headers = [
        'Expense ID',
        'Category',
        'Description',
        'Staff',
        'Date',
        'Amount',
      ];
      csvRows = filteredRows.map((r) => {
        const idVal = r.expense_id ?? r.id ?? '';
        return [
          idVal ? `EX-${String(idVal).padStart(4, '0')}` : '',
          r.category || '',
          r.description || '',
          r.staff_name || r.recorded_by || '',
          formatDate(r.expense_date ?? r.created_at ?? r.date),
          Number(r.amount) || 0,
        ];
      });
    } else {
      headers = [
        'Property ID',
        'Title No.',
        'Location',
        'Area (sqm)',
        'Asking Price',
        'Status',
      ];
      csvRows = filteredRows.map((r, idx) => {
        const idVal = r.id ?? r.property_id ?? idx + 1;
        return [
          `PR-${String(idVal).padStart(4, '0')}`,
          r.title_no || '',
          r.location || '',
          r.area_sqm ?? r.lot_area ?? '',
          Number(r.asking_price ?? r.price) || 0,
          r.status || 'available',
        ];
      });
    }

    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...csvRows.map((row) => row.map(escapeCsvCell).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const activeReportLabel =
    REPORT_TYPES.find((r) => r.id === reportType)?.label || 'Reports';

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Analytics &amp; Statements</div>
        <h1 className="tr-title">Financial &amp; Inventory Reports</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" role="alert" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div className="tr-section-title">
          <span>Financial &amp; Operational Reports</span>
          <div className="tr-btn-group">
            {reportType !== 'inventory' && (
              <>
                <div className="tr-date-picker-group" title="From Date">
                  <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 600 }}>
                    From:
                  </span>
                  <input
                    ref={fromDateRef}
                    type="date"
                    className="tr-date-input"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                  <button
                    type="button"
                    className="tr-calendar-btn"
                    onClick={() => openDatePicker(fromDateRef)}
                    title="Open From Date Calendar"
                    aria-label="Open From Date Calendar"
                  >
                    <SmallCalendarIcon />
                  </button>
                </div>

                <div className="tr-date-picker-group" title="To Date">
                  <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 600 }}>
                    To:
                  </span>
                  <input
                    ref={toDateRef}
                    type="date"
                    className="tr-date-input"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                  <button
                    type="button"
                    className="tr-calendar-btn"
                    onClick={() => openDatePicker(toDateRef)}
                    title="Open To Date Calendar"
                    aria-label="Open To Date Calendar"
                  >
                    <SmallCalendarIcon />
                  </button>
                </div>
              </>
            )}

            <button
              type="button"
              className="tr-btn-primary"
              disabled={loading}
              onClick={() => fetchReport(reportType, dateFrom, dateTo)}
            >
              {loading ? 'Generating...' : 'Generate'}
            </button>

            <button
              type="button"
              className="tr-btn-outline with-icon"
              disabled={loading || filteredRows.length === 0}
              onClick={handleExportCsv}
            >
              <DownloadIcon />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="tr-toolbar">
          <div className="tr-toolbar-left">
            <div className="tr-control-group">
              <label className="tr-control-label" htmlFor="tr-report-type">
                Report
              </label>
              <select
                id="tr-report-type"
                className="tr-filter-select"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="tr-search-input-wrapper">
              <SearchIcon />
              <input
                type="text"
                placeholder="Filter report rows..."
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
              />
              {reportSearch && (
                <button
                  type="button"
                  className="tr-clear-search"
                  onClick={() => setReportSearch('')}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="tr-toolbar-right">
            {reportType !== 'inventory' && (
              <button
                type="button"
                className="tr-btn-outline"
                onClick={() => {
                  setDateFrom(defaultRange.from);
                  setDateTo(defaultRange.to);
                }}
              >
                This Month
              </button>
            )}
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div className="tr-stats-grid">
          {summaryCards.map((card) => (
            <div key={card.label} className="tr-stat-card">
              <div className="tr-stat-header">
                <ChartIcon />
                <span>{card.label}</span>
              </div>
              <div className="tr-stat-value">{card.value}</div>
              <div className="tr-stat-sub">{card.sub}</div>
            </div>
          ))}
        </div>

        {/* STRUCTURED REPORT BOX */}
        <div className="tr-report-box">
          <div className="tr-report-meta">
            <strong>{activeReportLabel}</strong>
            <span>
              {reportType === 'inventory'
                ? 'Current Snapshot'
                : `${dateFrom ? formatDate(dateFrom) : 'Beginning'} – ${dateTo ? formatDate(dateTo) : 'Today'}`}
              {!loading ? ` · ${filteredRows.length} record${filteredRows.length === 1 ? '' : 's'}` : ''}
            </span>
          </div>

          <div className="tr-table-wrapper" style={{ marginTop: 0 }}>
            {reportType === 'sales' && (
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Sale ID</th>
                    <th>Client</th>
                    <th>Property</th>
                    <th>Agent</th>
                    <th>Payment Type</th>
                    <th>Date</th>
                    <th>Sale Price</th>
                    <th>Commission</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center' }}>
                        Loading sales report...
                      </td>
                    </tr>
                  ) : paginatedRows.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center' }}>
                        No sales found for this period.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.pageItems.map((r, idx) => {
                      const idVal = r.sale_id ?? r.id ?? idx + 1;
                      return (
                        <tr key={idVal}>
                          <td>SL-{String(idVal).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{r.client_name || '—'}</td>
                          <td>{r.property_title || r.title_no || '—'}</td>
                          <td>{r.agent_name || '—'}</td>
                          <td>{r.payment_type || '—'}</td>
                          <td>{formatDate(r.sale_date ?? r.created_at ?? r.date)}</td>
                          <td className="tr-amount-in">
                            {formatPrice(r.sale_price ?? r.amount ?? 0)}
                          </td>
                          <td>{formatPrice(r.commission_amount ?? 0)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}

            {reportType === 'collections' && (
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Sale ID</th>
                    <th>Client</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center' }}>
                        Loading collections report...
                      </td>
                    </tr>
                  ) : paginatedRows.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center' }}>
                        No collections found for this period.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.pageItems.map((r, idx) => {
                      const idVal = r.payment_id ?? r.id ?? idx + 1;
                      return (
                        <tr key={idVal}>
                          <td>PY-{String(idVal).padStart(4, '0')}</td>
                          <td>
                            {r.sale_id
                              ? `SL-${String(r.sale_id).padStart(4, '0')}`
                              : '—'}
                          </td>
                          <td style={{ fontWeight: 600 }}>{r.client_name || '—'}</td>
                          <td>{formatDate(r.payment_date ?? r.created_at ?? r.date)}</td>
                          <td className="tr-amount-in">{formatPrice(r.amount ?? 0)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}

            {reportType === 'expenses' && (
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Expense ID</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Staff</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        Loading expenses report...
                      </td>
                    </tr>
                  ) : paginatedRows.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        No expenses found for this period.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.pageItems.map((r, idx) => {
                      const idVal = r.expense_id ?? r.id ?? idx + 1;
                      return (
                        <tr key={idVal}>
                          <td>EX-{String(idVal).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{r.category || '—'}</td>
                          <td>{r.description || '—'}</td>
                          <td>{r.staff_name || r.recorded_by || '—'}</td>
                          <td>{formatDate(r.expense_date ?? r.created_at ?? r.date)}</td>
                          <td className="tr-amount-out">{formatPrice(r.amount ?? 0)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}

            {reportType === 'inventory' && (
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Property ID</th>
                    <th>Title No.</th>
                    <th>Location</th>
                    <th>Area (sqm)</th>
                    <th>Asking Price</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        Loading inventory report...
                      </td>
                    </tr>
                  ) : paginatedRows.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        No properties found in inventory.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.pageItems.map((r, idx) => {
                      const idVal = r.id ?? r.property_id ?? idx + 1;
                      const statusVal = String(r.status || 'available').toLowerCase();
                      const areaVal = r.area_sqm ?? r.lot_area;
                      const priceVal = r.asking_price ?? r.price;
                      return (
                        <tr key={idVal}>
                          <td>PR-{String(idVal).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{r.title_no || '—'}</td>
                          <td>{r.location || '—'}</td>
                          <td>
                            {areaVal !== undefined && areaVal !== null
                              ? `${areaVal} sqm`
                              : '—'}
                          </td>
                          <td>{formatPrice(priceVal ?? 0)}</td>
                          <td>
                            <span className={`tr-badge ${statusVal}`}>{statusVal}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>

          {!loading && (
            <PaginationBar
              pagination={paginatedRows}
              onPageChange={setReportsPage}
              label="rows"
            />
          )}
        </div>
      </div>
    </div>
  );
}