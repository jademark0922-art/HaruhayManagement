// src/pages/treasurer/Payments.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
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
const RotateCcwIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const PAGE_SIZE = 10;

const CASHFLOW_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'payment', label: 'Payments In' },
  { id: 'expense', label: 'Expenses Out' },
  { id: 'reversed', label: 'Reversed' },
];

const isReversedPayment = (payment) => {
  const statusStr = String(
    payment?.status ?? payment?.payment_status ?? ''
  ).toLowerCase();
  return (
    Boolean(payment?.reversed) ||
    Boolean(payment?.is_reversed) ||
    Boolean(payment?.reversal_of) ||
    Boolean(payment?.reversed_at) ||
    statusStr === 'reversed' ||
    statusStr === 'void' ||
    statusStr === 'voided'
  );
};

const isCurrentMonthDate = (rawDate) => {
  if (!rawDate) return false;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  return (
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth()
  );
};

const getAccountBalanceValue = (acc) =>
  Number(acc?.current_balance ?? acc?.balance ?? acc?.amount ?? 0);

const isCashOnHandAccount = (acc) => {
  const typeStr = String(acc?.account_type ?? acc?.type ?? '').toLowerCase().trim();
  const nameStr = String(acc?.account_name ?? acc?.name ?? '').toLowerCase().trim();

  if (
    typeStr === 'cash_on_hand' ||
    typeStr === 'cash on hand' ||
    typeStr === 'petty_cash' ||
    typeStr === 'petty cash'
  ) {
    return true;
  }

  // Never treat bank / e-wallet / transfer / check accounts as cash on hand
  if (
    nameStr.includes('bank') ||
    nameStr.includes('gcash') ||
    nameStr.includes('maya') ||
    nameStr.includes('transfer') ||
    nameStr.includes('check') ||
    nameStr.includes('savings') ||
    typeStr.includes('bank') ||
    typeStr.includes('digital')
  ) {
    return false;
  }

  return (
    nameStr.includes('cash on hand') ||
    nameStr.includes('cash-on-hand') ||
    nameStr.includes('on hand') ||
    nameStr.includes('petty cash') ||
    nameStr === 'cash' ||
    nameStr === 'cash account'
  );
};

