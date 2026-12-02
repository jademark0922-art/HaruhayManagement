// src/pages/treasurer/TreasurerDashboard.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';

// --- ICONS ---
const UsersIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);
const DocIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
);
const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
);
const WalletIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
);
const LogOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const EditIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);
const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
);

const formatPrice = (amount) => {
  if (!amount) return '₱0';
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0 }).format(amount);
};

export default function TreasurerDashboard() {
  const { signOut } = useAuth();

  const [activeTab, setActiveTab] = useState('clients');
  
  const [clients, setClients] = useState([]);
  const [agents, setAgents] = useState([]);
  const [archivedSales, setArchivedSales] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [accounts, setAccounts] = useState([]); 
  const [summaryStats, setSummaryStats] = useState({ pending_docs: 0, amortizations: 0, expenses: 0 });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [modalType, setModalType] = useState(null);
  const [editingEntity, setEditingEntity] = useState(null);
  const [searchSaleId, setSearchSaleId] = useState('');

  useEffect(() => {
    const fetchGlobalData = async () => {
      try {
        const accRes = await axiosClient.get('/ledger/accounts').catch(() => axiosClient.get('/accounts'));
        if (accRes && accRes.data) setAccounts(Array.isArray(accRes.data) ? accRes.data : accRes.data.data || []);
      } catch (err) {}
      try {
        const sumRes = await axiosClient.get('/reports/summary');
        if (sumRes && sumRes.data) setSummaryStats(sumRes.data);
      } catch (err) {}
    };
    fetchGlobalData();
  }, []);

  const fetchTabData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'clients') {
        const [clientsRes, agentsRes] = await Promise.all([
          axiosClient.get('/clients'),
          axiosClient.get('/agents')
        ]);
        setClients(Array.isArray(clientsRes.data) ? clientsRes.data : clientsRes.data.data || []);
        setAgents(Array.isArray(agentsRes.data) ? agentsRes.data : agentsRes.data.data || []);
      } else if (activeTab === 'archived') {
        const [archivedRes, activeRes] = await Promise.all([
          axiosClient.get('/sales/archived'),
          axiosClient.get('/sales') 
        ]);
        setArchivedSales(Array.isArray(archivedRes.data) ? archivedRes.data : archivedRes.data.data || []);
        setActiveSales(Array.isArray(activeRes.data) ? activeRes.data : activeRes.data.data || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  // --- SAVE HANDLERS ---
  const handleSaveClient = async (e) => {
    e.preventDefault();
    const form = e.target;
    
    // Clean the agent ID (ensure it's an integer or null, not NaN)
    const agentIdValue = form.assigned_agent_id.value;
    const parsedAgentId = agentIdValue ? parseInt(agentIdValue, 10) : null;

    const payload = {
      full_name: form.full_name.value,
      contact_no: form.contact_no.value,
      address: form.address.value,
      assigned_agent_id: parsedAgentId
    };

    console.log("Sending Client Payload:", payload); // Debug log

    try {
      if (editingEntity) {
        await axiosClient.put(`/clients/${editingEntity.id}`, payload);
      } else {
        await axiosClient.post('/clients', payload);
      }
      setModalType(null);
      setEditingEntity(null);
      fetchTabData();
    } catch (err) { 
      console.error("Backend Error:", err);
      alert(err.message); 
    }
  };

  const handleSaveAgent = async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      name: form.name.value,
      contact_no: form.contact_no.value
    };

    try {
      if (editingEntity) {
        await axiosClient.put(`/agents/${editingEntity.id}`, payload);
      } else {
        await axiosClient.post('/agents', payload);
      }
      setModalType(null);
      setEditingEntity(null);
      fetchTabData();
    } catch (err) { alert(err.message); }
  };

  // --- ARCHIVE/DELETE HANDLERS (Using deleteController) ---
