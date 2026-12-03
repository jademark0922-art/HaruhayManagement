// src/pages/treasurer/TreasurerDashboard.jsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';
import logoImg from '../../assets/images/Logo.png';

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
const SmallCalendarIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
);
const WalletIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>
);
const HomeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
);
const BadgeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5"/><line x1="15" y1="10" x2="18" y2="10"/><line x1="15" y1="14" x2="18" y2="14"/></svg>
);
const ChartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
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
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);
const RotateCcwIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
);
const ImageIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
);

const formatPrice = (amount) => {
  if (!amount && amount !== 0) return '₱0';
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0 }).format(amount);
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
};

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

const extractList = (res) => {
  if (!res?.data) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.data.data)) return res.data.data;
  return [];
};

const formatApiError = (err, fallback) => {
  const apiErrors = err?.response?.data?.errors;
  if (apiErrors && typeof apiErrors === 'object') {
    return Object.entries(apiErrors)
      .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
      .join(' | ');
  }
  return err?.response?.data?.message || err?.message || fallback;
};

const PROFILE_KEY = 'treasurer_profile';
const DEFAULT_PROFILE = { firstName: 'Treasurer', lastName: 'User' };

export default function TreasurerDashboard() {
  const { signOut, user } = useAuth();

  const initialProfile = useMemo(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
      if (saved && saved.firstName) return saved;
    } catch (err) {}
    if (user?.first_name || user?.last_name) {
      return { firstName: user.first_name || 'Treasurer', lastName: user.last_name || '' };
    }
    if (user?.full_name || user?.name) {
      const parsed = parseName(user.full_name || user.name);
      return { firstName: parsed.first || 'Treasurer', lastName: parsed.last || '' };
    }
    return DEFAULT_PROFILE;
  }, [user]);

  const [activeTab, setActiveTab] = useState('clients');
  const [profile, setProfile] = useState(initialProfile);

  // Clients & Agents
  const [clients, setClients] = useState([]);
  const [archivedClients, setArchivedClients] = useState([]);
  const [agents, setAgents] = useState([]);
  const [archivedAgents, setArchivedAgents] = useState([]);

  // Properties
  const [properties, setProperties] = useState([]);
  const [archivedProperties, setArchivedProperties] = useState([]);
  const [showArchivedProperties, setShowArchivedProperties] = useState(false);
  const [newPropertyPhotos, setNewPropertyPhotos] = useState([]);
  const [photoFiles, setPhotoFiles] = useState([]);

  // Sales
  const [archivedSales, setArchivedSales] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [salePaymentType, setSalePaymentType] = useState('cash');

  // Documents
  const [documents, setDocuments] = useState([]);
  const [editingDocMeta, setEditingDocMeta] = useState({});
  const [searchSaleId, setSearchSaleId] = useState('');
  const [appliedSaleId, setAppliedSaleId] = useState('');

  // Accounts, Payments, Expenses & Reversals
  const [accounts, setAccounts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summaryStats, setSummaryStats] = useState({ pending_docs: 0, amortizations: 0, expenses: 0 });
  const [paymentSaleId, setPaymentSaleId] = useState('');
  const [paymentSchedules, setPaymentSchedules] = useState([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [saleBalance, setSaleBalance] = useState(null);
  const [loadingSaleDetails, setLoadingSaleDetails] = useState(false);
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'payment' | 'expense'
  const [txSearch, setTxSearch] = useState('');

  // Staff
  const [staffList, setStaffList] = useState([]);

  // Reports
  const [reportType, setReportType] = useState('sales');
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [reportFilters, setReportFilters] = useState({ from: '', to: '' });
  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);

  // UI & Modals
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [editingEntity, setEditingEntity] = useState(null);
  const [reverseTarget, setReverseTarget] = useState(null);
  const [reverseReason, setReverseReason] = useState('');

  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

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

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PROFILE_KEY));
      if (!saved && (user?.first_name || user?.full_name || user?.name)) {
        setProfile(initialProfile);
      }
    } catch (err) {}
  }, [initialProfile, user]);

  const fullProfileName = `${profile.firstName} ${profile.lastName}`.trim();
  const profileInitials = fullProfileName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

  const fetchSummaryStats = async () => {
    try {
      const sumRes = await axiosClient.get('/reports/summary');
      if (sumRes?.data) {
        const data = sumRes.data.data || sumRes.data;
        setSummaryStats({
          pending_docs: data.pending_docs ?? 0,
          amortizations: data.amortizations ?? 0,
          expenses: data.expenses ?? 0
        });
      }
    } catch (err) {}
  };

  const fetchLookupLists = async () => {
    const [accRes, cliRes, agRes, propRes, stRes, salesRes] = await Promise.all([
      axiosClient.get('/ledger/accounts').catch(() => ({ data: [] })),
      axiosClient.get('/clients').catch(() => ({ data: [] })),
      axiosClient.get('/agents').catch(() => ({ data: [] })),
      axiosClient.get('/properties').catch(() => ({ data: [] })),
      axiosClient.get('/staff').catch(() => ({ data: [] })),
      axiosClient.get('/sales').catch(() => ({ data: [] }))
    ]);
    setAccounts(extractList(accRes));
    setClients(prev => (extractList(cliRes).length || prev.length === 0 ? extractList(cliRes) : prev));
    setAgents(prev => (extractList(agRes).length || prev.length === 0 ? extractList(agRes) : prev));
    setProperties(prev => (extractList(propRes).length || prev.length === 0 ? extractList(propRes) : prev));
    setStaffList(prev => (extractList(stRes).length || prev.length === 0 ? extractList(stRes) : prev));
    setActiveSales(prev => (extractList(salesRes).length || prev.length === 0 ? extractList(salesRes) : prev));
  };

  useEffect(() => {
    fetchLookupLists();
    fetchSummaryStats();
  }, []);

  const fetchAllDocuments = async () => {
    const res = await axiosClient.get('/documents');
    const list = extractList(res);
    const metaMap = {};
    list.forEach(doc => {
      metaMap[doc.id] = {
        location: doc.location ?? doc.physical_location ?? '',
        notes: doc.notes ?? ''
      };
    });
    setEditingDocMeta(metaMap);
    return list;
  };

  const fetchReport = async (type = reportType, range = reportFilters) => {
    setLoadingReport(true);
    setReportError(null);
    setReportData(null);
    try {
      const params = {};
      if (range.from) params.from = range.from;
      if (range.to) params.to = range.to;

      const res = await axiosClient.get(`/reports/${type}`, { params }).catch(async (firstErr) => {
        try {
          return await axiosClient.get('/reports', { params: { type, ...params } });
        } catch (secondErr) {
          throw firstErr;
        }
      });

      const payload = res?.data?.data ?? res?.data ?? null;
      if (
        payload === null ||
        payload === undefined ||
        (Array.isArray(payload) && payload.length === 0) ||
        (typeof payload === 'object' && !Array.isArray(payload) && Object.keys(payload).length === 0)
      ) {
        setReportError('There is no information available to generate this report for the selected criteria.');
        setReportData(null);
      } else {
        setReportData(payload);
      }
    } catch (err) {
      setReportError(
        err.response?.data?.message ||
        err.message ||
        'Unable to generate a report at this time. Please try again later.'
      );
      setReportData(null);
    } finally {
      setLoadingReport(false);
    }
  };

  const fetchTabData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'clients') {
        const [clientsRes, archivedClientsRes, agentsRes, archivedAgentsRes] = await Promise.all([
          axiosClient.get('/clients'),
          axiosClient.get('/clients/archived').catch(() => ({ data: [] })),
          axiosClient.get('/agents'),
          axiosClient.get('/agents/archived').catch(() => ({ data: [] }))
        ]);
        setClients(extractList(clientsRes));
        setArchivedClients(extractList(archivedClientsRes));
        setAgents(extractList(agentsRes));
        setArchivedAgents(extractList(archivedAgentsRes));
      } else if (activeTab === 'properties') {
        const [propRes, archPropRes] = await Promise.all([
          axiosClient.get('/properties'),
          axiosClient.get('/properties/archived').catch(() => ({ data: [] }))
        ]);
        setProperties(extractList(propRes));
        setArchivedProperties(extractList(archPropRes));
      } else if (activeTab === 'sales') {
        const [archivedRes, activeRes] = await Promise.all([
          axiosClient.get('/sales/archived').catch(() => ({ data: [] })),
          axiosClient.get('/sales')
        ]);
        setArchivedSales(extractList(archivedRes));
        setActiveSales(extractList(activeRes));
        fetchLookupLists();
      } else if (activeTab === 'payments') {
        const [payRes, expRes] = await Promise.all([
          axiosClient.get('/payments').catch(() => ({ data: [] })),
          axiosClient.get('/expenses').catch(() => ({ data: [] }))
        ]);
        setPayments(extractList(payRes));
        setExpenses(extractList(expRes));
      } else if (activeTab === 'documents') {
        setAppliedSaleId('');
        setSearchSaleId('');
        const docsList = await fetchAllDocuments().catch(() => []);
        setDocuments(docsList);
      } else if (activeTab === 'staff') {
        const res = await axiosClient.get('/staff');
        setStaffList(extractList(res));
      } else if (activeTab === 'reports') {
        await fetchReport(reportType, reportFilters);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  // Payment modal sale balance & schedule lookup
  useEffect(() => {
    const trimmedId = String(paymentSaleId || '').trim();
    if (!trimmedId) {
      setPaymentSchedules([]);
      setSelectedScheduleId('');
      setSaleBalance(null);
      return;
    }

    let cancelled = false;
    const loadSalePaymentInfo = async () => {
      setLoadingSaleDetails(true);
      try {
        const [schedRes, balRes] = await Promise.all([
          axiosClient.get(`/sales/${trimmedId}/schedules`).catch(() => ({ data: [] })),
          axiosClient.get(`/sales/${trimmedId}/balance`).catch(() => ({ data: null }))
        ]);
        if (cancelled) return;

        const rawSchedules = extractList(schedRes);
        const pendingOnly = rawSchedules.filter(s => {
          const status = String(s.status || '').toLowerCase();
          return status !== 'paid' && status !== 'completed';
        });
        setPaymentSchedules(pendingOnly.length > 0 || rawSchedules.length === 0 ? pendingOnly : rawSchedules);
        setSelectedScheduleId('');
        setSaleBalance(balRes?.data?.data || balRes?.data || null);
      } catch (err) {
        if (!cancelled) {
          setPaymentSchedules([]);
          setSaleBalance(null);
        }
      } finally {
        if (!cancelled) setLoadingSaleDetails(false);
      }
    };

    loadSalePaymentInfo();
    return () => { cancelled = true; };
  }, [paymentSaleId]);

  const closeModal = () => {
    setModalType(null);
    setEditingEntity(null);
    setReverseTarget(null);
    setReverseReason('');
    setNewPropertyPhotos([]);
    setPhotoFiles([]);
    setSalePaymentType('cash');
    if (modalType === 'payment') {
      setPaymentSaleId('');
      setPaymentSchedules([]);
      setSelectedScheduleId('');
      setSaleBalance(null);
    }
  };

  // --- PROFILE ---
  const handleSaveProfile = (e) => {
    e.preventDefault();
    const form = e.target;
    const next = {
      firstName: form.first_name.value.trim(),
      lastName: form.last_name.value.trim()
    };
    setProfile(next);
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(next)); } catch (err) {}
    closeModal();
  };

  // --- CLIENTS & AGENTS ---
  const handleSaveClient = async (e) => {
    e.preventDefault();
    const form = e.target;
    const agentIdValue = form.assigned_agent_id.value;
    const parsedAgentId = agentIdValue ? parseInt(agentIdValue, 10) : null;
    const fullName = buildName(form.first_name.value, form.middle_initial.value, form.last_name.value);

    const payload = {
      full_name: fullName,
      contact_no: form.contact_no.value,
      address: form.address.value,
      assigned_agent_id: parsedAgentId
    };

    try {
      if (editingEntity) {
        await axiosClient.put(`/clients/${editingEntity.id}`, payload);
      } else {
        await axiosClient.post('/clients', payload);
      }
      closeModal();
      fetchTabData();
    } catch (err) {
      showNotice('Error Saving Client', formatApiError(err, 'Unable to save client.'));
    }
  };

  const handleArchiveClient = (client) => {
    askConfirm(
      'Archive Client',
      `Are you sure you want to archive ${client.full_name}?`,
      async () => {
        try {
          await axiosClient.put(`/clients/${client.id}/archive`);
          fetchTabData();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive client.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreClient = async (clientId) => {
    try {
      await axiosClient.put(`/clients/${clientId}/restore`).catch(() =>
        axiosClient.put('/clients/restore', { client_id: clientId })
      );
      fetchTabData();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore client.'));
    }
  };

  const handleArchiveAgent = (agent) => {
    askConfirm(
      'Archive Agent',
      `Are you sure you want to archive ${agent.name}?`,
      async () => {
        try {
          await axiosClient.put(`/agents/${agent.id}/archive`);
          fetchTabData();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive agent.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreAgent = async (agentId) => {
    try {
      await axiosClient.put(`/agents/${agentId}/restore`).catch(() =>
        axiosClient.put('/agents/restore', { agent_id: agentId })
      );
      fetchTabData();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore agent.'));
    }
  };

  // --- PROPERTIES (aligned with 01_foundation_and_properties.sql: title_no, location, area_sqm, asking_price, description, status) ---
  const handleCreateProperty = async (e) => {
    e.preventDefault();
    if (!newPropertyPhotos || newPropertyPhotos.length === 0) {
      showNotice('Photos Required', 'Please attach at least one property photo before creating the property.');
      return;
    }

    const form = e.target;
    const formData = new FormData();
    formData.append('title_no', form.title_no.value.trim());
    formData.append('location', form.location.value.trim());
    formData.append('area_sqm', parseFloat(form.area_sqm.value));
    formData.append('asking_price', parseFloat(form.asking_price.value));
    formData.append('status', form.status.value || 'available');
    formData.append('description', form.description.value.trim());
    newPropertyPhotos.forEach((file) => {
      formData.append('photos', file);
    });

    try {
      await axiosClient.post('/properties', formData);
      closeModal();
      fetchTabData();
      showNotice('Property Created', 'New property and its photos have been added to inventory.');
    } catch (err) {
      showNotice('Error Creating Property', formatApiError(err, 'Unable to create property.'));
    }
  };

  const handleSetPropertyStatus = async (prop, nextStatus) => {
    try {
      await axiosClient.put(`/properties/${prop.id}/status`, { status: nextStatus }).catch(() =>
        axiosClient.put(`/properties/${prop.id}`, { status: nextStatus })
      );
      fetchTabData();
    } catch (err) {
      showNotice('Status Update Failed', formatApiError(err, 'Unable to update status.'));
    }
  };

  const handleUploadPropertyPhotos = async (e) => {
    e.preventDefault();
    if (!editingEntity || photoFiles.length === 0) return;
    const formData = new FormData();
    photoFiles.forEach(file => formData.append('photos', file));
    try {
      await axiosClient.post(`/properties/${editingEntity.id}/photos`, formData);
      closeModal();
      fetchTabData();
      showNotice('Photos Uploaded', `Uploaded ${photoFiles.length} photo(s) to ${editingEntity.title_no || `Property #${editingEntity.id}`}.`);
    } catch (err) {
      showNotice('Upload Failed', formatApiError(err, 'Unable to upload photos.'));
    }
  };

  const handleArchiveProperty = (prop) => {
    askConfirm(
      'Archive Property',
      `Are you sure you want to archive ${prop.title_no || `Property #${prop.id}`}?`,
      async () => {
        try {
          await axiosClient.put(`/properties/${prop.id}/archive`);
          fetchTabData();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive property.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreProperty = async (propId) => {
    try {
      await axiosClient.put(`/properties/${propId}/restore`).catch(() =>
        axiosClient.put('/properties/restore', { property_id: propId })
      );
      fetchTabData();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore property.'));
    }
  };

  // --- SALES (aligned with 02_clients_agents_sales.sql & 12_staff_assignments.sql) ---
  const handleCreateSale = async (e) => {
    e.preventDefault();
    const form = e.target;
    const paymentType = form.payment_type.value;
    const payload = {
      property_id: parseInt(form.property_id.value, 10),
      client_id: parseInt(form.client_id.value, 10),
      agent_id: form.agent_id.value ? parseInt(form.agent_id.value, 10) : null,
      staff_id: form.staff_id.value ? parseInt(form.staff_id.value, 10) : null,
      sale_price: parseFloat(form.sale_price.value),
      commission_amount: form.commission_amount.value ? parseFloat(form.commission_amount.value) : 0,
      payment_type: paymentType,
      term_months: paymentType === 'installment' && form.term_months?.value
        ? parseInt(form.term_months.value, 10)
        : 0
    };
    try {
      await axiosClient.post('/sales', payload);
      closeModal();
      fetchTabData();
      fetchSummaryStats();
      showNotice('Sale Created', 'New sale record has been created.');
    } catch (err) {
      showNotice('Sale Creation Failed', formatApiError(err, 'Unable to create sale.'));
    }
  };

  const handleArchiveSale = (sale) => {
    askConfirm(
      'Archive Sale',
      `Are you sure you want to archive Sale SL-${String(sale.id).padStart(4, '0')}?`,
      async () => {
        try {
          await axiosClient.put(`/sales/${sale.id}/archive`);
          fetchTabData();
          fetchSummaryStats();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive sale.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreSale = async (saleId) => {
    try {
      await axiosClient.put('/sales/restore', { sale_id: saleId });
      fetchTabData();
      fetchSummaryStats();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore sale.'));
    }
  };

  // --- PAYMENTS, REVERSALS & EXPENSES (aligned with 03_financials_and_ledger.sql) ---
  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const form = e.target;
    const saleIdNum = parseInt(form.sale_id.value, 10);
    const schedVal = selectedScheduleId || form.schedule_id?.value || '';
    const payload = {
      sale_id: saleIdNum,
      schedule_id: schedVal ? parseInt(schedVal, 10) : null,
      amount: parseFloat(form.amount.value),
      account_id: parseInt(form.account_id.value, 10)
    };
    try {
      const res = await axiosClient.post('/payments', payload);
      const created = res?.data?.data || res?.data || {
        id: Date.now(),
        ...payload,
        created_at: new Date().toISOString()
      };
      setPayments(prev => [created, ...prev]);
      form.reset();
      closeModal();
      fetchTabData();
      fetchSummaryStats();
      showNotice('Payment Recorded', 'Incoming payment has been recorded successfully.');
    } catch (err) {
      showNotice('Payment Error', formatApiError(err, 'Failed to record payment.'));
    }
  };

  const openReverseModal = (paymentItem) => {
    setReverseTarget(paymentItem);
    setReverseReason('');
    setModalType('reverse_payment');
  };

  const handleReversePayment = async (e) => {
    e.preventDefault();
    if (!reverseTarget?.rawId) return;
    try {
      await axiosClient.post(`/payments/${reverseTarget.rawId}/reverse`, { reason: reverseReason.trim() }).catch(() =>
        axiosClient.post('/payments/reverse', { payment_id: reverseTarget.rawId, reason: reverseReason.trim() })
      );
      closeModal();
      fetchTabData();
      fetchSummaryStats();
      showNotice('Payment Reversed', `Payment ${reverseTarget.refCode} has been reversed.`);
    } catch (err) {
      showNotice('Reversal Failed', formatApiError(err, 'Unable to reverse payment.'));
    }
  };

  const handleRecordExpense = async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      category: form.category.value,
      amount: parseFloat(form.amount.value),
      description: form.description.value,
      account_id: parseInt(form.account_id.value, 10)
    };
    try {
      const res = await axiosClient.post('/expenses', payload);
      const created = res?.data?.data || res?.data || {
        id: Date.now(),
        ...payload,
        created_at: new Date().toISOString()
      };
      setExpenses(prev => [created, ...prev]);
      form.reset();
      closeModal();
      fetchTabData();
      fetchSummaryStats();
      showNotice('Expense Recorded', 'Outgoing expense has been recorded successfully.');
    } catch (err) {
      showNotice('Expense Error', formatApiError(err, 'Failed to record expense.'));
    }
  };

  // --- STAFF (aligned with 12_staff_assignments.sql: full_name, contact_no, position; no email) ---
  const handleSaveStaff = async (e) => {
    e.preventDefault();
    const form = e.target;
    const fullName = [form.first_name.value.trim(), form.last_name.value.trim()].filter(Boolean).join(' ');
    const payload = {
      full_name: fullName,
      contact_no: form.contact_no.value.trim(),
      position: form.position.value.trim()
    };
    try {
      if (editingEntity) {
        await axiosClient.put(`/staff/${editingEntity.id}`, payload);
      } else {
        await axiosClient.post('/staff', payload);
      }
      closeModal();
      fetchTabData();
      showNotice('Staff Saved', 'Staff member details have been saved.');
    } catch (err) {
      showNotice('Error Saving Staff', formatApiError(err, 'Unable to save staff.'));
    }
  };

  // --- COMBINED & FILTERED TRANSACTIONS ---
  const filteredTransactions = useMemo(() => {
    const getAccountName = (item) => {
      if (item.account_name) return item.account_name;
      const found = accounts.find(a => Number(a.id) === Number(item.account_id));
      return found ? found.account_name : `Account #${item.account_id ?? '—'}`;
    };

    const normalizedPayments = payments.map((p, idx) => ({
      uid: `payment-${p.id ?? idx}`,
      rawId: p.id,
      refCode: p.id ? `PAY-${String(p.id).padStart(4, '0')}` : 'PAY',
      type: 'payment',
      label: 'Payment',
      status: String(p.status || '').toLowerCase(),
      isReversed: Boolean(p.reversed || p.is_reversed || p.reversal_of || String(p.status || '').toLowerCase() === 'reversed'),
      title: `Sale #${p.sale_id}${p.client_name ? ` — ${p.client_name}` : ''}`,
      subtitle: p.schedule_id ? `Schedule #${p.schedule_id}` : 'Advance / Direct Payment',
      account: getAccountName(p),
      amount: Number(p.amount) || 0,
      date: p.payment_date || p.created_at || p.date || null
    }));

    const normalizedExpenses = expenses.map((ex, idx) => ({
      uid: `expense-${ex.id ?? idx}`,
      rawId: ex.id,
      refCode: ex.id ? `EXP-${String(ex.id).padStart(4, '0')}` : 'EXP',
      type: 'expense',
      label: 'Expense',
      status: '',
      isReversed: false,
      title: ex.description || 'Expense Entry',
      subtitle: ex.category ? ex.category.charAt(0).toUpperCase() + ex.category.slice(1) : 'General',
      account: getAccountName(ex),
      amount: Number(ex.amount) || 0,
      date: ex.expense_date || ex.created_at || ex.date || null
    }));

    const combined = [...normalizedPayments, ...normalizedExpenses].sort((a, b) => {
      const dateA = a.date ? new Date(a.date).getTime() : 0;
      const dateB = b.date ? new Date(b.date).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;
      return (Number(b.rawId) || 0) - (Number(a.rawId) || 0);
    });

    return combined.filter(item => {
      if (txFilter !== 'all' && item.type !== txFilter) return false;
      if (!txSearch.trim()) return true;
      const q = txSearch.toLowerCase().trim();
      return (
        item.refCode.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.account.toLowerCase().includes(q) ||
        String(item.amount).includes(q)
      );
    });
  }, [payments, expenses, accounts, txFilter, txSearch]);

  // --- DOCUMENTS ---
  const handleSearchDocuments = async (e) => {
    e.preventDefault();
    const trimmed = searchSaleId.trim();
    setLoading(true);
    setError(null);
    try {
      if (!trimmed) {
        setAppliedSaleId('');
        const docsList = await fetchAllDocuments();
        setDocuments(docsList);
      } else {
        setAppliedSaleId(trimmed);
        const res = await axiosClient.get(`/documents/sale/${trimmed}`);
        const list = extractList(res);
        const metaMap = {};
        list.forEach(doc => {
          metaMap[doc.id] = {
            location: doc.location ?? doc.physical_location ?? '',
            notes: doc.notes ?? ''
          };
        });
        setEditingDocMeta(prev => ({ ...prev, ...metaMap }));
        setDocuments(list);
      }
    } catch (err) {
      setDocuments([]);
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  const handleResetDocumentSearch = async () => {
    setSearchSaleId('');
    setAppliedSaleId('');
    setLoading(true);
    setError(null);
    try {
      const docsList = await fetchAllDocuments();
      setDocuments(docsList);
    } catch (err) {
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDocMetaChange = (docId, field, value) => {
    setEditingDocMeta(prev => ({
      ...prev,
      [docId]: {
        location: prev[docId]?.location ?? '',
        notes: prev[docId]?.notes ?? '',
        [field]: value
      }
    }));
  };

  const handleUpdateDocument = async (doc, overrides = {}) => {
    const meta = editingDocMeta[doc.id] || {};
    const statusValue = overrides.status ?? doc.status;
    const locationValue = overrides.location !== undefined ? overrides.location : meta.location;
    const notesValue = overrides.notes !== undefined ? overrides.notes : meta.notes;

    const body = { document_id: doc.id };
    if (statusValue !== undefined && statusValue !== null && String(statusValue).trim() !== '') {
      body.status = statusValue;
    }
    if (locationValue !== undefined && String(locationValue).trim() !== '') {
      body.location = String(locationValue).trim();
    }
    if (notesValue !== undefined && String(notesValue).trim() !== '') {
      body.notes = String(notesValue).trim();
    }

    try {
      await axiosClient.put('/documents/update', body);
      setDocuments(docs =>
        docs.map(d =>
          d.id === doc.id
            ? {
                ...d,
                status: body.status ?? d.status,
                location: body.location !== undefined ? body.location : d.location,
                physical_location: body.location !== undefined ? body.location : d.physical_location,
                notes: body.notes !== undefined ? body.notes : d.notes
              }
            : d
        )
      );
      fetchSummaryStats();
      if (overrides.notify) {
        showNotice('Document Updated', `${doc.doc_type} has been updated.`);
      }
    } catch (err) {
      showNotice('Update Failed', formatApiError(err, 'Unable to update document.'));
    }
  };

  const parsedName = editingEntity
    ? parseName(editingEntity.full_name || editingEntity.name)
    : { first: '', mi: '', last: '' };

  const splitStaffName = (full = '') => {
    const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' };
    const lastName = parts.pop();
    return { firstName: parts.join(' '), lastName };
  };

  const staffNameParts = editingEntity
    ? splitStaffName(editingEntity.full_name || editingEntity.name || '')
    : { firstName: '', lastName: '' };

  return (
    <div className="treasurer-dashboard-wrapper">
      <style>{`
        .treasurer-dashboard-wrapper { --primary: #118249; --gold: #b8934a; --bg: #f4f8f0; --card-bg: #ffffff; --text-dark: #1f2937; --text-light: #6b7280; min-height: 100vh; background-color: var(--bg); font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: var(--text-dark); }
        .tr-navbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: var(--card-bg); box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
        .tr-nav-left { display: flex; align-items: center; gap: 12px; }
        .tr-logo-img { height: 50px; display: block; object-fit: contain; }
        .tr-brand-text { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.1; }
        .tr-brand-title { font-size: 24px; font-weight: 900; color: #103b26; letter-spacing: -0.5px; }
        .tr-brand-subtitle { font-size: 18px; font-weight: 700; color: var(--gold); letter-spacing: 2px; }
        .tr-nav-right { display: flex; align-items: center; gap: 24px; }
        .tr-profile { display: flex; align-items: center; gap: 12px; background: #eaf2e6; padding: 6px 16px 6px 6px; border-radius: 8px; border: 1px solid transparent; font-family: inherit; color: inherit; cursor: pointer; transition: background 0.2s, border-color 0.2s; }
        .tr-profile:hover { background: #dfeadb; border-color: #dce2d7; }
        .tr-profile:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-avatar { width: 36px; height: 36px; background: var(--primary); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; }
        .tr-user-info { display: flex; flex-direction: column; text-align: left; }
        .tr-user-name { font-weight: 600; font-size: 14px; line-height: 1.2; }
        .tr-user-role { font-size: 12px; color: var(--text-light); }
        .tr-signout { display: flex; align-items: center; gap: 8px; background: none; border: none; color: var(--primary); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; }
        .tr-signout:hover { text-decoration: underline; }
        .tr-main { max-width: 1280px; margin: 0 auto; padding: 32px 24px; }
        .tr-header { margin-bottom: 24px; text-align: left; }
        .tr-subtitle { font-size: 13px; font-weight: 700; color: #8e9983; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 4px; }
        .tr-title { font-size: 28px; font-weight: 800; color: var(--primary); margin: 0; }
        .tr-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 24px; }
        .tr-stat-card { background: var(--card-bg); border-radius: 12px; padding: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.02); border: 1px solid #e5e7eb; text-align: left; }
        .tr-stat-header { display: flex; align-items: center; gap: 8px; color: var(--text-light); font-size: 13px; font-weight: 600; text-transform: uppercase; margin-bottom: 12px; }
        .tr-stat-value { font-size: 32px; font-weight: 800; color: #103b26; margin-bottom: 4px; }
        .tr-stat-sub { font-size: 12px; color: var(--primary); }
        .tr-tabs-container { background: var(--card-bg); border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.02); border: 1px solid #e5e7eb; overflow: hidden; }
        .tr-tabs-header { display: flex; border-bottom: 1px solid #e5e7eb; padding: 0 12px; overflow-x: auto; background: #f9fafb; }
        .tr-tab-btn { padding: 15px 18px; background: none; border: none; border-bottom: 3px solid transparent; font-size: 14px; font-weight: 600; color: var(--text-light); cursor: pointer; white-space: nowrap; display: flex; align-items: center; gap: 8px; transition: all 0.2s; font-family: inherit; }
        .tr-tab-btn:hover { color: var(--primary); }
        .tr-tab-btn.active { color: var(--primary); border-bottom-color: var(--primary); background: white; }
        .tr-tab-content { padding: 24px; text-align: left; }
        .tr-table-wrapper { overflow-x: auto; margin-top: 16px; border-radius: 8px; border: 1px solid #e5e7eb; }
        .tr-table { width: 100%; border-collapse: collapse; text-align: left; }
        .tr-table th { background: #f9fafb; padding: 12px 16px; font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; border-bottom: 1px solid #e5e7eb; white-space: nowrap; }
        .tr-table td { padding: 12px 16px; font-size: 14px; color: var(--text-dark); border-bottom: 1px solid #f3f4f6; vertical-align: middle; }
        .tr-table tr:last-child td { border-bottom: none; }
        .tr-table tr:hover { background: #f9fafb; }
        .tr-badge { padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; display: inline-block; text-transform: capitalize; }
        .tr-badge.available, .tr-badge.payment { background: #eaf2e6; color: #2e7d32; }
        .tr-badge.reserved { background: #fef3c7; color: #92400e; }
        .tr-badge.sold { background: #f3f4f6; color: #374151; }
        .tr-badge.expense, .tr-badge.reversed { background: #fee2e2; color: #b91c1c; }
        .tr-btn-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .tr-btn-primary { background: var(--primary); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-family: inherit; font-size: 14px; transition: background 0.2s; }
        .tr-btn-primary:hover { background: #0d693a; }
        .tr-btn-gold { background: var(--gold); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-family: inherit; font-size: 14px; transition: background 0.2s; }
        .tr-btn-gold:hover { background: #9c7b3b; }
        .tr-btn-outline { background: white; border: 1px solid #dce2d7; color: var(--primary); padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; display: inline-flex; align-items: center; gap: 6px; transition: background 0.2s; }
        .tr-btn-outline:hover { background: #eaf2e6; }
        .tr-btn-outline.with-icon { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 8px; font-size: 14px; }
        .tr-btn-neutral { background: #f3f4f6; color: #374151; border: 1px solid #d1d5db; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; display: inline-flex; align-items: center; gap: 6px; }
        .tr-btn-neutral:hover { background: #e5e7eb; }
        .tr-btn-danger { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; display: inline-flex; align-items: center; gap: 6px; }
        .tr-btn-danger:hover { background: #fecaca; }
        .tr-section-title { font-size: 18px; font-weight: 700; color: var(--text-dark); margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; }
        .tr-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
        .tr-filter-pills { display: inline-flex; background: #f3f6f0; padding: 4px; border-radius: 8px; border: 1px solid #dce2d7; gap: 4px; flex-wrap: wrap; }
        .tr-filter-pill { border: none; background: transparent; padding: 7px 14px; border-radius: 6px; font-size: 13px; font-weight: 600; color: var(--text-light); cursor: pointer; font-family: inherit; transition: all 0.2s; }
        .tr-filter-pill:hover { color: var(--primary); }
        .tr-filter-pill.active { background: var(--primary); color: #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        .tr-form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
        .tr-form-group:last-child { margin-bottom: 0; }
        .tr-form-row { display: grid; grid-template-columns: 1fr 72px 1fr; gap: 12px; }
        .tr-form-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .tr-form-label { font-size: 13px; font-weight: 600; color: var(--primary); }
        .tr-form-input, .tr-form-select { padding: 10px 12px; border: 1px solid #dce2d7; border-radius: 8px; font-family: inherit; font-size: 14px; width: 100%; box-sizing: border-box; background-color: #ffffff; color: var(--text-dark); transition: border-color 0.2s, box-shadow 0.2s; }
        .tr-form-input.compact { padding: 7px 10px; font-size: 13px; min-width: 150px; }
        .tr-form-input:focus, .tr-form-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-form-input::placeholder { color: #9ca3af; }
        .tr-form-input.upper { text-transform: uppercase; text-align: center; }
        .tr-date-picker-group { display: inline-flex; align-items: center; gap: 4px; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 2px 6px 2px 10px; }
        .tr-date-picker-group:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-date-input { border: none; padding: 5px 2px; font-family: inherit; font-size: 13px; color: var(--text-dark); background: transparent; outline: none; }
        .tr-calendar-btn { background: #eaf2e6; color: var(--primary); border: none; border-radius: 6px; padding: 6px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; }
        .tr-calendar-btn:hover { background: #d6e6cf; }
        .tr-error-banner { color: #b91c1c; margin-top: 16px; padding: 14px 16px; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 8px; font-size: 14px; font-weight: 500; }
        .tr-search-bar { display: flex; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; align-items: center; }
        .tr-search-input-wrapper { display: flex; align-items: center; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 0 12px; flex: 1; max-width: 400px; min-width: 240px; transition: border-color 0.2s; }
        .tr-search-input-wrapper:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-search-input-wrapper input { border: none; padding: 10px; width: 100%; outline: none; font-family: inherit; font-size: 14px; background: transparent; color: var(--text-dark); }
        .tr-clear-search { background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 16px; padding: 2px 4px; line-height: 1; }
        .tr-clear-search:hover { color: var(--text-dark); }
        .tr-empty-message { text-align: center; padding: 36px 20px; color: var(--text-light); background: #f9fbf8; border: 1px dashed #dce2d7; border-radius: 8px; margin-top: 16px; font-size: 14px; }
        .tr-amount-in { color: #118249; font-weight: 700; }
        .tr-amount-out { color: #b91c1c; font-weight: 700; }
        .tr-balance-card { background: #f9fbf8; border: 1px solid #dce2d7; border-radius: 12px; padding: 16px; margin-top: 16px; }
        .tr-balance-title { font-size: 13px; font-weight: 700; text-transform: uppercase; color: var(--primary); margin-bottom: 12px; letter-spacing: 0.4px; }
        .tr-balance-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .tr-balance-item { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; }
        .tr-balance-label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--text-light); margin-bottom: 4px; }
        .tr-balance-val { font-size: 16px; font-weight: 800; color: #103b26; }
        .tr-report-box { background: #f9fbf8; border: 1px solid #dce2d7; border-radius: 12px; padding: 20px; margin-top: 16px; }
        .tr-report-pre { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; font-size: 13px; overflow-x: auto; margin: 0; }
        .tr-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: center; z-index: 999; padding: 20px; }
        .tr-modal-overlay.top-layer { z-index: 1100; }
        .tr-modal { background: white; border-radius: 16px; width: 100%; max-width: 500px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); position: relative; animation: slideUp 0.3s ease-out; text-align: left; }
        .tr-modal.payment-modal { max-width: 780px; }
        .tr-modal.small { max-width: 420px; }
        .tr-modal.wide { max-width: 960px; }
        .tr-payment-modal-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 20px; align-items: start; }
        .tr-modal-header { padding: 20px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
        .tr-modal-title { margin: 0; font-size: 18px; color: var(--primary); }
        .tr-modal-close { background: none; border: none; cursor: pointer; padding: 4px; }
        .tr-modal-body { padding: 20px; overflow-y: auto; }
        .tr-modal-body .tr-table-wrapper { margin-top: 0; }
        .tr-modal-footer { padding: 20px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 1024px) { .tr-stats-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) { .tr-navbar { padding: 12px 16px; } .tr-user-info, .tr-signout span { display: none; } .tr-profile { padding: 6px; } .tr-brand-title { font-size: 20px; } .tr-brand-subtitle { font-size: 14px; } .tr-stats-grid { grid-template-columns: 1fr; } .tr-tabs-header { padding: 0; } .tr-tab-btn { padding: 14px; font-size: 13px; } .tr-form-row { grid-template-columns: 1fr 64px 1fr; gap: 8px; } .tr-form-two-col { grid-template-columns: 1fr; } .tr-search-input-wrapper { max-width: 100%; } .tr-payment-modal-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* NAVBAR */}
      <nav className="tr-navbar">
        <div className="tr-nav-left">
          <img src={logoImg} alt="Haruhay Logo" className="tr-logo-img" />
          <div className="tr-brand-text">
            <span className="tr-brand-title">HARUHAY</span>
            <span className="tr-brand-subtitle">REALTY</span>
          </div>
        </div>
        <div className="tr-nav-right">
          <button type="button" className="tr-profile" onClick={() => setModalType('profile')} title="Edit your name">
            <div className="tr-avatar">{profileInitials || '?'}</div>
            <div className="tr-user-info">
              <span className="tr-user-name">{fullProfileName || 'Treasurer'}</span>
              <span className="tr-user-role">Treasurer</span>
            </div>
          </button>
          <button className="tr-signout" onClick={signOut}><LogOutIcon /><span>Sign Out</span></button>
        </div>
      </nav>

      <main className="tr-main">
        <header className="tr-header">
          <div className="tr-subtitle">Treasurer Dashboard</div>
          <h1 className="tr-title">Welcome back, {profile.firstName}!</h1>
        </header>

        <div className="tr-stats-grid">
          <div className="tr-stat-card">
            <div className="tr-stat-header"><UsersIcon /> TOTAL CLIENTS</div>
            <div className="tr-stat-value">{clients.length}</div>
            <div className="tr-stat-sub">Registered in system</div>
          </div>
          <div className="tr-stat-card">
            <div className="tr-stat-header"><DocIcon /> PENDING DOCUMENTS</div>
            <div className="tr-stat-value">{summaryStats.pending_docs ?? 0}</div>
            <div className="tr-stat-sub">Awaiting completion</div>
          </div>
          <div className="tr-stat-card">
            <div className="tr-stat-header"><CalendarIcon /> FUTURE AMORTIZATIONS</div>
            <div className="tr-stat-value">{summaryStats.amortizations ?? 0}</div>
            <div className="tr-stat-sub">Due in the next 7 days</div>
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
            <button className={`tr-tab-btn ${activeTab === 'properties' ? 'active' : ''}`} onClick={() => setActiveTab('properties')}><HomeIcon /> Properties</button>
            <button className={`tr-tab-btn ${activeTab === 'sales' ? 'active' : ''}`} onClick={() => setActiveTab('sales')}><CalendarIcon /> Sales</button>
            <button className={`tr-tab-btn ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => setActiveTab('payments')}><WalletIcon /> Payments & Expenses</button>
            <button className={`tr-tab-btn ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}><DocIcon /> Document Tracking</button>
            <button className={`tr-tab-btn ${activeTab === 'staff' ? 'active' : ''}`} onClick={() => setActiveTab('staff')}><BadgeIcon /> Staff</button>
            <button className={`tr-tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}><ChartIcon /> Reports</button>
          </div>

          <div className="tr-tab-content">
            {error && <div style={{ color: '#b91c1c', marginBottom: '16px', padding: '12px', background: '#fee2e2', borderRadius: '8px' }}>{error}</div>}

            {/* CLIENTS & AGENTS */}
            {activeTab === 'clients' && (
              <div>
                <div className="tr-section-title">
                  Clients Directory
                  <div className="tr-btn-group">
                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => { setEditingEntity(null); setModalType('client'); }}
                    >
                      + Add New Client
                    </button>
                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => setModalType('archived_clients')}
                    >
                      <ArchiveIcon />
                      <span>Archived Clients ({archivedClients.length})</span>
                    </button>
                  </div>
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
                      {loading ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>Loading...</td></tr>
                      ) : clients.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>No clients found.</td></tr>
                      ) : (
                        clients.map(client => {
                          const assignedAgent = agents.find(a => Number(a.id) === Number(client.assigned_agent_id));
                          return (
                            <tr key={client.id}>
                              <td>CL-{String(client.id).padStart(4, '0')}</td>
                              <td style={{ fontWeight: 600 }}>{client.full_name}</td>
                              <td>{client.contact_no}</td>
                              <td>{assignedAgent ? assignedAgent.name : 'Unassigned'}</td>
                              <td>
                                <div className="tr-btn-group">
                                  <button type="button" className="tr-btn-neutral" onClick={() => { setEditingEntity(client); setModalType('client'); }} title="Edit Client">
                                    <EditIcon />
                                    <span>Edit</span>
                                  </button>
                                  <button type="button" className="tr-btn-danger" onClick={() => handleArchiveClient(client)} title="Archive Client">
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

                <div className="tr-section-title" style={{ marginTop: '40px' }}>
                  Agents List
                  <button
                    type="button"
                    className="tr-btn-outline with-icon"
                    onClick={() => setModalType('archived_agents')}
                  >
                    <ArchiveIcon />
                    <span>Archived Agents ({archivedAgents.length})</span>
                  </button>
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
                      {loading ? (
                        <tr><td colSpan="4" style={{ textAlign: 'center' }}>Loading...</td></tr>
                      ) : agents.length === 0 ? (
                        <tr><td colSpan="4" style={{ textAlign: 'center' }}>No approved agents found.</td></tr>
                      ) : (
                        agents.map(agent => (
                          <tr key={agent.id}>
                            <td>AG-{String(agent.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{agent.name}</td>
                            <td>{agent.contact_no || 'N/A'}</td>
                            <td>
                              <button type="button" className="tr-btn-danger" onClick={() => handleArchiveAgent(agent)} title="Archive Agent">
                                <ArchiveIcon />
                                <span>Archive</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PROPERTIES */}
            {activeTab === 'properties' && (
              <div>
                <div className="tr-section-title">
                  {showArchivedProperties ? 'Archived Properties' : 'Properties Inventory'}
                  <div className="tr-btn-group">
                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => { setEditingEntity(null); setNewPropertyPhotos([]); setModalType('property'); }}
                    >
                      + Add Property
                    </button>
                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => setShowArchivedProperties(prev => !prev)}
                    >
                      <ArchiveIcon />
                      <span>
                        {showArchivedProperties
                          ? `Active Properties (${properties.length})`
                          : `Archived Properties (${archivedProperties.length})`}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Title No.</th>
                        <th>Location</th>
                        <th>Area (sqm)</th>
                        <th>Asking Price</th>
                        <th>Status</th>
                        <th>Photos</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="8" style={{ textAlign: 'center' }}>Loading properties...</td></tr>
                      ) : !showArchivedProperties ? (
                        properties.length === 0 ? (
                          <tr><td colSpan="8" style={{ textAlign: 'center' }}>No properties found.</td></tr>
                        ) : (
                          properties.map(prop => {
                            const statusVal = String(prop.status || 'available').toLowerCase();
                            const areaVal = prop.area_sqm ?? prop.lot_area;
                            const priceVal = prop.asking_price ?? prop.price;
                            const photoCount = Array.isArray(prop.photos) ? prop.photos.length : (prop.photo_count ?? 0);
                            return (
                              <tr key={prop.id}>
                                <td>PR-{String(prop.id).padStart(4, '0')}</td>
                                <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                                <td>{prop.location || '—'}</td>
                                <td>{areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}</td>
                                <td>{formatPrice(priceVal)}</td>
                                <td>
                                  <span className={`tr-badge ${statusVal}`}>{statusVal}</span>
                                </td>
                                <td>{photoCount}</td>
                                <td>
                                  <div className="tr-btn-group">
                                    <select
                                      className="tr-form-select"
                                      style={{ padding: '5px 8px', width: 'auto', fontSize: '12px' }}
                                      value={statusVal}
                                      onChange={(e) => handleSetPropertyStatus(prop, e.target.value)}
                                      title="Set Property Status"
                                    >
                                      <option value="available">Available</option>
                                      <option value="reserved">Reserved</option>
                                      <option value="sold">Sold</option>
                                    </select>
                                    <button
                                      type="button"
                                      className="tr-btn-neutral"
                                      onClick={() => { setEditingEntity(prop); setPhotoFiles([]); setModalType('property_photos'); }}
                                      title="Add Photos"
                                    >
                                      <ImageIcon />
                                      <span>Photos</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="tr-btn-danger"
                                      onClick={() => handleArchiveProperty(prop)}
                                      title="Archive Property"
                                    >
                                      <ArchiveIcon />
                                      <span>Archive</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )
                      ) : archivedProperties.length === 0 ? (
                        <tr><td colSpan="8" style={{ textAlign: 'center' }}>No archived properties found.</td></tr>
                      ) : (
                        archivedProperties.map(prop => {
                          const areaVal = prop.area_sqm ?? prop.lot_area;
                          const priceVal = prop.asking_price ?? prop.price;
                          return (
                            <tr key={prop.id}>
                              <td>PR-{String(prop.id).padStart(4, '0')}</td>
                              <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                              <td>{prop.location || '—'}</td>
                              <td>{areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}</td>
                              <td>{formatPrice(priceVal)}</td>
                              <td><span className="tr-badge sold">archived</span></td>
                              <td>{Array.isArray(prop.photos) ? prop.photos.length : (prop.photo_count ?? 0)}</td>
                              <td>
                                <button
                                  type="button"
                                  className="tr-btn-outline"
                                  onClick={() => handleRestoreProperty(prop.id)}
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
              </div>
            )}

            {/* SALES */}
            {activeTab === 'sales' && (
              <div>
                <div className="tr-section-title">
                  Active Sales
                  <div className="tr-btn-group">
                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => { setSalePaymentType('cash'); setModalType('sale_create'); }}
                    >
                      + Create Sale
                    </button>
                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => setModalType('archived_sales')}
                    >
                      <ArchiveIcon />
                      <span>View Archived Sales ({archivedSales.length})</span>
                    </button>
                  </div>
                </div>

                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Sale ID</th>
                        <th>Client Name</th>
                        <th>Title No.</th>
                        <th>Agent Name</th>
                        <th>Staff Name</th>
                        <th>Sale Price</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="7" style={{ textAlign: 'center' }}>Loading...</td></tr>
                      ) : activeSales.length === 0 ? (
                        <tr><td colSpan="7" style={{ textAlign: 'center' }}>No active sales.</td></tr>
                      ) : (
                        activeSales.map(sale => (
                          <tr key={sale.sale_id ?? sale.id}>
                            <td>SL-{String(sale.sale_id ?? sale.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                            <td>{sale.property_title || sale.title_no || '—'}</td>
                            <td>{sale.agent_name || '—'}</td>
                            <td>{sale.staff_name || '—'}</td>
                            <td>{formatPrice(sale.sale_price)}</td>
                            <td>
                              <button type="button" className="tr-btn-danger" onClick={() => handleArchiveSale(sale)} title="Archive Sale">
                                <ArchiveIcon />
                                <span>Archive</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PAYMENTS & EXPENSES */}
            {activeTab === 'payments' && (
              <div>
                <div className="tr-section-title">
                  Payments & Expenses History
                  <div className="tr-btn-group">
                    <button type="button" className="tr-btn-primary" onClick={() => setModalType('payment')}>
                      + Add Payment
                    </button>
                    <button type="button" className="tr-btn-gold" onClick={() => setModalType('expense')}>
                      + Add Expenses
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-filter-pills" role="group" aria-label="Filter transactions">
                    <button
                      type="button"
                      className={`tr-filter-pill ${txFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setTxFilter('all')}
                    >
                      All ({payments.length + expenses.length})
                    </button>
                    <button
                      type="button"
                      className={`tr-filter-pill ${txFilter === 'payment' ? 'active' : ''}`}
                      onClick={() => setTxFilter('payment')}
                    >
                      Payments ({payments.length})
                    </button>
                    <button
                      type="button"
                      className={`tr-filter-pill ${txFilter === 'expense' ? 'active' : ''}`}
                      onClick={() => setTxFilter('expense')}
                    >
                      Expenses ({expenses.length})
                    </button>
                  </div>

                  <div className="tr-search-input-wrapper">
                    <SearchIcon />
                    <input
                      type="text"
                      placeholder="Search by ref, sale ID, description, account..."
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                    />
                    {txSearch && (
                      <button
                        type="button"
                        className="tr-clear-search"
                        onClick={() => setTxSearch('')}
                        title="Clear search"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Ref ID</th>
                        <th>Type</th>
                        <th>Details</th>
                        <th>Category / Schedule</th>
                        <th>Account</th>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="8" style={{ textAlign: 'center' }}>Loading transactions...</td></tr>
                      ) : filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-light)', padding: '32px' }}>
                            No matching payments or expenses found.
                          </td>
                        </tr>
                      ) : (
                        filteredTransactions.map(item => (
                          <tr key={item.uid}>
                            <td>{item.refCode}</td>
                            <td>
                              <span className={`tr-badge ${item.isReversed ? 'reversed' : item.type}`}>
                                {item.isReversed ? 'Reversed' : item.label}
                              </span>
                            </td>
                            <td style={{ fontWeight: 600 }}>{item.title}</td>
                            <td>{item.subtitle}</td>
                            <td>{item.account}</td>
                            <td>{formatDate(item.date)}</td>
                            <td className={item.type === 'payment' && !item.isReversed ? 'tr-amount-in' : 'tr-amount-out'}>
                              {item.type === 'payment' ? '+' : '-'}{formatPrice(item.amount)}
                            </td>
                            <td>
                              {item.type === 'payment' && !item.isReversed ? (
                                <button
                                  type="button"
                                  className="tr-btn-danger"
                                  onClick={() => openReverseModal(item)}
                                  title="Reverse Payment"
                                >
                                  <RotateCcwIcon />
                                  <span>Reverse</span>
                                </button>
                              ) : (
                                <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* DOCUMENTS */}
            {activeTab === 'documents' && (
              <div>
                <form className="tr-search-bar" onSubmit={handleSearchDocuments}>
                  <div className="tr-search-input-wrapper">
                    <SearchIcon />
                    <input
                      type="number"
                      placeholder="Filter by Sale ID (leave blank for all)..."
                      value={searchSaleId}
                      onChange={(e) => setSearchSaleId(e.target.value)}
                    />
                    {searchSaleId && (
                      <button
                        type="button"
                        className="tr-clear-search"
                        onClick={handleResetDocumentSearch}
                        title="Show all documents"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <button type="submit" className="tr-btn-primary">Search</button>
                  {appliedSaleId && (
                    <button type="button" className="tr-btn-outline" onClick={handleResetDocumentSearch}>
                      Show All
                    </button>
                  )}
                </form>

                {loading ? (
                  <div className="tr-empty-message">Loading documents...</div>
                ) : documents.length > 0 ? (
                  <div className="tr-table-wrapper">
                    <table className="tr-table">
                      <thead>
                        <tr>
                          <th>Sale ID</th>
                          <th>Document Type</th>
                          <th>Status</th>
                          <th>Location</th>
                          <th>Notes</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {documents.map(doc => {
                          const meta = editingDocMeta[doc.id] || {
                            location: doc.location ?? doc.physical_location ?? '',
                            notes: doc.notes ?? ''
                          };
                          return (
                            <tr key={doc.id}>
                              <td>{doc.sale_id ? `SL-${String(doc.sale_id).padStart(4, '0')}` : '—'}</td>
                              <td style={{ fontWeight: 600 }}>{doc.doc_type}</td>
                              <td>
                                <select
                                  className="tr-form-select"
                                  style={{ padding: '6px 10px', width: 'auto', display: 'inline-block' }}
                                  value={doc.status || 'Pending'}
                                  onChange={(e) => handleUpdateDocument(doc, { status: e.target.value })}
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Complete">Complete</option>
                                </select>
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="tr-form-input compact"
                                  placeholder="Physical location..."
                                  value={meta.location}
                                  onChange={(e) => handleDocMetaChange(doc.id, 'location', e.target.value)}
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="tr-form-input compact"
                                  placeholder="Notes..."
                                  value={meta.notes}
                                  onChange={(e) => handleDocMetaChange(doc.id, 'notes', e.target.value)}
                                />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="tr-btn-outline"
                                  onClick={() => handleUpdateDocument(doc, { notify: true })}
                                >
                                  Save
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="tr-empty-message">
                    {appliedSaleId
                      ? `No documents found for Sale ID #${appliedSaleId}.`
                      : 'There are no documents to display.'}
                  </div>
                )}
              </div>
            )}

            {/* STAFF */}
            {activeTab === 'staff' && (
              <div>
                <div className="tr-section-title">
                  Staff Directory
                  <button
                    type="button"
                    className="tr-btn-primary"
                    onClick={() => { setEditingEntity(null); setModalType('staff'); }}
                  >
                    + Add Staff
                  </button>
                </div>

                <div className="tr-table-wrapper">
                  <table className="tr-table">
                    <thead>
                      <tr>
                        <th>Staff ID</th>
                        <th>Full Name</th>
                        <th>Position</th>
                        <th>Contact No.</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>Loading staff...</td></tr>
                      ) : staffList.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>No staff records found.</td></tr>
                      ) : (
                        staffList.map(st => (
                          <tr key={st.id}>
                            <td>ST-{String(st.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{st.full_name || st.name || '—'}</td>
                            <td>{st.position || st.role || '—'}</td>
                            <td>{st.contact_no || '—'}</td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-neutral"
                                onClick={() => { setEditingEntity(st); setModalType('staff'); }}
                              >
                                <EditIcon />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* REPORTS */}
            {activeTab === 'reports' && (
              <div>
                <div className="tr-section-title">
                  Financial & Operational Reports
                  <div className="tr-btn-group">
                    <div className="tr-date-picker-group" title="From Date">
                      <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 600 }}>From:</span>
                      <input
                        ref={fromDateRef}
                        type="date"
                        className="tr-date-input"
                        value={reportFilters.from}
                        onChange={(e) => setReportFilters(prev => ({ ...prev, from: e.target.value }))}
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
                      <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 600 }}>To:</span>
                      <input
                        ref={toDateRef}
                        type="date"
                        className="tr-date-input"
                        value={reportFilters.to}
                        onChange={(e) => setReportFilters(prev => ({ ...prev, to: e.target.value }))}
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

                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => fetchReport(reportType, reportFilters)}
                    >
                      Generate
                    </button>
                  </div>
                </div>

                <div className="tr-filter-pills" role="group" aria-label="Report type">
                  {[
                    { id: 'sales', label: 'Sales Report' },
                    { id: 'collections', label: 'Collections' },
                    { id: 'expenses', label: 'Expenses' },
                    { id: 'inventory', label: 'Inventory' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      className={`tr-filter-pill ${reportType === tab.id ? 'active' : ''}`}
                      onClick={() => {
                        setReportType(tab.id);
                        fetchReport(tab.id, reportFilters);
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {loadingReport ? (
                  <div className="tr-empty-message">Loading report...</div>
                ) : reportError ? (
                  <div className="tr-error-banner" role="alert">
                    {reportError}
                  </div>
                ) : Array.isArray(reportData) ? (
                  <div className="tr-table-wrapper">
                    <table className="tr-table">
                      <thead>
                        <tr>
                          {Object.keys(reportData[0]).map(col => (
                            <th key={col}>{col.replace(/_/g, ' ')}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.map((row, rIdx) => (
                          <tr key={row.id ?? rIdx}>
                            {Object.values(row).map((val, cIdx) => (
                              <td key={cIdx}>{val === null || val === undefined ? '—' : String(val)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : reportData && typeof reportData === 'object' ? (
                  <div className="tr-report-box">
                    <pre className="tr-report-pre">{JSON.stringify(reportData, null, 2)}</pre>
                  </div>
                ) : (
                  <div className="tr-empty-message">
                    There is no information available to generate this report.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ADD PAYMENT MODAL */}
      {modalType === 'payment' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal payment-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Record Incoming Payment</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleRecordPayment}>
              <div className="tr-modal-body">
                <div className="tr-payment-modal-grid">
                  <div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Sale ID</label>
                      <input
                        type="number"
                        name="sale_id"
                        required
                        className="tr-form-input"
                        placeholder="e.g. 1"
                        value={paymentSaleId}
                        onChange={(e) => setPaymentSaleId(e.target.value)}
                      />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Pending Schedule (Optional)</label>
                      <select
                        name="schedule_id"
                        className="tr-form-select"
                        value={selectedScheduleId}
                        onChange={(e) => setSelectedScheduleId(e.target.value)}
                        disabled={!paymentSaleId || loadingSaleDetails}
                      >
                        <option value="">
                          {!paymentSaleId
                            ? 'Enter Sale ID first...'
                            : loadingSaleDetails
                              ? 'Loading schedules...'
                              : 'Leave empty for advance payment'}
                        </option>
                        {paymentSchedules.map(sched => {
                          const due = sched.due_date ? formatDate(sched.due_date) : `Schedule #${sched.id}`;
                          const amt = sched.amount_due ?? sched.amount;
                          return (
                            <option key={sched.id} value={sched.id}>
                              {due}{amt !== undefined ? ` — ${formatPrice(amt)}` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Amount (₱)</label>
                      <input type="number" step="0.01" min="0.01" name="amount" required className="tr-form-input" placeholder="0.00" />
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Account</label>
                      <select name="account_id" className="tr-form-select" required>
                        <option value="">Select Account...</option>
                        {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.account_name}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="tr-balance-card">
                    <div className="tr-balance-title">Sale Balance Summary</div>
                    {!paymentSaleId ? (
                      <div style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                        Enter a Sale ID to view sale price, payments made, remaining balance, and pending installments.
                      </div>
                    ) : loadingSaleDetails ? (
                      <div style={{ fontSize: '13px', color: 'var(--text-light)' }}>Fetching sale balance...</div>
                    ) : saleBalance ? (
                      <div className="tr-balance-grid">
                        <div className="tr-balance-item">
                          <div className="tr-balance-label">Sale Price</div>
                          <div className="tr-balance-val">{formatPrice(saleBalance.sale_price)}</div>
                        </div>
                        <div className="tr-balance-item">
                          <div className="tr-balance-label">Total Paid</div>
                          <div className="tr-balance-val" style={{ color: 'var(--primary)' }}>
                            {formatPrice(saleBalance.total_paid)}
                          </div>
                        </div>
                        <div className="tr-balance-item">
                          <div className="tr-balance-label">Remaining Balance</div>
                          <div className="tr-balance-val" style={{ color: '#b91c1c' }}>
                            {formatPrice(saleBalance.remaining_balance)}
                          </div>
                        </div>
                        <div className="tr-balance-item">
                          <div className="tr-balance-label">Pending Installments</div>
                          <div className="tr-balance-val">{saleBalance.pending_installments ?? 0}</div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                        No balance details available for Sale #{paymentSaleId}.
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Submit Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVERSE PAYMENT MODAL */}
      {modalType === 'reverse_payment' && reverseTarget && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Reverse Payment ({reverseTarget.refCode})</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleReversePayment}>
              <div className="tr-modal-body">
                <p style={{ marginTop: 0, fontSize: '14px' }}>
                  Reverse <strong>{formatPrice(reverseTarget.amount)}</strong> for <strong>{reverseTarget.title}</strong>?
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
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-danger">Confirm Reversal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD EXPENSE MODAL */}
      {modalType === 'expense' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Record Outgoing Expense</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleRecordExpense}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Category</label>
                  <select name="category" className="tr-form-select" required>
                    <option value="operational">Operational</option>
                    <option value="salary">Salary</option>
                    <option value="commission">Commission</option>
                  </select>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Amount (₱)</label>
                  <input type="number" step="0.01" min="0.01" name="amount" required className="tr-form-input" placeholder="0.00" />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Description</label>
                  <input type="text" name="description" required className="tr-form-input" placeholder="e.g. Office supplies" />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Account</label>
                  <select name="account_id" className="tr-form-select" required>
                    <option value="">Select Account...</option>
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.account_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Submit Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {modalType === 'profile' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Edit Your Name</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleSaveProfile}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">First Name</label>
                  <input type="text" name="first_name" required className="tr-form-input" defaultValue={profile.firstName} />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Last Name</label>
                  <input type="text" name="last_name" required className="tr-form-input" defaultValue={profile.lastName} />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Save Name</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVED CLIENTS MODAL */}
      {modalType === 'archived_clients' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Clients</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                    {archivedClients.length === 0 ? (
                      <tr><td colSpan="5" style={{ textAlign: 'center' }}>No archived clients found.</td></tr>
                    ) : (
                      archivedClients.map(client => (
                        <tr key={client.id}>
                          <td>CL-{String(client.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{client.full_name}</td>
                          <td>{client.contact_no || '—'}</td>
                          <td>{client.address || '—'}</td>
                          <td>
                            <button type="button" className="tr-btn-outline" onClick={() => handleRestoreClient(client.id)}>
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED AGENTS MODAL */}
      {modalType === 'archived_agents' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Agents</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                    {archivedAgents.length === 0 ? (
                      <tr><td colSpan="4" style={{ textAlign: 'center' }}>No archived agents found.</td></tr>
                    ) : (
                      archivedAgents.map(agent => (
                        <tr key={agent.id}>
                          <td>AG-{String(agent.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{agent.name}</td>
                          <td>{agent.contact_no || 'N/A'}</td>
                          <td>
                            <button type="button" className="tr-btn-outline" onClick={() => handleRestoreAgent(agent.id)}>
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED SALES MODAL */}
      {modalType === 'archived_sales' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Sales</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Sale ID</th>
                      <th>Client Name</th>
                      <th>Title No.</th>
                      <th>Agent Name</th>
                      <th>Staff Name</th>
                      <th>Sale Price</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="7" style={{ textAlign: 'center' }}>Loading...</td></tr>
                    ) : archivedSales.length === 0 ? (
                      <tr><td colSpan="7" style={{ textAlign: 'center' }}>No archived sales found.</td></tr>
                    ) : (
                      archivedSales.map(sale => (
                        <tr key={sale.id}>
                          <td>SL-{String(sale.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                          <td>{sale.title_no || '—'}</td>
                          <td>{sale.agent_name || '—'}</td>
                          <td>{sale.staff_name || '—'}</td>
                          <td>{formatPrice(sale.sale_price)}</td>
                          <td>
                            <button type="button" className="tr-btn-outline" onClick={() => handleRestoreSale(sale.id)}>
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT CLIENT MODAL */}
      {modalType === 'client' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{editingEntity ? 'Edit Client' : 'Add New Client'}</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>

            <form onSubmit={handleSaveClient}>
              <div className="tr-modal-body">
                <div className="tr-form-row">
                  <div className="tr-form-group">
                    <label className="tr-form-label">First Name</label>
                    <input type="text" name="first_name" required className="tr-form-input" defaultValue={parsedName.first} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">M.I.</label>
                    <input type="text" name="middle_initial" maxLength={1} className="tr-form-input upper" defaultValue={parsedName.mi} />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Last Name</label>
                    <input type="text" name="last_name" required className="tr-form-input" defaultValue={parsedName.last} />
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Contact No.</label>
                  <input type="text" inputMode="numeric" pattern="[0-9]*" name="contact_no" required className="tr-form-input" placeholder="e.g. 09123456789" onInput={digitsOnly} defaultValue={editingEntity?.contact_no || ''} />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Address</label>
                  <input type="text" name="address" className="tr-form-input" defaultValue={editingEntity?.address || ''} />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Assigned Agent</label>
                  <select name="assigned_agent_id" className="tr-form-select" defaultValue={editingEntity?.assigned_agent_id ?? ''}>
                    <option value="">-- Unassigned --</option>
                    {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Save Client</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PROPERTY MODAL */}
      {modalType === 'property' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Add New Property</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleCreateProperty}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Title No.</label>
                  <input type="text" name="title_no" required className="tr-form-input" placeholder="e.g. TCT-12345" />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Location</label>
                  <input type="text" name="location" required className="tr-form-input" placeholder="e.g. Block 4, Lot 12" />
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Area (sqm)</label>
                    <input type="number" step="0.01" min="0.01" name="area_sqm" required className="tr-form-input" placeholder="e.g. 120" />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Asking Price (₱)</label>
                    <input type="number" step="0.01" min="0" name="asking_price" required className="tr-form-input" placeholder="0.00" />
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Status</label>
                  <select name="status" className="tr-form-select" defaultValue="available">
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Property Photos (Required)</label>
                  <input
                    type="file"
                    name="photos"
                    accept="image/*"
                    multiple
                    required
                    className="tr-form-input"
                    onChange={(e) => setNewPropertyPhotos(Array.from(e.target.files || []))}
                  />
                  {newPropertyPhotos.length > 0 && (
                    <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                      {newPropertyPhotos.length} photo(s) selected
                    </span>
                  )}
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Description</label>
                  <input type="text" name="description" className="tr-form-input" placeholder="Optional notes..." />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Create Property</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD PROPERTY PHOTOS MODAL */}
      {modalType === 'property_photos' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Add Photos — {editingEntity.title_no || `Property #${editingEntity.id}`}</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleUploadPropertyPhotos}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Select Images</label>
                  <input
                    type="file"
                    name="photos"
                    accept="image/*"
                    multiple
                    required
                    className="tr-form-input"
                    onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
                  />
                </div>
                {photoFiles.length > 0 && (
                  <div style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                    {photoFiles.length} file(s) selected
                  </div>
                )}
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Upload Photos</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE SALE MODAL */}
      {modalType === 'sale_create' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Create New Sale</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleCreateSale}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Client</label>
                  <select name="client_id" className="tr-form-select" required>
                    <option value="">Select Client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                  </select>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Property</label>
                  <select name="property_id" className="tr-form-select" required>
                    <option value="">Select Property...</option>
                    {properties.map(p => {
                      const pPrice = p.asking_price ?? p.price;
                      return (
                        <option key={p.id} value={p.id}>
                          {p.title_no || `Property #${p.id}`} — {p.location || ''} ({formatPrice(pPrice)})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Agent</label>
                    <select name="agent_id" className="tr-form-select">
                      <option value="">-- Use Client's Assigned Agent --</option>
                      {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select>
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Staff</label>
                    <select name="staff_id" className="tr-form-select" required>
                      <option value="">Select Staff...</option>
                      {staffList.map(s => <option key={s.id} value={s.id}>{s.full_name || s.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Sale Price (₱)</label>
                    <input type="number" step="0.01" min="0.01" name="sale_price" required className="tr-form-input" placeholder="0.00" />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Commission Amount (₱)</label>
                    <input type="number" step="0.01" min="0" name="commission_amount" className="tr-form-input" placeholder="0.00" defaultValue="0" />
                  </div>
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Payment Type</label>
                    <select
                      name="payment_type"
                      className="tr-form-select"
                      value={salePaymentType}
                      onChange={(e) => setSalePaymentType(e.target.value)}
                    >
                      <option value="cash">Cash</option>
                      <option value="installment">Installment</option>
                    </select>
                  </div>
                  {salePaymentType === 'installment' && (
                    <div className="tr-form-group">
                      <label className="tr-form-label">Term Months</label>
                      <input type="number" name="term_months" min="1" required className="tr-form-input" placeholder="e.g. 24" />
                    </div>
                  )}
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Create Sale</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT STAFF MODAL */}
      {modalType === 'staff' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{editingEntity ? 'Edit Staff' : 'Add Staff'}</h2>
              <button className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleSaveStaff}>
              <div className="tr-modal-body">
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">First Name</label>
                    <input
                      type="text"
                      name="first_name"
                      required
                      className="tr-form-input"
                      defaultValue={staffNameParts.firstName}
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Last Name</label>
                    <input
                      type="text"
                      name="last_name"
                      required
                      className="tr-form-input"
                      defaultValue={staffNameParts.lastName}
                    />
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Position</label>
                  <input
                    type="text"
                    name="position"
                    required
                    className="tr-form-input"
                    placeholder="e.g. Accountant, Liaison"
                    defaultValue={editingEntity?.position || editingEntity?.role || ''}
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Contact No.</label>
                  <input
                    type="text"
                    name="contact_no"
                    className="tr-form-input"
                    placeholder="e.g. 09123456789"
                    onInput={digitsOnly}
                    defaultValue={editingEntity?.contact_no || ''}
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Save Staff</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmModal && (
        <div className="tr-modal-overlay top-layer" onClick={() => setConfirmModal(null)}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{confirmModal.title}</h2>
              <button className="tr-modal-close" onClick={() => setConfirmModal(null)}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: 'var(--text-dark)' }}>
                {confirmModal.message}
              </p>
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={() => setConfirmModal(null)}>Cancel</button>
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

      {/* NOTICE / ALERT MODAL */}
      {noticeModal && (
        <div className="tr-modal-overlay top-layer" onClick={() => setNoticeModal(null)}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">{noticeModal.title}</h2>
              <button className="tr-modal-close" onClick={() => setNoticeModal(null)}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: 'var(--text-dark)' }}>
                {noticeModal.message}
              </p>
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-primary" onClick={() => setNoticeModal(null)}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}