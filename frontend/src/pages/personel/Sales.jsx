// src/pages/treasurer/Sales.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  formatPrice,
  formatDate,
  getSaleTimestamp,
  extractList,
  formatApiError,
} from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
);
const RotateCcwIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const PAGE_SIZE = 10;

const SALE_DOCUMENT_TYPES = [
  'Deed of Sale',
  'BIR eCAR',
  'Land Title Transfer',
  'Tax Declaration',
];

const getPropertyId = (prop, fallbackIdx = null) => {
  if (!prop) return null;
  const raw = prop.id ?? prop.property_id ?? (fallbackIdx !== null ? fallbackIdx + 1 : null);
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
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

export default function Sales() {
  const [activeSales, setActiveSales] = useState([]);
  const [archivedSales, setArchivedSales] = useState([]);
  const [properties, setProperties] = useState([]);
  const [clients, setClients] = useState([]);
  const [agents, setAgents] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);

  const [salePaymentType, setSalePaymentType] = useState('cash');
  const [saleSelectedPropertyId, setSaleSelectedPropertyId] = useState('');
  const [saleSelectedClientId, setSaleSelectedClientId] = useState('');
  const [saleSelectedAgentId, setSaleSelectedAgentId] = useState('');
  const [saleSearch, setSaleSearch] = useState('');
  const [archivedSaleSearch, setArchivedSaleSearch] = useState('');
  const [saleDateSort, setSaleDateSort] = useState('recent'); // 'recent' | 'oldest'

  const [salesPage, setSalesPage] = useState(1);
  const [archivedSalesPage, setArchivedSalesPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [reversingSaleId, setReversingSaleId] = useState(null);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null); // 'sale_create' | 'archived_sales'
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const fetchSalesData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [archivedRes, activeRes, propRes, cliRes, agRes, stRes, resvRes] =
        await Promise.all([
          axiosClient.get('/sales/archived').catch(() => ({ data: [] })),
          axiosClient.get('/sales'),
          axiosClient.get('/properties', { params: { limit: 1000 } }).catch(() => ({ data: [] })),
          axiosClient.get('/clients').catch(() => ({ data: [] })),
          axiosClient.get('/agents').catch(() => ({ data: [] })),
          axiosClient.get('/staff').catch(() => ({ data: [] })),
          axiosClient
            .get('/properties/reservations', { params: { status: 'active' } })
            .catch(() => ({ data: [] })),
        ]);
      setArchivedSales(extractList(archivedRes));
      setActiveSales(extractList(activeRes));
      setProperties(extractList(propRes));
      setClients(extractList(cliRes));
      setAgents(extractList(agRes));
      setStaffList(extractList(stRes));
      setActiveReservations(extractList(resvRes));
    } catch (err) {
      setError(formatApiError(err, 'Failed to load sales data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSalesData();
  }, [fetchSalesData]);

  useEffect(() => {
    setSalesPage(1);
  }, [saleSearch, saleDateSort]);

  useEffect(() => {
    setArchivedSalesPage(1);
  }, [archivedSaleSearch, saleDateSort]);

  const closeModal = () => {
    setModalType(null);
    setSalePaymentType('cash');
    setSaleSelectedPropertyId('');
    setSaleSelectedClientId('');
    setSaleSelectedAgentId('');
    setArchivedSaleSearch('');
  };

  const reservationsByPropertyId = useMemo(() => {
    const map = new Map();
    activeReservations.forEach((r) => {
      if (r?.property_id !== undefined && r?.property_id !== null) {
        map.set(Number(r.property_id), r);
      }
    });
    return map;
  }, [activeReservations]);

  const availablePropertiesForSale = useMemo(() => {
    return properties.filter((p) => {
      if (p.is_archived) return false;
      const st = String(p.status || 'available').toLowerCase();
      return st !== 'sold' && st !== 'archived';
    });
  }, [properties]);

  const selectedProperty = useMemo(() => {
    if (!saleSelectedPropertyId) return null;
    const targetId = Number(saleSelectedPropertyId);
    return (
      availablePropertiesForSale.find(
        (p, idx) => getPropertyId(p, idx) === targetId
      ) || null
    );
  }, [availablePropertiesForSale, saleSelectedPropertyId]);

  const activeReservationForSelectedProperty = useMemo(() => {
    if (!saleSelectedPropertyId) return null;
    return reservationsByPropertyId.get(Number(saleSelectedPropertyId)) || null;
  }, [reservationsByPropertyId, saleSelectedPropertyId]);

  const isPropertyReserved = useMemo(() => {
    if (activeReservationForSelectedProperty) return true;
    const st = String(selectedProperty?.status || '').toLowerCase();
    return st === 'reserved';
  }, [activeReservationForSelectedProperty, selectedProperty]);

  const reservedClientMismatch = useMemo(() => {
    if (!isPropertyReserved || !saleSelectedClientId) return false;
    const chosenClientId = Number(saleSelectedClientId);
    if (activeReservationForSelectedProperty?.client_id != null) {
      return Number(activeReservationForSelectedProperty.client_id) !== chosenClientId;
    }
    return true;
  }, [isPropertyReserved, saleSelectedClientId, activeReservationForSelectedProperty]);

  const handleSalePropertyChange = (propIdStr) => {
    setSaleSelectedPropertyId(propIdStr);
    if (!propIdStr) return;
    const resv = reservationsByPropertyId.get(Number(propIdStr));
    if (resv) {
      setSaleSelectedClientId(String(resv.client_id));
      if (resv.agent_id) setSaleSelectedAgentId(String(resv.agent_id));
    }
  };

  const filterAndSortSalesList = useCallback(
    (list, query) => {
      const q = query.trim().toLowerCase();
      const isRecent = saleDateSort === 'recent';

      return list
        .filter((sale) => {
          if (!q) return true;
          const idVal = sale.sale_id ?? sale.id ?? '';
          const idCode = `sl-${String(idVal).padStart(4, '0')}`;
          const dateLabel = formatDate(
            sale.sale_date ?? sale.created_at ?? sale.date
          ).toLowerCase();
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
    },
    [saleDateSort]
  );

  const filteredAndSortedSales = useMemo(
    () => filterAndSortSalesList(activeSales, saleSearch),
    [activeSales, saleSearch, filterAndSortSalesList]
  );

  const filteredAndSortedArchivedSales = useMemo(
    () => filterAndSortSalesList(archivedSales, archivedSaleSearch),
    [archivedSales, archivedSaleSearch, filterAndSortSalesList]
  );

  const paginatedSales = usePagination(filteredAndSortedSales, salesPage, setSalesPage);
  const paginatedArchivedSales = usePagination(
    filteredAndSortedArchivedSales,
    archivedSalesPage,
    setArchivedSalesPage
  );

  const ensureSaleDocuments = async (saleId) => {
    const parsedSaleId = Number(saleId);
    if (!Number.isInteger(parsedSaleId) || parsedSaleId <= 0) return;

    let existingDocuments = [];
    try {
      const existingRes = await axiosClient.get(`/documents/sale/${parsedSaleId}`);
      existingDocuments = extractList(existingRes);
    } catch {
      existingDocuments = [];
    }

    const existingTypes = new Set(
      existingDocuments
        .map((doc) =>
          String(doc.doc_type || doc.document_type || doc.type || '')
            .trim()
            .toLowerCase()
        )
        .filter(Boolean)
    );

    const missingTypes = SALE_DOCUMENT_TYPES.filter(
      (type) => !existingTypes.has(type.toLowerCase())
    );

    if (missingTypes.length === 0) return;

    await Promise.all(
      missingTypes.map((doc_type) =>
        axiosClient.post('/documents', {
          sale_id: parsedSaleId,
          doc_type,
          status: 'Pending',
        })
      )
    );
  };

  const resolveCreatedSaleId = async (saleRes, payload) => {
    const createdSale =
      saleRes?.data?.data || saleRes?.data?.sale || saleRes?.data || {};

    const directId =
      createdSale.sale_id ??
      createdSale.id ??
      createdSale.sale?.id ??
      saleRes?.data?.sale_id ??
      saleRes?.data?.id;

    if (
      directId !== undefined &&
      directId !== null &&
      Number.isInteger(Number(directId))
    ) {
      return Number(directId);
    }

    try {
      const salesRes = await axiosClient.get('/sales');
      const allSales = extractList(salesRes);
      const matched = [...allSales]
        .reverse()
        .find(
          (s) =>
            Number(s.property_id) === Number(payload.property_id) &&
            Number(s.client_id) === Number(payload.client_id)
        );
      if (matched) {
        return Number(matched.sale_id ?? matched.id);
      }
    } catch {}

    return null;
  };

  const handleCreateSale = async (e) => {
    e.preventDefault();
    const form = e.target;
    const paymentType = form.payment_type.value;
    const propertyId = parseInt(form.property_id.value, 10);
    const clientId = parseInt(form.client_id.value, 10);

    const activeResv = reservationsByPropertyId.get(propertyId);
    const matchedProp = availablePropertiesForSale.find(
      (p, idx) => getPropertyId(p, idx) === propertyId
    );
    const propIsReserved =
      Boolean(activeResv) ||
      String(matchedProp?.status || '').toLowerCase() === 'reserved';

    if (propIsReserved) {
      const reservedClientId =
        activeResv?.client_id !== undefined && activeResv?.client_id !== null
          ? Number(activeResv.client_id)
          : null;

      if (reservedClientId === null || reservedClientId !== clientId) {
        const reservedByLabel =
          activeResv?.client_name ||
          clients.find((c) => Number(c.id) === reservedClientId)?.full_name ||
          'another client';
        showNotice(
          'Property Is Reserved',
          `This property is currently reserved by ${reservedByLabel}. A sale can only be created for the client who reserved it.`
        );
        return;
      }
    }

    const payload = {
      property_id: propertyId,
      client_id: clientId,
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
          : 0,
    };

    try {
      const saleRes = await axiosClient.post('/sales', payload);
      const saleId = await resolveCreatedSaleId(saleRes, payload);

      if (saleId) {
        await ensureSaleDocuments(saleId);
      }

      closeModal();
      await fetchSalesData();

      showNotice(
        'Sale Created',
        saleId
          ? `Sale SL-${String(saleId).padStart(4, '0')} created. Document tracker entries (Deed of Sale, BIR eCAR, Land Title Transfer, Tax Declaration) are set to Pending.`
          : 'New sale record has been created.'
      );
    } catch (err) {
      showNotice('Sale Creation Failed', formatApiError(err, 'Unable to create sale.'));
    }
  };

  const handleReverseSale = (sale) => {
    const idVal = sale.sale_id ?? sale.id;
    const saleCode = `SL-${String(idVal).padStart(4, '0')}`;
    const propLabel = sale.property_title || sale.title_no || 'the associated property';

    askConfirm(
      'Reverse Sale',
      `Reverse ${saleCode}${sale.client_name ? ` for ${sale.client_name}` : ''}? This will archive the sale and set ${propLabel} back to Available.`,
      async () => {
        setReversingSaleId(idVal);
        try {
          await axiosClient.post(`/sales/${idVal}/reverse`);
          await fetchSalesData();
          showNotice(
            'Sale Reversed',
            `${saleCode} has been reversed (archived) and ${propLabel} is now set back to Available.`
          );
        } catch (err) {
          showNotice('Reverse Failed', formatApiError(err, 'Unable to reverse sale.'));
        } finally {
          setReversingSaleId(null);
        }
      },
      'Reverse Sale'
    );
  };

  const handleArchiveSale = (sale) => {
    const idVal = sale.sale_id ?? sale.id;
    askConfirm(
      'Archive Sale',
      `Are you sure you want to archive Sale SL-${String(idVal).padStart(4, '0')}?`,
      async () => {
        try {
          await axiosClient.put(`/sales/${idVal}/archive`);
          fetchSalesData();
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
      fetchSalesData();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore sale.'));
    }
  };

  return (
    <div>
      <style>{`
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
        .tr-btn-warn:hover:not(:disabled) {
          background: #fde68a;
        }
        .tr-btn-warn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>

      <header className="tr-header">
        <div className="tr-subtitle">Transactions &amp; Contracts</div>
        <h1 className="tr-title">Sales</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div className="tr-section-title">
          <span>Active Sales</span>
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
              <label className="tr-control-label" htmlFor="tr-sales-sort">
                Sort
              </label>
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
              onClick={() => {
                setArchivedSaleSearch('');
                setArchivedSalesPage(1);
                setModalType('archived_sales');
              }}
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
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedSales.pageItems.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>
                    No active sales found.
                  </td>
                </tr>
              ) : (
                paginatedSales.pageItems.map((sale) => {
                  const idVal = sale.sale_id ?? sale.id;
                  const isReversing = reversingSaleId === idVal;

                  return (
                    <tr key={idVal}>
                      <td>SL-{String(idVal).padStart(4, '0')}</td>
                      <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                      <td>{sale.property_title || sale.title_no || '—'}</td>
                      <td>{sale.agent_name || '—'}</td>
                      <td>{sale.staff_name || '—'}</td>
                      <td>{formatDate(sale.sale_date ?? sale.created_at ?? sale.date)}</td>
                      <td>{formatPrice(sale.sale_price)}</td>
                      <td>
                        <div className="tr-btn-group">
                          <button
                            type="button"
                            className="tr-btn-warn"
                            disabled={isReversing}
                            onClick={() => handleReverseSale(sale)}
                            title="Reverse Sale"
                          >
                            <RotateCcwIcon />
                            <span>{isReversing ? 'Reversing...' : 'Reverse'}</span>
                          </button>
                          <button
                            type="button"
                            className="tr-btn-danger"
                            disabled={isReversing}
                            onClick={() => handleArchiveSale(sale)}
                            title="Archive Sale"
                          >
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
        {!loading && (
          <PaginationBar pagination={paginatedSales} onPageChange={setSalesPage} label="sales" />
        )}
      </div>

      {/* CREATE SALE MODAL */}
      {modalType === 'sale_create' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Create New Sale</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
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
                      const pId = getPropertyId(p, idx);
                      const pPrice = p.asking_price ?? p.price;
                      const resv = reservationsByPropertyId.get(Number(pId));
                      return (
                        <option key={pId} value={pId}>
                          {p.title_no || `Property #${pId}`} — {p.location || ''} (
                          {formatPrice(pPrice)})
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
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name}
                      </option>
                    ))}
                  </select>
                  {reservedClientMismatch && (
                    <div
                      className="tr-error-banner"
                      style={{ marginTop: '8px', fontSize: '12.5px' }}
                    >
                      This property is reserved
                      {activeReservationForSelectedProperty?.client_name
                        ? ` for ${activeReservationForSelectedProperty.client_name}`
                        : ''}
                      . Please select the reserving client or choose another property.
                    </div>
                  )}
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
                      <option value="">-- Use Client&apos;s Assigned Agent --</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Staff</label>
                    <select name="staff_id" className="tr-form-select" required>
                      <option value="">Select Staff...</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name || s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Sale Price (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      name="sale_price"
                      required
                      className="tr-form-input"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Commission Amount (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="commission_amount"
                      className="tr-form-input"
                      placeholder="0.00"
                      defaultValue="0"
                    />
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
                      <input
                        type="number"
                        name="term_months"
                        min="1"
                        required
                        className="tr-form-input"
                        placeholder="e.g. 24"
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tr-btn-primary"
                  disabled={reservedClientMismatch}
                >
                  Create Sale
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVED SALES MODAL */}
      {modalType === 'archived_sales' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Archived Sales ({filteredAndSortedArchivedSales.length})
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-toolbar" style={{ marginBottom: '14px' }}>
                <div className="tr-search-input-wrapper" style={{ maxWidth: '100%', flex: 1 }}>
                  <SearchIcon />
                  <input
                    type="text"
                    placeholder="Search archived sales by ID, client, title no., agent..."
                    value={archivedSaleSearch}
                    onChange={(e) => setArchivedSaleSearch(e.target.value)}
                  />
                  {archivedSaleSearch && (
                    <button
                      type="button"
                      className="tr-clear-search"
                      onClick={() => setArchivedSaleSearch('')}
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
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center' }}>
                          Loading...
                        </td>
                      </tr>
                    ) : paginatedArchivedSales.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center' }}>
                          No archived sales found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedSales.pageItems.map((sale) => {
                        const saleId = sale.sale_id ?? sale.id;
                        return (
                          <tr key={saleId}>
                            <td>SL-{String(saleId).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{sale.client_name || '—'}</td>
                            <td>{sale.property_title || sale.title_no || '—'}</td>
                            <td>{sale.agent_name || '—'}</td>
                            <td>{sale.staff_name || '—'}</td>
                            <td>
                              {formatDate(sale.sale_date ?? sale.created_at ?? sale.date)}
                            </td>
                            <td>{formatPrice(sale.sale_price)}</td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-outline"
                                onClick={() => handleRestoreSale(saleId)}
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
              <PaginationBar
                pagination={paginatedArchivedSales}
                onPageChange={setArchivedSalesPage}
                label="archived sales"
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