// Update these three functions in your TreasurerDashboard.jsx:

  const handleDeleteClient = async (id) => {
    if (!window.confirm("Are you sure you want to archive this client?")) return;
    try {
      // Using the correct route from clientRoutes.js
      await axiosClient.put(`/clients/${id}/archive`); 
      fetchTabData();
    } catch (err) { alert(err.message); }
  };

  const handleDeleteAgent = async (id) => {
    if (!window.confirm("Are you sure you want to archive this agent?")) return;
    try {
      // Using the correct route from agentRoutes.js
      await axiosClient.put(`/agents/${id}/archive`);
      fetchTabData();
    } catch (err) { alert(err.message); }
  };

  const handleArchiveSale = async (saleId) => {
    if (!window.confirm("Are you sure you want to archive this sale?")) return;
    try {
      // Assuming you have this route in salesRoutes.js
      await axiosClient.put(`/sales/${saleId}/archive`);
      fetchTabData();
    } catch (err) { alert(err.message); }
  };



  // --- PAYMENTS & EXPENSES ---
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await axiosClient.post('/payments', {
        sale_id: parseInt(form.sale_id.value, 10),
        schedule_id: form.schedule_id.value ? parseInt(form.schedule_id.value, 10) : null,
        amount: parseFloat(form.amount.value),
        account_id: parseInt(form.account_id.value, 10)
      });
      alert('Payment recorded successfully!');
      form.reset();
    } catch (err) { alert(err.message); }
  };

  const handleRecordExpense = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await axiosClient.post('/expenses', {
        category: form.category.value,
        amount: parseFloat(form.amount.value),
        description: form.description.value,
        account_id: parseInt(form.account_id.value, 10)
      });
      alert('Expense recorded successfully!');
      form.reset();
    } catch (err) { alert(err.message); }
  };

  // --- DOCUMENTS ---
  const handleSearchDocuments = async (e) => {
    e.preventDefault();
    if (!searchSaleId) return;
    setLoading(true);
    try {
      const res = await axiosClient.get(`/documents/sale/${searchSaleId}`);
      setDocuments(Array.isArray(res.data) ? res.data : res.data.data || []);
      setError(null);
    } catch (err) {
      setError('No documents found for this Sale ID or API error.');
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDocumentStatus = async (docId, newStatus) => {
    try {
      await axiosClient.put(`/documents/${docId}`, { status: newStatus });
      setDocuments(docs => docs.map(d => d.id === docId ? { ...d, status: newStatus } : d));
    } catch (err) { alert(err.message); }
  };

  return (
    <div className="treasurer-dashboard-wrapper">
      <style>{`
        /* CSS remains exactly the same as previous version */
        .treasurer-dashboard-wrapper { --primary: #118249; --gold: #b8934a; --bg: #f4f8f0; --card-bg: #ffffff; --text-dark: #1f2937; --text-light: #6b7280; min-height: 100vh; background-color: var(--bg); font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: var(--text-dark); }
        .tr-navbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: var(--card-bg); box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
        .tr-nav-left { display: flex; align-items: center; gap: 12px; }
        .tr-logo-img { height: 50px; display: block; }
        .tr-brand-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.1; }
        .tr-brand-title { font-size: 24px; font-weight: 900; color: #103b26; letter-spacing: -0.5px; }
        .tr-brand-subtitle { font-size: 18px; font-weight: 700; color: var(--gold); letter-spacing: 2px; }
        .tr-nav-right { display: flex; align-items: center; gap: 24px; }
        .tr-profile { display: flex; align-items: center; gap: 12px; background: #eaf2e6; padding: 6px 16px 6px 6px; border-radius: 8px; }
        .tr-avatar { width: 36px; height: 36px; background: var(--primary); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; }
        .tr-user-info { display: flex; flex-direction: column; text-align: left; }
        .tr-user-name { font-weight: 600; font-size: 14px; line-height: 1.2; }
        .tr-user-role { font-size: 12px; color: var(--text-light); }
        .tr-signout { display: flex; align-items: center; gap: 8px; background: none; border: none; color: var(--primary); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; }
        .tr-signout:hover { text-decoration: underline; }
        .tr-main { max-width: 1200px; margin: 0 auto; padding: 32px 24px; }
        .tr-header { margin-bottom: 24px; text-align: left; }
        .tr-subtitle { font-size: 13px; font-weight: 700; color: #8e9983; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 4px; }
        .tr-title { font-size: 28px; font-weight: 800; color: var(--primary); margin: 0; }
        .tr-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 24px; }
        .tr-stat-card { background: var(--card-bg); border-radius: 12px; padding: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.02); border: 1px solid #e5e7eb; text-align: left; }
        .tr-stat-header { display: flex; align-items: center; gap: 8px; color: var(--text-light); font-size: 13px; font-weight: 600; text-transform: uppercase; margin-bottom: 12px; }
        .tr-stat-value { font-size: 32px; font-weight: 800; color: #103b26; margin-bottom: 4px; }
        .tr-stat-sub { font-size: 12px; color: var(--primary); }
        .tr-tabs-container { background: var(--card-bg); border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.02); border: 1px solid #e5e7eb; overflow: hidden; }
        .tr-tabs-header { display: flex; border-bottom: 1px solid #e5e7eb; padding: 0 16px; overflow-x: auto; background: #f9fafb; }
        .tr-tab-btn { padding: 16px 24px; background: none; border: none; border-bottom: 3px solid transparent; font-size: 15px; font-weight: 600; color: var(--text-light); cursor: pointer; white-space: nowrap; display: flex; align-items: center; gap: 8px; transition: all 0.2s; }
        .tr-tab-btn:hover { color: var(--primary); }
        .tr-tab-btn.active { color: var(--primary); border-bottom-color: var(--primary); background: white; }
        .tr-tab-content { padding: 24px; text-align: left; }
        .tr-table-wrapper { overflow-x: auto; margin-top: 16px; border-radius: 8px; border: 1px solid #e5e7eb; }
        .tr-table { width: 100%; border-collapse: collapse; text-align: left; }
        .tr-table th { background: #f9fafb; padding: 12px 16px; font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; border-bottom: 1px solid #e5e7eb; white-space: nowrap; }
        .tr-table td { padding: 12px 16px; font-size: 14px; color: var(--text-dark); border-bottom: 1px solid #f3f4f6; }
        .tr-table tr:last-child td { border-bottom: none; }
        .tr-table tr:hover { background: #f9fafb; }
        .tr-badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; display: inline-block; }
        .tr-badge.available { background: #eaf2e6; color: #2e7d32; }
        .tr-badge.sold { background: #f3f4f6; color: #374151; }
        .tr-btn-primary { background: var(--primary); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; font-family: inherit; font-size: 14px; transition: background 0.2s; }
        .tr-btn-primary:hover { background: #0d693a; }
        .tr-btn-outline { background: white; border: 1px solid #dce2d7; color: var(--primary); padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; transition: background 0.2s; }
        .tr-btn-outline:hover { background: #eaf2e6; }
        .tr-btn-danger { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; }
        .tr-btn-danger:hover { background: #fecaca; }
        .tr-action-icon { background: none; border: none; cursor: pointer; padding: 6px; border-radius: 4px; color: var(--text-light); transition: all 0.2s; display: inline-flex; align-items: center; justify-content: center; }
        .tr-action-icon:hover { background: #e5e7eb; color: var(--primary); }
        .tr-action-icon.danger:hover { background: #fee2e2; color: #b91c1c; }
        .tr-section-title { font-size: 18px; font-weight: 700; color: var(--text-dark); margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; }
        .tr-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .tr-form-card { background: #f9fbf8; border-radius: 12px; padding: 20px; border: 1px solid #e0e7db; }
        .tr-form-card h3 { margin: 0 0 16px 0; font-size: 16px; color: var(--primary); border-bottom: 1px solid #dce2d7; padding-bottom: 12px; }
        .tr-form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
        .tr-form-label { font-size: 13px; font-weight: 600; color: var(--primary); }
        .tr-form-input, .tr-form-select { padding: 10px 12px; border: 1px solid #dce2d7; border-radius: 8px; font-family: inherit; font-size: 14px; width: 100%; box-sizing: border-box; background-color: #ffffff; color: var(--text-dark); transition: border-color 0.2s, box-shadow 0.2s; }
        .tr-form-input:focus, .tr-form-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-form-input::placeholder { color: #9ca3af; }
        .tr-search-bar { display: flex; gap: 12px; margin-bottom: 16px; }
        .tr-search-input-wrapper { display: flex; align-items: center; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 0 12px; flex: 1; max-width: 400px; transition: border-color 0.2s; }
        .tr-search-input-wrapper:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-search-input-wrapper input { border: none; padding: 10px; width: 100%; outline: none; font-family: inherit; font-size: 14px; background: transparent; }
        .tr-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: center; z-index: 999; padding: 20px; }
        .tr-modal { background: white; border-radius: 16px; width: 100%; max-width: 450px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); position: relative; animation: slideUp 0.3s ease-out; text-align: left; }
        .tr-modal-header { padding: 20px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
        .tr-modal-title { margin: 0; font-size: 18px; color: var(--primary); }
        .tr-modal-close { background: none; border: none; cursor: pointer; padding: 4px; }
        .tr-modal-body { padding: 20px; }
        .tr-modal-footer { padding: 20px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 1024px) { .tr-stats-grid { grid-template-columns: repeat(2, 1fr); } .tr-form-grid { grid-template-columns: 1fr; } }
        @media (max-width: 768px) { .tr-navbar { padding: 12px 16px; } .tr-user-info, .tr-signout span { display: none; } .tr-brand-title { font-size: 20px; } .tr-brand-subtitle { font-size: 14px; } .tr-stats-grid { grid-template-columns: 1fr; } .tr-tabs-header { padding: 0; } .tr-tab-btn { padding: 16px; font-size: 14px; } }
      `}</style>

      {/* NAVBAR */}
      <nav className="tr-navbar">
        <div className="tr-nav-left">
          <img src="/logo.png" alt="Haruhay Logo" className="tr-logo-img" />
          <div className="tr-brand-text">
            <span className="tr-brand-title">HARUHAY</span>
            <span className="tr-brand-subtitle">REALTY</span>
          </div>
        </div>
        <div className="tr-nav-right">
          <div className="tr-profile">
            <div className="tr-avatar">MJ</div>
            <div className="tr-user-info">
              <span className="tr-user-name">Mischi Jeda Eluma</span>
              <span className="tr-user-role">Treasurer</span>
            </div>
          </div>
          <button className="tr-signout" onClick={signOut}><LogOutIcon /><span>Sign Out</span></button>
        </div>
      </nav>

      <main className="tr-main">
        <header className="tr-header">
          <div className="tr-subtitle">Treasurer Dashboard</div>
          <h1 className="tr-title">Welcome back, Mischi Jeda!</h1>
        </header>

        <div className="tr-stats-grid">
          <div className="tr-stat-card">
            <div className="tr-stat-header"><UsersIcon /> TOTAL CLIENTS</div>
            <div className="tr-stat-value">{clients.length}</div>
            <div className="tr-stat-sub">Registered in system</div>
          </div>
          <div className="tr-stat-card">
            <div className="tr-stat-header"><DocIcon /> PENDING DOCUMENTS</div>
            <div className="tr-stat-value">{summaryStats.pending_docs || 0}</div>
            <div className="tr-stat-sub">Awaiting completion</div>
          </div>
          <div className="tr-stat-card">
            <div className="tr-stat-header"><CalendarIcon /> FUTURE AMORTIZATIONS</div>
            <div className="tr-stat-value">{summaryStats.amortizations || 0}</div>
            <div className="tr-stat-sub">Due this week</div>
          </div>
          <div className="tr-stat-card">
            <div className="tr-stat-header"><WalletIcon /> EXPENSES</div>
            <div className="tr-stat-value">{formatPrice(summaryStats.expenses)}</div>
            <div className="tr-stat-sub">This month's total</div>
          </div>
        </div>

        <div className="tr-tabs-container">
          <div className="tr-tabs-header">
            <button className={`tr-tab-btn ${activeTab === 'clients' ? 'active' : ''}`} onClick={() => setActiveTab('clients')}><UsersIcon /> Clients & Agents</button>
            <button className={`tr-tab-btn ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => setActiveTab('payments')}><WalletIcon /> Payments & Expenses</button>
            <button className={`tr-tab-btn ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}><DocIcon /> Document Tracking</button>
            <button className={`tr-tab-btn ${activeTab === 'archived' ? 'active' : ''}`} onClick={() => setActiveTab('archived')}><CalendarIcon /> Archived Sales</button>
          </div>

          <div className="tr-tab-content">
            {error && <div style={{ color: '#b91c1c', marginBottom: '16px', padding: '12px', background: '#fee2e2', borderRadius: '8px' }}>{error}</div>}
            
            {/* CLIENTS & AGENTS */}
            {activeTab === 'clients' && (
              <div>
                <div className="tr-section-title">
                  Clients Directory
                  <button className="tr-btn-primary" onClick={() => { setEditingEntity(null); setModalType('client'); }}>+ Add New Client</button>
                </div>
                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Client ID</th>
                        <th>Full Name</th>
                        <th>Contact</th>
                        <th>Assigned Agent</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? <tr><td colSpan="5" style={{textAlign: 'center'}}>Loading...</td></tr> : clients.length === 0 ? <tr><td colSpan="5" style={{textAlign: 'center'}}>No clients found.</td></tr> : clients.map(client => {
                        const assignedAgent = agents.find(a => a.id === client.assigned_agent_id);
                        return (
                          <tr key={client.id}>
                            <td>CL-{String(client.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{client.full_name}</td>
                            <td>{client.contact_no}</td>
                            <td>{assignedAgent ? assignedAgent.name : 'Unassigned'}</td>
                            <td>
                              <button className="tr-action-icon" onClick={() => { setEditingEntity(client); setModalType('client'); }} title="Edit"><EditIcon /></button>
                              <button className="tr-action-icon danger" onClick={() => handleDeleteClient(client.id)} title="Remove"><TrashIcon /></button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="tr-section-title" style={{ marginTop: '40px' }}>
                  Agents List
                  <button className="tr-btn-primary" onClick={() => { setEditingEntity(null); setModalType('agent'); }}>+ Add New Agent</button>
                </div>
                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Agent ID</th>
                        <th>Full Name</th>
                        <th>Contact</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? <tr><td colSpan="4" style={{textAlign: 'center'}}>Loading...</td></tr> : agents.length === 0 ? <tr><td colSpan="4" style={{textAlign: 'center'}}>No agents found.</td></tr> : agents.map(agent => (
                        <tr key={agent.id}>
                          <td>AG-{String(agent.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{agent.name}</td>
                          <td>{agent.contact_no || 'N/A'}</td>
                          <td>
                            <button className="tr-action-icon" onClick={() => { setEditingEntity(agent); setModalType('agent'); }} title="Edit"><EditIcon /></button>
                            <button className="tr-action-icon danger" onClick={() => handleDeleteAgent(agent.id)} title="Remove"><TrashIcon /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYMENTS & EXPENSES */}
            {activeTab === 'payments' && (
              <div className="tr-form-grid">
                <div className="tr-form-card">
                  <h3>Record Incoming Payment</h3>
                  <form onSubmit={handleRecordPayment}>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Sale ID</label>
                      <input type="number" name="sale_id" required className="tr-form-input" placeholder="e.g. 1" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Schedule ID (Optional)</label>
                      <input type="number" name="schedule_id" className="tr-form-input" placeholder="Leave blank for advance" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Amount (₱)</label>
                      <input type="number" step="0.01" name="amount" required className="tr-form-input" placeholder="0.00" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Deposit To</label>
                      <select name="account_id" className="tr-form-select" required>
                        <option value="">Select Account...</option>
                        {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.account_name}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="tr-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Submit Payment</button>
                  </form>
                </div>

                <div className="tr-form-card">
                  <h3>Record Outgoing Expense</h3>
                  <form onSubmit={handleRecordExpense}>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Category</label>
                      <select name="category" className="tr-form-select" required>
                        <option value="operational">Operational</option>
                        <option value="salary">Salary</option>
                        <option value="commission">Agent Commission</option>
                      </select>
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Amount (₱)</label>
                      <input type="number" step="0.01" name="amount" required className="tr-form-input" placeholder="0.00" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Description / Remarks</label>
                      <input type="text" name="description" required className="tr-form-input" placeholder="e.g. Office supplies" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Deduct From</label>
                      <select name="account_id" className="tr-form-select" required>
                        <option value="">Select Account...</option>
                        {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.account_name}</option>)}
                      </select>
                    </div>
                    <button type="submit" className="tr-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Submit Expense</button>
                  </form>
                </div>
              </div>
            )}

            {/* DOCUMENTS */}
            {activeTab === 'documents' && (
              <div>
                <form className="tr-search-bar" onSubmit={handleSearchDocuments}>
                  <div className="tr-search-input-wrapper">
                    <SearchIcon />
                    <input type="number" placeholder="Enter Sale ID..." value={searchSaleId} onChange={(e) => setSearchSaleId(e.target.value)} />
                  </div>
                  <button type="submit" className="tr-btn-primary">Search</button>
                </form>

                {documents.length > 0 && (
                  <div className="tr-table-wrapper">
                    <table className="tr-table">
                      <thead>
                        <tr>
                          <th>Document Type</th>
                          <th>Status</th>
                          <th>Physical Location</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {documents.map(doc => (
                          <tr key={doc.id}>
                            <td style={{ fontWeight: 600 }}>{doc.doc_type}</td>
                            <td>
                              <select className="tr-form-select" style={{ padding: '6px', width: 'auto', display: 'inline-block' }} value={doc.status} onChange={(e) => handleUpdateDocumentStatus(doc.id, e.target.value)}>
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Complete">Complete</option>
                              </select>
                            </td>
                            <td>{doc.physical_location || 'N/A'}</td>
                            <td>{doc.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {documents.length === 0 && searchSaleId && !loading && (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>No documents found for this Sale ID.</div>
                )}
              </div>
            )}

            {/* ARCHIVED SALES */}
            {activeTab === 'archived' && (
              <div>
                <div className="tr-section-title">Active Sales (Ready to Archive)</div>
                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Sale ID</th>
                        <th>Client Name</th>
                        <th>Property Title</th>
                        <th>Sale Price</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? <tr><td colSpan="5" style={{textAlign: 'center'}}>Loading...</td></tr> : activeSales.length === 0 ? <tr><td colSpan="5" style={{textAlign: 'center'}}>No active sales.</td></tr> : activeSales.map(sale => (
                        <tr key={sale.id}>
                          <td>SL-{String(sale.id).padStart(4, '0')}</td>
                          <td>{sale.client_name || sale.full_name}</td>
                          <td>{sale.property_title || sale.title_no}</td>
                          <td>{formatPrice(sale.sale_price)}</td>
                          <td><button className="tr-btn-danger" onClick={() => handleArchiveSale(sale.id)}>Archive</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="tr-section-title" style={{ marginTop: '40px' }}>Archived Sales</div>
                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Sale ID</th>
                        <th>Client Name</th>
                        <th>Property Title</th>
                        <th>Sale Price</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? <tr><td colSpan="5" style={{textAlign: 'center'}}>Loading...</td></tr> : archivedSales.length === 0 ? <tr><td colSpan="5" style={{textAlign: 'center'}}>No archived sales found.</td></tr> : archivedSales.map(sale => (
                        <tr key={sale.id}>
                          <td>SL-{String(sale.id).padStart(4, '0')}</td>
                          <td>{sale.client_name || sale.full_name}</td>
                          <td>{sale.property_title || sale.title_no}</td>
                          <td>{formatPrice(sale.sale_price)}</td>
                          <td><span className="tr-badge sold">Archived</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ADD / EDIT MODAL */}
      {modalType && (
        <div className="tr-modal-overlay" onClick={() => setModalType(null)}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{editingEntity ? 'Edit' : 'Add New'} {modalType === 'client' ? 'Client' : 'Agent'}</h2>
              <button className="tr-modal-close" onClick={() => setModalType(null)}><CloseIcon /></button>
            </div>
            
            {modalType === 'client' ? (
              <form onSubmit={handleSaveClient}>
                <div className="tr-modal-body">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Full Name</label>
                    <input type="text" name="full_name" required className="tr-form-input" defaultValue={editingEntity?.full_name || ''} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Contact Number</label>
                    <input type="text" name="contact_no" required className="tr-form-input" defaultValue={editingEntity?.contact_no || ''} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Address</label>
                    <input type="text" name="address" className="tr-form-input" defaultValue={editingEntity?.address || ''} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Assigned Agent</label>
                    <select name="assigned_agent_id" className="tr-form-select" defaultValue={editingEntity?.assigned_agent_id || ''}>
                      <option value="">-- Unassigned --</option>
                      {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="tr-modal-footer">
                  <button type="button" className="tr-btn-outline" onClick={() => setModalType(null)}>Cancel</button>
                  <button type="submit" className="tr-btn-primary">Save Client</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSaveAgent}>
                <div className="tr-modal-body">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Full Name</label>
                    <input type="text" name="name" required className="tr-form-input" defaultValue={editingEntity?.name || ''} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Contact Number</label>
                    <input type="text" name="contact_no" className="tr-form-input" defaultValue={editingEntity?.contact_no || ''} />
                  </div>
                </div>
                <div className="tr-modal-footer">
                  <button type="button" className="tr-btn-outline" onClick={() => setModalType(null)}>Cancel</button>
                  <button type="submit" className="tr-btn-primary">Save Agent</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}