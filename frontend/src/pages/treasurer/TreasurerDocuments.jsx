// src/pages/treasurer/TreasurerDocuments.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import { extractList, formatApiError } from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const ChevronIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const PAGE_SIZE = 20;

const SALE_DOCUMENT_TYPES = [
  'Deed of Sale',
  'BIR eCAR',
  'Land Title Transfer',
  'Tax Declaration',
];

const VALID_DOC_STATUSES = ['Pending', 'In Progress', 'Complete'];

const DOC_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'incomplete', label: 'Incomplete' },
  { id: 'complete', label: 'Complete' },
];

const normalizeDocStatus = (status) => {
  const raw = String(status || '').trim().toLowerCase();
  if (raw === 'in progress' || raw === 'in_progress' || raw === 'processing') return 'In Progress';
  if (raw === 'complete' || raw === 'completed' || raw === 'done') return 'Complete';
  return 'Pending';
};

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
      .filter((d) => normalizeDocStatus(d.status) === 'Complete')
      .map((d) =>
        String(d.doc_type || d.document_type || d.type || '')
          .trim()
          .toLowerCase()
      )
      .filter(Boolean)
  );
  const allFourTypesDone = SALE_DOCUMENT_TYPES.every((type) =>
    completedTypes.has(type.toLowerCase())
  );
  return (
    allFourTypesDone ||
    (docs.length === 4 && docs.every((d) => normalizeDocStatus(d.status) === 'Complete'))
  );
};

