// src/pages/treasurer/ClientsAgents.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';
import { extractList, formatApiError } from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
);
const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);
const KeyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const PAGE_SIZE = 10;

const parseName = (full = '') => {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { first: parts[0] || '', mi: '', last: '' };
  const last = parts.pop();
  let mi = '';
  if (parts.length >= 2 && /^[A-Za-z]\.?$/.test(parts[parts.length - 1])) {
    mi = parts.pop().replace('.', '');
  }
  return { first: parts.join(' '), mi, last };
};

const buildName = (first, mi, last) => {
  const initial = mi.trim() ? `${mi.trim().toUpperCase()}.` : '';
  return [first.trim(), initial, last.trim()].filter(Boolean).join(' ');
};

const digitsOnly = (e) => {
  e.target.value = e.target.value.replace(/\D/g, '');
};

const utf8ByteLength = (value) => {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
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

export default function ClientsAgents() {
  const { role } = useAuth();
  const isAdmin = String(role || '').toLowerCase() === 'admin';

  const [clients, setClients] = useState([]);
  const [archivedClients, setArchivedClients] = useState([]);
  const [agents, setAgents] = useState([]);
  const [archivedAgents, setArchivedAgents] = useState([]);
  const [activeTab, setActiveTab] = useState('clients'); // 'clients' | 'agents'
  const [search, setSearch] = useState('');

  const [clientsPage, setClientsPage] = useState(1);
  const [agentsPage, setAgentsPage] = useState(1);
  const [archivedClientsPage, setArchivedClientsPage] = useState(1);
  const [archivedAgentsPage, setArchivedAgentsPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null); // 'client' | 'editAgent' | 'password' | 'archived_clients' | 'archived_agents'
  const [editingClient, setEditingClient] = useState(null);
  const [editingAgent, setEditingAgent] = useState(null);
  const [savingAgent, setSavingAgent] = useState(false);

  const [passwordAgent, setPasswordAgent] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const fetchClientsAndAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [clientsRes, archivedClientsRes, agentsRes, archivedAgentsRes] = await Promise.all([
        axiosClient.get('/clients'),
        axiosClient.get('/clients/archived').catch(() => ({ data: [] })),
        axiosClient.get('/agents'),
        axiosClient.get('/agents/archived').catch(() => ({ data: [] })),
      ]);
      setClients(extractList(clientsRes));
      setArchivedClients(extractList(archivedClientsRes));
      setAgents(extractList(agentsRes));
      setArchivedAgents(extractList(archivedAgentsRes));
    } catch (err) {
      setError(formatApiError(err, 'Failed to load clients and agents.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClientsAndAgents();
  }, [fetchClientsAndAgents]);

  useEffect(() => {
    setClientsPage(1);
    setAgentsPage(1);
  }, [search]);

  const closeModal = () => {
    setModalType(null);
    setEditingClient(null);
    setEditingAgent(null);
    setPasswordAgent(null);
    setNewPassword('');
    setConfirmPassword('');
  };

  const openEditAgentModal = (agent) => {
    if (!isAdmin) return;
    setEditingAgent(agent);
    setModalType('editAgent');
  };

  const openPasswordModal = (agent) => {
    if (!isAdmin) return;
    setPasswordAgent(agent);
    setNewPassword('');
    setConfirmPassword('');
    setModalType('password');
  };

  const getAssignedAgentName = useCallback(
    (client) => {
      const assignedAgent = agents.find(
        (a) => Number(a.id) === Number(client.assigned_agent_id)
      );
      return assignedAgent?.name || client.agent_name || 'Unassigned';
    },
    [agents]
  );

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((client) => {
      const idCode = `cl-${String(client.id ?? '').padStart(4, '0')}`;
      const agentName = getAssignedAgentName(client);
      return (
        idCode.includes(q) ||
        String(client.id ?? '').toLowerCase().includes(q) ||
        String(client.full_name || client.name || '').toLowerCase().includes(q) ||
        String(client.contact_no || '').toLowerCase().includes(q) ||
        String(client.address || '').toLowerCase().includes(q) ||
        String(agentName).toLowerCase().includes(q)
      );
    });
  }, [clients, getAssignedAgentName, search]);

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((agent) => {
      const idCode = `ag-${String(agent.id ?? '').padStart(4, '0')}`;
      return (
        idCode.includes(q) ||
        String(agent.id ?? '').toLowerCase().includes(q) ||
        String(agent.name || '').toLowerCase().includes(q) ||
        String(agent.contact_no || '').toLowerCase().includes(q) ||
        String(agent.address || '').toLowerCase().includes(q)
      );
    });
  }, [agents, search]);

  const paginatedClients = usePagination(filteredClients, clientsPage, setClientsPage, PAGE_SIZE);
  const paginatedAgents = usePagination(filteredAgents, agentsPage, setAgentsPage, PAGE_SIZE);
  const paginatedArchivedClients = usePagination(
    archivedClients,
    archivedClientsPage,
    setArchivedClientsPage,
    PAGE_SIZE
  );
  const paginatedArchivedAgents = usePagination(
    archivedAgents,
    archivedAgentsPage,
    setArchivedAgentsPage,
    PAGE_SIZE
  );

  const handleSaveClient = async (e) => {
    e.preventDefault();
    const form = e.target;
    const agentIdValue = form.assigned_agent_id.value;
    const parsedAgentId = agentIdValue ? parseInt(agentIdValue, 10) : null;
    const fullName = buildName(
      form.first_name.value,
      form.middle_initial.value,
      form.last_name.value
    );

    const payload = {
      full_name: fullName,
      contact_no: form.contact_no.value,
      address: form.address.value,
      assigned_agent_id: parsedAgentId,
    };

    try {
      if (editingClient) {
        await axiosClient.put(`/clients/${editingClient.id}`, payload);
      } else {
        await axiosClient.post('/clients', payload);
      }
      closeModal();
      fetchClientsAndAgents();
    } catch (err) {
      showNotice('Error Saving Client', formatApiError(err, 'Unable to save client.'));
    }
  };

  const handleSaveAgent = async (e) => {
    e.preventDefault();
    if (!isAdmin || !editingAgent) return;

    const form = e.target;
    const payload = {
      name: form.name.value.trim(),
      contact_no: form.contact_no.value.trim(),
      address: form.address.value.trim(),
    };

    setSavingAgent(true);
    try {
      await axiosClient.put(`/agents/${editingAgent.id}`, payload);
      closeModal();
      await fetchClientsAndAgents();
      showNotice('Agent Updated', `Agent ${payload.name} updated successfully.`);
    } catch (err) {
      showNotice('Error Updating Agent', formatApiError(err, 'Failed to update agent.'));
    } finally {
      setSavingAgent(false);
    }
  };

  const handleSetPassword = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    const agentId = passwordAgent ? String(passwordAgent.id).trim() : '';
    if (!agentId) {
      showNotice('Error Changing Password', 'No agent selected.');
      return;
    }
    if (newPassword.length < 8 || utf8ByteLength(newPassword) > 72) {
      showNotice(
        'Invalid Password',
        'Password must be between 8 and 72 characters.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice('Password Mismatch', 'Passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await axiosClient.put(`/agents/${agentId}/password`, { password: newPassword });
      const label = passwordAgent?.name || `Agent #${agentId}`;
      setNewPassword('');
      setConfirmPassword('');
      closeModal();
      showNotice('Password Updated', `Password updated for ${label}.`);
    } catch (err) {
      showNotice(
        'Error Changing Password',
        formatApiError(err, 'Failed to set agent password.')
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleArchiveClient = (client) => {
    const label = client.full_name || client.name || `Client #${client.id}`;
    askConfirm(
      'Archive Client',
      `Are you sure you want to archive ${label}?`,
      async () => {
        try {
          await axiosClient.put(`/clients/${client.id}/archive`);
          fetchClientsAndAgents();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive client.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreClient = async (clientId) => {
    try {
      await axiosClient
        .put(`/clients/${clientId}/restore`)
        .catch(() => axiosClient.put('/clients/restore', { client_id: clientId }));
      fetchClientsAndAgents();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore client.'));
    }
  };

  const handleArchiveAgent = (agent) => {
    const label = agent.name || `Agent #${agent.id}`;
    askConfirm(
      'Archive Agent',
      `Are you sure you want to archive ${label}?`,
      async () => {
        try {
          await axiosClient.put(`/agents/${agent.id}/archive`);
          if (passwordAgent && String(passwordAgent.id) === String(agent.id)) {
            setPasswordAgent(null);
          }
          fetchClientsAndAgents();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive agent.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreAgent = async (agentId) => {
    try {
      await axiosClient
        .put(`/agents/${agentId}/restore`)
        .catch(() => axiosClient.put('/agents/restore', { agent_id: agentId }));
      fetchClientsAndAgents();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore agent.'));
    }
  };

  const parsedName = editingClient
    ? parseName(editingClient.full_name || editingClient.name)
    : { first: '', mi: '', last: '' };

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Directory Management</div>
        <h1 className="tr-title">Clients &amp; Agents</h1>
      </header>

      {error && (
        <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {/* TOP CONTROLS: ADD CLIENT, SEARCH BAR, ARCHIVED MODALS */}
      <div className="tr-panel-card" style={{ marginBottom: '20px' }}>
        <div className="tr-section-title">
          <span>Clients &amp; Agents Directory</span>
          <div className="tr-btn-group">
            <button
              type="button"
              className="tr-btn-primary"
              onClick={() => {
                setEditingClient(null);
                setModalType('client');
              }}
            >
              + Add New Client
            </button>
          </div>
        </div>

        <div className="tr-toolbar" style={{ marginBottom: 0 }}>
          <div className="tr-toolbar-left">
            <div className="tr-search-input-wrapper">
              <SearchIcon />
              <input
                type="text"
                placeholder={
                  activeTab === 'clients'
                    ? 'Search clients by ID, name, contact, address, or agent...'
                    : 'Search agents by ID, name, contact, or address...'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="tr-clear-search"
                  onClick={() => setSearch('')}
                  title="Clear search"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <div className="tr-toolbar-right">
            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setArchivedClientsPage(1);
                setModalType('archived_clients');
              }}
            >
              <ArchiveIcon />
              <span>Archived Clients ({archivedClients.length})</span>
            </button>
            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setArchivedAgentsPage(1);
                setModalType('archived_agents');
              }}
            >
              <ArchiveIcon />
              <span>Archived Agents ({archivedAgents.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* DIRECTORY TABS & ACTIVE LIST */}
      <div className="tr-panel-card">
        <div
          role="tablist"
          aria-label="Directory tabs"
          style={{
            display: 'flex',
            gap: '8px',
            borderBottom: '1px solid var(--border-color, #e5e7eb)',
            paddingBottom: '12px',
            marginBottom: '20px',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clients'}
            className={activeTab === 'clients' ? 'tr-btn-primary' : 'tr-btn-outline'}
            onClick={() => setActiveTab('clients')}
          >
            Clients ({filteredClients.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'agents'}
            className={activeTab === 'agents' ? 'tr-btn-primary' : 'tr-btn-outline'}
            onClick={() => setActiveTab('agents')}
          >
            Agents ({filteredAgents.length})
          </button>
        </div>

        {activeTab === 'clients' ? (
          <>
            <div className="tr-section-title">
              <span>Clients List</span>
            </div>

            <div className="tr-table-wrapper">
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Client ID</th>
                    <th>Full Name</th>
                    <th>Contact</th>
                    <th>Address</th>
                    <th>Assigned Agent</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        Loading...
                      </td>
                    </tr>
                  ) : paginatedClients.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>
                        No clients found.
                      </td>
                    </tr>
                  ) : (
                    paginatedClients.pageItems.map((client) => (
                      <tr key={client.id}>
                        <td>CL-{String(client.id).padStart(4, '0')}</td>
                        <td style={{ fontWeight: 600 }}>
                          {client.full_name || client.name || '—'}
                        </td>
                        <td>{client.contact_no || '—'}</td>
                        <td>{client.address || '—'}</td>
                        <td>{getAssignedAgentName(client)}</td>
                        <td>
                          <div className="tr-btn-group">
                            <button
                              type="button"
                              className="tr-btn-neutral"
                              onClick={() => {
                                setEditingClient(client);
                                setModalType('client');
                              }}
                              title="Edit Client"
                            >
                              <EditIcon />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="tr-btn-danger"
                              onClick={() => handleArchiveClient(client)}
                              title="Archive Client"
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
            {!loading && (
              <PaginationBar
                pagination={paginatedClients}
                onPageChange={setClientsPage}
                label="clients"
              />
            )}
          </>
        ) : (
          <>
            <div className="tr-section-title">
              <span>Agents List</span>
            </div>

            <div className="tr-table-wrapper">
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Agent ID</th>
                    <th>Full Name</th>
                    <th>Contact</th>
                    <th>Address</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center' }}>
                        Loading...
                      </td>
                    </tr>
                  ) : paginatedAgents.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center' }}>
                        No approved agents found.
                      </td>
                    </tr>
                  ) : (
                    paginatedAgents.pageItems.map((agent) => (
                      <tr key={agent.id}>
                        <td>AG-{String(agent.id).padStart(4, '0')}</td>
                        <td style={{ fontWeight: 600 }}>{agent.name || '—'}</td>
                        <td>{agent.contact_no || 'N/A'}</td>
                        <td>{agent.address || '—'}</td>
                        <td>
                          <div className="tr-btn-group">
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  className="tr-btn-neutral"
                                  onClick={() => openEditAgentModal(agent)}
                                  title="Edit Agent"
                                >
                                  <EditIcon />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  className="tr-btn-outline"
                                  onClick={() => openPasswordModal(agent)}
                                  title="Change Agent Password"
                                >
                                  <KeyIcon />
                                  <span>Password</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              className="tr-btn-danger"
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
            {!loading && (
              <PaginationBar
                pagination={paginatedAgents}
                onPageChange={setAgentsPage}
                label="agents"
              />
            )}
          </>
        )}
      </div>

      {/* ADD / EDIT CLIENT MODAL */}
      {modalType === 'client' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                {editingClient ? 'Edit Client' : 'Add New Client'}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSaveClient}>
              <div className="tr-modal-body">
                <div className="tr-form-row">
                  <div className="tr-form-group">
                    <label className="tr-form-label">First Name</label>
                    <input
                      type="text"
                      name="first_name"
                      required
                      className="tr-form-input"
                      defaultValue={parsedName.first}
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">M.I.</label>
                    <input
                      type="text"
                      name="middle_initial"
                      maxLength={1}
                      className="tr-form-input upper"
                      defaultValue={parsedName.mi}
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Last Name</label>
                    <input
                      type="text"
                      name="last_name"
                      required
                      className="tr-form-input"
                      defaultValue={parsedName.last}
                    />
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Contact No.</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    name="contact_no"
                    required
                    className="tr-form-input"
                    placeholder="e.g. 09123456789"
                    onInput={digitsOnly}
                    defaultValue={editingClient?.contact_no || ''}
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="tr-form-input"
                    defaultValue={editingClient?.address || ''}
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Assigned Agent</label>
                  <select
                    name="assigned_agent_id"
                    className="tr-form-select"
                    defaultValue={editingClient?.assigned_agent_id ?? ''}
                  >
                    <option value="">-- Unassigned --</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary">
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT AGENT MODAL (ADMIN ONLY) */}
      {isAdmin && modalType === 'editAgent' && editingAgent && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Edit Agent</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSaveAgent}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="tr-form-input"
                    defaultValue={editingAgent.name || ''}
                    disabled={savingAgent}
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Contact Number</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    name="contact_no"
                    required
                    className="tr-form-input"
                    placeholder="e.g. 09123456789"
                    onInput={digitsOnly}
                    defaultValue={editingAgent.contact_no || ''}
                    disabled={savingAgent}
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Address</label>
                  <input
                    type="text"
                    name="address"
                    className="tr-form-input"
                    defaultValue={editingAgent.address || ''}
                    disabled={savingAgent}
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button
                  type="button"
                  className="tr-btn-outline"
                  onClick={closeModal}
                  disabled={savingAgent}
                >
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary" disabled={savingAgent}>
                  {savingAgent ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE AGENT PASSWORD MODAL (ADMIN ONLY) */}
      {isAdmin && modalType === 'password' && passwordAgent && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Change Password — {passwordAgent.name} (AG-{String(passwordAgent.id).padStart(4, '0')})
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSetPassword}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label" htmlFor="modalNewAgentPw">
                    New Password (8–72 characters)
                  </label>
                  <input
                    id="modalNewAgentPw"
                    type="password"
                    className="tr-form-input"
                    placeholder="Enter new password"
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={savingPassword}
                    required
                  />
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label" htmlFor="modalConfirmAgentPw">
                    Confirm New Password
                  </label>
                  <input
                    id="modalConfirmAgentPw"
                    type="password"
                    className="tr-form-input"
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
              <div className="tr-modal-footer">
                <button
                  type="button"
                  className="tr-btn-outline"
                  onClick={closeModal}
                  disabled={savingPassword}
                >
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary" disabled={savingPassword}>
                  {savingPassword ? 'Saving…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVED CLIENTS MODAL */}
      {modalType === 'archived_clients' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Clients ({archivedClients.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Client ID</th>
                      <th>Full Name</th>
                      <th>Contact No.</th>
                      <th>Address</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedClients.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center' }}>
                          No archived clients found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedClients.pageItems.map((client) => (
                        <tr key={client.id}>
                          <td>CL-{String(client.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>
                            {client.full_name || client.name || '—'}
                          </td>
                          <td>{client.contact_no || '—'}</td>
                          <td>{client.address || '—'}</td>
                          <td>
                            <button
                              type="button"
                              className="tr-btn-outline"
                              onClick={() => handleRestoreClient(client.id)}
                            >
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                pagination={paginatedArchivedClients}
                onPageChange={setArchivedClientsPage}
                label="archived clients"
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

      {/* ARCHIVED AGENTS MODAL */}
      {modalType === 'archived_agents' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Agents ({archivedAgents.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Agent ID</th>
                      <th>Name</th>
                      <th>Contact No.</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedAgents.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center' }}>
                          No archived agents found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedAgents.pageItems.map((agent) => (
                        <tr key={agent.id}>
                          <td>AG-{String(agent.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{agent.name || '—'}</td>
                          <td>{agent.contact_no || 'N/A'}</td>
                          <td>
                            <button
                              type="button"
                              className="tr-btn-outline"
                              onClick={() => handleRestoreAgent(agent.id)}
                            >
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                pagination={paginatedArchivedAgents}
                onPageChange={setArchivedAgentsPage}
                label="archived agents"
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