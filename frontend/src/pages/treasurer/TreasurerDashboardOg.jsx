// src/pages/treasurer/TreasurerDashboard.jsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { uploadPropertyPhotos } from '../../api/propertyService';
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
const CheckCircleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
);
const LogOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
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
const DownloadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
);
const BookmarkIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
);
const ChevronIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
);

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024; // 10MB per image
const PAGE_SIZE = 20;

// --- PAGINATION HELPER & COMPONENT ---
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
    endEntry: Math.min(startIndex + pageSize, totalItems)
  };
};

const PaginationBar = ({ pagination, onPageChange, label = 'entries' }) => {
  const { currentPage, totalPages, totalItems, startEntry, endEntry } = pagination;
  if (totalItems === 0) return null;

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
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
        Showing <strong>{startEntry}</strong>–<strong>{endEntry}</strong> of <strong>{totalItems}</strong> {label}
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
              <span key={`ellipsis-${idx}`} className="tr-page-ellipsis">…</span>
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
};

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

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

const getSaleTimestamp = (sale) => {
  const raw = sale?.sale_date ?? sale?.created_at ?? sale?.date ?? null;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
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

const buildPickedFiles = (fileList, currentItems = []) => {
  const incoming = Array.from(fileList || []);
  const validItems = [];
  const rejectedNames = [];

  incoming.forEach((file) => {
    const isImage = file.type.startsWith('image/');
    const withinSize = file.size <= MAX_PHOTO_SIZE_BYTES;
    if (!isImage || !withinSize) {
      rejectedNames.push(file.name);
      return;
    }
    const alreadyAdded = currentItems.some(
      (item) => item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified
    );
    if (!alreadyAdded) {
      validItems.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file)
      });
    }
  });

  return { validItems, rejectedNames };
};

const extractPropertyPhotos = (prop) => {
  const rawList = Array.isArray(prop?.photos)
    ? prop.photos
    : Array.isArray(prop?.photo_urls)
      ? prop.photo_urls
      : Array.isArray(prop?.image_urls)
        ? prop.image_urls
        : [];

  return rawList
    .map((item) => {
      if (typeof item === 'string') return { url: item, caption: '' };
      const url = item?.file_url || item?.url;
      if (!url) return null;
      return { url, caption: item?.caption || '' };
    })
    .filter(Boolean);
};

const extractList = (res) => {
  const root = res?.data;
  if (!root) return [];
  if (Array.isArray(root)) return root;
  const candidates = [
    root.data,
    root.properties,
    root.items,
    root.rows,
    root.records,
    root.results,
    root.staff,
    root.clients,
    root.agents,
    root.sales,
    root.payments,
    root.expenses,
    root.documents,
    root.accounts,
    root.reservations,
    root.data?.data,
    root.data?.properties,
    root.data?.items,
    root.data?.rows
  ];
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

const formatApiError = (err, fallback) => {
  const status = err?.response?.status;
  const apiErrors = err?.response?.data?.errors;
  if (apiErrors && typeof apiErrors === 'object') {
    return Object.entries(apiErrors)
      .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
      .join(' | ');
  }
  const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || fallback;
  return status === 404 ? `API Endpoint not found (404): ${msg}` : msg;
};

const PROFILE_KEY = 'treasurer_profile';
const EDITED_TX_KEY = 'treasurer_edited_transactions_v1';
const DEFAULT_PROFILE = { firstName: 'Treasurer', lastName: 'User' };

const SALE_DOCUMENT_TYPES = [
  'Deed of Sale',
  'BIR eCAR',
  'Land Title Transfer',
  'Tax Declaration'
];

const VALID_DOC_STATUSES = ['Pending', 'In Progress', 'Complete'];

const DOC_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'incomplete', label: 'Incomplete' },
  { id: 'complete', label: 'Complete' }
];

const PROPERTY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' }
];

const TX_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'payment', label: 'Payments' },
  { id: 'expense', label: 'Expenses' },
  { id: 'reversed', label: 'Reversed' }
];

const docMatchesFilter = (doc, filter) => {
  if (filter === 'all') return true;
  if (filter === 'pending') return doc.status === 'Pending';
  if (filter === 'incomplete') return doc.status === 'In Progress';
  if (filter === 'complete') return doc.status === 'Complete';
  return true;
};