const matchesCompletedGroupQuery = (group, rawQuery) => {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const saleIdStr = group.saleId === 'none' ? '' : String(group.saleId);
  const saleCode = group.saleId === 'none' ? 'no sale linked' : `sl-${saleIdStr.padStart(4, '0')}`;

  if (saleCode.includes(q) || saleIdStr.toLowerCase().includes(q)) {
    return true;
  }

  return group.docs.some((doc) => {
    const docId = doc.doc_id ?? doc.id ?? '';
    const docCode = `dc-${String(docId).padStart(4, '0')}`;
    const docType = doc.doc_type || doc.document_type || doc.type || '';
    const statusText = normalizeDocStatus(doc.status);
    const locationText = doc.location ?? doc.physical_location ?? '';
    const notesText = doc.notes ?? '';

    return (
      docCode.includes(q) ||
      String(docId).toLowerCase().includes(q) ||
      String(docType).toLowerCase().includes(q) ||
      statusText.toLowerCase().includes(q) ||
      String(locationText).toLowerCase().includes(q) ||
      String(notesText).toLowerCase().includes(q)
    );
  });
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

export default function TreasurerDocuments() {
  const [documents, setDocuments] = useState([]);
  const [editingDocMeta, setEditingDocMeta] = useState({});

  const [searchSaleId, setSearchSaleId] = useState('');
  const [appliedSaleId, setAppliedSaleId] = useState('');
  const [docStatusFilter, setDocStatusFilter] = useState('all'); // 'all' | 'pending' | 'incomplete' | 'complete'
  const [docSortOrder, setDocSortOrder] = useState('recent'); // 'recent' | 'oldest'
  const [expandedDocSales, setExpandedDocSales] = useState({});
  const [expandedCompletedDocSales, setExpandedCompletedDocSales] = useState({});
  const [completedDocSearch, setCompletedDocSearch] = useState('');

  const [docGroupsPage, setDocGroupsPage] = useState(1);
  const [completedDocGroupsPage, setCompletedDocGroupsPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCompletedModalOpen, setIsCompletedModalOpen] = useState(false);
  const [noticeModal, setNoticeModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });

  const hydrateDocumentsState = useCallback((list) => {
    const normalizedList = list.map((doc) => ({
      ...doc,
      status: normalizeDocStatus(doc.status),
    }));
    setEditingDocMeta((prev) => {
      const next = { ...prev };
      normalizedList.forEach((doc) => {
        const docId = doc.doc_id ?? doc.id;
        if (docId !== undefined && docId !== null) {
          next[docId] = {
            location: doc.location ?? doc.physical_location ?? '',
            notes: doc.notes ?? '',
          };
        }
      });
      return next;
    });
    return normalizedList;
  }, []);

  const fetchAllDocuments = useCallback(async () => {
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
        sales.map((sale) =>
          axiosClient
            .get(`/documents/sale/${sale.sale_id ?? sale.id}`)
            .then(extractList)
            .catch(() => [])
        )
      );
      list = perSale.flat();
    }

    const seen = new Set();
    const unique = list.filter((doc) => {
      const docKey = doc?.doc_id ?? doc?.id;
      if (docKey === undefined || docKey === null) return true;
      if (seen.has(docKey)) return false;
      seen.add(docKey);
      return true;
    });

    return hydrateDocumentsState(unique);
  }, [hydrateDocumentsState]);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAppliedSaleId('');
      setSearchSaleId('');
      const docsList = await fetchAllDocuments();
      setDocuments(docsList);
    } catch (err) {
      setError(formatApiError(err, 'Failed to load documents.'));
    } finally {
      setLoading(false);
    }
  }, [fetchAllDocuments]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    setDocGroupsPage(1);
  }, [docStatusFilter, docSortOrder, appliedSaleId]);

  useEffect(() => {
    setCompletedDocGroupsPage(1);
  }, [completedDocSearch]);

  const closeCompletedModal = () => {
    setIsCompletedModalOpen(false);
    setCompletedDocSearch('');
  };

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
        setExpandedDocSales((prev) => ({ ...prev, [saleKey]: true }));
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
    setEditingDocMeta((prev) => ({
      ...prev,
      [docId]: {
        location: prev[docId]?.location ?? '',
        notes: prev[docId]?.notes ?? '',
        [field]: value,
      },
    }));
  };

  const handleUpdateDocument = async (doc, overrides = {}) => {
    const docId = doc.doc_id ?? doc.id;
    const meta = editingDocMeta[docId] || {};
    const statusValue = normalizeDocStatus(overrides.status ?? doc.status ?? 'Pending');

    const rawLocation =
      overrides.location !== undefined ? overrides.location : meta.location;
    const rawNotes =
      overrides.notes !== undefined ? overrides.notes : meta.notes;

    const body = {
      document_id: docId,
      status: statusValue,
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

      setDocuments((docs) =>
        docs.map((d) => {
          const currentId = d.doc_id ?? d.id;
          if (currentId !== docId) return d;
          return {
            ...d,
            status: statusValue,
            location:
              body.location !== undefined ? body.location : d.location,
            physical_location:
              body.location !== undefined ? body.location : d.physical_location,
            notes:
              body.notes !== undefined ? body.notes : d.notes,
            updated_at: new Date().toISOString(),
          };
        })
      );

      setEditingDocMeta((prev) => ({
        ...prev,
        [docId]: {
          location:
            body.location !== undefined
              ? body.location
              : (prev[docId]?.location ?? ''),
          notes:
            body.notes !== undefined
              ? body.notes
              : (prev[docId]?.notes ?? ''),
        },
      }));

      if (overrides.notify) {
        showNotice(
          'Document Updated',
          `${doc.doc_type || doc.document_type || doc.type || 'Document'} has been updated to "${statusValue}".`
        );
      }
    } catch (err) {
      showNotice(
        'Update Failed',
        formatApiError(err, 'Unable to update document.')
      );
    }
  };

  const docCounts = useMemo(
    () => ({
      all: documents.length,
      pending: documents.filter((d) => docMatchesFilter(d, 'pending')).length,
      incomplete: documents.filter((d) => docMatchesFilter(d, 'incomplete')).length,
      complete: documents.filter((d) => docMatchesFilter(d, 'complete')).length,
    }),
    [documents]
  );

  const allGroupedDocSales = useMemo(() => {
    const map = new Map();
    documents.forEach((doc) => {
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
        const idA = Number(a.doc_id ?? a.id) || 0;
        const idB = Number(b.doc_id ?? b.id) || 0;
        return isRecent ? idB - idA : idA - idB;
      });

      const allFourDone = isAllFourDocsCompleted(docs);
      const latestTimestamp = Math.max(0, ...sortedDocs.map(getDocTimestamp));

      return {
        saleId,
        docs: sortedDocs,
        total: docs.length,
        pending: docs.filter((d) => d.status === 'Pending').length,
        complete: docs.filter((d) => d.status === 'Complete').length,
        allFourDone,
        latestTimestamp,
      };
    });

    groups.sort((a, b) => {
      if (a.saleId === 'none') return 1;
      if (b.saleId === 'none') return -1;
      if (a.latestTimestamp !== b.latestTimestamp) {
        return isRecent
          ? b.latestTimestamp - a.latestTimestamp
          : a.latestTimestamp - b.latestTimestamp;
      }
      return isRecent
        ? Number(b.saleId) - Number(a.saleId)
        : Number(a.saleId) - Number(b.saleId);
    });

    return groups;
  }, [documents, docSortOrder]);

  const completedDocGroups = useMemo(() => {
    return allGroupedDocSales.filter((g) => g.allFourDone);
  }, [allGroupedDocSales]);

  const filteredCompletedDocGroups = useMemo(() => {
    return completedDocGroups.filter((group) =>
      matchesCompletedGroupQuery(group, completedDocSearch)
    );
  }, [completedDocGroups, completedDocSearch]);

  const visibleDocGroups = useMemo(() => {
    return allGroupedDocSales
      .map((g) => ({
        ...g,
        visibleDocs: g.docs.filter((d) => docMatchesFilter(d, docStatusFilter)),
      }))
      .filter((g) => {
        if (g.visibleDocs.length === 0) return false;
        if (docStatusFilter === 'all' && !appliedSaleId && g.allFourDone) {
          return false;
        }
        return true;
      });
  }, [allGroupedDocSales, docStatusFilter, appliedSaleId]);

  const paginatedDocGroups = usePagination(
    visibleDocGroups,
    docGroupsPage,
    setDocGroupsPage
  );
  const paginatedCompletedDocGroups = usePagination(
    filteredCompletedDocGroups,
    completedDocGroupsPage,
    setCompletedDocGroupsPage
  );

  const toggleDocGroup = (key) => {
    setExpandedDocSales((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const expandAllDocGroups = () => {
    const next = {};
    paginatedDocGroups.pageItems.forEach((g) => {
      next[String(g.saleId)] = true;
    });
    setExpandedDocSales(next);
  };

  const collapseAllDocGroups = () => setExpandedDocSales({});

  const toggleCompletedDocGroup = (key) => {
    setExpandedCompletedDocSales((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Records &amp; Compliance</div>
        <h1 className="tr-title">Document Tracking</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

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
                <button
                  type="button"
                  className="tr-btn-outline"
                  onClick={handleResetDocumentSearch}
                >
                  Show All
                </button>
              )}
            </form>

            <div className="tr-control-group">
              <label className="tr-control-label" htmlFor="tr-doc-filter">
                Filter
              </label>
              <select
                id="tr-doc-filter"
                className="tr-filter-select"
                value={docStatusFilter}
                onChange={(e) => setDocStatusFilter(e.target.value)}
              >
                {DOC_FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} ({docCounts[f.id]})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="tr-toolbar-right">
            <div className="tr-control-group">
              <label className="tr-control-label" htmlFor="tr-doc-sort">
                Sort
              </label>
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
              onClick={() => {
                setCompletedDocSearch('');
                setCompletedDocGroupsPage(1);
                setIsCompletedModalOpen(true);
              }}
            >
              <span>Completed Documents ({completedDocGroups.length})</span>
            </button>
          </div>
        </div>

        {paginatedDocGroups.pageItems.length > 0 && (
          <div
            className="tr-btn-group"
            style={{ justifyContent: 'flex-end', marginBottom: '12px' }}
          >
            <button
              type="button"
              className="tr-btn-outline"
              onClick={expandAllDocGroups}
            >
              Expand all
            </button>
            <button
              type="button"
              className="tr-btn-outline"
              onClick={collapseAllDocGroups}
            >
              Collapse all
            </button>
          </div>
        )}

        {loading ? (
          <div className="tr-empty-message">Loading documents...</div>
        ) : paginatedDocGroups.pageItems.length > 0 ? (
          <>
            <div className="tr-doc-groups">
              {paginatedDocGroups.pageItems.map((group) => {
                const key = String(group.saleId);
                const isOpen = Boolean(expandedDocSales[key]);
                const saleLabel =
                  group.saleId === 'none'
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
                        <span className={`tr-doc-chevron ${isOpen ? 'open' : ''}`}>
                          <ChevronIcon />
                        </span>
                        <span className="tr-doc-sale-id">{saleLabel}</span>
                      </span>
                      <span className="tr-doc-header-right">
                        {group.pending > 0 ? (
                          <span className="tr-badge pending">
                            {group.pending} pending
                          </span>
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
                              {group.visibleDocs.map((doc) => {
                                const docId = doc.doc_id ?? doc.id;
                                const meta = editingDocMeta[docId] || {
                                  location: doc.location ?? doc.physical_location ?? '',
                                  notes: doc.notes ?? '',
                                };
                                const currentStatus = normalizeDocStatus(doc.status);
                                return (
                                  <tr key={docId}>
                                    <td style={{ fontWeight: 600 }}>
                                      {doc.doc_type || doc.document_type || doc.type || '—'}
                                    </td>
                                    <td>
                                      <select
                                        className="tr-form-select"
                                        style={{
                                          padding: '6px 10px',
                                          width: 'auto',
                                          display: 'inline-block',
                                        }}
                                        value={currentStatus}
                                        onChange={(e) =>
                                          handleUpdateDocument(doc, {
                                            status: e.target.value,
                                          })
                                        }
                                      >
                                        {VALID_DOC_STATUSES.map((st) => (
                                          <option key={st} value={st}>
                                            {st}
                                          </option>
                                        ))}
                                      </select>
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        className="tr-form-input compact"
                                        placeholder="Location (optional)..."
                                        value={meta.location}
                                        onChange={(e) =>
                                          handleDocMetaChange(
                                            docId,
                                            'location',
                                            e.target.value
                                          )
                                        }
                                      />
                                    </td>
                                    <td>
                                      <input
                                        type="text"
                                        className="tr-form-input compact"
                                        placeholder="Notes (optional)..."
                                        value={meta.notes}
                                        onChange={(e) =>
                                          handleDocMetaChange(
                                            docId,
                                            'notes',
                                            e.target.value
                                          )
                                        }
                                      />
                                    </td>
                                    <td>
                                      <button
                                        type="button"
                                        className="tr-btn-outline"
                                        onClick={() =>
                                          handleUpdateDocument(doc, { notify: true })
                                        }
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
            <PaginationBar
              pagination={paginatedDocGroups}
              onPageChange={setDocGroupsPage}
              label="sale document groups"
            />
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

      {/* COMPLETED DOCUMENTS MODAL */}
      {isCompletedModalOpen && (
        <div className="tr-modal-overlay" onClick={closeCompletedModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Completed Documents ({filteredCompletedDocGroups.length}
                {completedDocSearch.trim() ? ` of ${completedDocGroups.length}` : ''})
              </h2>
              <button
                type="button"
                className="tr-modal-close"
                onClick={closeCompletedModal}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-toolbar tr-archive-modal-toolbar">
                <div className="tr-search-input-wrapper tr-archive-modal-search">
                  <SearchIcon />
                  <input
                    type="text"
                    placeholder="Search sale ID, document type, status, location, notes..."
                    value={completedDocSearch}
                    onChange={(e) => setCompletedDocSearch(e.target.value)}
                  />
                  {completedDocSearch && (
                    <button
                      type="button"
                      className="tr-clear-search"
                      onClick={() => setCompletedDocSearch('')}
                      title="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {paginatedCompletedDocGroups.pageItems.length === 0 ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  {completedDocSearch.trim()
                    ? 'No matching completed document groups found.'
                    : 'No sales have all 4 documents completed yet.'}
                </div>
              ) : (
                <>
                  <div className="tr-doc-groups">
                    {paginatedCompletedDocGroups.pageItems.map((group) => {
                      const key = String(group.saleId);
                      const isOpen = Boolean(expandedCompletedDocSales[key]);
                      const saleLabel =
                        group.saleId === 'none'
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
                              <span
                                className={`tr-doc-chevron ${isOpen ? 'open' : ''}`}
                              >
                                <ChevronIcon />
                              </span>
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
                                    {group.docs.map((doc) => {
                                      const docId = doc.doc_id ?? doc.id;
                                      const meta = editingDocMeta[docId] || {
                                        location:
                                          doc.location ?? doc.physical_location ?? '',
                                        notes: doc.notes ?? '',
                                      };
                                      const currentStatus = normalizeDocStatus(
                                        doc.status
                                      );
                                      return (
                                        <tr key={docId}>
                                          <td style={{ fontWeight: 600 }}>
                                            {doc.doc_type ||
                                              doc.document_type ||
                                              doc.type ||
                                              '—'}
                                          </td>
                                          <td>
                                            <select
                                              className="tr-form-select"
                                              style={{
                                                padding: '6px 10px',
                                                width: 'auto',
                                                display: 'inline-block',
                                              }}
                                              value={currentStatus}
                                              onChange={(e) =>
                                                handleUpdateDocument(doc, {
                                                  status: e.target.value,
                                                })
                                              }
                                            >
                                              {VALID_DOC_STATUSES.map((st) => (
                                                <option key={st} value={st}>
                                                  {st}
                                                </option>
                                              ))}
                                            </select>
                                          </td>
                                          <td>
                                            <input
                                              type="text"
                                              className="tr-form-input compact"
                                              placeholder="Location (optional)..."
                                              value={meta.location}
                                              onChange={(e) =>
                                                handleDocMetaChange(
                                                  docId,
                                                  'location',
                                                  e.target.value
                                                )
                                              }
                                            />
                                          </td>
                                          <td>
                                            <input
                                              type="text"
                                              className="tr-form-input compact"
                                              placeholder="Notes (optional)..."
                                              value={meta.notes}
                                              onChange={(e) =>
                                                handleDocMetaChange(
                                                  docId,
                                                  'notes',
                                                  e.target.value
                                                )
                                              }
                                            />
                                          </td>
                                          <td>
                                            <button
                                              type="button"
                                              className="tr-btn-outline"
                                              onClick={() =>
                                                handleUpdateDocument(doc, {
                                                  notify: true,
                                                })
                                              }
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
                  <PaginationBar
                    pagination={paginatedCompletedDocGroups}
                    onPageChange={setCompletedDocGroupsPage}
                    label="completed document groups"
                  />
                </>
              )}
            </div>
            <div className="tr-modal-footer">
              <button
                type="button"
                className="tr-btn-outline"
                onClick={closeCompletedModal}
              >
                Close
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