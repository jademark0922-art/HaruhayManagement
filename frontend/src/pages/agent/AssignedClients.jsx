// src/pages/agent/AssignedClients.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import { extractList } from '../../utils/agentHelpers';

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
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginTop: '16px',
          paddingTop: '16px',
          borderTop: '1px solid #f3f4f6',
        }}
      >
        <span className="ad-showing-text">
          Showing <b>{start}–{end}</b> of <b>{filteredClients.length}</b> (Page <b>{safePage}</b> of{' '}
          <b>{totalPages}</b>)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
                className={isActive ? 'ad-btn-primary' : 'ad-btn-outline'}
                style={{ minWidth: '36px', justifyContent: 'center' }}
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
    <div className="agent-dashboard-wrapper">
      <style>{`
        .agent-dashboard-wrapper,
        .agent-dashboard-wrapper * {
          box-sizing: border-box;
        }

        .agent-dashboard-wrapper {
          --primary: #118249;
          --gold: #b8934a;
          --bg: #f4f8f0;
          --card-bg: #ffffff;
          --text-dark: #1f2937;
          --text-light: #6b7280;
          background-color: var(--bg);
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
          color: var(--text-dark);
        }

        .ad-main {
          max-width: 1280px;
          margin: 0 auto;
          padding: 32px 24px;
        }

        .ad-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 24px;
          flex-wrap: wrap;
          gap: 16px;
          text-align: left;
        }
        .ad-subtitle {
          font-size: 13px;
          font-weight: 700;
          color: #8e9983;
          letter-spacing: 0.5px;
          text-transform: uppercase;
          margin-bottom: 4px;
          text-align: left;
        }
        .ad-title {
          font-size: 28px;
          font-weight: 800;
          color: var(--primary);
          margin: 0;
          text-align: left;
        }

        .ad-input-wrapper {
          display: flex;
          align-items: center;
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 0 12px;
          width: 100%;
          height: 40px;
        }
        .ad-input-wrapper svg {
          flex-shrink: 0;
        }
        .ad-input-wrapper input {
          border: none;
          background: transparent;
          padding: 8px 10px;
          width: 100%;
          font-family: inherit;
          font-size: 14px;
          color: var(--text-dark);
          outline: none;
        }
        .ad-input-wrapper input::placeholder {
          color: #9ca3af;
          opacity: 1;
        }

        .ad-showing-text {
          font-size: 14px;
          color: var(--text-light);
        }

        .ad-btn-outline {
          background: white;
          border: 1px solid #dce2d7;
          color: var(--primary);
          padding: 8px 14px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 0.2s;
        }
        .ad-btn-outline:hover {
          background: #eaf2e6;
        }
        .ad-btn-outline:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .ad-btn-primary {
          background: var(--primary);
          color: white;
          border: none;
          padding: 8px 14px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 0.2s;
        }
        .ad-btn-primary:hover {
          background: #0d693a;
        }
        .ad-btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .ad-section {
          margin-top: 24px;
          text-align: left;
        }
        .ad-section-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
          border: 1px solid #e5e7eb;
        }
        .ad-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 16px;
          border-bottom: 1px solid #f3f4f6;
          flex-wrap: wrap;
          gap: 12px;
        }
        .ad-section-title-group {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .ad-section-title {
          font-size: 18px;
          font-weight: 700;
          color: var(--text-dark);
          margin: 0;
        }
        .ad-section-count {
          background: #eaf2e6;
          color: var(--primary);
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
        }
        .ad-section-search {
          max-width: 280px;
          height: 38px;
        }
        .ad-section-empty {
          padding: 36px 16px;
          text-align: center;
          color: var(--text-light);
          background: #f9fafb;
          border: 1px dashed #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
        }

        .ad-table-wrapper {
          background: var(--card-bg);
          border-radius: 8px;
          overflow-x: auto;
          border: 1px solid #e5e7eb;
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
          border-bottom: 1px solid #e5e7eb;
          white-space: nowrap;
        }
        .ad-table td {
          padding: 12px 16px;
          font-size: 14px;
          color: var(--text-dark);
          border-bottom: 1px solid #f3f4f6;
          vertical-align: middle;
        }
        .ad-table tr:last-child td {
          border-bottom: none;
        }
        .ad-table tbody tr:hover {
          background: #f9fafb;
        }

        @media (max-width: 768px) {
          .ad-main {
            padding: 24px 16px;
          }
          .ad-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }
          .ad-title {
            font-size: 24px;
          }
          .ad-section-search {
            max-width: 100%;
          }
        }
      `}</style>

      <main className="ad-main">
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
          <div
            style={{
              padding: '16px',
              marginBottom: '20px',
              color: '#dc2626',
              background: '#fee2e2',
              borderRadius: '8px',
            }}
          >
            {error}
          </div>
        )}

        <section className="ad-section" style={{ marginTop: 0 }}>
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
                          <td style={{ fontWeight: 600 }}>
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
      </main>
    </div>
  );
}