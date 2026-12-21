// src/pages/agent/AssignedClients.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import { extractList } from '../../utils/agentHelpers';
import '../../styles/layout.css';
import '../../styles/agent.css';

const ITEMS_PER_PAGE = 10;

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export default function AssignedClients() {
  const [assignedClients, setAssignedClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [clientSearch, setClientSearch] = useState('');
  const [clientPage, setClientPage] = useState(1);

  const fetchAssignedClients = useCallback(async () => {
    try {
      setLoading(true);
      const meRes = await axiosClient.get('/agents/me');
      const meData = meRes?.data?.data ?? meRes?.data ?? {};

      const clientsList = Array.isArray(meData.clients)
        ? meData.clients
        : Array.isArray(meData.assigned_clients)
        ? meData.assigned_clients
        : extractList({ data: meData.clients });

      setAssignedClients(Array.isArray(clientsList) ? clientsList : []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch assigned clients:', err);
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Failed to load assigned clients.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignedClients();
  }, [fetchAssignedClients]);

  useEffect(() => {
    setClientPage(1);
  }, [clientSearch]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return assignedClients;
    return assignedClients.filter((client, idx) => {
      const idCode = `cl-${String(client.id ?? idx + 1).padStart(4, '0')}`;
      const name = String(client.full_name || client.name || '').toLowerCase();
      const contact = String(client.contact_no || '').toLowerCase();
      const address = String(client.address || '').toLowerCase();
      return (
        idCode.includes(q) ||
        name.includes(q) ||
        contact.includes(q) ||
        address.includes(q)
      );
    });
  }, [assignedClients, clientSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / ITEMS_PER_PAGE));
  const safePage = Math.min(clientPage, totalPages);
  const paginatedClients = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredClients.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredClients, safePage]);

  const renderPagination = () => {
    if (loading || filteredClients.length <= ITEMS_PER_PAGE) return null;
    const start = (safePage - 1) * ITEMS_PER_PAGE + 1;
    const end = Math.min(safePage * ITEMS_PER_PAGE, filteredClients.length);

    return (
      <div
        aria-label="Assigned clients pagination"
        className="ag-pagination-bar table-footer"
      >
        <span className="ad-showing-text">
          Showing <b>{start}–{end}</b> of <b>{filteredClients.length}</b> (Page <b>{safePage}</b> of{' '}
          <b>{totalPages}</b>)
        </span>
        <div className="ag-pagination-buttons">
          <button
            type="button"
            className="ad-btn-outline"
            disabled={safePage <= 1}
            onClick={() => setClientPage((prev) => Math.max(1, prev - 1))}
          >
            <ChevronLeftIcon />
            <span>Previous</span>
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
            const isActive = pageNum === safePage;
            return (
              <button
                key={pageNum}
                type="button"
                className={isActive ? 'ad-btn-primary ad-btn-page' : 'ad-btn-outline ad-btn-page'}
                onClick={() => setClientPage(pageNum)}
                aria-current={isActive ? 'page' : undefined}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            type="button"
            className="ad-btn-outline"
            disabled={safePage >= totalPages}
            onClick={() => setClientPage((prev) => Math.min(totalPages, prev + 1))}
          >
            <span>Next</span>
            <ChevronRightIcon />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="agent-dashboard-wrapper ag-page-wrapper">
      <div className="ad-main">
        <header className="ad-header">
          <div>
            <div className="ad-subtitle">Agent Workspace</div>
            <h1 className="ad-title">Assigned Clients</h1>
          </div>
          <button
            type="button"
            className="ad-btn-outline"
            onClick={() => {
              setClientPage(1);
              fetchAssignedClients();
            }}
          >
            Refresh
          </button>
        </header>

        {error && (
          <div className="ag-alert-error">
            {error}
          </div>
        )}

        <section className="ad-section compact-top">
          <div className="ad-section-card">
            <div className="ad-section-header">
              <div className="ad-section-title-group">
                <h2 className="ad-section-title">Assigned Clients</h2>
                <span className="ad-section-count">{filteredClients.length}</span>
              </div>
              <div className="ad-input-wrapper ad-section-search">
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Search assigned clients..."
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="ad-section-empty">Loading assigned clients...</div>
            ) : paginatedClients.length === 0 ? (
              <div className="ad-section-empty">
                {clientSearch.trim()
                  ? 'No assigned clients match your search.'
                  : 'No clients currently assigned to you.'}
              </div>
            ) : (
              <>
                <div className="ad-table-wrapper">
                  <table className="ad-table">
                    <thead>
                      <tr>
                        <th>Client ID</th>
                        <th>Full Name</th>
                        <th>Contact No.</th>
                        <th>Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedClients.map((client, idx) => (
                        <tr key={client.id ?? idx}>
                          <td>CL-{String(client.id ?? idx + 1).padStart(4, '0')}</td>
                          <td className="ag-cell-strong">
                            {client.full_name || client.name || '—'}
                          </td>
                          <td>{client.contact_no || '—'}</td>
                          <td>{client.address || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {renderPagination()}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}