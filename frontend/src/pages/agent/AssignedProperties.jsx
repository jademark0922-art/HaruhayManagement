// src/pages/agent/AssignedClients.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import {
  FALLBACK_PHOTO,
  parseNumericValue,
  formatPrice,
  extractList,
  getPropertyRecord,
  getPropertyId,
  getPropertyTitle,
  getPropertyOriginalPrice,
  getPropertyArea,
  extractPropertyPhotos,
  sortAvailableThenReserved,
} from '../../utils/agentHelpers';

const ITEMS_PER_PAGE = 10;

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const MapPinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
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

const firstNonEmptyString = (...candidates) => {
  for (const val of candidates) {
    if (val === null || val === undefined) continue;
    if (typeof val === 'object') {
      const nested =
        val.full_name ||
        val.name ||
        val.title_no ||
        val.title ||
        val.property_title ||
        val.tct_no ||
        val.oct_no ||
        '';
      if (String(nested).trim() !== '') return String(nested).trim();
      continue;
    }
    const str = String(val).trim();
    if (str !== '') return str;
  }
  return '';
};

const formatDateTimeSafe = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export default function AssignedClients() {
  const [agentProfile, setAgentProfile] = useState(null);
  const [assignedProperties, setAssignedProperties] = useState([]);
  const [assignedClients, setAssignedClients] = useState([]);
  const [allPropertiesCatalog, setAllPropertiesCatalog] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [salesList, setSalesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [propSearch, setPropSearch] = useState('');
  const [propPage, setPropPage] = useState(1);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [selectedReservationDetail, setSelectedReservationDetail] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [downloadingPhoto, setDownloadingPhoto] = useState(false);

  const fetchAssignedProperties = useCallback(async () => {
    try {
      setLoading(true);
      const [meRes, salesRes, propsRes, resvRes] = await Promise.all([
        axiosClient.get('/agents/me'),
        axiosClient.get('/sales').catch(() => ({ data: [] })),
        axiosClient.get('/properties', { params: { limit: 1000 } }).catch(() => ({ data: [] })),
        axiosClient
          .get('/properties/reservations', { params: { status: 'active' } })
          .catch(() => ({ data: [] })),
      ]);

      const meData = meRes?.data?.data ?? meRes?.data ?? {};
      const propsList = Array.isArray(meData.properties)
        ? meData.properties
        : Array.isArray(meData.assigned_properties)
        ? meData.assigned_properties
        : extractList({ data: meData.properties });

      const clientsList = Array.isArray(meData.clients)
        ? meData.clients
        : Array.isArray(meData.assigned_clients)
        ? meData.assigned_clients
        : extractList({ data: meData.clients });

      setAgentProfile(meData.agent || null);
      setAssignedProperties(Array.isArray(propsList) ? propsList : []);
      setAssignedClients(Array.isArray(clientsList) ? clientsList : []);
      setAllPropertiesCatalog(extractList(propsRes));
      setActiveReservations(extractList(resvRes));
      setSalesList(extractList(salesRes));
      setError(null);
    } catch (err) {
      console.error('Failed to fetch assigned properties:', err);
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Failed to load assigned properties.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssignedProperties();
  }, [fetchAssignedProperties]);

  useEffect(() => {
    setPropPage(1);
  }, [propSearch]);

  const agentReservationsByPropId = useMemo(() => {
    const map = new Map();
    const currentAgentId = agentProfile?.id ? Number(agentProfile.id) : null;
    const assignedClientIds = new Set(
      assignedClients.map((c) => Number(c?.id)).filter((id) => !Number.isNaN(id))
    );

    activeReservations.forEach((resv) => {
      const propId = resv?.property_id ?? resv?.property?.id;
      if (propId === undefined || propId === null) return;

      const statusLower = String(resv?.status || 'active').toLowerCase();
      if (statusLower !== 'active') return;

      const resvAgentId =
        resv?.agent_id !== undefined && resv?.agent_id !== null ? Number(resv.agent_id) : null;
      const resvClientId =
        resv?.client_id !== undefined && resv?.client_id !== null ? Number(resv.client_id) : null;

      const belongsToAgent =
        (currentAgentId !== null && resvAgentId === currentAgentId) ||
        (resvClientId !== null && assignedClientIds.has(resvClientId));

      if (belongsToAgent) {
        map.set(Number(propId), resv);
      }
    });

    return map;
  }, [activeReservations, agentProfile, assignedClients]);

  const combinedAssignedProperties = useMemo(() => {
    const byId = new Map();

    assignedProperties.forEach((prop) => {
      const id = getPropertyId(prop);
      if (id !== null && id !== undefined) {
        byId.set(Number(id), prop);
      }
    });

    agentReservationsByPropId.forEach((resv, propId) => {
      const existing = byId.get(Number(propId));
      const catalogMatch = allPropertiesCatalog.find(
        (p) => Number(getPropertyId(p)) === Number(propId)
      );
      const base = existing || catalogMatch || resv?.property || { id: propId };
      byId.set(Number(propId), {
        ...base,
        status: existing?.status || base?.status || 'reserved',
        _reservation: resv,
      });
    });

    return Array.from(byId.values());
  }, [assignedProperties, agentReservationsByPropId, allPropertiesCatalog]);

  const enrichProperty = useCallback(
    (prop) => {
      if (!prop || typeof prop !== 'object') return prop;
      const rec = getPropertyRecord(prop);
      const propId = getPropertyId(prop);
      const rawTitle = firstNonEmptyString(
        prop?.title_no,
        prop?.titleNo,
        prop?.title,
        prop?.property_title,
        prop?.tct_no,
        prop?.tct,
        prop?.oct_no,
        prop?.oct,
        rec?.title_no,
        rec?.titleNo,
        rec?.title,
        rec?.property_title,
        rec?.tct_no,
        rec?.tct,
        rec?.oct_no,
        rec?.oct
      );

      const catalogMatch = allPropertiesCatalog.find((cat) => {
        const catId = getPropertyId(cat);
        if (propId !== null && propId !== undefined && catId !== null && catId !== undefined) {
          if (Number(catId) === Number(propId)) return true;
        }
        if (rawTitle) {
          const catTitle = getPropertyTitle(cat).trim().toLowerCase();
          if (catTitle && catTitle !== 'no title' && catTitle === rawTitle.toLowerCase()) {
            return true;
          }
        }
        return false;
      });

      const merged = catalogMatch ? { ...catalogMatch, ...prop } : prop;
      const mergedRec = getPropertyRecord(merged);
      const reservation =
        prop?._reservation ||
        (propId !== null && propId !== undefined
          ? agentReservationsByPropId.get(Number(propId))
          : null) ||
        null;

      const resolvedTitle = firstNonEmptyString(
        rawTitle,
        catalogMatch && getPropertyTitle(catalogMatch) !== 'No Title'
          ? getPropertyTitle(catalogMatch)
          : '',
        getPropertyTitle(merged) !== 'No Title' ? getPropertyTitle(merged) : '',
        'No Title'
      );

      const resolvedArea =
        getPropertyArea(prop) ||
        (mergedRec ? getPropertyArea(mergedRec) : 0) ||
        (catalogMatch ? getPropertyArea(catalogMatch) : 0) ||
        parseNumericValue(
          merged?.lotArea ??
            merged?.areaSqm ??
            merged?.lot_area_sqm ??
            mergedRec?.lotArea ??
            mergedRec?.areaSqm ??
            0
        );

      const resolvedStatus = reservation
        ? 'reserved'
        : String(merged?.status || 'available').toLowerCase();

      return {
        ...merged,
        status: resolvedStatus,
        _reservation: reservation,
        _resolvedTitle: resolvedTitle,
        _resolvedArea: resolvedArea,
      };
    },
    [allPropertiesCatalog, agentReservationsByPropId]
  );

  const findSaleForProperty = useCallback(
    (prop) => {
      const propId = getPropertyId(prop);
      const titleNo = String(prop?._resolvedTitle || getPropertyTitle(prop))
        .trim()
        .toLowerCase();

      return salesList.find((s) => {
        const sPropId = s?.property_id ?? s?.propertyId ?? s?.property?.id;
        if (propId !== null && propId !== undefined && sPropId !== null && sPropId !== undefined) {
          if (Number(sPropId) === Number(propId)) return true;
        }
        const sTitle = firstNonEmptyString(
          s?.property_title,
          s?.title_no,
          s?.titleNo,
          s?.property?.title_no,
          s?.property?.title
        ).toLowerCase();
        return Boolean(titleNo && titleNo !== 'no title' && sTitle && titleNo === sTitle);
      });
    },
    [salesList]
  );

  const getReservationClientName = useCallback(
    (prop) => {
      const resv = prop?._reservation;
      if (!resv) return '';
      const matchedClient =
        resv?.client_id !== undefined && resv?.client_id !== null
          ? assignedClients.find((c) => Number(c?.id) === Number(resv.client_id))
          : null;

      return firstNonEmptyString(
        resv?.client_name,
        resv?.reserved_for,
        matchedClient?.full_name,
        matchedClient?.name
      );
    },
    [assignedClients]
  );

  const getSoldToClientName = useCallback(
    (prop) => {
      const rec = getPropertyRecord(prop);
      const matchedSale = findSaleForProperty(prop);

      const directClientId =
        matchedSale?.client_id ??
        matchedSale?.clientId ??
        matchedSale?.buyer_id ??
        matchedSale?.buyerId ??
        matchedSale?.client?.id ??
        matchedSale?.buyer?.id ??
        prop?.sold_to_client_id ??
        prop?.buyer_id ??
        prop?.client_id ??
        rec?.sold_to_client_id ??
        rec?.buyer_id ??
        rec?.client_id ??
        null;

      const matchedClient =
        directClientId !== null && directClientId !== undefined
          ? assignedClients.find((c) => Number(c?.id) === Number(directClientId))
          : null;

      const resolvedName = firstNonEmptyString(
        matchedSale?.client_name,
        matchedSale?.clientName,
        matchedSale?.buyer_name,
        matchedSale?.buyerName,
        matchedSale?.client,
        matchedSale?.buyer,
        prop?.sold_to_client_name,
        prop?.sold_to_name,
        prop?.sold_to,
        prop?.soldTo,
        prop?.buyer_name,
        prop?.buyer,
        prop?.client_name,
        prop?.client,
        rec?.sold_to_client_name,
        rec?.sold_to_name,
        rec?.sold_to,
        rec?.buyer_name,
        rec?.buyer,
        rec?.client_name,
        rec?.client,
        matchedClient?.full_name,
        matchedClient?.name
      );

      if (resolvedName) return resolvedName;

      const statusLower = String(prop?.status || rec?.status || '').trim().toLowerCase();
      if (statusLower === 'sold' || matchedSale || prop?.sale_id || prop?.sold_at) {
        return 'Sold (Client Unspecified)';
      }

      if (statusLower === 'reserved') {
        const resvClient = getReservationClientName(prop);
        return resvClient ? `Reserved (${resvClient})` : 'Reserved';
      }

      return '—';
    },
    [findSaleForProperty, assignedClients, getReservationClientName]
  );

  const getPropertySoldPrice = useCallback(
    (prop) => {
      const statusLower = String(prop?.status || '').trim().toLowerCase();
      const matchedSale = findSaleForProperty(prop);
      if (statusLower !== 'sold' && !matchedSale) return null;

      const rawSoldPrice =
        matchedSale?.sale_price ??
        matchedSale?.salePrice ??
        matchedSale?.price ??
        matchedSale?.amount ??
        prop?.sold_price ??
        prop?.sale_price ??
        null;

      const parsed = parseNumericValue(rawSoldPrice);
      return parsed > 0 ? parsed : getPropertyOriginalPrice(prop);
    },
    [findSaleForProperty]
  );

  const enrichedAssignedProperties = useMemo(
    () => combinedAssignedProperties.map((p) => enrichProperty(p)),
    [combinedAssignedProperties, enrichProperty]
  );

  const filteredAssignedProperties = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    const sorted = sortAvailableThenReserved(enrichedAssignedProperties);
    if (!q) return sorted;
    return sorted.filter((prop) => {
      const title = String(prop?._resolvedTitle || getPropertyTitle(prop)).toLowerCase();
      const location = String(
        prop.location || getPropertyRecord(prop)?.location || ''
      ).toLowerCase();
      const status = String(prop.status || '').toLowerCase();
      const soldTo = String(getSoldToClientName(prop) || '').toLowerCase();
      return (
        title.includes(q) ||
        location.includes(q) ||
        status.includes(q) ||
        soldTo.includes(q)
      );
    });
  }, [enrichedAssignedProperties, propSearch, getSoldToClientName]);

  const totalPages = Math.max(1, Math.ceil(filteredAssignedProperties.length / ITEMS_PER_PAGE));
  const safePage = Math.min(propPage, totalPages);
  const paginatedProperties = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredAssignedProperties.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredAssignedProperties, safePage]);

  const openPropertyModal = async (prop) => {
    const enriched = enrichProperty(prop);
    setSelectedProperty(enriched);
    setSelectedReservationDetail(enriched._reservation || null);
    setGalleryIndex(0);
    setDownloadingPhoto(false);

    const propId = getPropertyId(enriched);
    if (String(enriched.status || '').toLowerCase() === 'reserved' && propId) {
      try {
        const res = await axiosClient.get(`/properties/${propId}/reservation`);
        const fetched =
          res?.data?.reservation || res?.data?.data?.reservation || res?.data?.data || null;
        if (fetched && typeof fetched === 'object') {
          setSelectedReservationDetail((prev) => ({ ...(prev || {}), ...fetched }));
        }
      } catch {
        // Keep reservation data already in state
      }
    }
  };

  const closePropertyModal = () => {
    setSelectedProperty(null);
    setSelectedReservationDetail(null);
    setGalleryIndex(0);
    setDownloadingPhoto(false);
  };

  const modalPhotos = useMemo(
    () => (selectedProperty ? extractPropertyPhotos(selectedProperty) : []),
    [selectedProperty]
  );
  const safeGalleryIndex =
    modalPhotos.length > 0 ? Math.min(galleryIndex, modalPhotos.length - 1) : 0;
  const activeModalPhoto = modalPhotos[safeGalleryIndex] || FALLBACK_PHOTO;

  const triggerPhotoDownload = async (url, filename) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network error');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadCurrentPhoto = async () => {
    if (!selectedProperty || !activeModalPhoto) return;
    setDownloadingPhoto(true);
    const baseTitle = String(
      selectedProperty._resolvedTitle || getPropertyTitle(selectedProperty)
    )
      .replace(/[^a-z0-9-_]+/gi, '_')
      .toLowerCase();
    await triggerPhotoDownload(
      activeModalPhoto,
      `${baseTitle}-photo-${safeGalleryIndex + 1}.jpg`
    );
    setDownloadingPhoto(false);
  };

  const handleDownloadAllPhotos = async () => {
    if (!selectedProperty || modalPhotos.length === 0) return;
    setDownloadingPhoto(true);
    const baseTitle = String(
      selectedProperty._resolvedTitle || getPropertyTitle(selectedProperty)
    )
      .replace(/[^a-z0-9-_]+/gi, '_')
      .toLowerCase();
    for (let i = 0; i < modalPhotos.length; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await triggerPhotoDownload(modalPhotos[i], `${baseTitle}-photo-${i + 1}.jpg`);
    }
    setDownloadingPhoto(false);
  };

  const renderStatusPill = (status) => {
    const statusKey = String(status || 'available').toLowerCase();
    const dotColor =
      statusKey === 'available'
        ? '#2e7d32'
        : statusKey === 'reserved'
        ? '#b45309'
        : '#374151';

    return (
      <span className={`ad-status-pill ${statusKey}`}>
        <span className="ad-dot" style={{ background: dotColor }} />
        {status || 'Available'}
      </span>
    );
  };

  const renderPagination = () => {
    if (loading || filteredAssignedProperties.length <= ITEMS_PER_PAGE) return null;
    const start = (safePage - 1) * ITEMS_PER_PAGE + 1;
    const end = Math.min(safePage * ITEMS_PER_PAGE, filteredAssignedProperties.length);

    return (
      <div
        aria-label="Assigned properties pagination"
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
          Showing <b>{start}–{end}</b> of <b>{filteredAssignedProperties.length}</b> (Page <b>{safePage}</b> of{' '}
          <b>{totalPages}</b>)
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="ad-btn-outline"
            disabled={safePage <= 1}
            onClick={() => setPropPage((prev) => Math.max(1, prev - 1))}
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
                onClick={() => setPropPage(pageNum)}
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
            onClick={() => setPropPage((prev) => Math.min(totalPages, prev + 1))}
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

        .ad-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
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

        .ad-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          text-transform: capitalize;
          white-space: nowrap;
        }
        .ad-status-pill.available {
          background: #eaf2e6;
          color: #2e7d32;
        }
        .ad-status-pill.reserved {
          background: #fef3c7;
          color: #b45309;
        }
        .ad-status-pill.sold {
          background: #f3f4f6;
          color: #374151;
        }

        .ad-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 999;
          padding: 20px;
          animation: fadeIn 0.2s ease-out;
        }
        .ad-modal-overlay.top-layer {
          z-index: 1100;
        }
        .ad-modal {
          background: white;
          border-radius: 16px;
          width: 100%;
          max-width: 640px;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          position: relative;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
          animation: slideUp 0.3s ease-out;
          text-align: left;
        }
        .ad-modal-scroll {
          overflow-y: auto;
        }
        .ad-modal-close {
          position: absolute;
          top: 14px;
          right: 14px;
          background: white;
          border: none;
          border-radius: 50%;
          width: 34px;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
          z-index: 10;
        }
        .ad-modal-close:hover {
          background: #f3f4f6;
        }

        .ad-gallery-stage {
          position: relative;
          height: 280px;
          background-color: #111827;
        }
        .ad-modal-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .ad-gallery-nav-btn {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: none;
          background: rgba(255, 255, 255, 0.92);
          color: #1f2937;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          transition: background 0.15s, transform 0.15s;
        }
        .ad-gallery-nav-btn:hover {
          background: #ffffff;
        }
        .ad-gallery-nav-btn.prev {
          left: 14px;
        }
        .ad-gallery-nav-btn.next {
          right: 14px;
        }

        .ad-gallery-counter {
          position: absolute;
          bottom: 12px;
          left: 14px;
          background: rgba(15, 23, 42, 0.75);
          color: #ffffff;
          padding: 4px 10px;
          border-radius: 14px;
          font-size: 12px;
          font-weight: 600;
          backdrop-filter: blur(4px);
        }

        .ad-gallery-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          padding: 10px 24px;
          background: #f9fafb;
          border-bottom: 1px solid #e5e7eb;
        }
        .ad-gallery-thumbs {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding: 2px 0;
        }
        .ad-gallery-thumb {
          width: 48px;
          height: 36px;
          object-fit: cover;
          border-radius: 6px;
          border: 2px solid transparent;
          cursor: pointer;
          opacity: 0.7;
          transition: opacity 0.15s, border-color 0.15s;
        }
        .ad-gallery-thumb:hover {
          opacity: 1;
        }
        .ad-gallery-thumb.active {
          opacity: 1;
          border-color: var(--primary);
        }

        .ad-modal-body {
          padding: 24px;
        }
        .ad-modal-header-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }
        .ad-modal-title {
          font-size: 24px;
          font-weight: 800;
          color: var(--primary);
          margin: 0 0 4px 0;
        }
        .ad-modal-subtitle {
          font-size: 14px;
          color: var(--text-light);
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .ad-modal-price {
          font-size: 24px;
          font-weight: 800;
          color: var(--primary);
        }

        .ad-modal-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin: 24px 0;
          background: #f9fafb;
          padding: 16px;
          border-radius: 12px;
        }
        .ad-modal-data-label {
          font-size: 12px;
          color: var(--text-light);
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 4px;
        }
        .ad-modal-data-value {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-dark);
        }

        .ad-modal-section-title {
          font-size: 16px;
          font-weight: 700;
          color: var(--text-dark);
          margin-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 8px;
        }
        .ad-modal-desc {
          font-size: 14px;
          color: #4b5563;
          line-height: 1.6;
          margin-bottom: 24px;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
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
          .ad-modal-grid {
            grid-template-columns: 1fr;
          }
          .ad-modal-header-row {
            flex-direction: column;
            gap: 12px;
          }
        }
      `}</style>

      <main className="ad-main">
        <header className="ad-header">
          <div>
            <div className="ad-subtitle">Agent Workspace</div>
            <h1 className="ad-title">Assigned Properties</h1>
          </div>
          <button
            type="button"
            className="ad-btn-outline"
            onClick={() => {
              setPropPage(1);
              fetchAssignedProperties();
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
                <h2 className="ad-section-title">Assigned Properties</h2>
                <span className="ad-section-count">{filteredAssignedProperties.length}</span>
              </div>
              <div className="ad-input-wrapper ad-section-search">
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Search assigned or reserved properties..."
                  value={propSearch}
                  onChange={(e) => setPropSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="ad-section-empty">Loading assigned properties...</div>
            ) : paginatedProperties.length === 0 ? (
              <div className="ad-section-empty">
                {propSearch.trim()
                  ? 'No assigned properties match your search.'
                  : 'No properties currently assigned or reserved by you.'}
              </div>
            ) : (
              <>
                <div className="ad-table-wrapper">
                  <table className="ad-table">
                    <thead>
                      <tr>
                        <th>Title No.</th>
                        <th>Location</th>
                        <th>Area (sqm)</th>
                        <th>Status</th>
                        <th>Sold To</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedProperties.map((prop, idx) => {
                        const soldToClient = getSoldToClientName(prop);
                        const isSold = String(prop.status || '').toLowerCase() === 'sold';
                        const propTitle = prop._resolvedTitle || getPropertyTitle(prop);
                        const propArea = prop._resolvedArea ?? getPropertyArea(prop);

                        return (
                          <tr key={getPropertyId(prop) ?? idx}>
                            <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                              {propTitle}
                            </td>
                            <td>{prop.location || getPropertyRecord(prop)?.location || '—'}</td>
                            <td>{propArea.toLocaleString()} sqm</td>
                            <td>{renderStatusPill(prop.status)}</td>
                            <td style={{ fontWeight: isSold ? 600 : 400 }}>{soldToClient}</td>
                            <td>
                              <button
                                type="button"
                                className="ad-btn-outline"
                                onClick={() => openPropertyModal(prop)}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {renderPagination()}
              </>
            )}
          </div>
        </section>
      </main>

      {/* PROPERTY DETAIL MODAL WITH PHOTO GALLERY & DOWNLOAD */}
      {selectedProperty && (
        <div className="ad-modal-overlay top-layer" onClick={closePropertyModal}>
          <div className="ad-modal ad-modal-scroll" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="ad-modal-close"
              onClick={closePropertyModal}
              aria-label="Close modal"
            >
              <CloseIcon />
            </button>

            <div className="ad-gallery-stage">
              <img
                src={activeModalPhoto}
                alt={`${
                  selectedProperty._resolvedTitle || getPropertyTitle(selectedProperty)
                } photo ${safeGalleryIndex + 1}`}
                className="ad-modal-img"
              />
              {modalPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="ad-gallery-nav-btn prev"
                    onClick={() =>
                      setGalleryIndex(
                        (prev) => (prev - 1 + modalPhotos.length) % modalPhotos.length
                      )
                    }
                    aria-label="Previous photo"
                    title="Previous photo"
                  >
                    <ChevronLeftIcon />
                  </button>
                  <button
                    type="button"
                    className="ad-gallery-nav-btn next"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev + 1) % modalPhotos.length)
                    }
                    aria-label="Next photo"
                    title="Next photo"
                  >
                    <ChevronRightIcon />
                  </button>
                </>
              )}
              <div className="ad-gallery-counter">
                Photo {safeGalleryIndex + 1} of {modalPhotos.length}
              </div>
            </div>

            <div className="ad-gallery-toolbar">
              <div className="ad-gallery-thumbs">
                {modalPhotos.map((photoUrl, idx) => (
                  <img
                    key={`${photoUrl}-${idx}`}
                    src={photoUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className={`ad-gallery-thumb ${idx === safeGalleryIndex ? 'active' : ''}`}
                    onClick={() => setGalleryIndex(idx)}
                  />
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ad-btn-outline"
                  onClick={handleDownloadCurrentPhoto}
                  disabled={downloadingPhoto}
                >
                  <DownloadIcon />
                  <span>{downloadingPhoto ? 'Downloading...' : 'Download Photo'}</span>
                </button>
                {modalPhotos.length > 1 && (
                  <button
                    type="button"
                    className="ad-btn-primary"
                    onClick={handleDownloadAllPhotos}
                    disabled={downloadingPhoto}
                  >
                    <DownloadIcon />
                    <span>Download All ({modalPhotos.length})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="ad-modal-body">
              <div className="ad-modal-header-row">
                <div>
                  <h2 className="ad-modal-title">
                    {selectedProperty._resolvedTitle || getPropertyTitle(selectedProperty)}
                  </h2>
                  <div className="ad-modal-subtitle">
                    <MapPinIcon />
                    {selectedProperty.location ||
                      getPropertyRecord(selectedProperty)?.location ||
                      'Location not specified'}
                  </div>
                </div>
                <div className="ad-modal-price">
                  {formatPrice(getPropertyOriginalPrice(selectedProperty))}
                </div>
              </div>

              <div className="ad-modal-grid">
                <div>
                  <div className="ad-modal-data-label">Status</div>
                  <div className="ad-modal-data-value" style={{ textTransform: 'capitalize' }}>
                    {selectedProperty.status || 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Area Size</div>
                  <div className="ad-modal-data-value">
                    {(
                      selectedProperty._resolvedArea ?? getPropertyArea(selectedProperty)
                    ).toLocaleString()}{' '}
                    sqm.
                  </div>
                </div>
                {(String(selectedProperty.status || '').toLowerCase() === 'sold' ||
                  getSoldToClientName(selectedProperty) !== '—') && (
                  <>
                    <div>
                      <div className="ad-modal-data-label">Sold To</div>
                      <div className="ad-modal-data-value">
                        {getSoldToClientName(selectedProperty)}
                      </div>
                    </div>
                    {String(selectedProperty.status || '').toLowerCase() === 'sold' && (
                      <div>
                        <div className="ad-modal-data-label">Sold Price</div>
                        <div
                          className="ad-modal-data-value"
                          style={{ color: 'var(--primary)' }}
                        >
                          {formatPrice(getPropertySoldPrice(selectedProperty))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {String(selectedProperty.status || '').toLowerCase() === 'reserved' && (
                <div style={{ marginTop: '14px' }}>
                  <div className="ad-modal-section-title">Reservation Details</div>
                  <div className="ad-modal-grid">
                    <div>
                      <div className="ad-modal-data-label">Reserved For</div>
                      <div className="ad-modal-data-value">
                        {getReservationClientName({
                          ...selectedProperty,
                          _reservation: selectedReservationDetail || selectedProperty._reservation,
                        }) || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="ad-modal-data-label">Reserved At</div>
                      <div className="ad-modal-data-value">
                        {formatDateTimeSafe(
                          selectedReservationDetail?.reserved_at ||
                            selectedProperty._reservation?.reserved_at
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="ad-modal-data-label">Expires At</div>
                      <div className="ad-modal-data-value">
                        {(selectedReservationDetail?.expires_at ||
                          selectedProperty._reservation?.expires_at)
                          ? formatDateTimeSafe(
                              selectedReservationDetail?.expires_at ||
                                selectedProperty._reservation?.expires_at
                            )
                          : 'No expiry'}
                      </div>
                    </div>
                    <div>
                      <div className="ad-modal-data-label">Notes</div>
                      <div className="ad-modal-data-value">
                        {(
                          selectedReservationDetail?.notes ??
                          selectedProperty._reservation?.notes ??
                          ''
                        ).trim() || 'None'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="ad-modal-section-title">Description</div>
              <div className="ad-modal-desc">
                {selectedProperty.description ||
                  getPropertyRecord(selectedProperty)?.description ||
                  'No description provided for this property.'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}