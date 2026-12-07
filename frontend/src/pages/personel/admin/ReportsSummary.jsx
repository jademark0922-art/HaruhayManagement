// src/pages/admin/ReportsSummary.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import axiosClient from '../../../api/axiosClient';
import { formatCurrency, extractRows } from '../../../utils/adminHelpers';

const ChartIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const getSalesCount = (row) =>
  Number(row.total_sales ?? row.properties_sold ?? row.sales_count ?? row.count ?? 0);

const getCommissionValue = (row) =>
  Number(row.total_commission ?? row.commission ?? 0);

const isArchivedOrDeleted = (record) => {
  if (!record || typeof record !== 'object') return false;
  if (record.is_archived === true || record.archived === true) return true;
  if (record.is_deleted === true || record.deleted === true) return true;
  if (record.deleted_at || record.archived_at) return true;
  const status = String(record.status ?? record.agent_status ?? '').trim().toLowerCase();
  return ['archived', 'deleted', 'inactive', 'removed'].includes(status);
};

function SalesTrendChart({ rows = [] }) {
  const maxVal = useMemo(
    () => Math.max(1, ...rows.map((r) => Number(r.total_revenue ?? r.properties_sold ?? 0))),
    [rows]
  );

  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title">
          <ChartIcon /> Monthly Sales Trend
        </h3>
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

function AgentLeaderboard({ rows = [] }) {
  const [sortBy, setSortBy] = useState('commission'); // 'commission' | 'sales'

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const valA = sortBy === 'sales' ? getSalesCount(a) : getCommissionValue(a);
      const valB = sortBy === 'sales' ? getSalesCount(b) : getCommissionValue(b);
      if (valA === valB) {
        return String(a.agent_name || a.name || '').localeCompare(
          String(b.agent_name || b.name || '')
        );
      }
      return valB - valA;
    });
    return copy;
  }, [rows, sortBy]);

  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head" style={{ gap: 8, flexWrap: 'wrap' }}>
        <h3 className="ad-panel-title">Agent Leaderboard</h3>
        <select
          aria-label="Sort agent leaderboard"
          className="ad-select ad-audit-date-input"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="commission">Highest Commission</option>
          <option value="sales">Highest # of Sales</option>
        </select>
      </div>
      {sortedRows.length === 0 ? (
        <div className="ad-empty">No active agent commission data yet.</div>
      ) : (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Agent</th>
                <th># of Sales</th>
                <th>Commission</th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row, idx) => {
                const salesCount = getSalesCount(row);
                const commission = getCommissionValue(row);
                return (
                  <tr key={row.agent_id ?? row.id ?? idx}>
                    <td>{idx + 1}</td>
                    <td style={{ fontWeight: 600 }}>{row.agent_name || row.name}</td>
                    <td style={{ fontWeight: 600 }}>{salesCount.toLocaleString('en-PH')}</td>
                    <td style={{ fontWeight: 700, color: '#118249' }}>
                      {formatCurrency(commission)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CashBalanceChart({ rows = [] }) {
  return (
    <div className="ad-panel-card">
      <div className="ad-panel-head">
        <h3 className="ad-panel-title">Cash &amp; Account Balances</h3>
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

function ExpenseBreakdownChart({ expenses = [] }) {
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

export default function ReportsSummary() {
  const [salesTrend, setSalesTrend] = useState([]);
  const [agentCommissions, setAgentCommissions] = useState([]);
  const [ledgerBalances, setLedgerBalances] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const [salesRes, commRes, agentsRes, archivedAgentsRes, balRes, expRes] =
      await Promise.allSettled([
        axiosClient.get('/reports/monthly-sales'),
        axiosClient.get('/reports/agent-commissions'),
        axiosClient.get('/agents'),
        axiosClient.get('/agents/archived'),
        axiosClient.get('/ledger/balances'),
        axiosClient.get('/expenses'),
      ]);

    if (salesRes.status === 'fulfilled') setSalesTrend(extractRows(salesRes.value.data));

    if (commRes.status === 'fulfilled') {
      const rawComm = extractRows(commRes.value.data);
      const activeAgentsList =
        agentsRes.status === 'fulfilled'
          ? extractRows(agentsRes.value.data).filter((a) => !isArchivedOrDeleted(a))
          : [];
      const archivedAgentsList =
        archivedAgentsRes.status === 'fulfilled'
          ? extractRows(archivedAgentsRes.value.data)
          : [];

      const archivedIds = new Set(
        archivedAgentsList
          .map((a) => String(a.agent_id ?? a.id ?? '').trim())
          .filter(Boolean)
      );
      const activeIds = new Set(
        activeAgentsList
          .map((a) => String(a.agent_id ?? a.id ?? '').trim())
          .filter(Boolean)
      );

      const filteredComm = rawComm.filter((row) => {
        if (isArchivedOrDeleted(row)) return false;
        const id = String(row.agent_id ?? row.id ?? '').trim();
        if (id && archivedIds.has(id)) return false;
        if (activeIds.size > 0 && id && !activeIds.has(id)) return false;
        return true;
      });

      setAgentCommissions(filteredComm);
    }

    if (balRes.status === 'fulfilled') setLedgerBalances(extractRows(balRes.value.data));
    if (expRes.status === 'fulfilled') setExpenses(extractRows(expRes.value.data));
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <>
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Admin Workspace</div>
          <h1 className="ad-title">Reports &amp; Summary</h1>
        </div>
        <button type="button" className="ad-btn-outline" onClick={loadReports} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh Reports'}
        </button>
      </header>

      <section className="ad-section-card" aria-label="Reports and Charts">
        <div className="ad-charts-grid">
          <SalesTrendChart rows={salesTrend} />
          <AgentLeaderboard rows={agentCommissions} />
          <CashBalanceChart rows={ledgerBalances} />
          <ExpenseBreakdownChart expenses={expenses} />
        </div>
      </section>
    </>
  );
}