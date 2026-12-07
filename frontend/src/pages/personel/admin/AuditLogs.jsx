// src/pages/admin/AuditLogs.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import axiosClient from '../../../api/axiosClient';
import {
  formatTimestamp,
  extractRows,
  formatPlainTextBlock,
  normalizeAuditRow,
  getApiError,
} from '../../../utils/adminHelpers';

const PAGE_SIZE = 10;

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function AuditLogs() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingAudit, setLoadingAudit] = useState(true);
  const [auditError, setAuditError] = useState('');
  const [auditDateFilter, setAuditDateFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [selectedAuditLog, setSelectedAuditLog] = useState(null);

  const loadAuditLogs = useCallback(async () => {
    setLoadingAudit(true);
    setAuditError('');
    try {
      const res = await axiosClient
        .get('/admin/audit-logs')
        .catch(() => axiosClient.get('/audit-logs'));
      const rows = extractRows(res?.data).map(normalizeAuditRow);
      setAuditLogs(rows);
      setAuditPage(1);
    } catch (err) {
      setAuditError(getApiError(err, 'Failed to load audit logs.'));
      setAuditLogs([]);
      setAuditPage(1);
    } finally {
      setLoadingAudit(false);
    }
  }, []);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  const actionOptions = useMemo(() => {
    const unique = new Set(
      auditLogs.map((log) => String(log.action || '').trim()).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [auditLogs]);

  const userOptions = useMemo(() => {
    const unique = new Set(
      auditLogs.map((log) => String(log.actor || '').trim()).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [auditLogs]);

  const hasActiveFilters = Boolean(auditDateFilter || actionFilter || userFilter);

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (auditDateFilter && log.dateKey !== auditDateFilter) return false;
      if (actionFilter && String(log.action || '').trim() !== actionFilter) return false;
      if (userFilter && String(log.actor || '').trim() !== userFilter) return false;
      return true;
    });
  }, [auditLogs, auditDateFilter, actionFilter, userFilter]);

  const totalAuditPages = Math.max(1, Math.ceil(filteredAuditLogs.length / PAGE_SIZE));
  const safeAuditPage = Math.min(auditPage, totalAuditPages);

  const paginatedAuditLogs = useMemo(() => {
    const start = (safeAuditPage - 1) * PAGE_SIZE;
    return filteredAuditLogs.slice(start, start + PAGE_SIZE);
  }, [filteredAuditLogs, safeAuditPage]);

  const clearAllFilters = () => {
    setAuditDateFilter('');
    setActionFilter('');
    setUserFilter('');
    setAuditPage(1);
  };

  return (
    <>
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Admin Workspace</div>
          <h1 className="ad-title">System Audit Log</h1>
        </div>
        <button
          type="button"
          className="ad-btn-outline"
          onClick={loadAuditLogs}
          disabled={loadingAudit}
        >
          {loadingAudit ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="ad-section-card" aria-label="System Audit Log">
        {auditError && (
          <div className="ad-banner error" role="alert">
            {auditError}
          </div>
        )}

        <div className="ad-audit-toolbar">
          <div className="ad-audit-date-group">
            <label htmlFor="auditDateSearch" className="ad-form-label" style={{ margin: 0 }}>
              Date:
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

            <label htmlFor="auditActionFilter" className="ad-form-label" style={{ margin: 0 }}>
              Action:
            </label>
            <select
              id="auditActionFilter"
              className="ad-select ad-audit-date-input"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setAuditPage(1);
              }}
            >
              <option value="">All Actions</option>
              {actionOptions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            <label htmlFor="auditUserFilter" className="ad-form-label" style={{ margin: 0 }}>
              User:
            </label>
            <select
              id="auditUserFilter"
              className="ad-select ad-audit-date-input"
              value={userFilter}
              onChange={(e) => {
                setUserFilter(e.target.value);
                setAuditPage(1);
              }}
            >
              <option value="">All Users</option>
              {userOptions.map((usr) => (
                <option key={usr} value={usr}>
                  {usr}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="ad-btn-neutral"
                onClick={clearAllFilters}
              >
                Clear Filters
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
                  <td colSpan="5" className="ad-empty">
                    Loading audit logs…
                  </td>
                </tr>
              ) : paginatedAuditLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="ad-empty">
                    {hasActiveFilters
                      ? 'No audit log entries match the selected filters.'
                      : 'No committed changes recorded yet.'}
                  </td>
                </tr>
              ) : (
                paginatedAuditLogs.map((log, idx) => (
                  <tr key={log.id ?? idx}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatTimestamp(log.timestamp)}</td>
                    <td style={{ fontWeight: 600 }}>{log.actor}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{log.action}</td>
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
              Showing {(safeAuditPage - 1) * PAGE_SIZE + 1}–
              {Math.min(safeAuditPage * PAGE_SIZE, filteredAuditLogs.length)} of{' '}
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
      </section>

      {selectedAuditLog && (
        <div className="ad-modal-overlay" onClick={() => setSelectedAuditLog(null)}>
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
                <span className="ad-form-label">Action &amp; Target</span>
                <div>
                  {selectedAuditLog.action} · {selectedAuditLog.target}
                </div>
              </div>
              <div className="ad-form-group">
                <span className="ad-form-label">Details</span>
                <div className="ad-plain-box">
                  {formatPlainTextBlock(
                    selectedAuditLog.newData ??
                      selectedAuditLog.changedFields ??
                      selectedAuditLog.oldData ??
                      selectedAuditLog.plainDetails
                  )}
                </div>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={() => setSelectedAuditLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}