const getDocTimestamp = (doc) => {
  const raw = doc?.updated_at ?? doc?.created_at ?? doc?.date ?? null;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const isAllFourDocsCompleted = (docs = []) => {
  if (!Array.isArray(docs) || docs.length < 4) return false;
  const completedTypes = new Set(
    docs
      .filter(d => normalizeDocStatus(d.status) === 'Complete')
      .map(d => String(d.doc_type || d.document_type || d.type || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const allFourTypesDone = SALE_DOCUMENT_TYPES.every(type =>
    completedTypes.has(type.toLowerCase())
  );
  return allFourTypesDone || (docs.length === 4 && docs.every(d => normalizeDocStatus(d.status) === 'Complete'));
};

const REPORT_TYPES = [
  { id: 'sales', label: 'Sales Report' },
  { id: 'collections', label: 'Collections' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'inventory', label: 'Inventory' }
];

const normalizeDocStatus = (status) => {
  const raw = String(status || '').trim().toLowerCase();
  if (raw === 'in progress' || raw === 'in_progress' || raw === 'processing') return 'In Progress';
  if (raw === 'complete' || raw === 'completed' || raw === 'done') return 'Complete';
  return 'Pending';
};

const REPORT_ROW_KEYS = [
  'rows', 'records', 'items', 'results', 'report', 'sales', 'collections',
  'payments', 'expenses', 'inventory', 'properties', 'transactions', 'details', 'list'
];
const REPORT_META_KEYS = ['success', 'status', 'message', 'code', 'error'];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const unwrapReportPayload = (payload) => {
  let cur = payload;
  for (let i = 0; i < 3; i++) {
    if (
      isPlainObject(cur) &&
      cur.data !== undefined &&
      cur.data !== null &&
      Object.keys(cur).every(k => k === 'data' || REPORT_META_KEYS.includes(k))
    ) {
      cur = cur.data;
    } else {
      break;
    }
  }
  return cur;
};

const flattenReportRow = (row) => {
  if (!isPlainObject(row)) return { value: row };
  const out = {};
  Object.entries(row).forEach(([k, v]) => {
    if (isPlainObject(v)) {
      Object.entries(v).forEach(([k2, v2]) => { out[`${k}_${k2}`] = v2; });
    } else {
      out[k] = v;
    }
  });
  return out;
};

const normalizeReportPayload = (payload) => {
  const body = unwrapReportPayload(payload);
  if (body === null || body === undefined) return null;
  if (Array.isArray(body)) {
    return { rows: body.map(flattenReportRow), summary: null, totals: null };
  }
  if (!isPlainObject(body)) {
    return { rows: null, summary: { result: body }, totals: null };
  }

  let flat = body;
  if (body.data !== undefined && body.data !== null) {
    flat = { ...body, ...(Array.isArray(body.data) ? { rows: body.data } : (isPlainObject(body.data) ? body.data : {})) };
    delete flat.data;
  }

  let rowsKey = REPORT_ROW_KEYS.find(k => Array.isArray(flat[k]) && flat[k].length > 0);
  if (!rowsKey) rowsKey = Object.keys(flat).find(k => Array.isArray(flat[k]) && flat[k].length > 0);
  const rows = rowsKey ? flat[rowsKey].map(flattenReportRow) : null;

  const skip = new Set([rowsKey, 'summary', 'totals', ...REPORT_META_KEYS]);
  const scalars = {};
  Object.entries(flat).forEach(([k, v]) => {
    if (skip.has(k)) return;
    if (v === null || v === undefined) return;
    if (typeof v === 'object') return;
    scalars[k] = v;
  });

  const summaryObj = { ...scalars, ...(isPlainObject(flat.summary) ? flat.summary : {}) };
  const totalsObj = isPlainObject(flat.totals) ? flat.totals : null;

  return {
    rows,
    summary: Object.keys(summaryObj).length > 0 ? summaryObj : null,
    totals: totalsObj && Object.keys(totalsObj).length > 0 ? totalsObj : null
  };
};

const MONEY_KEY_RE = /(amount|price|balance|revenue|commission|paid|collected|cost|income|expense)/i;
const NON_MONEY_KEY_RE = /(^id$|_id$|count|_no$|number|type|category|status|term|months|description)/i;
const DATE_KEY_RE = /(date|_at)$/i;

const formatReportCell = (value, key = '') => {
  if (value === null || value === undefined || value === '') return '—';

  const numeric =
    typeof value === 'number' ||
    (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)));

  if (numeric && MONEY_KEY_RE.test(key) && !NON_MONEY_KEY_RE.test(key)) {
    return formatPrice(Number(value));
  }
  if (typeof value === 'string' && DATE_KEY_RE.test(key)) return formatDate(value);

  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? value.toLocaleString('en-PH', { maximumFractionDigits: 2 })
      : String(value);
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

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
  const [clientAgentSearch, setClientAgentSearch] = useState('');

  // Properties, Reservations & Photo Downloads
  const [properties, setProperties] = useState([]);
  const [archivedProperties, setArchivedProperties] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [showArchivedProperties, setShowArchivedProperties] = useState(false);
  const [propertyStatusFilter, setPropertyStatusFilter] = useState('all'); // 'all' | 'available' | 'reserved'
  const [propertySearch, setPropertySearch] = useState('');
  const [newPropertyFiles, setNewPropertyFiles] = useState([]);
  const [newPropertyCaption, setNewPropertyCaption] = useState('');
  const [uploadPhotoFiles, setUploadPhotoFiles] = useState([]);
  const [uploadPhotoCaption, setUploadPhotoCaption] = useState('');
  const [downloadingPhotoIndex, setDownloadingPhotoIndex] = useState(null);
  const [downloadingAllPhotos, setDownloadingAllPhotos] = useState(false);
  const [reserveClientId, setReserveClientId] = useState('');
  const [reserveAgentId, setReserveAgentId] = useState('');
  const [reserveExpiresAt, setReserveExpiresAt] = useState('');
  const [reserveNotes, setReserveNotes] = useState('');
  const [activeReservationDetail, setActiveReservationDetail] = useState(null);
  const [loadingReservationDetail, setLoadingReservationDetail] = useState(false);
  const newPropFileInputRef = useRef(null);
  const addPhotoFileInputRef = useRef(null);

  // Sales
  const [archivedSales, setArchivedSales] = useState([]);
  const [activeSales, setActiveSales] = useState([]);
  const [salePaymentType, setSalePaymentType] = useState('cash');
  const [saleSelectedPropertyId, setSaleSelectedPropertyId] = useState('');
  const [saleSelectedClientId, setSaleSelectedClientId] = useState('');
  const [saleSelectedAgentId, setSaleSelectedAgentId] = useState('');
  const [saleSearch, setSaleSearch] = useState('');
  const [saleDateSort, setSaleDateSort] = useState('recent'); // 'recent' | 'oldest'

  // Documents
  const [documents, setDocuments] = useState([]);
  const [editingDocMeta, setEditingDocMeta] = useState({});
  const [searchSaleId, setSearchSaleId] = useState('');
  const [appliedSaleId, setAppliedSaleId] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState('all');
  const [docSortOrder, setDocSortOrder] = useState('recent'); // 'recent' | 'oldest'
  const [expandedDocSales, setExpandedDocSales] = useState({});
  const [expandedCompletedDocSales, setExpandedCompletedDocSales] = useState({});

  // Accounts, Payments, Expenses, Edits & Reversals
  const [accounts, setAccounts] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [editedTxMap, setEditedTxMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(EDITED_TX_KEY)) || {};
    } catch (err) {
      return {};
    }
  });
  const [summaryStats, setSummaryStats] = useState({ pending_docs: 0, amortizations: 0, expenses: 0, sales_this_month: null, sales_this_month_amount: null });
  const [paymentSaleId, setPaymentSaleId] = useState('');
  const [paymentSchedules, setPaymentSchedules] = useState([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [saleBalance, setSaleBalance] = useState(null);
  const [loadingSaleDetails, setLoadingSaleDetails] = useState(false);
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'payment' | 'expense' | 'reversed'
  const [txSortOrder, setTxSortOrder] = useState('recent'); // 'recent' | 'oldest'
  const [txSearch, setTxSearch] = useState('');
  const [editTxTarget, setEditTxTarget] = useState(null);
  const [editTxReason, setEditTxReason] = useState('');

  // Staff
  const [staffList, setStaffList] = useState([]);
  const [archivedStaff, setArchivedStaff] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');

  // Reports
  const [reportType, setReportType] = useState('sales');
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [reportFilters, setReportFilters] = useState({ from: '', to: '' });
  const fromDateRef = useRef(null);
  const toDateRef = useRef(null);
  const reportReqRef = useRef(0);

  // Pagination States (20 entries per page for every section)
  const [clientsPage, setClientsPage] = useState(1);
  const [agentsPage, setAgentsPage] = useState(1);
  const [archivedClientsPage, setArchivedClientsPage] = useState(1);
  const [archivedAgentsPage, setArchivedAgentsPage] = useState(1);
  const [propertiesPage, setPropertiesPage] = useState(1);
  const [soldPropertiesPage, setSoldPropertiesPage] = useState(1);
  const [salesPage, setSalesPage] = useState(1);
  const [archivedSalesPage, setArchivedSalesPage] = useState(1);
  const [transactionsPage, setTransactionsPage] = useState(1);
  const [docGroupsPage, setDocGroupsPage] = useState(1);
  const [completedDocGroupsPage, setCompletedDocGroupsPage] = useState(1);
  const [staffPage, setStaffPage] = useState(1);
  const [archivedStaffPage, setArchivedStaffPage] = useState(1);
  const [reportsPage, setReportsPage] = useState(1);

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

  const clearPhotoPickers = () => {
    setNewPropertyFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setUploadPhotoFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setNewPropertyCaption('');
    setUploadPhotoCaption('');
    if (newPropFileInputRef.current) newPropFileInputRef.current.value = '';
    if (addPhotoFileInputRef.current) addPhotoFileInputRef.current.value = '';
  };

  const markTransactionEditedOnce = (txKey, reason) => {
    setEditedTxMap(prev => {
      const next = { ...prev, [txKey]: { edited: true, reason, editedAt: new Date().toISOString() } };
      try { localStorage.setItem(EDITED_TX_KEY, JSON.stringify(next)); } catch (err) {}
      return next;
    });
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
          expenses: data.expenses ?? 0,
          sales_this_month: data.sales_this_month ?? data.monthly_sales ?? null,
          sales_this_month_amount: data.sales_this_month_amount ?? data.monthly_sales_amount ?? null
        });
      }
    } catch (err) {}
  };

  const fetchLookupLists = async () => {
    const [accRes, cliRes, agRes, propRes, stRes, salesRes, resvRes] = await Promise.all([
      axiosClient.get('/ledger/accounts').catch(() => ({ data: [] })),
      axiosClient.get('/clients').catch(() => ({ data: [] })),
      axiosClient.get('/agents').catch(() => ({ data: [] })),
      axiosClient.get('/properties', { params: { limit: 1000 } }).catch(() => ({ data: [] })),
      axiosClient.get('/staff').catch(() => ({ data: [] })),
      axiosClient.get('/sales').catch(() => ({ data: [] })),
      axiosClient.get('/properties/reservations', { params: { status: 'active' } }).catch(() => ({ data: [] }))
    ]);
    setAccounts(extractList(accRes));
    setClients(extractList(cliRes));
    setAgents(extractList(agRes));
    setProperties(extractList(propRes));
    setStaffList(extractList(stRes));
    setActiveSales(extractList(salesRes));
    setActiveReservations(extractList(resvRes));
  };

  useEffect(() => {
    fetchLookupLists();
    fetchSummaryStats();
  }, []);

  const hydrateDocumentsState = (list) => {
    const normalizedList = list.map(doc => ({
      ...doc,
      status: normalizeDocStatus(doc.status)
    }));
    setEditingDocMeta(prev => {
      const next = { ...prev };
      normalizedList.forEach(doc => {
        next[doc.id] = {
          location: doc.location ?? doc.physical_location ?? '',
          notes: doc.notes ?? ''
        };
      });
      return next;
    });
    return normalizedList;
  };

  const fetchAllDocuments = async () => {
    let list = [];
    try {
      const res = await axiosClient.get('/documents');
      list = extractList(res);
    } catch (err) {
      list = [];
    }

    if (list.length === 0) {
      let sales = [];
      try {
        sales = extractList(await axiosClient.get('/sales'));
      } catch (err) {
        sales = [];
      }
      const perSale = await Promise.all(
        sales.map(sale =>
          axiosClient
            .get(`/documents/sale/${sale.sale_id ?? sale.id}`)
            .then(extractList)
            .catch(() => [])
        )
      );
      list = perSale.flat();
    }

    const seen = new Set();
    const unique = list.filter(doc => {
      if (doc?.id === undefined || doc?.id === null) return true;
      if (seen.has(doc.id)) return false;
      seen.add(doc.id);
      return true;
    });

    return hydrateDocumentsState(unique);
  };

  const fetchReport = async (type = reportType, range = reportFilters) => {
    const reqId = ++reportReqRef.current;
    setLoadingReport(true);
    setReportError(null);
    setReportData(null);
    setReportsPage(1);

    try {
      if (range?.from && range?.to && range.from > range.to) {
        throw new Error('The From date cannot be later than the To date.');
      }

      const dateParams = {};
      if (range?.from) { dateParams.from = range.from; dateParams.start_date = range.from; }
      if (range?.to) { dateParams.to = range.to; dateParams.end_date = range.to; }

      const endpoints = [
        { url: `/reports/${type}`, params: dateParams },
        { url: '/reports', params: { type, ...dateParams } },
        { url: `/reports/${type}-report`, params: dateParams }
      ];

      let res = null;
      let lastErr = null;

      for (const ep of endpoints) {
        try {
          res = await axiosClient.get(ep.url, { params: ep.params });
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          if (err?.response?.status && err.response.status !== 404) {
            throw err;
          }
        }
      }

      if (!res) {
        throw lastErr || new Error(`No report endpoint found for "${type}".`);
      }

      if (reqId !== reportReqRef.current) return;

      const normalized = normalizeReportPayload(res?.data ?? null);

      const hasRows = Array.isArray(normalized?.rows) && normalized.rows.length > 0;
      const hasSummary = normalized?.summary && Object.keys(normalized.summary).length > 0;
      const hasTotals = normalized?.totals && Object.keys(normalized.totals).length > 0;

      if (!hasRows && !hasSummary && !hasTotals) {
        setReportError('There is no information available to generate this report for the selected criteria.');
        return;
      }

      setReportData(normalized);
    } catch (err) {
      if (reqId !== reportReqRef.current) return;
      setReportError(
        formatApiError(err, 'Unable to generate a report at this time. Please check your backend /reports routes.')
      );
      setReportData(null);
    } finally {
      if (reqId === reportReqRef.current) setLoadingReport(false);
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
        const [propRes, archPropRes, resvRes, cliRes, agRes] = await Promise.all([
          axiosClient.get('/properties', { params: { limit: 1000 } }),
          axiosClient.get('/properties/archived').catch(() => ({ data: [] })),
          axiosClient.get('/properties/reservations', { params: { status: 'active' } }).catch(() => ({ data: [] })),
          axiosClient.get('/clients').catch(() => ({ data: [] })),
          axiosClient.get('/agents').catch(() => ({ data: [] }))
        ]);
        setProperties(extractList(propRes));
        setArchivedProperties(extractList(archPropRes));
        setActiveReservations(extractList(resvRes));
        if (extractList(cliRes).length > 0) setClients(extractList(cliRes));
        if (extractList(agRes).length > 0) setAgents(extractList(agRes));
      } else if (activeTab === 'sales') {
        const [archivedRes, activeRes, propRes, cliRes, agRes, stRes, resvRes] = await Promise.all([
          axiosClient.get('/sales/archived').catch(() => ({ data: [] })),
          axiosClient.get('/sales'),
          axiosClient.get('/properties', { params: { limit: 1000 } }).catch(() => ({ data: [] })),
          axiosClient.get('/clients').catch(() => ({ data: [] })),
          axiosClient.get('/agents').catch(() => ({ data: [] })),
          axiosClient.get('/staff').catch(() => ({ data: [] })),
          axiosClient.get('/properties/reservations', { params: { status: 'active' } }).catch(() => ({ data: [] }))
        ]);
        setArchivedSales(extractList(archivedRes));
        setActiveSales(extractList(activeRes));
        setProperties(extractList(propRes));
        setClients(extractList(cliRes));
        setAgents(extractList(agRes));
        setStaffList(extractList(stRes));
        setActiveReservations(extractList(resvRes));
      } else if (activeTab === 'payments') {
        const [payRes, expRes, accRes, salesRes] = await Promise.all([
          axiosClient.get('/payments').catch(() => ({ data: [] })),
          axiosClient.get('/expenses').catch(() => ({ data: [] })),
          axiosClient.get('/ledger/accounts').catch(() => ({ data: [] })),
          axiosClient.get('/sales').catch(() => ({ data: [] }))
        ]);
        setActiveSales(extractList(salesRes));
        setPayments(extractList(payRes));
        setExpenses(extractList(expRes));
        if (extractList(accRes).length > 0) setAccounts(extractList(accRes));
      } else if (activeTab === 'documents') {
        setAppliedSaleId('');
        setSearchSaleId('');
        const docsList = await fetchAllDocuments().catch(() => []);
        setDocuments(docsList);
      } else if (activeTab === 'staff') {
        const [stRes, archStRes] = await Promise.all([
          axiosClient.get('/staff'),
          axiosClient.get('/staff/archived').catch(() => ({ data: [] }))
        ]);
        setStaffList(extractList(stRes));
        setArchivedStaff(extractList(archStRes));
      } else if (activeTab === 'reports') {
        await fetchReport(reportType, reportFilters);
      }
    } catch (err) {
      setError(formatApiError(err, 'Failed to load data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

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
    clearPhotoPickers();
    setModalType(null);
    setEditingEntity(null);
    setReverseTarget(null);
    setReverseReason('');
    setEditTxTarget(null);
    setEditTxReason('');
    setSalePaymentType('cash');
    setSaleSelectedPropertyId('');
    setSaleSelectedClientId('');
    setSaleSelectedAgentId('');
    setReserveClientId('');
    setReserveAgentId('');
    setReserveExpiresAt('');
    setReserveNotes('');
    setActiveReservationDetail(null);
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
  useEffect(() => {
    setClientsPage(1);
    setAgentsPage(1);
  }, [clientAgentSearch]);

  const filteredClients = useMemo(() => {
    const q = clientAgentSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(client => {
      const idCode = `cl-${String(client.id ?? '').padStart(4, '0')}`;
      const assignedAgent = agents.find(a => Number(a.id) === Number(client.assigned_agent_id));
      const agentName = assignedAgent?.name || client.agent_name || 'unassigned';
      return (
        idCode.includes(q) ||
        String(client.id ?? '').toLowerCase().includes(q) ||
        String(client.full_name || '').toLowerCase().includes(q) ||
        String(client.contact_no || '').toLowerCase().includes(q) ||
        String(client.address || '').toLowerCase().includes(q) ||
        String(agentName).toLowerCase().includes(q)
      );
    });
  }, [clients, agents, clientAgentSearch]);

  const filteredAgents = useMemo(() => {
    const q = clientAgentSearch.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter(agent => {
      const idCode = `ag-${String(agent.id ?? '').padStart(4, '0')}`;
      return (
        idCode.includes(q) ||
        String(agent.id ?? '').toLowerCase().includes(q) ||
        String(agent.name || '').toLowerCase().includes(q) ||
        String(agent.contact_no || '').toLowerCase().includes(q)
      );
    });
  }, [agents, clientAgentSearch]);

  const paginatedClients = usePagination(filteredClients, clientsPage, setClientsPage);
  const paginatedAgents = usePagination(filteredAgents, agentsPage, setAgentsPage);
  const paginatedArchivedClients = usePagination(archivedClients, archivedClientsPage, setArchivedClientsPage);
  const paginatedArchivedAgents = usePagination(archivedAgents, archivedAgentsPage, setArchivedAgentsPage);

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

  // --- PROPERTIES, RESERVATIONS & PHOTO DOWNLOADS ---
  useEffect(() => {
    setPropertiesPage(1);
    setSoldPropertiesPage(1);
  }, [propertySearch, propertyStatusFilter, showArchivedProperties]);

  const reservationsByPropertyId = useMemo(() => {
    const map = new Map();
    activeReservations.forEach((r) => {
      if (r?.property_id !== undefined && r?.property_id !== null) {
        map.set(Number(r.property_id), r);
      }
    });
    return map;
  }, [activeReservations]);

  const soldProperties = useMemo(() => {
    const q = propertySearch.trim().toLowerCase();
    return properties
      .map((prop, idx) => ({ ...prop, _id: prop.id ?? prop.property_id ?? idx + 1 }))
      .filter(prop => String(prop.status || '').toLowerCase() === 'sold')
      .filter(prop => {
        if (!q) return true;
        const idCode = `pr-${String(prop._id).padStart(4, '0')}`;
        const areaVal = prop.area_sqm ?? prop.lot_area ?? '';
        const priceVal = prop.asking_price ?? prop.price ?? '';
        return (
          idCode.includes(q) ||
          String(prop._id).toLowerCase().includes(q) ||
          String(prop.title_no || '').toLowerCase().includes(q) ||
          String(prop.location || '').toLowerCase().includes(q) ||
          String(areaVal).toLowerCase().includes(q) ||
          String(priceVal).toLowerCase().includes(q)
        );
      });
  }, [properties, propertySearch]);

  const nonSoldActiveProperties = useMemo(() => {
    return properties.filter(p => String(p.status || 'available').toLowerCase() !== 'sold');
  }, [properties]);

  const propertyCounts = useMemo(() => {
    const source = showArchivedProperties ? archivedProperties : nonSoldActiveProperties;
    return {
      all: source.length,
      available: source.filter(p => String(p.status || 'available').toLowerCase() === 'available').length,
      reserved: source.filter(p => String(p.status || '').toLowerCase() === 'reserved').length
    };
  }, [nonSoldActiveProperties, archivedProperties, showArchivedProperties]);

  const filteredProperties = useMemo(() => {
    const source = showArchivedProperties ? archivedProperties : nonSoldActiveProperties;
    const q = propertySearch.trim().toLowerCase();

    return source.filter((prop, idx) => {
      const propId = prop.id ?? prop.property_id ?? idx + 1;
      const statusVal = showArchivedProperties
        ? 'archived'
        : String(prop.status || 'available').toLowerCase();

      if (!showArchivedProperties && propertyStatusFilter !== 'all' && statusVal !== propertyStatusFilter) {
        return false;
      }

      if (!q) return true;
      const idCode = `pr-${String(propId).padStart(4, '0')}`;
      const areaVal = prop.area_sqm ?? prop.lot_area ?? '';
      const priceVal = prop.asking_price ?? prop.price ?? '';
      const resv = reservationsByPropertyId.get(Number(propId));
      const resvClient = resv?.client_name || '';
      const resvAgent = resv?.agent_name || '';
      return (
        idCode.includes(q) ||
        String(propId).toLowerCase().includes(q) ||
        String(prop.title_no || '').toLowerCase().includes(q) ||
        String(prop.location || '').toLowerCase().includes(q) ||
        String(areaVal).toLowerCase().includes(q) ||
        String(priceVal).toLowerCase().includes(q) ||
        String(resvClient).toLowerCase().includes(q) ||
        String(resvAgent).toLowerCase().includes(q) ||
        statusVal.includes(q)
      );
    });
  }, [nonSoldActiveProperties, archivedProperties, showArchivedProperties, propertyStatusFilter, propertySearch, reservationsByPropertyId]);

  const paginatedProperties = usePagination(filteredProperties, propertiesPage, setPropertiesPage);
  const paginatedSoldProperties = usePagination(soldProperties, soldPropertiesPage, setSoldPropertiesPage);

  // Download single photo from Property Photos modal
  const handleDownloadPropertyPhoto = async (photoUrl, index = 0) => {
    if (!photoUrl) return;
    setDownloadingPhotoIndex(index);
    const titleSlug = String(editingEntity?.title_no || `property-${editingEntity?.id || 'photo'}`)
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_');

    try {
      const response = await fetch(photoUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Unable to fetch image');
      const blob = await response.blob();
      const mimeExt = (blob.type && blob.type.split('/')[1]) || '';
      const cleanUrlExt = photoUrl.split('?')[0].split('.').pop();
      const ext = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(cleanUrlExt?.toLowerCase())
        ? cleanUrlExt.toLowerCase()
        : (mimeExt === 'jpeg' ? 'jpg' : (mimeExt || 'jpg'));
      const filename = `${titleSlug}_photo_${index + 1}.${ext}`;

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      // Fallback for cross-origin URLs without CORS headers
      const link = document.createElement('a');
      link.href = photoUrl;
      link.download = `${titleSlug}_photo_${index + 1}.jpg`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloadingPhotoIndex(null);
    }
  };

  const handleDownloadAllPropertyPhotos = async (photoItems) => {
    if (!Array.isArray(photoItems) || photoItems.length === 0) return;
    setDownloadingAllPhotos(true);
    try {
      for (let i = 0; i < photoItems.length; i += 1) {
        await handleDownloadPropertyPhoto(photoItems[i].url, i);
      }
    } finally {
      setDownloadingAllPhotos(false);
    }
  };

  // Reserve Property Modal Helpers (aligned with SQL-1 sp_reserve_property & reservationController)
  const openReservePropertyModal = (prop) => {
    setEditingEntity(prop);
    setReserveClientId('');
    setReserveAgentId('');
    setReserveExpiresAt('');
    setReserveNotes('');
    setModalType('reserve_property');
  };

  const handleReserveClientSelect = (clientIdStr) => {
    setReserveClientId(clientIdStr);
    if (!clientIdStr) {
      setReserveAgentId('');
      return;
    }
    const foundClient = clients.find(c => Number(c.id) === Number(clientIdStr));
    if (foundClient?.assigned_agent_id) {
      setReserveAgentId(String(foundClient.assigned_agent_id));
    } else {
      setReserveAgentId('');
    }
  };

  const handleSubmitReserveProperty = async (e) => {
    e.preventDefault();
    if (!editingEntity?.id) return;
    if (!reserveClientId) {
      showNotice('Client Required', 'Please select a client to reserve this property.');
      return;
    }
    if (reserveNotes.trim().length > 300) {
      showNotice('Notes Too Long', 'Reservation notes must be 300 characters or less.');
      return;
    }

    const payload = {
      client_id: parseInt(reserveClientId, 10),
      agent_id: reserveAgentId ? parseInt(reserveAgentId, 10) : null,
      notes: reserveNotes.trim() || ''
    };

    if (reserveExpiresAt) {
      const parsedDate = new Date(reserveExpiresAt);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
        showNotice('Invalid Expiry Date', 'Expiry date and time must be in the future.');
        return;
      }
      payload.expires_at = parsedDate.toISOString();
    }

    try {
      const res = await axiosClient.post(`/properties/${editingEntity.id}/reserve`, payload);
      const createdResv = res?.data?.reservation;
      closeModal();
      await fetchTabData();
      showNotice(
        'Property Reserved',
        createdResv?.client_name
          ? `${editingEntity.title_no || `Property #${editingEntity.id}`} has been reserved for ${createdResv.client_name}.`
          : `${editingEntity.title_no || `Property #${editingEntity.id}`} has been reserved.`
      );
    } catch (err) {
      showNotice('Reservation Failed', formatApiError(err, 'Unable to reserve property.'));
    }
  };

  const openReservationDetailsModal = async (prop) => {
    setEditingEntity(prop);
    const cached = reservationsByPropertyId.get(Number(prop.id)) || null;
    setActiveReservationDetail(cached);
    setModalType('reservation_details');
    setLoadingReservationDetail(true);
    try {
      const res = await axiosClient.get(`/properties/${prop.id}/reservation`);
      const fetched = res?.data?.reservation || res?.data?.data?.reservation || null;
      if (fetched) setActiveReservationDetail(fetched);
    } catch (err) {
      // Keep cached reservation if endpoint fallback is used
    } finally {
      setLoadingReservationDetail(false);
    }
  };

  const handleCancelPropertyReservation = (prop) => {
    askConfirm(
      'Cancel Reservation',
      `Cancel the active reservation for ${prop.title_no || `Property #${prop.id}`} and make it available again?`,
      async () => {
        try {
          await axiosClient.put(`/properties/${prop.id}/cancel-reservation`);
          if (modalType === 'reservation_details') closeModal();
          await fetchTabData();
          showNotice('Reservation Cancelled', 'Reservation cancelled. The lot is available again.');
        } catch (err) {
          showNotice('Cancellation Failed', formatApiError(err, 'Unable to cancel reservation.'));
        }
      },
      'Cancel Reservation'
    );
  };

  const handleNewPropertyFileChange = (e) => {
    const { validItems, rejectedNames } = buildPickedFiles(e.target.files, newPropertyFiles);
    if (rejectedNames.length > 0) {
      showNotice(
        'Some Files Skipped',
        `Only image files up to 10 MB each are allowed. Skipped: ${rejectedNames.join(', ')}`
      );
    }
    if (validItems.length > 0) {
      setNewPropertyFiles((prev) => [...prev, ...validItems]);
    }
    e.target.value = '';
  };

  const handleRemoveNewPropertyFile = (id) => {
    setNewPropertyFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUploadPhotoFileChange = (e) => {
    const { validItems, rejectedNames } = buildPickedFiles(e.target.files, uploadPhotoFiles);
    if (rejectedNames.length > 0) {
      showNotice(
        'Some Files Skipped',
        `Only image files up to 10 MB each are allowed. Skipped: ${rejectedNames.join(', ')}`
      );
    }
    if (validItems.length > 0) {
      setUploadPhotoFiles((prev) => [...prev, ...validItems]);
    }
    e.target.value = '';
  };

  const handleRemoveUploadPhotoFile = (id) => {
    setUploadPhotoFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const uploadFilesToProperty = async (propertyId, fileItems, caption = '') => {
    if (!propertyId || !Array.isArray(fileItems) || fileItems.length === 0) {
      return { uploadedCount: 0 };
    }

    await uploadPropertyPhotos(
      propertyId,
      fileItems.map((item) => item.file),
      caption
    );

    return { uploadedCount: fileItems.length };
  };

  const resolvePropertyIdByTitle = async (titleNo) => {
    const res = await axiosClient.get('/properties', { params: { limit: 1000 } }).catch(() => null);
    const list = extractList(res);
    const matched = list.find(
      (p) => String(p.title_no || '').trim().toLowerCase() === String(titleNo || '').trim().toLowerCase()
    );
    return matched?.id ?? matched?.property_id ?? null;
  };

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    if (newPropertyFiles.length === 0) {
      showNotice('Photo Required', 'Please select at least one property photo using the file picker.');
      return;
    }

    const form = e.target;
    const titleNo = form.title_no.value.trim();
    const location = form.location.value.trim();
    const areaSqm = parseFloat(form.area_sqm.value);
    const askingPrice = parseFloat(form.asking_price.value);
    const description = form.description.value.trim();
    const reserveNowClientId = form.reserve_client_id?.value ? parseInt(form.reserve_client_id.value, 10) : null;
    const reserveNowAgentId = form.reserve_agent_id?.value ? parseInt(form.reserve_agent_id.value, 10) : null;

    const payload = {
      title_no: titleNo,
      location,
      area_sqm: areaSqm,
      asking_price: askingPrice,
      status: 'available',
      description
    };

    try {
      const res = await axiosClient.post('/properties', payload);
      const createdRaw = res?.data?.data || res?.data?.property || res?.data || {};
      const resolvedId =
        createdRaw.id ?? createdRaw.property_id ?? (await resolvePropertyIdByTitle(titleNo));

      let uploadResult = { uploadedCount: 0, warning: null };
      if (resolvedId) {
        uploadResult = await uploadFilesToProperty(resolvedId, newPropertyFiles, newPropertyCaption);
        if (reserveNowClientId) {
          await axiosClient.post(`/properties/${resolvedId}/reserve`, {
            client_id: reserveNowClientId,
            agent_id: reserveNowAgentId
          });
        }
      } else {
        uploadResult.warning =
          'Property was created, but its ID could not be resolved immediately to attach the selected photo files.';
      }

      closeModal();
      setShowArchivedProperties(false);
      await fetchTabData();

      if (uploadResult.warning) {
        showNotice('Property Created', uploadResult.warning);
      } else {
        showNotice(
          'Property Created',
          `Property created${reserveNowClientId ? ', reserved for client,' : ''} and ${uploadResult.uploadedCount} photo file(s) uploaded.`
        );
      }
    } catch (err) {
      showNotice('Error Creating Property', formatApiError(err, 'Unable to create property.'));
    }
  };

  const handleSetPropertyStatus = async (prop, nextStatus) => {
    const normalizedNext = String(nextStatus || '').toLowerCase();
    if (normalizedNext === 'sold') {
      showNotice(
        'Create a Sale Instead',
        'Properties automatically mark as sold when you create a sale. Please use the Sales tab to record a sale.'
      );
      return;
    }

    if (normalizedNext === 'reserved') {
      openReservePropertyModal(prop);
      return;
    }

    // Setting back to 'available' cancels active reservation per SQL-3 sp_set_property_status
    const currentStatus = String(prop.status || '').toLowerCase();
    if (currentStatus === 'reserved') {
      handleCancelPropertyReservation(prop);
      return;
    }

    try {
      await axiosClient.put(`/properties/${prop.id}/status`, { status: normalizedNext }).catch(() =>
        axiosClient.put(`/properties/${prop.id}`, { status: normalizedNext })
      );
      fetchTabData();
    } catch (err) {
      showNotice('Status Update Failed', formatApiError(err, 'Unable to update status.'));
    }
  };

  const handleUploadPropertyPhotos = async (e) => {
    e.preventDefault();
    if (!editingEntity) return;

    if (uploadPhotoFiles.length === 0) {
      showNotice('No Files Selected', 'Please choose one or more image files to upload.');
      return;
    }

    try {
      const { uploadedCount, warning } = await uploadFilesToProperty(
        editingEntity.id,
        uploadPhotoFiles,
        uploadPhotoCaption
      );

      closeModal();
      await fetchTabData();

      if (warning) {
        showNotice('Upload Notice', warning);
      } else {
        showNotice(
          'Photos Uploaded',
          `Uploaded ${uploadedCount} photo file(s) to ${editingEntity.title_no || `Property #${editingEntity.id}`}.`
        );
      }
    } catch (err) {
      showNotice('Upload Failed', formatApiError(err, 'Unable to upload property photos.'));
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

  // --- SALES & DOCUMENT TRACKER SEEDING ---
  useEffect(() => {
    setSalesPage(1);
    setArchivedSalesPage(1);
  }, [saleSearch, saleDateSort]);

  const availablePropertiesForSale = useMemo(() => {
    return properties.filter(p => {
      if (p.is_archived) return false;
      const st = String(p.status || 'available').toLowerCase();
      return st !== 'sold' && st !== 'archived';
    });
  }, [properties]);

  const handleSalePropertyChange = (propIdStr) => {
    setSaleSelectedPropertyId(propIdStr);
    if (!propIdStr) return;
    const resv = reservationsByPropertyId.get(Number(propIdStr));
    if (resv) {
      setSaleSelectedClientId(String(resv.client_id));
      if (resv.agent_id) setSaleSelectedAgentId(String(resv.agent_id));
    }
  };

  const filteredAndSortedSales = useMemo(() => {
    const q = saleSearch.trim().toLowerCase();
    const isRecent = saleDateSort === 'recent';

    return activeSales
      .filter(sale => {
        if (!q) return true;
        const idVal = sale.sale_id ?? sale.id ?? '';
        const idCode = `sl-${String(idVal).padStart(4, '0')}`;
        const dateLabel = formatDate(sale.sale_date ?? sale.created_at ?? sale.date).toLowerCase();
        return (
          idCode.includes(q) ||
          String(idVal).toLowerCase().includes(q) ||
          String(sale.client_name || '').toLowerCase().includes(q) ||
          String(sale.property_title || sale.title_no || '').toLowerCase().includes(q) ||
          String(sale.agent_name || '').toLowerCase().includes(q) ||
          String(sale.staff_name || '').toLowerCase().includes(q) ||
          String(sale.sale_price ?? '').toLowerCase().includes(q) ||
          dateLabel.includes(q)
        );
      })
      .sort((a, b) => {
        const tsA = getSaleTimestamp(a);
        const tsB = getSaleTimestamp(b);
        if (tsA !== tsB) return isRecent ? tsB - tsA : tsA - tsB;
        const idA = Number(a.sale_id ?? a.id) || 0;
        const idB = Number(b.sale_id ?? b.id) || 0;
        return isRecent ? idB - idA : idA - idB;
      });
  }, [activeSales, saleSearch, saleDateSort]);

  const filteredAndSortedArchivedSales = useMemo(() => {
    const q = saleSearch.trim().toLowerCase();
    const isRecent = saleDateSort === 'recent';

    return archivedSales
      .filter(sale => {
        if (!q) return true;
        const idVal = sale.sale_id ?? sale.id ?? '';
        const idCode = `sl-${String(idVal).padStart(4, '0')}`;
        const dateLabel = formatDate(sale.sale_date ?? sale.created_at ?? sale.date).toLowerCase();
        return (
          idCode.includes(q) ||
          String(idVal).toLowerCase().includes(q) ||
          String(sale.client_name || '').toLowerCase().includes(q) ||
          String(sale.property_title || sale.title_no || '').toLowerCase().includes(q) ||
          String(sale.agent_name || '').toLowerCase().includes(q) ||
          String(sale.staff_name || '').toLowerCase().includes(q) ||
          String(sale.sale_price ?? '').toLowerCase().includes(q) ||
          dateLabel.includes(q)
        );
      })
      .sort((a, b) => {
        const tsA = getSaleTimestamp(a);
        const tsB = getSaleTimestamp(b);
        if (tsA !== tsB) return isRecent ? tsB - tsA : tsA - tsB;
        const idA = Number(a.sale_id ?? a.id) || 0;
        const idB = Number(b.sale_id ?? b.id) || 0;
        return isRecent ? idB - idA : idA - idB;
      });
  }, [archivedSales, saleSearch, saleDateSort]);

  const paginatedSales = usePagination(filteredAndSortedSales, salesPage, setSalesPage);
  const paginatedArchivedSales = usePagination(filteredAndSortedArchivedSales, archivedSalesPage, setArchivedSalesPage);

  const ensureSaleDocuments = async (saleId) => {
    const parsedSaleId = Number(saleId);
    if (!Number.isInteger(parsedSaleId) || parsedSaleId <= 0) return;

    let existingDocuments = [];
    try {
      const existingRes = await axiosClient.get(`/documents/sale/${parsedSaleId}`);
      existingDocuments = extractList(existingRes);
    } catch (err) {
      existingDocuments = [];
    }

    const existingTypes = new Set(
      existingDocuments
        .map(doc =>
          String(doc.doc_type || doc.document_type || doc.type || '')
            .trim()
            .toLowerCase()
        )
        .filter(Boolean)
    );

    const missingTypes = SALE_DOCUMENT_TYPES.filter(
      type => !existingTypes.has(type.toLowerCase())
    );

    if (missingTypes.length === 0) return;

    await Promise.all(
      missingTypes.map(doc_type =>
        axiosClient.post('/documents', {
          sale_id: parsedSaleId,
          doc_type,
          status: 'Pending'
        })
      )
    );
  };

  const resolveCreatedSaleId = async (saleRes, payload) => {
    const createdSale =
      saleRes?.data?.data ||
      saleRes?.data?.sale ||
      saleRes?.data ||
      {};

    const directId =
      createdSale.sale_id ??
      createdSale.id ??
      createdSale.sale?.id ??
      saleRes?.data?.sale_id ??
      saleRes?.data?.id;

    if (directId !== undefined && directId !== null && Number.isInteger(Number(directId))) {
      return Number(directId);
    }

    try {
      const salesRes = await axiosClient.get('/sales');
      const allSales = extractList(salesRes);
      const matched = [...allSales]
        .reverse()
        .find(
          s =>
            Number(s.property_id) === Number(payload.property_id) &&
            Number(s.client_id) === Number(payload.client_id)
        );
      if (matched) {
        return Number(matched.sale_id ?? matched.id);
      }
    } catch (err) {}

    return null;
  };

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
      commission_amount: form.commission_amount.value
        ? parseFloat(form.commission_amount.value)
        : 0,
      payment_type: paymentType,
      term_months:
        paymentType === 'installment' && form.term_months?.value
          ? parseInt(form.term_months.value, 10)
          : 0
    };

    try {
      const saleRes = await axiosClient.post('/sales', payload);
      const saleId = await resolveCreatedSaleId(saleRes, payload);

      if (saleId) {
        await ensureSaleDocuments(saleId);
      }

      closeModal();
      await fetchTabData();
      await fetchSummaryStats();

      showNotice(
        'Sale Created',
        saleId
          ? `Sale SL-${String(saleId).padStart(4, '0')} created. Document tracker entries (Deed of Sale, BIR eCAR, Land Title Transfer, Tax Declaration) are set to Pending.`
          : 'New sale record has been created.'
      );
    } catch (err) {
      showNotice(
        'Sale Creation Failed',
        formatApiError(err, 'Unable to create sale.')
      );
    }
  };

  const handleArchiveSale = (sale) => {
    const idVal = sale.sale_id ?? sale.id;
    askConfirm(
      'Archive Sale',
      `Are you sure you want to archive Sale SL-${String(idVal).padStart(4, '0')}?`,
      async () => {
        try {
          await axiosClient.put(`/sales/${idVal}/archive`);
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

  // --- PAYMENTS, ONE-TIME EDIT, REVERSALS & EXPENSES ---
  useEffect(() => {
    setTransactionsPage(1);
  }, [txFilter, txSearch, txSortOrder]);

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

  const openEditTransactionModal = (item) => {
    if (item.isEditedOnce) {
      showNotice('Edit Limit Reached', `${item.refCode} has already been edited once and cannot be edited again.`);
      return;
    }
    setEditTxTarget(item);
    setEditTxReason('');
    setModalType('edit_transaction');
  };

  const handleSaveTransactionEdit = async (e) => {
    e.preventDefault();
    if (!editTxTarget || !editTxTarget.rawId) return;
    if (editTxTarget.isEditedOnce) {
      showNotice('Edit Limit Reached', 'This entry can only be edited once.');
      return;
    }

    const reason = editTxReason.trim();
    if (!reason) {
      showNotice('Reason Required', 'Please provide a reason for editing this transaction.');
      return;
    }

    const form = e.target;

    try {
      if (editTxTarget.type === 'payment') {
        const payload = {
          amount: parseFloat(form.amount.value),
          account_id: parseInt(form.account_id.value, 10),
          schedule_id: form.schedule_id?.value ? parseInt(form.schedule_id.value, 10) : null,
          reason
        };

        await axiosClient
          .put(`/payments/${editTxTarget.rawId}/edit`, payload)
          .catch(() => axiosClient.put(`/payments/${editTxTarget.rawId}`, payload))
          .catch(() => axiosClient.patch(`/payments/${editTxTarget.rawId}`, payload));

        setPayments(prev =>
          prev.map(p =>
            Number(p.id) === Number(editTxTarget.rawId)
              ? {
                  ...p,
                  amount: payload.amount,
                  account_id: payload.account_id,
                  schedule_id: payload.schedule_id,
                  edit_reason: reason,
                  edited_count: 1,
                  is_edited: true
                }
              : p
          )
        );
      } else {
        const payload = {
          category: form.category.value,
          amount: parseFloat(form.amount.value),
          description: form.description.value.trim(),
          account_id: parseInt(form.account_id.value, 10),
          reason
        };

        await axiosClient
          .put(`/expenses/${editTxTarget.rawId}/edit`, payload)
          .catch(() => axiosClient.put(`/expenses/${editTxTarget.rawId}`, payload))
          .catch(() => axiosClient.patch(`/expenses/${editTxTarget.rawId}`, payload));

        setExpenses(prev =>
          prev.map(ex =>
            Number(ex.id) === Number(editTxTarget.rawId)
              ? {
                  ...ex,
                  category: payload.category,
                  amount: payload.amount,
                  description: payload.description,
                  account_id: payload.account_id,
                  edit_reason: reason,
                  edited_count: 1,
                  is_edited: true
                }
              : ex
          )
        );
      }

      markTransactionEditedOnce(editTxTarget.uid, reason);
      closeModal();
      fetchTabData();
      fetchSummaryStats();
      showNotice('Transaction Updated', `${editTxTarget.refCode} has been updated (one-time edit used).`);
    } catch (err) {
      showNotice('Edit Failed', formatApiError(err, 'Unable to update transaction.'));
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

  // --- STAFF ---
  useEffect(() => {
    setStaffPage(1);
  }, [staffSearch]);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(st => {
      const idCode = `st-${String(st.id ?? '').padStart(4, '0')}`;
      return (
        idCode.includes(q) ||
        String(st.id ?? '').toLowerCase().includes(q) ||
        String(st.full_name || st.name || '').toLowerCase().includes(q) ||
        String(st.position || st.role || '').toLowerCase().includes(q) ||
        String(st.contact_no || '').toLowerCase().includes(q)
      );
    });
  }, [staffList, staffSearch]);

  const paginatedStaff = usePagination(filteredStaff, staffPage, setStaffPage);
  const paginatedArchivedStaff = usePagination(archivedStaff, archivedStaffPage, setArchivedStaffPage);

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

  const handleArchiveStaff = (st) => {
    const nameLabel = st.full_name || st.name || `Staff #${st.id}`;
    askConfirm(
      'Archive Staff Member',
      `Are you sure you want to archive ${nameLabel}?`,
      async () => {
        try {
          await axiosClient.put(`/staff/${st.id}/archive`);
          fetchTabData();
          showNotice('Staff Archived', `${nameLabel} has been archived.`);
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive staff member.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreStaff = async (staffId) => {
    try {
      await axiosClient.put(`/staff/${staffId}/restore`).catch(() =>
        axiosClient.put('/staff/restore', { staff_id: staffId })
      );
      fetchTabData();
      showNotice('Staff Restored', 'Staff member has been restored to active directory.');
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore staff member.'));
    }
  };

  // --- COMBINED, FILTERED & SORTED TRANSACTIONS ---
  const normalizedAllTransactions = useMemo(() => {
    const getAccountName = (item) => {
      if (item.account_name) return item.account_name;
      const found = accounts.find(a => Number(a.id) === Number(item.account_id));
      return found ? found.account_name : `Account #${item.account_id ?? '—'}`;
    };

    const isItemEditedOnce = (uid, raw) => {
      if (editedTxMap[uid]?.edited) return true;
      if (raw?.is_edited || raw?.edited) return true;
      const count = Number(raw?.edit_count ?? raw?.edited_count ?? 0);
      return count >= 1;
    };

    const normalizedPayments = payments.map((p, idx) => {
      const uid = `payment-${p.id ?? idx}`;
      return {
        uid,
        raw: p,
        rawId: p.id,
        refCode: p.id ? `PAY-${String(p.id).padStart(4, '0')}` : 'PAY',
        type: 'payment',
        label: 'Payment',
        status: String(p.status || '').toLowerCase(),
        isReversed: Boolean(p.reversed || p.is_reversed || p.reversal_of || String(p.status || '').toLowerCase() === 'reversed'),
        isEditedOnce: isItemEditedOnce(uid, p),
        title: `Sale #${p.sale_id ?? ''}${p.client_name ? ` — ${p.client_name}` : ''}`,
        subtitle: p.schedule_id ? `Schedule #${p.schedule_id}` : 'Advance / Direct Payment',
        account: getAccountName(p),
        accountId: p.account_id ?? '',
        scheduleId: p.schedule_id ?? '',
        amount: Number(p.amount) || 0,
        date: p.payment_date || p.created_at || p.date || null
      };
    });

    const normalizedExpenses = expenses.map((ex, idx) => {
      const uid = `expense-${ex.id ?? idx}`;
      return {
        uid,
        raw: ex,
        rawId: ex.id,
        refCode: ex.id ? `EXP-${String(ex.id).padStart(4, '0')}` : 'EXP',
        type: 'expense',
        label: 'Expense',
        status: '',
        isReversed: false,
        isEditedOnce: isItemEditedOnce(uid, ex),
        title: ex.description || 'Expense Entry',
        subtitle: ex.category ? ex.category.charAt(0).toUpperCase() + ex.category.slice(1) : 'General',
        category: ex.category || 'operational',
        description: ex.description || '',
        account: getAccountName(ex),
        accountId: ex.account_id ?? '',
        amount: Number(ex.amount) || 0,
        date: ex.expense_date || ex.created_at || ex.date || null
      };
    });

    return [...normalizedPayments, ...normalizedExpenses];
  }, [payments, expenses, accounts, editedTxMap]);

  const txCounts = useMemo(() => ({
    all: normalizedAllTransactions.length,
    payment: normalizedAllTransactions.filter(t => t.type === 'payment').length,
    expense: normalizedAllTransactions.filter(t => t.type === 'expense').length,
    reversed: normalizedAllTransactions.filter(t => t.isReversed).length
  }), [normalizedAllTransactions]);

  const filteredTransactions = useMemo(() => {
    const isRecent = txSortOrder === 'recent';

    return normalizedAllTransactions
      .filter(item => {
        if (txFilter === 'payment' && item.type !== 'payment') return false;
        if (txFilter === 'expense' && item.type !== 'expense') return false;
        if (txFilter === 'reversed' && !item.isReversed) return false;

        if (!txSearch.trim()) return true;
        const q = txSearch.toLowerCase().trim();
        const statusLabel = item.isReversed ? 'reversed' : item.label.toLowerCase();
        return (
          item.refCode.toLowerCase().includes(q) ||
          statusLabel.includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.account.toLowerCase().includes(q) ||
          String(item.amount).includes(q)
        );
      })
      .sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        if (dateA !== dateB) return isRecent ? dateB - dateA : dateA - dateB;
        const idA = Number(a.rawId) || 0;
        const idB = Number(b.rawId) || 0;
        return isRecent ? idB - idA : idA - idB;
      });
  }, [normalizedAllTransactions, txFilter, txSearch, txSortOrder]);

  const paginatedTransactions = usePagination(filteredTransactions, transactionsPage, setTransactionsPage);

  // --- SALES THIS MONTH ---
  const salesThisMonth = useMemo(() => {
    if (summaryStats.sales_this_month !== null && summaryStats.sales_this_month !== undefined) {
      return {
        count: Number(summaryStats.sales_this_month) || 0,
        total: summaryStats.sales_this_month_amount !== null && summaryStats.sales_this_month_amount !== undefined
          ? Number(summaryStats.sales_this_month_amount) || 0
          : null
      };
    }
    const now = new Date();
    let count = 0;
    let total = 0;
    activeSales.forEach(sale => {
      const raw = sale.sale_date ?? sale.created_at ?? sale.date;
      if (!raw) return;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return;
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
        count += 1;
        total += Number(sale.sale_price) || 0;
      }
    });
    return { count, total };
  }, [activeSales, summaryStats]);

  // --- DOCUMENTS GROUPED, FILTERED, SORTED & SEPARATED BY COMPLETION ---
  useEffect(() => {
    setDocGroupsPage(1);
  }, [docStatusFilter, docSortOrder, appliedSaleId]);

  const docCounts = useMemo(() => ({
    all: documents.length,
    pending: documents.filter(d => docMatchesFilter(d, 'pending')).length,
    incomplete: documents.filter(d => docMatchesFilter(d, 'incomplete')).length,
    complete: documents.filter(d => docMatchesFilter(d, 'complete')).length
  }), [documents]);

  const allGroupedDocSales = useMemo(() => {
    const map = new Map();
    documents.forEach(doc => {
      const key = doc.sale_id ?? 'none';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(doc);
    });

    const isRecent = docSortOrder === 'recent';

    const groups = [...map.entries()].map(([saleId, docs]) => {
      const sortedDocs = [...docs].sort((a, b) => {
        const tsA = getDocTimestamp(a);
        const tsB = getDocTimestamp(b);
        if (tsA !== tsB) return isRecent ? tsB - tsA : tsA - tsB;
        const idA = Number(a.id) || 0;
        const idB = Number(b.id) || 0;
        return isRecent ? idB - idA : idA - idB;
      });

      const allFourDone = isAllFourDocsCompleted(docs);
      const latestTimestamp = Math.max(0, ...sortedDocs.map(getDocTimestamp));

      return {
        saleId,
        docs: sortedDocs,
        total: docs.length,
        pending: docs.filter(d => d.status === 'Pending').length,
        complete: docs.filter(d => d.status === 'Complete').length,
        allFourDone,
        latestTimestamp
      };
    });

    groups.sort((a, b) => {
      if (a.saleId === 'none') return 1;
      if (b.saleId === 'none') return -1;
      if (a.latestTimestamp !== b.latestTimestamp) {
        return isRecent ? b.latestTimestamp - a.latestTimestamp : a.latestTimestamp - b.latestTimestamp;
      }
      return isRecent
        ? Number(b.saleId) - Number(a.saleId)
        : Number(a.saleId) - Number(b.saleId);
    });

    return groups;
  }, [documents, docSortOrder]);

  const completedDocGroups = useMemo(() => {
    return allGroupedDocSales.filter(g => g.allFourDone);
  }, [allGroupedDocSales]);

  const visibleDocGroups = useMemo(() => {
    return allGroupedDocSales
      .map(g => ({
        ...g,
        visibleDocs: g.docs.filter(d => docMatchesFilter(d, docStatusFilter))
      }))
      .filter(g => {
        if (g.visibleDocs.length === 0) return false;
        if (docStatusFilter === 'all' && !appliedSaleId && g.allFourDone) {
          return false;
        }
        return true;
      });
  }, [allGroupedDocSales, docStatusFilter, appliedSaleId]);

  const paginatedDocGroups = usePagination(visibleDocGroups, docGroupsPage, setDocGroupsPage);
  const paginatedCompletedDocGroups = usePagination(completedDocGroups, completedDocGroupsPage, setCompletedDocGroupsPage);

  const reportColumns = useMemo(() => {
    if (!Array.isArray(reportData?.rows)) return [];
    const cols = [];
    reportData.rows.forEach(row => {
      Object.keys(row || {}).forEach(k => { if (!cols.includes(k)) cols.push(k); });
    });
    return cols;
  }, [reportData]);

  const paginatedReportRows = usePagination(reportData?.rows || [], reportsPage, setReportsPage);

  const toggleDocGroup = (key) => {
    setExpandedDocSales(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const expandAllDocGroups = () => {
    const next = {};
    paginatedDocGroups.pageItems.forEach(g => { next[String(g.saleId)] = true; });
    setExpandedDocSales(next);
  };
  const collapseAllDocGroups = () => setExpandedDocSales({});

  const toggleCompletedDocGroup = (key) => {
    setExpandedCompletedDocSales(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // --- DOCUMENTS ---
  const handleSearchDocuments = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const raw = searchSaleId.trim();
    const digits = raw.replace(/\D/g, '');
    setLoading(true);
    setError(null);
    try {
      if (!raw) {
        setAppliedSaleId('');
        const docsList = await fetchAllDocuments();
        setDocuments(docsList);
      } else if (!digits) {
        setAppliedSaleId(raw);
        setDocuments([]);
      } else {
        const saleKey = String(parseInt(digits, 10));
        setAppliedSaleId(saleKey);
        const res = await axiosClient.get(`/documents/sale/${saleKey}`);
        const list = extractList(res);
        setDocuments(hydrateDocumentsState(list));
        setExpandedDocSales(prev => ({ ...prev, [saleKey]: true }));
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
    const statusValue = normalizeDocStatus(overrides.status ?? doc.status ?? 'Pending');

    const rawLocation =
      overrides.location !== undefined ? overrides.location : meta.location;
    const rawNotes =
      overrides.notes !== undefined ? overrides.notes : meta.notes;

    const body = {
      document_id: doc.id,
      status: statusValue
    };

    const trimmedLocation =
      rawLocation !== undefined && rawLocation !== null
        ? String(rawLocation).trim()
        : '';
    if (trimmedLocation !== '') {
      body.location = trimmedLocation;
    }

    const trimmedNotes =
      rawNotes !== undefined && rawNotes !== null
        ? String(rawNotes).trim()
        : '';
    if (trimmedNotes !== '') {
      body.notes = trimmedNotes;
    }

    try {
      await axiosClient.put('/documents/update', body);

      setDocuments(docs =>
        docs.map(d =>
          d.id === doc.id
            ? {
                ...d,
                status: statusValue,
                location:
                  body.location !== undefined ? body.location : d.location,
                physical_location:
                  body.location !== undefined ? body.location : d.physical_location,
                notes:
                  body.notes !== undefined ? body.notes : d.notes,
                updated_at: new Date().toISOString()
              }
            : d
        )
      );

      setEditingDocMeta(prev => ({
        ...prev,
        [doc.id]: {
          location:
            body.location !== undefined
              ? body.location
              : (prev[doc.id]?.location ?? ''),
          notes:
            body.notes !== undefined
              ? body.notes
              : (prev[doc.id]?.notes ?? '')
        }
      }));

      await fetchSummaryStats();

      if (overrides.notify) {
        showNotice(
          'Document Updated',
          `${doc.doc_type} has been updated to "${statusValue}".`
        );
      }
    } catch (err) {
      showNotice(
        'Update Failed',
        formatApiError(err, 'Unable to update document.')
      );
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

  const selectedReserveClient = useMemo(
    () => clients.find(c => Number(c.id) === Number(reserveClientId)) || null,
    [clients, reserveClientId]
  );

  const selectedReserveClientAgent = useMemo(
    () =>
      selectedReserveClient?.assigned_agent_id
        ? agents.find(a => Number(a.id) === Number(selectedReserveClient.assigned_agent_id)) || null
        : null,
    [agents, selectedReserveClient]
  );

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
        .tr-nav-right { display: flex; align-items: center; gap: 16px; }
        .tr-profile { display: flex; align-items: center; gap: 12px; background: #eaf2e6; padding: 6px 16px 6px 6px; border-radius: 8px; border: 1px solid transparent; font-family: inherit; color: inherit; cursor: pointer; transition: background 0.2s, border-color 0.2s; }
        .tr-profile:hover { background: #dfeadb; border-color: #dce2d7; }
        .tr-profile:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-avatar { width: 36px; height: 36px; background: var(--primary); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; }
        .tr-user-info { display: flex; flex-direction: column; text-align: left; }
        .tr-user-name { font-weight: 600; font-size: 14px; line-height: 1.2; }
        .tr-user-role { font-size: 12px; color: var(--text-light); }
        .tr-signout { display: inline-flex; align-items: center; gap: 8px; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 9px 14px; color: var(--primary); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; transition: background 0.2s, border-color 0.2s, color 0.2s; }
        .tr-signout:hover { background: #eaf2e6; border-color: var(--primary); color: #0d693a; }
        .tr-signout:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-main { max-width: 1280px; margin: 0 auto; padding: 32px 24px; }
        .tr-header { margin-bottom: 24px; text-align: left; }
        .tr-subtitle { font-size: 13px; font-weight: 700; color: #8e9983; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 4px; }
        .tr-title { font-size: 28px; font-weight: 800; color: var(--primary); margin: 0; }
        .tr-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 20px; margin-bottom: 24px; }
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
        .tr-badge.pending { background: #fef3c7; color: #92400e; }
        .tr-badge.complete { background: #eaf2e6; color: #2e7d32; }
        .tr-resv-meta { font-size: 11.5px; color: #78350f; margin-top: 4px; line-height: 1.3; }
        .tr-control-group { display: inline-flex; align-items: center; gap: 8px; }
        .tr-control-label { font-size: 13px; font-weight: 600; color: var(--text-light); white-space: nowrap; }
        .tr-filter-select, .tr-sort-select { height: 38px; padding: 0 12px; border: 1px solid #dce2d7; border-radius: 8px; font-family: inherit; font-size: 13px; font-weight: 600; background: #ffffff; color: var(--text-dark); cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s; }
        .tr-filter-select:focus, .tr-sort-select:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-search-prefix { font-size: 14px; font-weight: 700; color: var(--primary); margin-left: 6px; user-select: none; }
        .tr-doc-groups { display: flex; flex-direction: column; gap: 10px; }
        .tr-doc-group { border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; background: #ffffff; }
        .tr-doc-header { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 16px; background: #f9fafb; border: none; cursor: pointer; font-family: inherit; color: var(--text-dark); text-align: left; transition: background 0.2s; }
        .tr-doc-header:hover, .tr-doc-header.open { background: #f1f6ee; }
        .tr-doc-header:focus-visible { outline: none; box-shadow: inset 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-doc-header-left, .tr-doc-header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .tr-doc-chevron { display: inline-flex; color: var(--text-light); transition: transform 0.2s; }
        .tr-doc-chevron.open { transform: rotate(90deg); color: var(--primary); }
        .tr-doc-sale-id { font-weight: 700; font-size: 15px; }
        .tr-doc-count { font-size: 13px; color: var(--text-light); }
        .tr-doc-body { padding: 0 16px 16px; border-top: 1px solid #e5e7eb; background: #ffffff; }
        .tr-doc-body .tr-table-wrapper { margin-top: 12px; }
        .tr-report-meta { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: 13px; color: var(--text-light); margin-bottom: 14px; }
        .tr-report-meta strong { color: var(--primary); font-size: 15px; }
        .tr-badge.edited { background: #e0f2fe; color: #0369a1; margin-left: 6px; }
        .tr-btn-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .tr-btn-primary { background: var(--primary); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-family: inherit; font-size: 14px; transition: background 0.2s; }
        .tr-btn-primary:hover { background: #0d693a; }
        .tr-btn-primary:disabled { opacity: 0.55; cursor: not-allowed; }
        .tr-btn-gold { background: var(--gold); color: white; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; font-family: inherit; font-size: 14px; transition: background 0.2s; }
        .tr-btn-gold:hover { background: #9c7b3b; }
        .tr-btn-outline { background: white; border: 1px solid #dce2d7; color: var(--primary); padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; display: inline-flex; align-items: center; gap: 6px; transition: background 0.2s; }
        .tr-btn-outline:hover { background: #eaf2e6; }
        .tr-btn-outline:disabled { opacity: 0.55; cursor: not-allowed; }
        .tr-btn-outline.with-icon { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 8px; font-size: 14px; }
        .tr-btn-neutral { background: #f3f4f6; color: #374151; border: 1px solid #d1d5db; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; display: inline-flex; align-items: center; gap: 6px; }
        .tr-btn-neutral:hover { background: #e5e7eb; }
        .tr-btn-neutral:disabled { opacity: 0.45; cursor: not-allowed; }
        .tr-btn-warn { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; display: inline-flex; align-items: center; gap: 6px; }
        .tr-btn-warn:hover { background: #fde68a; }
        .tr-btn-danger { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 13px; transition: background 0.2s; display: inline-flex; align-items: center; gap: 6px; }
        .tr-btn-danger:hover { background: #fecaca; }
        .tr-section-title { font-size: 18px; font-weight: 700; color: var(--text-dark); margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid #e5e7eb; padding-bottom: 12px; }
        .tr-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
        .tr-toolbar-left { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; flex: 1; }
        .tr-toolbar-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .tr-form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
        .tr-form-group:last-child { margin-bottom: 0; }
        .tr-form-row { display: grid; grid-template-columns: 1fr 72px 1fr; gap: 12px; }
        .tr-form-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .tr-form-label { font-size: 13px; font-weight: 600; color: var(--primary); }
        .tr-form-hint { font-size: 12px; color: var(--text-light); }
        .tr-form-input, .tr-form-select, .tr-form-textarea { padding: 10px 12px; border: 1px solid #dce2d7; border-radius: 8px; font-family: inherit; font-size: 14px; width: 100%; box-sizing: border-box; background-color: #ffffff; color: var(--text-dark); transition: border-color 0.2s, box-shadow 0.2s; }
        .tr-form-textarea { min-height: 76px; resize: vertical; }
        .tr-form-input.compact { padding: 7px 10px; font-size: 13px; min-width: 160px; }
        .tr-form-input:focus, .tr-form-select:focus, .tr-form-textarea:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-form-input::placeholder, .tr-form-textarea::placeholder { color: #9ca3af; }
        .tr-form-input.upper { text-transform: uppercase; text-align: center; }
        .tr-file-dropzone { border: 1.5px dashed #b9c8ae; border-radius: 10px; padding: 14px; background: #f9fbf8; display: flex; flex-direction: column; gap: 10px; }
        .tr-file-input { font-family: inherit; font-size: 13px; color: var(--text-dark); }
        .tr-photo-preview-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 10px; margin-top: 4px; }
        .tr-photo-preview-card { position: relative; border: 1px solid #dce2d7; border-radius: 8px; overflow: hidden; background: #ffffff; padding: 4px; }
        .tr-photo-preview-thumb { width: 100%; height: 64px; object-fit: cover; border-radius: 5px; display: block; }
        .tr-photo-preview-name { font-size: 11px; color: var(--text-dark); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 4px; }
        .tr-photo-remove-btn { position: absolute; top: 6px; right: 6px; width: 20px; height: 20px; border-radius: 50%; border: none; background: rgba(15, 23, 42, 0.75); color: #ffffff; font-size: 12px; line-height: 1; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
        .tr-photo-remove-btn:hover { background: #b91c1c; }
        .tr-existing-photos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; }
        .tr-existing-photo-card { border: 1px solid #dce2d7; border-radius: 8px; padding: 6px; background: #f9fbf8; display: flex; flex-direction: column; gap: 6px; }
        .tr-existing-photo-thumb { width: 100%; height: 84px; object-fit: cover; border-radius: 6px; border: 1px solid #e5e7eb; display: block; }
        .tr-photo-download-btn { width: 100%; justify-content: center; padding: 5px 8px; font-size: 12px; }
        .tr-date-picker-group { display: inline-flex; align-items: center; gap: 4px; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 2px 6px 2px 10px; }
        .tr-date-picker-group:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-date-input { border: none; padding: 5px 2px; font-family: inherit; font-size: 13px; color: var(--text-dark); background: transparent; outline: none; }
        .tr-calendar-btn { background: #eaf2e6; color: var(--primary); border: none; border-radius: 6px; padding: 6px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; }
        .tr-calendar-btn:hover { background: #d6e6cf; }
        .tr-error-banner { color: #b91c1c; margin-top: 16px; padding: 14px 16px; background: #fee2e2; border: 1px solid #fca5a5; border-radius: 8px; font-size: 14px; font-weight: 500; }
        .tr-info-callout { background: #f1f6ee; border: 1px solid #dce2d7; border-radius: 8px; padding: 10px 12px; font-size: 13px; color: #103b26; margin-bottom: 14px; }
        .tr-search-bar { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
        .tr-search-input-wrapper { display: flex; align-items: center; background: #ffffff; border: 1px solid #dce2d7; border-radius: 8px; padding: 0 12px; height: 38px; width: 290px; max-width: 100%; box-sizing: border-box; transition: border-color 0.2s, box-shadow 0.2s; }
        .tr-search-input-wrapper:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15); }
        .tr-search-input-wrapper input { border: none; padding: 6px 8px; width: 100%; outline: none; font-family: inherit; font-size: 13.5px; background: transparent; color: var(--text-dark); }
        .tr-search-input-wrapper input::placeholder { color: #9ca3af; }
        .tr-clear-search { background: none; border: none; color: #9ca3af; cursor: pointer; font-size: 16px; padding: 0 2px; line-height: 1; display: inline-flex; align-items: center; }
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
        .tr-pagination { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 14px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 13px; color: var(--text-light); }
        .tr-pagination-info strong { color: var(--text-dark); }
        .tr-pagination-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        .tr-page-btn { min-width: 34px; height: 34px; padding: 0 10px; border-radius: 7px; border: 1px solid #dce2d7; background: #ffffff; color: var(--text-dark); font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: background 0.2s, border-color 0.2s, color 0.2s; }
        .tr-page-btn:hover:not(:disabled):not(.active) { background: #eaf2e6; border-color: var(--primary); color: var(--primary); }
        .tr-page-btn.active { background: var(--primary); border-color: var(--primary); color: #ffffff; }
        .tr-page-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .tr-page-ellipsis { padding: 0 4px; color: var(--text-light); user-select: none; }
        .tr-modal-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: center; z-index: 999; padding: 20px; }
        .tr-modal-overlay.top-layer { z-index: 1100; }
        .tr-modal { background: white; border-radius: 16px; width: 100%; max-width: 500px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); position: relative; animation: slideUp 0.3s ease-out; text-align: left; }
        .tr-modal.payment-modal { max-width: 780px; }
        .tr-modal.small { max-width: 460px; }
        .tr-modal.wide { max-width: 960px; }
        .tr-payment-modal-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 20px; align-items: start; }
        .tr-modal-header { padding: 20px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
        .tr-modal-title { margin: 0; font-size: 18px; color: var(--primary); }
        .tr-modal-close { background: none; border: none; cursor: pointer; padding: 4px; }
        .tr-modal-body { padding: 20px; overflow-y: auto; }
        .tr-modal-body .tr-table-wrapper { margin-top: 0; }
        .tr-modal-footer { padding: 20px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 768px) { .tr-navbar { padding: 12px 16px; } .tr-user-info, .tr-signout span { display: none; } .tr-signout { padding: 8px 10px; } .tr-profile { padding: 6px; } .tr-brand-title { font-size: 20px; } .tr-brand-subtitle { font-size: 14px; } .tr-stats-grid { grid-template-columns: 1fr; } .tr-tabs-header { padding: 0; } .tr-tab-btn { padding: 14px; font-size: 13px; } .tr-form-row { grid-template-columns: 1fr 64px 1fr; gap: 8px; } .tr-form-two-col { grid-template-columns: 1fr; } .tr-search-input-wrapper, .tr-filter-select, .tr-sort-select { width: 100%; max-width: 100%; } .tr-payment-modal-grid { grid-template-columns: 1fr; } }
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
          <button type="button" className="tr-signout" onClick={signOut} title="Sign Out">
            <LogOutIcon />
            <span>Sign Out</span>
          </button>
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
            <div className="tr-stat-header"><ChartIcon /> SALES THIS MONTH</div>
            <div className="tr-stat-value">{salesThisMonth.count}</div>
            <div className="tr-stat-sub">
              {salesThisMonth.total !== null ? `${formatPrice(salesThisMonth.total)} total value` : 'Sales recorded this month'}
            </div>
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
            <button type="button" className={`tr-tab-btn ${activeTab === 'clients' ? 'active' : ''}`} onClick={() => setActiveTab('clients')}><UsersIcon /> Clients & Agents</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'properties' ? 'active' : ''}`} onClick={() => setActiveTab('properties')}><HomeIcon /> Properties</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'sales' ? 'active' : ''}`} onClick={() => setActiveTab('sales')}><CalendarIcon /> Sales</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'payments' ? 'active' : ''}`} onClick={() => setActiveTab('payments')}><WalletIcon /> Payments & Expenses</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}><DocIcon /> Document Tracking</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'staff' ? 'active' : ''}`} onClick={() => setActiveTab('staff')}><BadgeIcon /> Staff</button>
            <button type="button" className={`tr-tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}><ChartIcon /> Reports</button>
          </div>

          <div className="tr-tab-content">
            {error && <div style={{ color: '#b91c1c', marginBottom: '16px', padding: '12px', background: '#fee2e2', borderRadius: '8px' }}>{error}</div>}

            {/* CLIENTS & AGENTS */}
            {activeTab === 'clients' && (
              <div>
                <div className="tr-section-title">
                  Clients & Agents Directory
                  <div className="tr-btn-group">
                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => { setEditingEntity(null); setModalType('client'); }}
                    >
                      + Add New Client
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <div className="tr-search-input-wrapper">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search clients or agents..."
                        value={clientAgentSearch}
                        onChange={(e) => setClientAgentSearch(e.target.value)}
                      />
                      {clientAgentSearch && (
                        <button
                          type="button"
                          className="tr-clear-search"
                          onClick={() => setClientAgentSearch('')}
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
                      onClick={() => { setArchivedClientsPage(1); setModalType('archived_clients'); }}
                    >
                      <ArchiveIcon />
                      <span>Archived Clients ({archivedClients.length})</span>
                    </button>
                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => { setArchivedAgentsPage(1); setModalType('archived_agents'); }}
                    >
                      <ArchiveIcon />
                      <span>Archived Agents ({archivedAgents.length})</span>
                    </button>
                  </div>
                </div>

                <div className="tr-section-title" style={{ marginTop: '8px' }}>
                  Clients List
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
                      ) : paginatedClients.pageItems.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>No clients found.</td></tr>
                      ) : (
                        paginatedClients.pageItems.map(client => {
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
                {!loading && <PaginationBar pagination={paginatedClients} onPageChange={setClientsPage} label="clients" />}

                <div className="tr-section-title" style={{ marginTop: '36px' }}>
                  Agents List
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
                      ) : paginatedAgents.pageItems.length === 0 ? (
                        <tr><td colSpan="4" style={{ textAlign: 'center' }}>No approved agents found.</td></tr>
                      ) : (
                        paginatedAgents.pageItems.map(agent => (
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
                {!loading && <PaginationBar pagination={paginatedAgents} onPageChange={setAgentsPage} label="agents" />}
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
                      onClick={() => { clearPhotoPickers(); setEditingEntity(null); setModalType('property'); }}
                    >
                      + Add Property
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <div className="tr-search-input-wrapper">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search title no., location, client, price..."
                        value={propertySearch}
                        onChange={(e) => setPropertySearch(e.target.value)}
                      />
                      {propertySearch && (
                        <button
                          type="button"
                          className="tr-clear-search"
                          onClick={() => setPropertySearch('')}
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {!showArchivedProperties && (
                      <div className="tr-control-group">
                        <label className="tr-control-label" htmlFor="tr-property-filter">Status</label>
                        <select
                          id="tr-property-filter"
                          className="tr-filter-select"
                          value={propertyStatusFilter}
                          onChange={(e) => setPropertyStatusFilter(e.target.value)}
                        >
                          {PROPERTY_FILTERS.map(f => (
                            <option key={f.id} value={f.id}>
                              {f.label} ({propertyCounts[f.id]})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="tr-toolbar-right">
                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => { setSoldPropertiesPage(1); setModalType('sold_properties'); }}
                    >
                      <CheckCircleIcon />
                      <span>Sold Properties ({soldProperties.length})</span>
                    </button>

                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => {
                        setShowArchivedProperties(prev => !prev);
                        setPropertyStatusFilter('all');
                      }}
                    >
                      <ArchiveIcon />
                      <span>
                        {showArchivedProperties
                          ? `Active Properties (${nonSoldActiveProperties.length})`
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
                        <th>Status / Reservation</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="7" style={{ textAlign: 'center' }}>Loading properties...</td></tr>
                      ) : paginatedProperties.pageItems.length === 0 ? (
                        <tr><td colSpan="7" style={{ textAlign: 'center' }}>No properties found.</td></tr>
                      ) : !showArchivedProperties ? (
                        paginatedProperties.pageItems.map((prop, idx) => {
                          const propId = prop.id ?? prop.property_id ?? idx + 1;
                          const statusVal = String(prop.status || 'available').toLowerCase();
                          const areaVal = prop.area_sqm ?? prop.lot_area;
                          const priceVal = prop.asking_price ?? prop.price;
                          const dropdownValue = statusVal === 'reserved' ? 'reserved' : 'available';
                          const photoCount = extractPropertyPhotos(prop).length;
                          const resv = reservationsByPropertyId.get(Number(propId));
                          return (
                            <tr key={propId}>
                              <td>PR-{String(propId).padStart(4, '0')}</td>
                              <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                              <td>{prop.location || '—'}</td>
                              <td>{areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}</td>
                              <td>{formatPrice(priceVal)}</td>
                              <td>
                                <span className={`tr-badge ${statusVal}`}>{statusVal}</span>
                                {statusVal === 'reserved' && resv && (
                                  <div className="tr-resv-meta">
                                    Client: <strong>{resv.client_name || `#${resv.client_id}`}</strong>
                                    {resv.agent_name ? ` · Agent: ${resv.agent_name}` : ''}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div className="tr-btn-group">
                                  <select
                                    className="tr-form-select"
                                    style={{ padding: '5px 8px', width: 'auto', fontSize: '12px' }}
                                    value={dropdownValue}
                                    onChange={(e) => handleSetPropertyStatus({ ...prop, id: propId, status: statusVal }, e.target.value)}
                                    title="Set Property Status"
                                  >
                                    <option value="available">Available</option>
                                    <option value="reserved">Reserved</option>
                                  </select>
                                  {statusVal === 'available' ? (
                                    <button
                                      type="button"
                                      className="tr-btn-warn"
                                      onClick={() => openReservePropertyModal({ ...prop, id: propId })}
                                      title="Reserve Property for Client & Agent"
                                    >
                                      <BookmarkIcon />
                                      <span>Reserve</span>
                                    </button>
                                  ) : statusVal === 'reserved' ? (
                                    <button
                                      type="button"
                                      className="tr-btn-warn"
                                      onClick={() => openReservationDetailsModal({ ...prop, id: propId })}
                                      title="View or Cancel Reservation"
                                    >
                                      <BookmarkIcon />
                                      <span>Reservation</span>
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    className="tr-btn-neutral"
                                    onClick={() => { clearPhotoPickers(); setEditingEntity({ ...prop, id: propId }); setModalType('property_photos'); }}
                                    title="View, Download, or Upload Property Photos"
                                  >
                                    <ImageIcon />
                                    <span>Photos{photoCount > 0 ? ` (${photoCount})` : ''}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="tr-btn-danger"
                                    onClick={() => handleArchiveProperty({ ...prop, id: propId })}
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
                      ) : (
                        paginatedProperties.pageItems.map((prop, idx) => {
                          const propId = prop.id ?? prop.property_id ?? idx + 1;
                          const areaVal = prop.area_sqm ?? prop.lot_area;
                          const priceVal = prop.asking_price ?? prop.price;
                          return (
                            <tr key={propId}>
                              <td>PR-{String(propId).padStart(4, '0')}</td>
                              <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                              <td>{prop.location || '—'}</td>
                              <td>{areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}</td>
                              <td>{formatPrice(priceVal)}</td>
                              <td><span className="tr-badge sold">archived</span></td>
                              <td>
                                <button
                                  type="button"
                                  className="tr-btn-outline"
                                  onClick={() => handleRestoreProperty(propId)}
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
                {!loading && <PaginationBar pagination={paginatedProperties} onPageChange={setPropertiesPage} label="properties" />}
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
                      onClick={() => {
                        setSalePaymentType('cash');
                        setSaleSelectedPropertyId('');
                        setSaleSelectedClientId('');
                        setSaleSelectedAgentId('');
                        setModalType('sale_create');
                      }}
                    >
                      + Create Sale
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <div className="tr-search-input-wrapper">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search sale ID, client, title no., agent..."
                        value={saleSearch}
                        onChange={(e) => setSaleSearch(e.target.value)}
                      />
                      {saleSearch && (
                        <button
                          type="button"
                          className="tr-clear-search"
                          onClick={() => setSaleSearch('')}
                          title="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="tr-toolbar-right">
                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-sales-sort">Sort</label>
                      <select
                        id="tr-sales-sort"
                        className="tr-sort-select"
                        value={saleDateSort}
                        onChange={(e) => setSaleDateSort(e.target.value)}
                      >
                        <option value="recent">Newest First</option>
                        <option value="oldest">Oldest First</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => { setArchivedSalesPage(1); setModalType('archived_sales'); }}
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
                        <th>Sale Date</th>
                        <th>Sale Price</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="8" style={{ textAlign: 'center' }}>Loading...</td></tr>
                      ) : paginatedSales.pageItems.length === 0 ? (
                        <tr><td colSpan="8" style={{ textAlign: 'center' }}>No active sales found.</td></tr>
                      ) : (
                        paginatedSales.pageItems.map(sale => (
                          <tr key={sale.sale_id ?? sale.id}>
                            <td>SL-{String(sale.sale_id ?? sale.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                            <td>{sale.property_title || sale.title_no || '—'}</td>
                            <td>{sale.agent_name || '—'}</td>
                            <td>{sale.staff_name || '—'}</td>
                            <td>{formatDate(sale.sale_date ?? sale.created_at ?? sale.date)}</td>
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
                {!loading && <PaginationBar pagination={paginatedSales} onPageChange={setSalesPage} label="sales" />}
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
                  <div className="tr-toolbar-left">
                    <div className="tr-search-input-wrapper">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search ref, sale ID, description, account..."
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

                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-tx-filter">Filter</label>
                      <select
                        id="tr-tx-filter"
                        className="tr-filter-select"
                        value={txFilter}
                        onChange={(e) => setTxFilter(e.target.value)}
                      >
                        {TX_FILTERS.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.label} ({txCounts[f.id]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="tr-toolbar-right">
                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-tx-sort">Sort</label>
                      <select
                        id="tr-tx-sort"
                        className="tr-sort-select"
                        value={txSortOrder}
                        onChange={(e) => setTxSortOrder(e.target.value)}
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
                      ) : paginatedTransactions.pageItems.length === 0 ? (
                        <tr>
                          <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-light)', padding: '32px' }}>
                            No matching payments or expenses found.
                          </td>
                        </tr>
                      ) : (
                        paginatedTransactions.pageItems.map(item => (
                          <tr key={item.uid}>
                            <td>{item.refCode}</td>
                            <td>
                              <span className={`tr-badge ${item.isReversed ? 'reversed' : item.type}`}>
                                {item.isReversed ? 'Reversed' : item.label}
                              </span>
                              {item.isEditedOnce && (
                                <span className="tr-badge edited" title="Edited once">Edited</span>
                              )}
                            </td>
                            <td style={{ fontWeight: 600 }}>{item.title}</td>
                            <td>{item.subtitle}</td>
                            <td>{item.account}</td>
                            <td>{formatDate(item.date)}</td>
                            <td className={item.type === 'payment' && !item.isReversed ? 'tr-amount-in' : 'tr-amount-out'}>
                              {item.type === 'payment' ? '+' : '-'}{formatPrice(item.amount)}
                            </td>
                            <td>
                              <div className="tr-btn-group">
                                {!item.isReversed && (
                                  <button
                                    type="button"
                                    className="tr-btn-neutral"
                                    disabled={item.isEditedOnce}
                                    onClick={() => openEditTransactionModal(item)}
                                    title={item.isEditedOnce ? 'Already edited once' : 'Edit once (reason required)'}
                                  >
                                    <EditIcon />
                                    <span>{item.isEditedOnce ? 'Edited' : 'Edit'}</span>
                                  </button>
                                )}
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
                                ) : item.type === 'expense' ? null : (
                                  <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>—</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                {!loading && <PaginationBar pagination={paginatedTransactions} onPageChange={setTransactionsPage} label="transactions" />}
              </div>
            )}

            {/* DOCUMENTS */}
            {activeTab === 'documents' && (
              <div>
                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <form className="tr-search-bar" onSubmit={handleSearchDocuments}>
                      <div className="tr-search-input-wrapper">
                        <SearchIcon />
                        <span className="tr-search-prefix">SL-</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0001 (press Enter, blank for all)"
                          value={searchSaleId}
                          onChange={(e) => setSearchSaleId(e.target.value.replace(/\D/g, ''))}
                          style={{ paddingLeft: '4px' }}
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
                      {appliedSaleId && (
                        <button type="button" className="tr-btn-outline" onClick={handleResetDocumentSearch}>
                          Show All
                        </button>
                      )}
                    </form>

                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-doc-filter">Filter</label>
                      <select
                        id="tr-doc-filter"
                        className="tr-filter-select"
                        value={docStatusFilter}
                        onChange={(e) => setDocStatusFilter(e.target.value)}
                      >
                        {DOC_FILTERS.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.label} ({docCounts[f.id]})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="tr-toolbar-right">
                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-doc-sort">Sort</label>
                      <select
                        id="tr-doc-sort"
                        className="tr-sort-select"
                        value={docSortOrder}
                        onChange={(e) => setDocSortOrder(e.target.value)}
                      >
                        <option value="recent">Newest First</option>
                        <option value="oldest">Oldest First</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      className="tr-btn-outline with-icon"
                      onClick={() => { setCompletedDocGroupsPage(1); setModalType('completed_documents'); }}
                    >
                      <CheckCircleIcon />
                      <span>Completed Documents ({completedDocGroups.length})</span>
                    </button>
                  </div>
                </div>

                {paginatedDocGroups.pageItems.length > 0 && (
                  <div className="tr-btn-group" style={{ justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button type="button" className="tr-btn-outline" onClick={expandAllDocGroups}>Expand all</button>
                    <button type="button" className="tr-btn-outline" onClick={collapseAllDocGroups}>Collapse all</button>
                  </div>
                )}

                {loading ? (
                  <div className="tr-empty-message">Loading documents...</div>
                ) : paginatedDocGroups.pageItems.length > 0 ? (
                  <>
                    <div className="tr-doc-groups">
                      {paginatedDocGroups.pageItems.map(group => {
                        const key = String(group.saleId);
                        const isOpen = Boolean(expandedDocSales[key]);
                        const saleLabel = group.saleId === 'none'
                          ? 'No Sale Linked'
                          : `SL-${String(group.saleId).padStart(4, '0')}`;
                        return (
                          <div className="tr-doc-group" key={key}>
                            <button
                              type="button"
                              className={`tr-doc-header ${isOpen ? 'open' : ''}`}
                              onClick={() => toggleDocGroup(key)}
                              aria-expanded={isOpen}
                            >
                              <span className="tr-doc-header-left">
                                <span className={`tr-doc-chevron ${isOpen ? 'open' : ''}`}><ChevronIcon /></span>
                                <span className="tr-doc-sale-id">{saleLabel}</span>
                              </span>
                              <span className="tr-doc-header-right">
                                {group.pending > 0 ? (
                                  <span className="tr-badge pending">{group.pending} pending</span>
                                ) : group.complete === group.total ? (
                                  <span className="tr-badge complete">All complete</span>
                                ) : (
                                  <span className="tr-badge complete">No pending</span>
                                )}
                                <span className="tr-doc-count">
                                  {group.total} document{group.total === 1 ? '' : 's'}
                                </span>
                              </span>
                            </button>

                            {isOpen && (
                              <div className="tr-doc-body">
                                <div className="tr-table-wrapper">
                                  <table className="tr-table">
                                    <thead>
                                      <tr>
                                        <th>Document Type</th>
                                        <th>Status</th>
                                        <th>Location</th>
                                        <th>Notes</th>
                                        <th>Action</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {group.visibleDocs.map(doc => {
                                        const meta = editingDocMeta[doc.id] || {
                                          location: doc.location ?? doc.physical_location ?? '',
                                          notes: doc.notes ?? ''
                                        };
                                        const currentStatus = normalizeDocStatus(doc.status);
                                        return (
                                          <tr key={doc.id}>
                                            <td style={{ fontWeight: 600 }}>{doc.doc_type}</td>
                                            <td>
                                              <select
                                                className="tr-form-select"
                                                style={{ padding: '6px 10px', width: 'auto', display: 'inline-block' }}
                                                value={currentStatus}
                                                onChange={(e) => handleUpdateDocument(doc, { status: e.target.value })}
                                              >
                                                {VALID_DOC_STATUSES.map(st => (
                                                  <option key={st} value={st}>{st}</option>
                                                ))}
                                              </select>
                                            </td>
                                            <td>
                                              <input
                                                type="text"
                                                className="tr-form-input compact"
                                                placeholder="Location (optional)..."
                                                value={meta.location}
                                                onChange={(e) => handleDocMetaChange(doc.id, 'location', e.target.value)}
                                              />
                                            </td>
                                            <td>
                                              <input
                                                type="text"
                                                className="tr-form-input compact"
                                                placeholder="Notes (optional)..."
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
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <PaginationBar pagination={paginatedDocGroups} onPageChange={setDocGroupsPage} label="sale document groups" />
                  </>
                ) : (
                  <div className="tr-empty-message">
                    {documents.length > 0
                      ? docStatusFilter === 'all' && !appliedSaleId
                        ? 'No active document sets to display. Completed sales are available under Completed Documents.'
                        : `No ${docStatusFilter} documents to display.`
                      : appliedSaleId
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
                  <div className="tr-btn-group">
                    <button
                      type="button"
                      className="tr-btn-primary"
                      onClick={() => { setEditingEntity(null); setModalType('staff'); }}
                    >
                      + Add Staff
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <div className="tr-search-input-wrapper">
                      <SearchIcon />
                      <input
                        type="text"
                        placeholder="Search staff ID, name, position, contact..."
                        value={staffSearch}
                        onChange={(e) => setStaffSearch(e.target.value)}
                      />
                      {staffSearch && (
                        <button
                          type="button"
                          className="tr-clear-search"
                          onClick={() => setStaffSearch('')}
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
                      onClick={() => { setArchivedStaffPage(1); setModalType('archived_staff'); }}
                    >
                      <ArchiveIcon />
                      <span>Archived Staff ({archivedStaff.length})</span>
                    </button>
                  </div>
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
                      ) : paginatedStaff.pageItems.length === 0 ? (
                        <tr><td colSpan="5" style={{ textAlign: 'center' }}>No staff records found.</td></tr>
                      ) : (
                        paginatedStaff.pageItems.map(st => (
                          <tr key={st.id}>
                            <td>ST-{String(st.id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{st.full_name || st.name || '—'}</td>
                            <td>{st.position || st.role || '—'}</td>
                            <td>{st.contact_no || '—'}</td>
                            <td>
                              <div className="tr-btn-group">
                                <button
                                  type="button"
                                  className="tr-btn-neutral"
                                  onClick={() => { setEditingEntity(st); setModalType('staff'); }}
                                >
                                  <EditIcon />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  className="tr-btn-danger"
                                  onClick={() => handleArchiveStaff(st)}
                                  title="Archive Staff"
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
                {!loading && <PaginationBar pagination={paginatedStaff} onPageChange={setStaffPage} label="staff" />}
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
                      disabled={loadingReport}
                    >
                      {loadingReport ? 'Generating...' : 'Generate'}
                    </button>
                  </div>
                </div>

                <div className="tr-toolbar">
                  <div className="tr-toolbar-left">
                    <div className="tr-control-group">
                      <label className="tr-control-label" htmlFor="tr-report-type">Report</label>
                      <select
                        id="tr-report-type"
                        className="tr-filter-select"
                        value={reportType}
                        onChange={(e) => {
                          setReportType(e.target.value);
                          fetchReport(e.target.value, reportFilters);
                        }}
                      >
                        {REPORT_TYPES.map(tab => (
                          <option key={tab.id} value={tab.id}>
                            {tab.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {loadingReport ? (
                  <div className="tr-empty-message">Generating report...</div>
                ) : reportError ? (
                  <div className="tr-error-banner" role="alert">{reportError}</div>
                ) : reportData ? (
                  <div className="tr-report-box">
                    <div className="tr-report-meta">
                      <strong>{REPORT_TYPES.find(t => t.id === reportType)?.label}</strong>
                      <span>
                        {reportFilters.from ? formatDate(reportFilters.from) : 'Beginning'}
                        {' – '}
                        {reportFilters.to ? formatDate(reportFilters.to) : 'Today'}
                        {Array.isArray(reportData.rows) ? ` · ${reportData.rows.length} record${reportData.rows.length === 1 ? '' : 's'}` : ''}
                      </span>
                    </div>

                    {reportData.summary && (
                      <div className="tr-balance-grid" style={{ marginBottom: '16px' }}>
                        {Object.entries(reportData.summary).map(([key, value]) => (
                          <div className="tr-balance-item" key={key}>
                            <div className="tr-balance-label">{key.replace(/_/g, ' ')}</div>
                            <div className="tr-balance-val">{formatReportCell(value, key)}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {reportData.totals && (
                      <div className="tr-balance-grid" style={{ marginBottom: '16px' }}>
                        {Object.entries(reportData.totals).map(([key, value]) => (
                          <div className="tr-balance-item" key={key}>
                            <div className="tr-balance-label">{key.replace(/_/g, ' ')}</div>
                            <div className="tr-balance-val">{formatReportCell(value, key)}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {Array.isArray(reportData.rows) && reportData.rows.length > 0 && (
                      <>
                        <div className="tr-table-wrapper" style={{ marginTop: 0 }}>
                          <table className="tr-table">
                            <thead>
                              <tr>
                                {reportColumns.map(col => (
                                  <th key={col}>{col.replace(/_/g, ' ')}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {paginatedReportRows.pageItems.map((row, rIdx) => (
                                <tr key={row.id ?? rIdx}>
                                  {reportColumns.map(col => (
                                    <td key={col}>{formatReportCell(row[col], col)}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <PaginationBar pagination={paginatedReportRows} onPageChange={setReportsPage} label="report rows" />
                      </>
                    )}
                  </div>
                ) : (
                  <div className="tr-empty-message">
                    Select a report type and date range, then click Generate.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* RESERVE PROPERTY MODAL (CLIENT & AGENT ASSIGNMENT — SQL-1) */}
      {modalType === 'reserve_property' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Reserve Property — {editingEntity.title_no || `PR-${String(editingEntity.id).padStart(4, '0')}`}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleSubmitReserveProperty}>
              <div className="tr-modal-body">
                <div className="tr-info-callout">
                  <strong>{editingEntity.title_no || `Property #${editingEntity.id}`}</strong>
                  {editingEntity.location ? ` · ${editingEntity.location}` : ''}
                  {editingEntity.asking_price !== undefined ? ` · ${formatPrice(editingEntity.asking_price)}` : ''}
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Client (Required)</label>
                  <select
                    className="tr-form-select"
                    required
                    value={reserveClientId}
                    onChange={(e) => handleReserveClientSelect(e.target.value)}
                  >
                    <option value="">Select Client...</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>
                        CL-{String(c.id).padStart(4, '0')} — {c.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Assigned Agent</label>
                  <select
                    className="tr-form-select"
                    value={reserveAgentId}
                    onChange={(e) => setReserveAgentId(e.target.value)}
                  >
                    <option value="">
                      {selectedReserveClientAgent
                        ? `-- Use Client's Assigned Agent (${selectedReserveClientAgent.name}) --`
                        : '-- Use Client Default / Unassigned --'}
                    </option>
                    {agents.map(a => (
                      <option key={a.id} value={a.id}>
                        AG-{String(a.id).padStart(4, '0')} — {a.name}
                      </option>
                    ))}
                  </select>
                  <span className="tr-form-hint">
                    Automatically pre-fills from the selected client's assigned agent, or choose a specific approved agent.
                  </span>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Reservation Expiry (Optional)</label>
                  <input
                    type="datetime-local"
                    className="tr-form-input"
                    value={reserveExpiresAt}
                    onChange={(e) => setReserveExpiresAt(e.target.value)}
                  />
                  <span className="tr-form-hint">
                    Leave blank for no expiry, or pick a future date/time when the hold automatically expires.
                  </span>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Notes (Optional)</label>
                  <textarea
                    className="tr-form-textarea"
                    maxLength={300}
                    placeholder="Reservation deposit reference or remarks (max 300 chars)..."
                    value={reserveNotes}
                    onChange={(e) => setReserveNotes(e.target.value)}
                  />
                  <span className="tr-form-hint">{reserveNotes.length}/300 characters</span>
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Confirm Reservation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESERVATION DETAILS & CANCEL MODAL */}
      {modalType === 'reservation_details' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Active Reservation — {editingEntity.title_no || `PR-${String(editingEntity.id).padStart(4, '0')}`}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              {loadingReservationDetail && !activeReservationDetail ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>Loading reservation details...</div>
              ) : activeReservationDetail ? (
                <div className="tr-balance-grid">
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Reserved Client</div>
                    <div className="tr-balance-val" style={{ fontSize: '14px' }}>
                      {activeReservationDetail.client_name || `Client #${activeReservationDetail.client_id}`}
                    </div>
                  </div>
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Assigned Agent</div>
                    <div className="tr-balance-val" style={{ fontSize: '14px' }}>
                      {activeReservationDetail.agent_name || 'Unassigned'}
                    </div>
                  </div>
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Reserved At</div>
                    <div className="tr-balance-val" style={{ fontSize: '13px' }}>
                      {formatDateTime(activeReservationDetail.reserved_at)}
                    </div>
                  </div>
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Expires At</div>
                    <div className="tr-balance-val" style={{ fontSize: '13px' }}>
                      {activeReservationDetail.expires_at ? formatDateTime(activeReservationDetail.expires_at) : 'No expiry'}
                    </div>
                  </div>
                  {activeReservationDetail.notes && (
                    <div className="tr-balance-item" style={{ gridColumn: '1 / -1' }}>
                      <div className="tr-balance-label">Notes</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-dark)' }}>{activeReservationDetail.notes}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  This lot is marked as reserved, but detailed reservation metadata was not returned.
                </div>
              )}
            </div>
            <div className="tr-modal-footer">
              <button
                type="button"
                className="tr-btn-danger"
                onClick={() => handleCancelPropertyReservation(editingEntity)}
              >
                Cancel Reservation
              </button>
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* SOLD PROPERTIES MODAL */}
      {modalType === 'sold_properties' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Sold Properties ({soldProperties.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-table-wrapper">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title No.</th>
                      <th>Location</th>
                      <th>Area (sqm)</th>
                      <th>Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedSoldProperties.pageItems.length === 0 ? (
                      <tr><td colSpan="6" style={{ textAlign: 'center' }}>No sold properties found.</td></tr>
                    ) : (
                      paginatedSoldProperties.pageItems.map(prop => {
                        const areaVal = prop.area_sqm ?? prop.lot_area;
                        const priceVal = prop.asking_price ?? prop.price;
                        return (
                          <tr key={prop._id}>
                            <td>PR-{String(prop._id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                            <td>{prop.location || '—'}</td>
                            <td>{areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}</td>
                            <td>{formatPrice(priceVal)}</td>
                            <td><span className="tr-badge sold">sold</span></td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar pagination={paginatedSoldProperties} onPageChange={setSoldPropertiesPage} label="sold properties" />
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* COMPLETED DOCUMENTS MODAL */}
      {modalType === 'completed_documents' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Completed Documents ({completedDocGroups.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
              {paginatedCompletedDocGroups.pageItems.length === 0 ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  No sales have all 4 documents completed yet.
                </div>
              ) : (
                <>
                  <div className="tr-doc-groups">
                    {paginatedCompletedDocGroups.pageItems.map(group => {
                      const key = String(group.saleId);
                      const isOpen = Boolean(expandedCompletedDocSales[key]);
                      const saleLabel = group.saleId === 'none'
                        ? 'No Sale Linked'
                        : `SL-${String(group.saleId).padStart(4, '0')}`;
                      return (
                        <div className="tr-doc-group" key={key}>
                          <button
                            type="button"
                            className={`tr-doc-header ${isOpen ? 'open' : ''}`}
                            onClick={() => toggleCompletedDocGroup(key)}
                            aria-expanded={isOpen}
                          >
                            <span className="tr-doc-header-left">
                              <span className={`tr-doc-chevron ${isOpen ? 'open' : ''}`}><ChevronIcon /></span>
                              <span className="tr-doc-sale-id">{saleLabel}</span>
                            </span>
                            <span className="tr-doc-header-right">
                              <span className="tr-badge complete">All 4 complete</span>
                              <span className="tr-doc-count">
                                {group.total} document{group.total === 1 ? '' : 's'}
                              </span>
                            </span>
                          </button>

                          {isOpen && (
                            <div className="tr-doc-body">
                              <div className="tr-table-wrapper">
                                <table className="tr-table">
                                  <thead>
                                    <tr>
                                      <th>Document Type</th>
                                      <th>Status</th>
                                      <th>Location</th>
                                      <th>Notes</th>
                                      <th>Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {group.docs.map(doc => {
                                      const meta = editingDocMeta[doc.id] || {
                                        location: doc.location ?? doc.physical_location ?? '',
                                        notes: doc.notes ?? ''
                                      };
                                      const currentStatus = normalizeDocStatus(doc.status);
                                      return (
                                        <tr key={doc.id}>
                                          <td style={{ fontWeight: 600 }}>{doc.doc_type}</td>
                                          <td>
                                            <select
                                              className="tr-form-select"
                                              style={{ padding: '6px 10px', width: 'auto', display: 'inline-block' }}
                                              value={currentStatus}
                                              onChange={(e) => handleUpdateDocument(doc, { status: e.target.value })}
                                            >
                                              {VALID_DOC_STATUSES.map(st => (
                                                <option key={st} value={st}>{st}</option>
                                              ))}
                                            </select>
                                          </td>
                                          <td>
                                            <input
                                              type="text"
                                              className="tr-form-input compact"
                                              placeholder="Location (optional)..."
                                              value={meta.location}
                                              onChange={(e) => handleDocMetaChange(doc.id, 'location', e.target.value)}
                                            />
                                          </td>
                                          <td>
                                            <input
                                              type="text"
                                              className="tr-form-input compact"
                                              placeholder="Notes (optional)..."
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
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <PaginationBar pagination={paginatedCompletedDocGroups} onPageChange={setCompletedDocGroupsPage} label="completed document groups" />
                </>
              )}
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ADD PAYMENT MODAL */}
      {modalType === 'payment' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal payment-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Record Incoming Payment</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleRecordPayment}>
              <div className="tr-modal-body">
                <div className="tr-payment-modal-grid">
                  <div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Sale</label>
                      <select
                        name="sale_id"
                        required
                        className="tr-form-select"
                        value={paymentSaleId}
                        onChange={(e) => setPaymentSaleId(e.target.value)}
                      >
                        <option value="">Select Sale...</option>
                        {activeSales.map(sale => {
                          const saleKey = sale.sale_id ?? sale.id;
                          const titleNo = sale.property_title || sale.title_no;
                          return (
                            <option key={saleKey} value={saleKey}>
                              {`SL-${String(saleKey).padStart(4, '0')} — ${sale.client_name || 'Unknown client'}${titleNo ? ` — ${titleNo}` : ''}`}
                            </option>
                          );
                        })}
                      </select>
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
                            ? 'Select a sale first...'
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
                        Select a sale to view sale price, payments made, remaining balance, and pending installments.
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

      {/* ONE-TIME EDIT PAYMENT / EXPENSE MODAL */}
      {modalType === 'edit_transaction' && editTxTarget && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Edit {editTxTarget.label} ({editTxTarget.refCode}) — One-Time Only</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleSaveTransactionEdit}>
              <div className="tr-modal-body">
                {editTxTarget.type === 'expense' && (
                  <>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Category</label>
                      <select
                        name="category"
                        className="tr-form-select"
                        required
                        defaultValue={editTxTarget.category || 'operational'}
                      >
                        <option value="operational">Operational</option>
                        <option value="salary">Salary</option>
                        <option value="commission">Commission</option>
                      </select>
                    </div>
                    <div className="tr-form-group">
                      <label className="tr-form-label">Description</label>
                      <input
                        type="text"
                        name="description"
                        required
                        className="tr-form-input"
                        defaultValue={editTxTarget.description || ''}
                      />
                    </div>
                  </>
                )}

                {editTxTarget.type === 'payment' && (
                  <div className="tr-form-group">
                    <label className="tr-form-label">Schedule ID (Optional)</label>
                    <input
                      type="number"
                      name="schedule_id"
                      className="tr-form-input"
                      placeholder="Optional schedule ID"
                      defaultValue={editTxTarget.scheduleId || ''}
                    />
                  </div>
                )}

                <div className="tr-form-group">
                  <label className="tr-form-label">Amount (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    name="amount"
                    required
                    className="tr-form-input"
                    defaultValue={editTxTarget.amount}
                  />
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Account</label>
                  <select
                    name="account_id"
                    className="tr-form-select"
                    required
                    defaultValue={editTxTarget.accountId || ''}
                  >
                    <option value="">Select Account...</option>
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>{acc.account_name}</option>
                    ))}
                  </select>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Reason for Edit (Required)</label>
                  <input
                    type="text"
                    required
                    className="tr-form-input"
                    placeholder="Explain why this entry is being edited..."
                    value={editTxReason}
                    onChange={(e) => setEditTxReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Cancel</button>
                <button type="submit" className="tr-btn-primary">Save Edit (Final)</button>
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
              <h2 className="tr-modal-title">Archived Clients ({archivedClients.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                      <tr><td colSpan="5" style={{ textAlign: 'center' }}>No archived clients found.</td></tr>
                    ) : (
                      paginatedArchivedClients.pageItems.map(client => (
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
              <PaginationBar pagination={paginatedArchivedClients} onPageChange={setArchivedClientsPage} label="archived clients" />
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
              <h2 className="tr-modal-title">Archived Agents ({archivedAgents.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                      <tr><td colSpan="4" style={{ textAlign: 'center' }}>No archived agents found.</td></tr>
                    ) : (
                      paginatedArchivedAgents.pageItems.map(agent => (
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
              <PaginationBar pagination={paginatedArchivedAgents} onPageChange={setArchivedAgentsPage} label="archived agents" />
            </div>
            <div className="tr-modal-footer">
              <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ARCHIVED STAFF MODAL */}
      {modalType === 'archived_staff' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Archived Staff ({archivedStaff.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <div className="tr-modal-body">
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
                    {paginatedArchivedStaff.pageItems.length === 0 ? (
                      <tr><td colSpan="5" style={{ textAlign: 'center' }}>No archived staff found.</td></tr>
                    ) : (
                      paginatedArchivedStaff.pageItems.map(st => (
                        <tr key={st.id}>
                          <td>ST-{String(st.id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{st.full_name || st.name || '—'}</td>
                          <td>{st.position || st.role || '—'}</td>
                          <td>{st.contact_no || '—'}</td>
                          <td>
                            <button type="button" className="tr-btn-outline" onClick={() => handleRestoreStaff(st.id)}>
                              Restore
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar pagination={paginatedArchivedStaff} onPageChange={setArchivedStaffPage} label="archived staff" />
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
              <h2 className="tr-modal-title">Archived Sales ({filteredAndSortedArchivedSales.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                      <th>Sale Date</th>
                      <th>Sale Price</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="8" style={{ textAlign: 'center' }}>Loading...</td></tr>
                    ) : paginatedArchivedSales.pageItems.length === 0 ? (
                      <tr><td colSpan="8" style={{ textAlign: 'center' }}>No archived sales found.</td></tr>
                    ) : (
                      paginatedArchivedSales.pageItems.map(sale => {
                        const saleId = sale.sale_id ?? sale.id;
                        return (
                          <tr key={saleId}>
                            <td>SL-{String(saleId).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                            <td>{sale.property_title || sale.title_no || '—'}</td>
                            <td>{sale.agent_name || '—'}</td>
                            <td>{sale.staff_name || '—'}</td>
                            <td>{formatDate(sale.sale_date ?? sale.created_at ?? sale.date)}</td>
                            <td>{formatPrice(sale.sale_price)}</td>
                            <td>
                              <button type="button" className="tr-btn-outline" onClick={() => handleRestoreSale(saleId)}>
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
              <PaginationBar pagination={paginatedArchivedSales} onPageChange={setArchivedSalesPage} label="archived sales" />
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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

      {/* CREATE PROPERTY MODAL (FILE PICKER UPLOAD) */}
      {modalType === 'property' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Add New Property</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
                  <label className="tr-form-label">Property Photos (Required)</label>
                  <div className="tr-file-dropzone">
                    <input
                      ref={newPropFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      required={newPropertyFiles.length === 0}
                      className="tr-file-input"
                      onChange={handleNewPropertyFileChange}
                    />
                    <span className="tr-form-hint">Choose one or more image files (JPG, PNG, WEBP — max 10 MB each).</span>
                    {newPropertyFiles.length > 0 && (
                      <>
                        <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                          {newPropertyFiles.length} photo file(s) selected
                        </span>
                        <div className="tr-photo-preview-grid">
                          {newPropertyFiles.map((item) => (
                            <div key={item.id} className="tr-photo-preview-card">
                              <img src={item.previewUrl} alt={item.file.name} className="tr-photo-preview-thumb" />
                              <button
                                type="button"
                                className="tr-photo-remove-btn"
                                onClick={() => handleRemoveNewPropertyFile(item.id)}
                                title="Remove file"
                              >
                                ×
                              </button>
                              <div className="tr-photo-preview-name" title={item.file.name}>{item.file.name}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Photo Caption (Optional)</label>
                  <input
                    type="text"
                    className="tr-form-input"
                    placeholder="e.g. Front view / lot boundary"
                    value={newPropertyCaption}
                    onChange={(e) => setNewPropertyCaption(e.target.value)}
                  />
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

      {/* UPLOAD & DOWNLOAD PROPERTY PHOTOS MODAL */}
      {modalType === 'property_photos' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={e => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Property Photos — {editingEntity.title_no || `Property #${editingEntity.id}`}</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleUploadPropertyPhotos}>
              <div className="tr-modal-body">
                {(() => {
                  const existingPhotos = extractPropertyPhotos(editingEntity);
                  if (existingPhotos.length === 0) return null;
                  return (
                    <div className="tr-form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <label className="tr-form-label">Current Photos ({existingPhotos.length})</label>
                        {existingPhotos.length > 1 && (
                          <button
                            type="button"
                            className="tr-btn-outline"
                            disabled={downloadingAllPhotos}
                            onClick={() => handleDownloadAllPropertyPhotos(existingPhotos)}
                          >
                            <DownloadIcon />
                            <span>{downloadingAllPhotos ? 'Downloading...' : 'Download All'}</span>
                          </button>
                        )}
                      </div>
                      <div className="tr-existing-photos-grid">
                        {existingPhotos.map((photo, i) => (
                          <div key={`${photo.url}-${i}`} className="tr-existing-photo-card">
                            <img
                              src={photo.url}
                              alt={photo.caption || `Property photo ${i + 1}`}
                              className="tr-existing-photo-thumb"
                            />
                            <button
                              type="button"
                              className="tr-btn-outline tr-photo-download-btn"
                              disabled={downloadingPhotoIndex === i}
                              onClick={() => handleDownloadPropertyPhoto(photo.url, i)}
                              title={`Download photo ${i + 1}`}
                            >
                              <DownloadIcon />
                              <span>{downloadingPhotoIndex === i ? 'Saving...' : 'Download'}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div className="tr-form-group">
                  <label className="tr-form-label">Upload Additional Image Files</label>
                  <div className="tr-file-dropzone">
                    <input
                      ref={addPhotoFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      required={uploadPhotoFiles.length === 0}
                      className="tr-file-input"
                      onChange={handleUploadPhotoFileChange}
                    />
                    <span className="tr-form-hint">Select one or more image files from your device (max 10 MB each).</span>
                    {uploadPhotoFiles.length > 0 && (
                      <>
                        <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}>
                          {uploadPhotoFiles.length} file(s) ready to upload
                        </span>
                        <div className="tr-photo-preview-grid">
                          {uploadPhotoFiles.map((item) => (
                            <div key={item.id} className="tr-photo-preview-card">
                              <img src={item.previewUrl} alt={item.file.name} className="tr-photo-preview-thumb" />
                              <button
                                type="button"
                                className="tr-photo-remove-btn"
                                onClick={() => handleRemoveUploadPhotoFile(item.id)}
                                title="Remove file"
                              >
                                ×
                              </button>
                              <div className="tr-photo-preview-name" title={item.file.name}>{item.file.name}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="tr-form-group">
                  <label className="tr-form-label">Caption (Optional)</label>
                  <input
                    type="text"
                    className="tr-form-input"
                    placeholder="Optional caption for uploaded photos..."
                    value={uploadPhotoCaption}
                    onChange={(e) => setUploadPhotoCaption(e.target.value)}
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>Close</button>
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
            </div>
            <form onSubmit={handleCreateSale}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Property</label>
                  <select
                    name="property_id"
                    className="tr-form-select"
                    required
                    value={saleSelectedPropertyId}
                    onChange={(e) => handleSalePropertyChange(e.target.value)}
                  >
                    <option value="">Select Property...</option>
                    {availablePropertiesForSale.map((p, idx) => {
                      const pId = p.id ?? p.property_id ?? idx + 1;
                      const pPrice = p.asking_price ?? p.price;
                      const resv = reservationsByPropertyId.get(Number(pId));
                      return (
                        <option key={pId} value={pId}>
                          {p.title_no || `Property #${pId}`} — {p.location || ''} ({formatPrice(pPrice)})
                          {resv ? ` [Reserved: ${resv.client_name}]` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Client</label>
                  <select
                    name="client_id"
                    className="tr-form-select"
                    required
                    value={saleSelectedClientId}
                    onChange={(e) => setSaleSelectedClientId(e.target.value)}
                  >
                    <option value="">Select Client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                  </select>
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Agent</label>
                    <select
                      name="agent_id"
                      className="tr-form-select"
                      value={saleSelectedAgentId}
                      onChange={(e) => setSaleSelectedAgentId(e.target.value)}
                    >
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
              <button type="button" className="tr-modal-close" onClick={closeModal}><CloseIcon /></button>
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
              <button type="button" className="tr-modal-close" onClick={() => setConfirmModal(null)}><CloseIcon /></button>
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
              <button type="button" className="tr-modal-close" onClick={() => setNoticeModal(null)}><CloseIcon /></button>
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