const resolvePaymentCashBucketLabel = (payment, accountMap) => {
  const rawAccId = payment?.account_id ?? payment?.ledger_account_id;
  if (rawAccId != null && accountMap.has(String(rawAccId))) {
    return isCashOnHandAccount(accountMap.get(String(rawAccId)))
      ? 'Cash on Hand'
      : 'Cash in Bank';
  }

  const methodStr = String(
    payment?.payment_method ?? payment?.method ?? payment?.account_name ?? ''
  )
    .toLowerCase()
    .trim();

  if (
    methodStr === 'cash' ||
    methodStr.includes('cash on hand') ||
    methodStr.includes('on hand') ||
    methodStr.includes('petty cash')
  ) {
    return 'Cash on Hand';
  }

  return 'Cash in Bank';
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

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [ledgerBalances, setLedgerBalances] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentCashflowFilter, setPaymentCashflowFilter] = useState('all'); // 'all' | 'payment' | 'expense' | 'reversed'
  const [paymentDateSort, setPaymentDateSort] = useState('recent'); // 'recent' | 'oldest'
  const [paymentSaleId, setPaymentSaleId] = useState('');

  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState('');

  const [paymentsPage, setPaymentsPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null);
  // 'payment_create' | 'expense_create' | 'reverse_payment'
  const [noticeModal, setNoticeModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });

  const fetchPaymentsAndExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payRes, expRes, salesRes, accRes, balRes, stRes] = await Promise.all([
        axiosClient.get('/payments'),
        axiosClient.get('/expenses'),
        axiosClient.get('/sales').catch(() => ({ data: [] })),
        axiosClient.get('/ledger/accounts').catch(() => ({ data: [] })),
        axiosClient.get('/ledger/balances').catch(() => ({ data: [] })),
        axiosClient.get('/staff').catch(() => ({ data: [] })),
      ]);
      setPayments(extractList(payRes));
      setExpenses(extractList(expRes));
      setActiveSales(extractList(salesRes));
      setAccounts(extractList(accRes));
      setLedgerBalances(extractList(balRes));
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
    setReverseTarget(null);
    setReverseReason('');
  };

  const handleCreatePayment = async (e) => {
    e.preventDefault();
    const form = e.target;
    const rawSaleId = form.sale_id.value;
    const rawAccountId = form.account_id?.value;

    const payload = {
      sale_id: rawSaleId ? parseInt(rawSaleId, 10) : null,
      amount: parseFloat(form.amount.value),
      payment_method: form.payment_method.value,
      reference_no: form.reference_no.value.trim(),
    };
    if (rawAccountId) {
      payload.account_id = parseInt(rawAccountId, 10);
    }

    try {
      await axiosClient.post('/payments', payload);
      closeModal();
      await fetchPaymentsAndExpenses();
      showNotice('Payment Recorded', 'Client payment has been recorded.');
    } catch (err) {
      showNotice('Error Recording Payment', formatApiError(err, 'Unable to record payment.'));
    }
  };

  const openReversePaymentModal = (entry) => {
    setReverseTarget(entry);
    setReverseReason('');
    setModalType('reverse_payment');
  };

  const handleConfirmReversePayment = async (e) => {
    e.preventDefault();
    if (!reverseTarget?.idVal) return;
    const reason = reverseReason.trim();
    const paymentId = reverseTarget.idVal;
    const refCode = reverseTarget.code;

    try {
      await axiosClient
        .post(`/payments/${paymentId}/reverse`, { reason })
        .catch(() => axiosClient.post('/payments/reverse', { payment_id: paymentId, reason }));
      closeModal();
      await fetchPaymentsAndExpenses();
      showNotice('Payment Reversed', `Payment ${refCode} has been reversed.`);
    } catch (err) {
      showNotice('Reverse Failed', formatApiError(err, 'Unable to reverse payment.'));
    }
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    const form = e.target;
    const rawAccountId = form.account_id?.value;
    const rawStaffId = form.staff_id?.value;
    const descriptionVal = form.description.value.trim();

    const payload = {
      category: form.category.value.trim(),
      amount: parseFloat(form.amount.value),
    };
    if (rawAccountId) {
      payload.account_id = parseInt(rawAccountId, 10);
    }
    if (rawStaffId) {
      payload.staff_id = parseInt(rawStaffId, 10);
    }
    if (descriptionVal) {
      payload.description = descriptionVal;
    }

    try {
      await axiosClient.post('/expenses', payload);
      closeModal();
      await fetchPaymentsAndExpenses();
      showNotice('Expense Recorded', 'Outgoing expense has been recorded.');
    } catch (err) {
      showNotice('Error Recording Expense', formatApiError(err, 'Unable to record expense.'));
    }
  };

  const accountMap = useMemo(() => {
    const map = new Map();
    for (const acc of accounts) {
      const key = acc?.id ?? acc?.account_id;
      if (key != null) map.set(String(key), acc);
    }
    for (const bal of ledgerBalances) {
      const key = bal?.id ?? bal?.account_id;
      if (key != null) {
        const existing = map.get(String(key));
        map.set(String(key), existing ? { ...existing, ...bal } : bal);
      }
    }
    return map;
  }, [accounts, ledgerBalances]);

  const liquidityTotals = useMemo(() => {
    const baseRows = ledgerBalances.length > 0 ? ledgerBalances : accounts;

    let cashOnHand = 0;
    let cashInBank = 0;
    let cashInBankCount = 0;

    for (const row of baseRows) {
      const key = row?.id ?? row?.account_id;
      const matchedAccount = key != null ? accountMap.get(String(key)) : null;
      const mergedAcc = matchedAccount ? { ...matchedAccount, ...row } : row;

      const amount = getAccountBalanceValue(mergedAcc);
      if (isCashOnHandAccount(mergedAcc)) {
        cashOnHand += amount;
      } else {
        cashInBank += amount;
        cashInBankCount += 1;
      }
    }

    return {
      cashOnHand,
      cashInBank,
      cashInBankCount,
    };
  }, [ledgerBalances, accounts, accountMap]);

  const monthlyTotals = useMemo(() => {
    const monthlyPayments = payments.reduce((sum, p) => {
      if (isReversedPayment(p)) return sum;
      const dateRaw = p.payment_date ?? p.created_at ?? p.date;
      if (!isCurrentMonthDate(dateRaw)) return sum;
      return sum + (Number(p.amount) || 0);
    }, 0);

    const monthlyExpenses = expenses.reduce((sum, ex) => {
      const dateRaw = ex.expense_date ?? ex.created_at ?? ex.date;
      if (!isCurrentMonthDate(dateRaw)) return sum;
      return sum + (Number(ex.amount) || 0);
    }, 0);

    const monthLabel = new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    return {
      monthLabel,
      totalPayments: monthlyPayments,
      totalExpenses: monthlyExpenses,
    };
  }, [payments, expenses]);

  const combinedCashflowEntries = useMemo(() => {
    const paymentEntries = payments.map((p) => {
      const idVal = p.payment_id ?? p.id;
      const dateRaw = p.payment_date ?? p.created_at ?? p.date;
      const reversed = isReversedPayment(p);
      const cashBucketLabel = resolvePaymentCashBucketLabel(p, accountMap);
      return {
        uid: `payment-${idVal}`,
        recordType: 'payment',
        isReversed: reversed,
        statusLabel: reversed ? 'Reversed' : 'Payment',
        idVal,
        code: `PY-${String(idVal).padStart(4, '0')}`,
        saleId: p.sale_id || null,
        saleCode: p.sale_id ? `SL-${String(p.sale_id).padStart(4, '0')}` : '—',
        clientName: p.client_name || '—',
        titleNo: p.property_title || p.title_no || '—',
        partyLabel: p.client_name || '—',
        detailsLabel: cashBucketLabel,
        referenceLabel: p.reference_no || p.reversal_reason || '—',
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
        isReversed: false,
        statusLabel: 'Expense',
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
  }, [payments, expenses, accountMap]);

  const cashflowCounts = useMemo(
    () => ({
      all: combinedCashflowEntries.length,
      payment: combinedCashflowEntries.filter(
        (e) => e.recordType === 'payment' && !e.isReversed
      ).length,
      expense: combinedCashflowEntries.filter((e) => e.recordType === 'expense').length,
      reversed: combinedCashflowEntries.filter((e) => e.isReversed).length,
    }),
    [combinedCashflowEntries]
  );

  const filteredAndSortedCashflow = useMemo(() => {
    const q = paymentSearch.trim().toLowerCase();
    const isRecent = paymentDateSort === 'recent';

    return combinedCashflowEntries
      .filter((entry) => {
        if (paymentCashflowFilter === 'reversed' && !entry.isReversed) {
          return false;
        }
        if (
          paymentCashflowFilter === 'payment' &&
          (entry.recordType !== 'payment' || entry.isReversed)
        ) {
          return false;
        }
        if (paymentCashflowFilter === 'expense' && entry.recordType !== 'expense') {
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
          entry.statusLabel.toLowerCase().includes(q) ||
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

  return (
    <div>
      <style>{`
        .tr-monthly-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 20px;
        }
        .tr-monthly-card {
          background: var(--card-bg, #ffffff);
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 18px 20px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .tr-monthly-card-label {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          color: var(--text-light, #6b7280);
        }
        .tr-monthly-card-value {
          font-size: 24px;
          font-weight: 800;
          line-height: 1.2;
          color: #103b26;
        }
        .tr-monthly-card-sub {
          font-size: 12px;
          color: var(--text-light, #6b7280);
        }
        .tr-badge.reversed {
          background: #fee2e2;
          color: #b91c1c;
        }
        .tr-btn-warn {
          background: #fef3c7;
          color: #92400e;
          border: 1px solid #fcd34d;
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
        .tr-btn-warn:hover {
          background: #fde68a;
        }
      `}</style>

      <header className="tr-header">
        <div className="tr-subtitle">Cashflow &amp; Ledgers</div>
        <h1 className="tr-title">Payments &amp; Expenses</h1>
      </header>

      {/* SUMMARY & BALANCE CARDS ABOVE MAIN SECTION */}
      <div className="tr-monthly-cards">
        <div className="tr-monthly-card">
          <span className="tr-monthly-card-label">Cash on Hand</span>
          <span className="tr-monthly-card-value tr-amount-in">
            {formatPrice(liquidityTotals.cashOnHand)}
          </span>
          <span className="tr-monthly-card-sub">
            1 account · Physical cash
          </span>
        </div>
        <div className="tr-monthly-card">
          <span className="tr-monthly-card-label">Cash in Bank</span>
          <span className="tr-monthly-card-value">
            {formatPrice(liquidityTotals.cashInBank)}
          </span>
          <span className="tr-monthly-card-sub">
            {liquidityTotals.cashInBankCount}{' '}
            {liquidityTotals.cashInBankCount === 1 ? 'account' : 'accounts'} · Bank &amp; digital
          </span>
        </div>
        <div className="tr-monthly-card">
          <span className="tr-monthly-card-label">Monthly Total Payments</span>
          <span className="tr-monthly-card-value tr-amount-in">
            {formatPrice(monthlyTotals.totalPayments)}
          </span>
          <span className="tr-monthly-card-sub">
            {monthlyTotals.monthLabel} · Excludes reversed payments
          </span>
        </div>
        <div className="tr-monthly-card">
          <span className="tr-monthly-card-label">Monthly Total Expenses</span>
          <span className="tr-monthly-card-value tr-amount-out">
            {formatPrice(monthlyTotals.totalExpenses)}
          </span>
          <span className="tr-monthly-card-sub">
            {monthlyTotals.monthLabel} · Recorded expenses
          </span>
        </div>
      </div>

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
                placeholder="Search ID, sale, client, category, status, ref..."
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
                Status / Type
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
          </div>
        </div>

        <div className="tr-table-wrapper">
          <table className="tr-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Status / Type</th>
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
                  const badgeClass = entry.isReversed
                    ? 'reversed'
                    : isPayment
                      ? 'payment'
                      : 'expense';
                  return (
                    <tr key={entry.uid}>
                      <td>{entry.code}</td>
                      <td>
                        <span className={`tr-badge ${badgeClass}`}>
                          {entry.statusLabel}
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
                      <td
                        className={
                          entry.isReversed
                            ? 'tr-amount-out'
                            : isPayment
                              ? 'tr-amount-in'
                              : 'tr-amount-out'
                        }
                      >
                        {isPayment ? '+' : '-'}
                        {formatPrice(entry.amount)}
                      </td>
                      <td>
                        {isPayment && !entry.isReversed ? (
                          <button
                            type="button"
                            className="tr-btn-warn"
                            onClick={() => openReversePaymentModal(entry)}
                            title="Reverse Payment"
                          >
                            <RotateCcwIcon />
                            <span>Reverse</span>
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>
                            —
                          </span>
                        )}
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
                    onChange={(e) => setPaymentSaleId(e.target.value)}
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
                    <label className="tr-form-label">Account</label>
                    <select
                      name="account_id"
                      className="tr-form-select"
                      required={accounts.length > 0}
                    >
                      <option value="">Select Account...</option>
                      {accounts.map((acc) => {
                        const accId = acc.id ?? acc.account_id;
                        return (
                          <option key={accId} value={accId}>
                            {acc.account_name || acc.name || `Account #${accId}`}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Payment Method</label>
                    <select name="payment_method" className="tr-form-select" required>
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Check">Check</option>
                      <option value="GCash">GCash</option>
                    </select>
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

      {/* REVERSE PAYMENT MODAL */}
      {modalType === 'reverse_payment' && reverseTarget && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Reverse Payment ({reverseTarget.code})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleConfirmReversePayment}>
              <div className="tr-modal-body">
                <p style={{ marginTop: 0, fontSize: '14px' }}>
                  Reverse <strong>{formatPrice(reverseTarget.amount)}</strong> for{' '}
                  <strong>
                    {reverseTarget.saleCode} · {reverseTarget.clientName}
                  </strong>
                  ?
                </p>
                <div className="tr-form-group">
                  <label className="tr-form-label">Reason for Reversal</label>
                  <input
                    type="text"
                    required
                    className="tr-form-input"
                    placeholder="e.g. Bounced check / duplicate entry"
                    value={reverseReason}
                    onChange={(e) => setReverseReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-danger">
                  Confirm Reversal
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
                      <select
                        name="category"
                        required
                        className="tr-form-select"
                        defaultValue=""
                      >
                      <option value="" disabled>Select Category...</option>
                      <option value="salary">Salary</option>
                      <option value="commission">Commission</option>
                      <option value="operational">Operational</option>
                    </select>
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
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Account</label>
                    <select
                      name="account_id"
                      className="tr-form-select"
                      required={accounts.length > 0}
                    >
                      <option value="">Select Account...</option>
                      {accounts.map((acc) => {
                        const accId = acc.id ?? acc.account_id;
                        return (
                          <option key={accId} value={accId}>
                            {acc.account_name || acc.name || `Account #${accId}`}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Recorded By / Staff</label>
                    <select name="staff_id" className="tr-form-select">
                      <option value="">-- Select Staff (Optional) --</option>
                      {staffList.map((s) => {
                        const sId = s.id ?? s.staff_id;
                        return (
                          <option key={sId} value={sId}>
                            {s.full_name || s.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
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