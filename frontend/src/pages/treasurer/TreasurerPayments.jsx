// src/pages/treasurer/TreasurerPayments.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  formatPrice,
  formatDate,
  getPaymentTimestamp,
  extractList,
  formatApiError,
} from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
);
const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const MAX_RECEIPT_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const PAGE_SIZE = 20;

const CASHFLOW_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'payment', label: 'Payments In' },
  { id: 'expense', label: 'Expenses Out' },
];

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

export default function TreasurerPayments() {
  const [payments, setPayments] = useState([]);
  const [archivedPayments, setArchivedPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [archivedExpenses, setArchivedExpenses] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentCashflowFilter, setPaymentCashflowFilter] = useState('all'); // 'all' | 'payment' | 'expense'
  const [paymentDateSort, setPaymentDateSort] = useState('recent'); // 'recent' | 'oldest'
  const [paymentSaleId, setPaymentSaleId] = useState('');
  const [selectedSaleBalance, setSelectedSaleBalance] = useState(null);
  const [loadingSaleBalance, setLoadingSaleBalance] = useState(false);
  const [paymentReceiptFile, setPaymentReceiptFile] = useState(null);

  const [paymentsPage, setPaymentsPage] = useState(1);
  const [archivedPaymentsPage, setArchivedPaymentsPage] = useState(1);
  const [archivedExpensesPage, setArchivedExpensesPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null);
  // 'payment_create' | 'expense_create' | 'sale_balance' | 'archived_payments' | 'archived_expenses'
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const receiptFileInputRef = useRef(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const fetchPaymentsAndExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, archPayRes, expRes, archExpRes, salesRes, stRes] = await Promise.all([
        axiosClient.get('/payments'),
        axiosClient.get('/payments/archived').catch(() => ({ data: [] })),
        axiosClient.get('/expenses'),
        axiosClient.get('/expenses/archived').catch(() => ({ data: [] })),
        axiosClient.get('/sales').catch(() => ({ data: [] })),
        axiosClient.get('/staff').catch(() => ({ data: [] })),
      ]);
      setPayments(extractList(payRes));
      setArchivedPayments(extractList(archPayRes));
      setExpenses(extractList(expRes));
      setArchivedExpenses(extractList(archExpRes));
      setActiveSales(extractList(salesRes));
      setStaffList(extractList(stRes));
    } catch (err) {
      setError(formatApiError(err, 'Failed to load payments and expenses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPaymentsAndExpenses();
  }, [fetchPaymentsAndExpenses]);

  useEffect(() => {
    setPaymentsPage(1);
  }, [paymentSearch, paymentCashflowFilter, paymentDateSort]);

  const closeModal = () => {
    setModalType(null);
    setPaymentSaleId('');
    setSelectedSaleBalance(null);
    setPaymentReceiptFile(null);
    if (receiptFileInputRef.current) receiptFileInputRef.current.value = '';
  };

  const handlePaymentReceiptChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setPaymentReceiptFile(null);
      return;
    }
    const isAllowedType =
      file.type.startsWith('image/') || file.type === 'application/pdf';
    if (!isAllowedType || file.size > MAX_RECEIPT_SIZE_BYTES) {
      showNotice(
        'Invalid Receipt File',
        'Please attach an image or PDF receipt up to 10 MB.'
      );
      e.target.value = '';
      setPaymentReceiptFile(null);
      return;
    }
    setPaymentReceiptFile(file);
  };

  const fetchSaleBalanceInfo = async (saleId) => {
    if (!saleId) {
      setSelectedSaleBalance(null);
      return;
    }
    setLoadingSaleBalance(true);
    try {
      const res = await axiosClient.get(`/payments/sale/${saleId}/balance`);
      const data = res?.data?.data || res?.data || null;
      setSelectedSaleBalance(data);
    } catch {
      setSelectedSaleBalance(null);
    } finally {
      setLoadingSaleBalance(false);
    }
  };

  const handlePaymentSaleChange = (e) => {
    const val = e.target.value;
    setPaymentSaleId(val);
    fetchSaleBalanceInfo(val);
  };

  const handleViewSaleBalance = async (saleId) => {
    setPaymentSaleId(String(saleId));
    setSelectedSaleBalance(null);
    setModalType('sale_balance');
    await fetchSaleBalanceInfo(saleId);
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    const form = e.target;
    const rawSaleId = form.sale_id.value;
    const payload = {
      sale_id: rawSaleId ? parseInt(rawSaleId, 10) : null,
      amount: parseFloat(form.amount.value),
      payment_method: form.payment_method.value,
      reference_no: form.reference_no.value.trim(),
    };

    try {
      let createdPayment = null;
      if (paymentReceiptFile) {
        const formData = new FormData();
        Object.entries(payload).forEach(([k, v]) => {
          if (v !== null && v !== undefined && v !== '') {
            formData.append(k, String(v));
          }
        });
        formData.append('receipt', paymentReceiptFile);
        const res = await axiosClient.post('/payments', formData);
        createdPayment = res?.data?.data || res?.data?.payment || res?.data || null;
      } else {
        const res = await axiosClient.post('/payments', payload);
        createdPayment = res?.data?.data || res?.data?.payment || res?.data || null;
      }

      const createdPaymentId =
        createdPayment?.payment_id ?? createdPayment?.id ?? null;
      if (paymentReceiptFile && createdPaymentId) {
        const receiptFormData = new FormData();
        receiptFormData.append('receipt', paymentReceiptFile);
        await axiosClient
          .post(`/payments/${createdPaymentId}/receipt`, receiptFormData)
          .catch(() => null);
      }

      closeModal();
      await fetchPaymentsAndExpenses();
      showNotice(
        'Payment Recorded',
        paymentReceiptFile
          ? 'Payment and receipt attachment have been recorded.'
          : 'Client payment has been recorded.'
      );
    } catch (err) {
      showNotice('Error Recording Payment', formatApiError(err, 'Unable to record payment.'));
    }
  };

  const handleArchivePayment = (payment) => {
    const idVal = payment.payment_id ?? payment.id;
    askConfirm(
      'Archive Payment',
      `Are you sure you want to archive Payment PY-${String(idVal).padStart(4, '0')}?`,
      async () => {
        try {
          await axiosClient.put(`/payments/${idVal}/archive`);
          fetchPaymentsAndExpenses();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive payment.'));
        }
      },
      'Archive'
    );
  };

  const handleRestorePayment = async (paymentId) => {
    try {
      await axiosClient.put('/payments/restore', { payment_id: paymentId });
      fetchPaymentsAndExpenses();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore payment.'));
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      staff_id: form.staff_id?.value ? parseInt(form.staff_id.value, 10) : null,
      category: form.category.value.trim(),
      amount: parseFloat(form.amount.value),
      description: form.description.value.trim(),
    };

    try {
      await axiosClient.post('/expenses', payload);
      closeModal();
      fetchPaymentsAndExpenses();
    } catch (err) {
      showNotice('Error Recording Expense', formatApiError(err, 'Unable to record expense.'));
    }
  };

  const handleArchiveExpense = (expense) => {
    const idVal = expense.expense_id ?? expense.id;
    askConfirm(
      'Archive Expense',
      `Are you sure you want to archive Expense EX-${String(idVal).padStart(4, '0')}?`,
      async () => {
        try {
          await axiosClient.put(`/expenses/${idVal}/archive`);
          fetchPaymentsAndExpenses();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive expense.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreExpense = async (expenseId) => {
    try {
      await axiosClient.put('/expenses/restore', { expense_id: expenseId });
      fetchPaymentsAndExpenses();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore expense.'));
    }
  };

  const combinedCashflowEntries = useMemo(() => {
    const paymentEntries = payments.map((p) => {
      const idVal = p.payment_id ?? p.id;
      const dateRaw = p.payment_date ?? p.created_at ?? p.date;
      return {
        uid: `payment-${idVal}`,
        recordType: 'payment',
        idVal,
        code: `PY-${String(idVal).padStart(4, '0')}`,
        saleId: p.sale_id || null,
        saleCode: p.sale_id ? `SL-${String(p.sale_id).padStart(4, '0')}` : '—',
        clientName: p.client_name || '—',
        titleNo: p.property_title || p.title_no || '—',
        partyLabel: p.client_name || '—',
        detailsLabel: p.payment_method || 'Payment',
        referenceLabel: p.reference_no || '—',
        dateRaw,
        dateLabel: formatDate(dateRaw),
        timestamp: getPaymentTimestamp(p),
        amount: Number(p.amount) || 0,
        raw: p,
      };
    });

    const expenseEntries = expenses.map((ex) => {
      const idVal = ex.expense_id ?? ex.id;
      const dateRaw = ex.expense_date ?? ex.created_at ?? ex.date;
      const recordedBy = ex.staff_name || ex.recorded_by || '—';
      return {
        uid: `expense-${idVal}`,
        recordType: 'expense',
        idVal,
        code: `EX-${String(idVal).padStart(4, '0')}`,
        saleId: null,
        saleCode: '—',
        clientName: '',
        titleNo: '',
        partyLabel: recordedBy,
        detailsLabel: ex.category || 'Expense',
        referenceLabel: ex.description || '—',
        dateRaw,
        dateLabel: formatDate(dateRaw),
        timestamp: getPaymentTimestamp(ex),
        amount: Number(ex.amount) || 0,
        raw: ex,
      };
    });

    return [...paymentEntries, ...expenseEntries];
  }, [payments, expenses]);

  const cashflowCounts = useMemo(
    () => ({
      all: combinedCashflowEntries.length,
      payment: combinedCashflowEntries.filter((e) => e.recordType === 'payment').length,
      expense: combinedCashflowEntries.filter((e) => e.recordType === 'expense').length,
    }),
    [combinedCashflowEntries]
  );

  const filteredAndSortedCashflow = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    const isRecent = paymentDateSort === 'recent';

    return combinedCashflowEntries
      .filter((entry) => {
        if (paymentCashflowFilter !== 'all' && entry.recordType !== paymentCashflowFilter) {
          return false;
        }
        if (!q) return true;
        return (
          entry.code.toLowerCase().includes(q) ||
          String(entry.idVal ?? '').toLowerCase().includes(q) ||
          entry.saleCode.toLowerCase().includes(q) ||
          String(entry.saleId ?? '').toLowerCase().includes(q) ||
          entry.clientName.toLowerCase().includes(q) ||
          entry.titleNo.toLowerCase().includes(q) ||
          entry.partyLabel.toLowerCase().includes(q) ||
          entry.detailsLabel.toLowerCase().includes(q) ||
          entry.referenceLabel.toLowerCase().includes(q) ||
          entry.dateLabel.toLowerCase().includes(q) ||
          String(entry.amount).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.timestamp !== b.timestamp) {
          return isRecent ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
        }
        const idA = Number(a.idVal) || 0;
        const idB = Number(b.idVal) || 0;
        return isRecent ? idB - idA : idA - idB;
      });
  }, [combinedCashflowEntries, paymentSearch, paymentCashflowFilter, paymentDateSort]);

  const paginatedCashflow = usePagination(
    filteredAndSortedCashflow,
    paymentsPage,
    setPaymentsPage
  );
  const paginatedArchivedPayments = usePagination(
    archivedPayments,
    archivedPaymentsPage,
    setArchivedPaymentsPage
  );
  const paginatedArchivedExpenses = usePagination(
    archivedExpenses,
    archivedExpensesPage,
    setArchivedExpensesPage
  );

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Cashflow &amp; Ledgers</div>
        <h1 className="tr-title">Payments &amp; Expenses</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div className="tr-section-title">
          <span>Payments &amp; Expenses Ledger</span>
          <div className="tr-btn-group">
            <button
              type="button"
              className="tr-btn-primary"
              onClick={() => {
                setPaymentSaleId('');
                setSelectedSaleBalance(null);
                setPaymentReceiptFile(null);
                setModalType('payment_create');
              }}
            >
              + Record Payment
            </button>
            <button
              type="button"
              className="tr-btn-outline"
              onClick={() => setModalType('expense_create')}
            >
              + Record Expense
            </button>
          </div>
        </div>

        <div className="tr-toolbar">
          <div className="tr-toolbar-left">
            <div className="tr-search-input-wrapper">
              <SearchIcon />
              <input
                type="text"
                placeholder="Search ID, sale, client, category, ref..."
                value={paymentSearch}
                onChange={(e) => setPaymentSearch(e.target.value)}
              />
              {paymentSearch && (
                <button
                  type="button"
                  className="tr-clear-search"
                  onClick={() => setPaymentSearch('')}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            <div className="tr-control-group">
              <label className="tr-control-label" htmlFor="tr-cashflow-filter">
                Type
              </label>
              <select
                id="tr-cashflow-filter"
                className="tr-filter-select"
                value={paymentCashflowFilter}
                onChange={(e) => setPaymentCashflowFilter(e.target.value)}
              >
                {CASHFLOW_FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} ({cashflowCounts[f.id]})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tr-toolbar-right">
            <div className="tr-control-group">
              <label className="tr-control-label" htmlFor="tr-payments-sort">
                Sort
              </label>
              <select
                id="tr-payments-sort"
                className="tr-sort-select"
                value={paymentDateSort}
                onChange={(e) => setPaymentDateSort(e.target.value)}
              >
                <option value="recent">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setArchivedPaymentsPage(1);
                setModalType('archived_payments');
              }}
            >
              <ArchiveIcon />
              <span>Archived Payments ({archivedPayments.length})</span>
            </button>

            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setArchivedExpensesPage(1);
                setModalType('archived_expenses');
              }}
            >
              <ArchiveIcon />
              <span>Archived Expenses ({archivedExpenses.length})</span>
            </button>
          </div>
        </div>

        <div className="tr-table-wrapper">
          <table className="tr-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Sale / Client</th>
                <th>Method / Category</th>
                <th>Ref / Description</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedCashflow.pageItems.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>
                    No payments or expenses found.
                  </td>
                </tr>
              ) : (
                paginatedCashflow.pageItems.map((entry) => {
                  const isPayment = entry.recordType === 'payment';
                  return (
                    <tr key={entry.uid}>
                      <td>{entry.code}</td>
                      <td>
                        <span className={`tr-badge ${isPayment ? 'payment' : 'expense'}`}>
                          {isPayment ? 'Payment' : 'Expense'}
                        </span>
                      </td>
                      <td>
                        {isPayment ? (
                          <div>
                            <div style={{ fontWeight: 600 }}>
                              {entry.saleCode} · {entry.clientName}
                            </div>
                            {entry.titleNo !== '—' && (
                              <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                {entry.titleNo}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontWeight: 600 }}>{entry.detailsLabel}</div>
                            {entry.partyLabel !== '—' && (
                              <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                By: {entry.partyLabel}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td>{isPayment ? entry.detailsLabel : entry.partyLabel}</td>
                      <td>{entry.referenceLabel}</td>
                      <td>{entry.dateLabel}</td>
                      <td className={isPayment ? 'tr-amount-in' : 'tr-amount-out'}>
                        {isPayment ? '+' : '-'}
                        {formatPrice(entry.amount)}
                      </td>
                      <td>
                        <div className="tr-btn-group">
                          {isPayment && entry.saleId && (
                            <button
                              type="button"
                              className="tr-btn-outline"
                              onClick={() => handleViewSaleBalance(entry.saleId)}
                              title="View Sale Balance"
                            >
                              <EyeIcon />
                              <span>Balance</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="tr-btn-danger"
                            onClick={() =>
                              isPayment
                                ? handleArchivePayment(entry.raw)
                                : handleArchiveExpense(entry.raw)
                            }
                            title={isPayment ? 'Archive Payment' : 'Archive Expense'}
                          >
                            <ArchiveIcon />
                            <span>Archive</span>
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
        {!loading && (
          <PaginationBar
            pagination={paginatedCashflow}
            onPageChange={setPaymentsPage}
            label="entries"
          />
        )}
      </div>

      {/* RECORD PAYMENT MODAL */}
      {modalType === 'payment_create' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Record Client Payment</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleCreatePayment}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Sale</label>
                  <select
                    name="sale_id"
                    className="tr-form-select"
                    required
                    value={paymentSaleId}
                    onChange={handlePaymentSaleChange}
                  >
                    <option value="">Select Sale...</option>
                    {activeSales.map((s) => {
                      const sId = s.sale_id ?? s.id;
                      return (
                        <option key={sId} value={sId}>
                          SL-{String(sId).padStart(4, '0')} — {s.client_name || 'Client'} (
                          {s.property_title || s.title_no || 'Property'})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {paymentSaleId && (
                  <div className="tr-info-callout">
                    {loadingSaleBalance ? (
                      <span>Checking remaining sale balance...</span>
                    ) : selectedSaleBalance ? (
                      <span>
                        Sale Price:{' '}
                        <strong>
                          {formatPrice(
                            selectedSaleBalance.sale_price ??
                              selectedSaleBalance.total_price ??
                              0
                          )}
                        </strong>{' '}
                        · Paid:{' '}
                        <strong>
                          {formatPrice(
                            selectedSaleBalance.total_paid ?? selectedSaleBalance.paid ?? 0
                          )}
                        </strong>{' '}
                        · Remaining:{' '}
                        <strong>
                          {formatPrice(
                            selectedSaleBalance.remaining_balance ??
                              selectedSaleBalance.balance ??
                              0
                          )}
                        </strong>
                      </span>
                    ) : (
                      <span>Select a sale to record payment.</span>
                    )}
                  </div>
                )}

                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Amount (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      name="amount"
                      required
                      className="tr-form-input"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Payment Method</label>
                    <select name="payment_method" className="tr-form-select" required>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Check">Check</option>
                      <option value="GCash">GCash</option>
                    </select>
                  </div>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Reference No. / OR No.</label>
                  <input
                    type="text"
                    name="reference_no"
                    className="tr-form-input"
                    placeholder="e.g. OR-00981"
                  />
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Receipt Attachment (Optional)</label>
                  <input
                    ref={receiptFileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="tr-form-input"
                    onChange={handlePaymentReceiptChange}
                  />
                  <span className="tr-form-hint">
                    {paymentReceiptFile
                      ? `Selected: ${paymentReceiptFile.name}`
                      : 'Image or PDF up to 10 MB.'}
                  </span>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary">
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD EXPENSE MODAL */}
      {modalType === 'expense_create' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Record Expense</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleCreateExpense}>
              <div className="tr-modal-body">
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Category</label>
                    <input
                      type="text"
                      name="category"
                      required
                      className="tr-form-input"
                      placeholder="e.g. Office Supplies, Documentation, Fuel"
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Amount (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      name="amount"
                      required
                      className="tr-form-input"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Recorded By / Staff</label>
                  <select name="staff_id" className="tr-form-select">
                    <option value="">-- Select Staff (Optional) --</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name || s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Description</label>
                  <textarea
                    name="description"
                    className="tr-form-textarea"
                    placeholder="Details of expense..."
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary">
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SALE BALANCE MODAL */}
      {modalType === 'sale_balance' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Sale Balance — SL-{String(paymentSaleId).padStart(4, '0')}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              {loadingSaleBalance ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  Loading sale balance...
                </div>
              ) : selectedSaleBalance ? (
                <div className="tr-balance-grid">
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Sale Price</div>
                    <div className="tr-balance-val">
                      {formatPrice(
                        selectedSaleBalance.sale_price ??
                          selectedSaleBalance.total_price ??
                          0
                      )}
                    </div>
                  </div>
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Total Paid</div>
                    <div className="tr-balance-val tr-amount-in">
                      {formatPrice(
                        selectedSaleBalance.total_paid ?? selectedSaleBalance.paid ?? 0
                      )}
                    </div>
                  </div>
                  <div className="tr-balance-item" style={{ gridColumn: '1 / -1' }}>
                    <div className="tr-balance-label">Remaining Balance</div>
                    <div className="tr-balance-val tr-amount-out">
                      {formatPrice(
                        selectedSaleBalance.remaining_balance ??
                          selectedSaleBalance.balance ??
                          0
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  Balance details unavailable for this sale.
                </div>
              )}
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED PAYMENTS MODAL */}
      {modalType === 'archived_payments' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Payments ({archivedPayments.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Payment ID</th>
                      <th>Sale ID</th>
                      <th>Client</th>
                      <th>Method</th>
                      <th>Reference No.</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedPayments.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center' }}>
                          No archived payments found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedPayments.pageItems.map((p) => {
                        const pId = p.payment_id ?? p.id;
                        return (
                          <tr key={pId}>
                            <td>PY-{String(pId).padStart(4, '0')}</td>
                            <td>
                              {p.sale_id
                                ? `SL-${String(p.sale_id).padStart(4, '0')}`
                                : '—'}
                            </td>
                            <td style={{ fontWeight: 600 }}>{p.client_name || '—'}</td>
                            <td>{p.payment_method || '—'}</td>
                            <td>{p.reference_no || '—'}</td>
                            <td>
                              {formatDate(p.payment_date ?? p.created_at ?? p.date)}
                            </td>
                            <td className="tr-amount-in">{formatPrice(p.amount)}</td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-outline"
                                onClick={() => handleRestorePayment(pId)}
                              >
                                Restore
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                pagination={paginatedArchivedPayments}
                onPageChange={setArchivedPaymentsPage}
                label="archived payments"
              />
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED EXPENSES MODAL */}
      {modalType === 'archived_expenses' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Expenses ({archivedExpenses.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Expense ID</th>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Staff</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedExpenses.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center' }}>
                          No archived expenses found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedExpenses.pageItems.map((ex) => {
                        const exId = ex.expense_id ?? ex.id;
                        return (
                          <tr key={exId}>
                            <td>EX-{String(exId).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{ex.category || '—'}</td>
                            <td>{ex.description || '—'}</td>
                            <td>{ex.staff_name || ex.recorded_by || '—'}</td>
                            <td>
                              {formatDate(ex.expense_date ?? ex.created_at ?? ex.date)}
                            </td>
                            <td className="tr-amount-out">{formatPrice(ex.amount)}</td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-outline"
                                onClick={() => handleRestoreExpense(exId)}
                              >
                                Restore
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                pagination={paginatedArchivedExpenses}
                onPageChange={setArchivedExpensesPage}
                label="archived expenses"
              />
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModal && (
        <div className="tr-modal-overlay top-layer" onClick={() => setConfirmModal(null)}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{confirmModal.title}</h2>
              <button
                type="button"
                className="tr-modal-close"
                onClick={() => setConfirmModal(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{confirmModal.message}</p>
            </div>
            <div className="tr-modal-footer">
              <button
                type="button"
                className="tr-btn-outline"
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="tr-btn-danger"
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

      {/* NOTICE MODAL */}
      {noticeModal && (
        <div className="tr-modal-overlay top-layer" onClick={() => setNoticeModal(null)}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{noticeModal.title}</h2>
              <button
                type="button"
                className="tr-modal-close"
                onClick={() => setNoticeModal(null)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{noticeModal.message}</p>
            </div>
            <div className="tr-modal-footer">
              <button
                type="button"
                className="tr-btn-primary"
                onClick={() => setNoticeModal(null)}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}