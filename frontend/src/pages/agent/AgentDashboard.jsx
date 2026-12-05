// src/pages/agent/AgentDashboard.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import axiosClient from '../../api/axiosClient';
import logoImg from '../../assets/images/Logo.png';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const MapPinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#118249" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
);
const LogOutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);
const CheckCircleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
);
const DownloadIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
);
const ChevronLeftIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
);
const ChevronRightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
);

const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop';

const parseNumericValue = (raw) => {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw).replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  if (!cleaned) return 0;
  const num = Number(cleaned[0]);
  return Number.isFinite(num) ? num : 0;
};

const formatPrice = (amount) => {
  const num = parseNumericValue(amount);
  if (num <= 0) return '₱0';
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0 }).format(num);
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
    root.sales,
    root.data?.data,
    root.data?.properties,
    root.data?.sales
  ];
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

const getPropertyRecord = (prop) =>
  prop?.property && typeof prop.property === 'object' ? prop.property : prop;

const getPropertyId = (prop) => {
  const rec = getPropertyRecord(prop);
  return prop?.id ?? prop?.property_id ?? rec?.id ?? rec?.property_id ?? null;
};

const getPropertyTitle = (prop) => {
  const rec = getPropertyRecord(prop);
  const candidates = [
    prop?.title_no,
    prop?.title,
    prop?.property_title,
    prop?.tct_no,
    prop?.oct_no,
    prop?.name,
    rec?.title_no,
    rec?.title,
    rec?.property_title,
    rec?.tct_no,
    rec?.oct_no,
    rec?.name
  ];
  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return 'No Title';
};

const getPropertyOriginalPrice = (prop) => {
  const rec = getPropertyRecord(prop);
  return (
    parseNumericValue(
      prop?.asking_price ?? prop?.price ?? rec?.asking_price ?? rec?.price ?? 0
    ) || 0
  );
};

const getPropertyArea = (prop) => {
  const rec = getPropertyRecord(prop);
  const candidates = [
    prop?.area_sqm,
    prop?.lot_area,
    prop?.area,
    prop?.size_sqm,
    prop?.lot_size,
    rec?.area_sqm,
    rec?.lot_area,
    rec?.area,
    rec?.size_sqm,
    rec?.lot_size
  ];
  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      return parseNumericValue(val);
    }
  }
  return 0;
};

const extractPropertyPhotos = (prop) => {
  const rec = getPropertyRecord(prop);
  const urls = [];
  const pushUrl = (val) => {
    if (!val) return;
    const str = typeof val === 'string'
      ? val
      : (val.file_url || val.url || val.path || val.image_url || '');
    if (str && !urls.includes(str)) urls.push(str);
  };

  [prop, rec].forEach((source) => {
    if (!source) return;
    if (Array.isArray(source.property_photos)) {
      source.property_photos.forEach(pushUrl);
    }
    if (Array.isArray(source.photos)) {
      source.photos.forEach(pushUrl);
    }
    if (Array.isArray(source.photo_urls)) {
      source.photo_urls.forEach(pushUrl);
    }
    if (Array.isArray(source.image_urls)) {
      source.image_urls.forEach(pushUrl);
    }
    pushUrl(source.photo_url || source.image_url);
  });

  return urls.length > 0 ? urls : [FALLBACK_PHOTO];
};

const getStatusSortRank = (status) => {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'available') return 0;
  if (normalized === 'reserved') return 1;
  return 2;
};

const sortAvailableThenReserved = (list) =>
  [...list].sort((a, b) => getStatusSortRank(a?.status) - getStatusSortRank(b?.status));

export default function AgentDashboard() {
  const { signOut, user } = useAuth();

  // Database State
  const [properties, setProperties] = useState([]);
  const [agentProfile, setAgentProfile] = useState(null);
  const [assignedProperties, setAssignedProperties] = useState([]);
  const [assignedClients, setAssignedClients] = useState([]);
  const [salesList, setSalesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter State
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Search State for Assigned Sections & Sold Modal
  const [soldModalSearch, setSoldModalSearch] = useState('');
  const [assignedPropSearch, setAssignedPropSearch] = useState('');
  const [assignedClientSearch, setAssignedClientSearch] = useState('');

  // Modal & Gallery State
  const [modalType, setModalType] = useState(null); // null | 'sold_properties'
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [downloadingPhoto, setDownloadingPhoto] = useState(false);

  const openPropertyModal = (prop) => {
    setSelectedProperty(prop);
    setGalleryIndex(0);
  };

  const closePropertyModal = () => {
    setSelectedProperty(null);
    setGalleryIndex(0);
    setDownloadingPhoto(false);
  };

  const closeSoldModal = () => {
    setModalType(null);
    setSoldModalSearch('');
  };

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const [propRes, meRes, salesRes] = await Promise.all([
        axiosClient.get('/properties'),
        axiosClient.get('/agents/me').catch(() => ({ data: {} })),
        axiosClient.get('/sales').catch(() => ({ data: [] }))
      ]);

      const activeProps = extractList(propRes).filter((p) => !p?.is_archived);
      setProperties(activeProps);

      const meData = meRes?.data || {};
      setAgentProfile(meData.agent || null);
      setAssignedProperties(Array.isArray(meData.properties) ? meData.properties : []);
      setAssignedClients(Array.isArray(meData.clients) ? meData.clients : []);
      setSalesList(extractList(salesRes));
      setError(null);
    } catch (err) {
      console.error('Failed to fetch agent dashboard data:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Match sale record for a property when available
  const findSaleForProperty = useCallback(
    (prop) => {
      const propId = getPropertyId(prop);
      const titleNo = getPropertyTitle(prop).trim().toLowerCase();

      return salesList.find((s) => {
        const sPropId = s?.property_id ?? s?.property?.id;
        if (propId !== null && sPropId !== undefined && Number(sPropId) === Number(propId)) {
          return true;
        }
        const sTitle = String(s?.property_title || s?.title_no || '').trim().toLowerCase();
        return Boolean(titleNo && titleNo !== 'no title' && sTitle && titleNo === sTitle);
      });
    },
    [salesList]
  );

  // Sold price for modal view (returns numeric price if sold, or null if not sold)
  const getPropertySoldPrice = useCallback(
    (prop) => {
      const statusLower = String(prop?.status || '').trim().toLowerCase();
      if (statusLower !== 'sold') return null;

      const matchedSale = findSaleForProperty(prop);
      const rawSoldPrice =
        matchedSale?.sale_price ??
        matchedSale?.price ??
        matchedSale?.amount ??
        prop?.sold_price ??
        prop?.sale_price ??
        null;

      const parsed = parseNumericValue(rawSoldPrice);
      if (parsed > 0) return parsed;
      return getPropertyOriginalPrice(prop);
    },
    [findSaleForProperty]
  );

  // Resolve buyer/client name for sold assigned properties
  const getSoldToClientName = useCallback(
    (prop) => {
      const statusLower = String(prop?.status || '').trim().toLowerCase();
      const matchedSale = findSaleForProperty(prop);

      const directClientId =
        matchedSale?.client_id ??
        prop?.sold_to_client_id ??
        prop?.buyer_id ??
        prop?.client_id ??
        null;

      const matchedClient =
        directClientId !== null && directClientId !== undefined
          ? assignedClients.find((c) => Number(c?.id) === Number(directClientId))
          : null;

      const resolvedName =
        matchedSale?.client_name ||
        matchedSale?.buyer_name ||
        prop?.sold_to_client_name ||
        prop?.sold_to_name ||
        prop?.sold_to ||
        prop?.buyer_name ||
        prop?.client_name ||
        matchedClient?.full_name ||
        matchedClient?.name ||
        '';

      if (resolvedName) return resolvedName;
      return statusLower === 'sold' ? 'Sold (Client Unspecified)' : '—';
    },
    [findSaleForProperty, assignedClients]
  );

  // Dynamic logged-in agent name & greeting
  const { displayName, greetingName, initials } = useMemo(() => {
    const rawName = String(
      agentProfile?.name ||
      user?.name ||
      user?.full_name ||
      [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
      'Agent'
    ).trim() || 'Agent';

    const first = String(user?.first_name || rawName.split(/\s+/)[0] || 'Agent').trim();
    const abbr =
      rawName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'AG';

    return { displayName: rawName, greetingName: first, initials: abbr };
  }, [agentProfile, user]);

  // Base search + max price filter
  const baseFilteredProperties = useMemo(() => {
    const parsedMax = maxPrice !== '' ? Number(maxPrice) : null;
    const hasValidMax = parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0;
    const searchLower = search.trim().toLowerCase();

    return properties.filter((prop) => {
      const title = getPropertyTitle(prop).toLowerCase();
      const location = String(prop.location || getPropertyRecord(prop)?.location || '').toLowerCase();
      const price = getPropertyOriginalPrice(prop);

      const matchesSearch = !searchLower || title.includes(searchLower) || location.includes(searchLower);
      const matchesPrice = !hasValidMax || price <= parsedMax;

      return matchesSearch && matchesPrice;
    });
  }, [properties, search, maxPrice]);

  // Active properties (non-sold), sorted: available -> reserved
  const activeSortedProperties = useMemo(() => {
    const statusLower = statusFilter.toLowerCase();
    if (statusLower === 'sold') return [];

    const filtered = baseFilteredProperties.filter((prop) => {
      const propStatus = String(prop.status || '').toLowerCase();
      if (propStatus === 'sold') return false;
      if (statusLower === 'all') return true;
      return propStatus === statusLower;
    });

    return sortAvailableThenReserved(filtered);
  }, [baseFilteredProperties, statusFilter]);

  // All sold properties (for modal)
  const allSoldProperties = useMemo(
    () =>
      properties
        .map((prop, idx) => ({ ...prop, _id: getPropertyId(prop) ?? idx + 1 }))
        .filter((prop) => String(prop.status || '').toLowerCase() === 'sold'),
    [properties]
  );

  const filteredModalSoldProperties = useMemo(() => {
    const q = soldModalSearch.trim().toLowerCase();
    if (!q) return allSoldProperties;
    return allSoldProperties.filter((prop) => {
      const idCode = `pr-${String(prop._id).padStart(4, '0')}`;
      const title = getPropertyTitle(prop).toLowerCase();
      const location = String(prop.location || getPropertyRecord(prop)?.location || '').toLowerCase();
      return idCode.includes(q) || title.includes(q) || location.includes(q);
    });
  }, [allSoldProperties, soldModalSearch]);

  const filteredAssignedProperties = useMemo(() => {
    const q = assignedPropSearch.trim().toLowerCase();
    const sorted = sortAvailableThenReserved(assignedProperties);
    if (!q) return sorted;
    return sorted.filter((prop) => {
      const title = getPropertyTitle(prop).toLowerCase();
      const location = String(prop.location || getPropertyRecord(prop)?.location || '').toLowerCase();
      const status = String(prop.status || '').toLowerCase();
      const soldTo = String(getSoldToClientName(prop) || '').toLowerCase();
      return title.includes(q) || location.includes(q) || status.includes(q) || soldTo.includes(q);
    });
  }, [assignedProperties, assignedPropSearch, getSoldToClientName]);

  const filteredAssignedClients = useMemo(() => {
    const q = assignedClientSearch.trim().toLowerCase();
    if (!q) return assignedClients;
    return assignedClients.filter((client, idx) => {
      const idCode = `cl-${String(client.id ?? idx + 1).padStart(4, '0')}`;
      const name = String(client.full_name || '').toLowerCase();
      const contact = String(client.contact_no || '').toLowerCase();
      const address = String(client.address || '').toLowerCase();
      return idCode.includes(q) || name.includes(q) || contact.includes(q) || address.includes(q);
    });
  }, [assignedClients, assignedClientSearch]);

  const availableCount = properties.filter((p) => String(p.status || '').toLowerCase() === 'available').length;
  const reservedCount = properties.filter((p) => String(p.status || '').toLowerCase() === 'reserved').length;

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
    const baseTitle = getPropertyTitle(selectedProperty)
      .replace(/[^a-z0-9-_]+/gi, '_')
      .toLowerCase();
    await triggerPhotoDownload(activeModalPhoto, `${baseTitle}-photo-${safeGalleryIndex + 1}.jpg`);
    setDownloadingPhoto(false);
  };

  const handleDownloadAllPhotos = async () => {
    if (!selectedProperty || modalPhotos.length === 0) return;
    setDownloadingPhoto(true);
    const baseTitle = getPropertyTitle(selectedProperty)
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
        <span className="ad-dot" style={{ background: dotColor }}></span>
        {status || 'Available'}
      </span>
    );
  };

  const renderPropertyCard = (prop, index) => {
    const statusKey = String(prop.status || 'available').toLowerCase();
    const titleText = getPropertyTitle(prop);
    const areaVal = getPropertyArea(prop);
    const priceVal = getPropertyOriginalPrice(prop);
    const photos = extractPropertyPhotos(prop);
    const locationText = prop.location || getPropertyRecord(prop)?.location || 'Location not specified';

    return (
      <div
        key={getPropertyId(prop) ?? index}
        className="ad-card"
        onClick={() => openPropertyModal(prop)}
      >
        <div className="ad-card-img-wrapper">
          <img
            src={photos[0]}
            alt={titleText}
            className="ad-card-img"
          />
          <div className={`ad-badge ${statusKey}`}>
            <div
              className="ad-dot"
              style={{
                background:
                  statusKey === 'available'
                    ? '#2e7d32'
                    : statusKey === 'reserved'
                    ? '#b45309'
                    : '#374151',
              }}
            ></div>
            {prop.status || 'Available'}
          </div>
          {photos.length > 1 && (
            <div className="ad-photo-count-badge">
              {photos.length} photos
            </div>
          )}
        </div>
        <div className="ad-card-content">
          <div className="ad-card-top-row">
            <span className="ad-tag">{titleText}</span>
            <span className="ad-area-tag">{areaVal.toLocaleString()} sqm.</span>
          </div>
          <div className="ad-location">
            <MapPinIcon />
            {locationText}
          </div>
          <div className="ad-card-bottom-row">
            <span className="ad-price">{formatPrice(priceVal)}</span>
          </div>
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
          min-height: 100vh;
          background-color: var(--bg);
          font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
          color: var(--text-dark);
        }

        /* --- NAVBAR --- */
        .ad-navbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          background: var(--card-bg);
          box-shadow: 0 2px 10px rgba(0,0,0,0.03);
        }
        .ad-nav-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ad-logo-img {
          height: 50px;
          display: block;
          object-fit: contain;
        }
        .ad-brand-text {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          line-height: 1.1;
        }
        .ad-brand-title {
          font-size: 24px;
          font-weight: 900;
          color: #103b26;
          letter-spacing: -0.5px;
        }
        .ad-brand-subtitle {
          font-size: 18px;
          font-weight: 700;
          color: var(--gold);
          letter-spacing: 2px;
        }

        .ad-nav-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .ad-profile {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #eaf2e6;
          padding: 6px 16px 6px 6px;
          border-radius: 8px;
        }
        .ad-avatar {
          width: 36px;
          height: 36px;
          background: var(--primary);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 14px;
        }
        .ad-user-info { display: flex; flex-direction: column; text-align: left; }
        .ad-user-name { font-weight: 600; font-size: 14px; line-height: 1.2; }
        .ad-user-role { font-size: 12px; color: var(--text-light); }
        
        .ad-signout {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border: 1px solid #dce2d7;
          border-radius: 8px;
          padding: 9px 14px;
          color: var(--primary);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          font-family: inherit;
          transition: background 0.2s, border-color 0.2s, color 0.2s;
        }
        .ad-signout:hover {
          background: #eaf2e6;
          border-color: var(--primary);
          color: #0d693a;
        }
        .ad-signout:focus-visible {
          outline: none;
          box-shadow: 0 0 0 3px rgba(17, 130, 73, 0.15);
        }

        /* --- MAIN CONTAINER --- */
        .ad-main {
          max-width: 1280px;
          margin: 0 auto;
          padding: 32px 24px;
        }

        /* --- HEADER --- */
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
        .ad-stats { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
        .ad-stat-pill {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 16px;
          border-radius: 20px;
          font-size: 14px;
          font-weight: 600;
          border: 1px solid;
        }
        .ad-stat-pill.available { background: #eaf2e6; border-color: #c8e6c9; color: #2e7d32; }
        .ad-stat-pill.reserved { background: #fef3c7; border-color: #fde68a; color: #b45309; }
        .ad-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .ad-stat-pill.available .ad-dot { background: #4caf50; }
        .ad-stat-pill.reserved .ad-dot { background: #f59e0b; }

        /* --- FILTER CARD --- */
        .ad-filters-container {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.02);
          margin-bottom: 24px;
          border: 1px solid #e5e7eb;
          text-align: left;
        }
        .ad-filters-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }
        .ad-filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
          align-items: flex-start;
          min-width: 0;
        }
        .ad-filter-label {
          font-size: 11px;
          font-weight: 700;
          color: #4b5563;
          letter-spacing: 0.5px;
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
        .ad-number-input {
          padding: 0 12px;
          height: 40px;
          background-color: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-family: inherit;
          font-size: 14px;
          color: var(--text-dark);
          outline: none;
          width: 100%;
        }
        .ad-number-input:focus {
          border-color: var(--primary);
          background-color: #ffffff;
        }
        .ad-number-input::placeholder {
          color: #9ca3af;
          opacity: 1;
        }
        .ad-select {
          padding: 0 36px 0 12px;
          height: 40px;
          background-color: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-family: inherit;
          font-size: 14px;
          color: var(--text-dark);
          outline: none;
          cursor: pointer;
          appearance: none;
          width: 100%;
          background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
          background-repeat: no-repeat;
          background-position: right 12px center;
          background-size: 16px;
        }

        .ad-filter-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid #f3f4f6;
          padding-top: 16px;
          flex-wrap: wrap;
          gap: 12px;
        }
        .ad-showing-text { font-size: 14px; color: var(--text-light); }
        
        .ad-reset-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: none;
          border: none;
          color: #374151;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          padding: 4px 8px;
          border-radius: 6px;
          transition: color 0.2s, background 0.2s;
        }
        .ad-reset-btn:hover {
          color: var(--primary);
          background: #eaf2e6;
        }

        /* Treasurer-style buttons */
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
        .ad-btn-outline:hover { background: #eaf2e6; }
        .ad-btn-outline:disabled { opacity: 0.5; cursor: not-allowed; }
        .ad-btn-outline.with-icon {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 14px;
          border-radius: 8px;
          font-size: 13px;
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
        .ad-btn-primary:hover { background: #0d693a; }
        .ad-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        /* --- CONSISTENT SECTION CARDS --- */
        .ad-section {
          margin-top: 32px;
          text-align: left;
        }
        .ad-section-card {
          background: var(--card-bg);
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.02);
          border: 1px solid #e5e7eb;
        }
        .ad-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e5e7eb;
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
          height: 36px;
        }
        .ad-section-empty {
          padding: 28px 16px;
          text-align: center;
          color: var(--text-light);
          background: #f9fbf8;
          border: 1px dashed #dce2d7;
          border-radius: 8px;
          font-size: 14px;
        }

        /* --- PROPERTY GRID --- */
        .ad-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 20px;
          text-align: left;
        }
        .ad-card {
          background: var(--card-bg);
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e5e7eb;
          box-shadow: 0 4px 12px rgba(0,0,0,0.04);
          transition: transform 0.2s, box-shadow 0.2s;
          display: flex;
          flex-direction: column;
          cursor: pointer;
        }
        .ad-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(0,0,0,0.08);
        }
        .ad-card-img-wrapper {
          position: relative;
          height: 160px;
          background-color: #e5e7eb;
        }
        .ad-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .ad-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
          backdrop-filter: blur(4px);
          text-transform: capitalize;
        }
        .ad-badge.available { background: rgba(234, 242, 230, 0.95); color: #2e7d32; }
        .ad-badge.reserved { background: rgba(254, 243, 199, 0.95); color: #b45309; }
        .ad-badge.sold { background: rgba(243, 244, 246, 0.95); color: #374151; }

        .ad-photo-count-badge {
          position: absolute;
          bottom: 10px;
          right: 10px;
          background: rgba(15, 23, 42, 0.72);
          color: #ffffff;
          padding: 3px 9px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          backdrop-filter: blur(4px);
        }

        .ad-card-content { padding: 16px; display: flex; flex-direction: column; flex: 1; }
        
        .ad-card-top-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          gap: 8px;
        }
        .ad-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
        }
        .ad-area-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
        }

        .ad-location {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          color: var(--text-dark);
          line-height: 1.4;
          margin-bottom: 16px;
          flex: 1;
        }
        .ad-location svg { flex-shrink: 0; margin-top: 2px; }

        .ad-card-bottom-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ad-price {
          font-size: 16px;
          font-weight: 800;
          color: var(--primary);
        }

        /* --- TABLES (TREASURER SALES STYLE) --- */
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
          background: #f9fbf8;
        }
        .ad-status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          text-transform: capitalize;
          white-space: nowrap;
        }
        .ad-status-pill.available { background: #eaf2e6; color: #2e7d32; }
        .ad-status-pill.reserved { background: #fef3c7; color: #b45309; }
        .ad-status-pill.sold { background: #f3f4f6; color: #374151; }

        /* --- MODAL & GALLERY --- */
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
        .ad-modal.wide { max-width: 960px; }
        .ad-modal-header {
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ad-modal-header-title {
          margin: 0;
          font-size: 18px;
          color: var(--primary);
        }
        .ad-modal-footer {
          padding: 20px;
          border-top: 1px solid #e5e7eb;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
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
          box-shadow: 0 2px 8px rgba(0,0,0,0.15);
          z-index: 10;
        }
        .ad-modal-close:hover { background: #f3f4f6; }
        .ad-modal-header .ad-modal-close {
          position: static;
          box-shadow: none;
          background: none;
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
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          transition: background 0.15s, transform 0.15s;
        }
        .ad-gallery-nav-btn:hover { background: #ffffff; }
        .ad-gallery-nav-btn.prev { left: 14px; }
        .ad-gallery-nav-btn.next { right: 14px; }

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
          background: #f9fbf8;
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
        .ad-gallery-thumb:hover { opacity: 1; }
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
        .ad-modal-features {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .ad-feature-tag {
          background: #eaf2e6;
          color: var(--primary);
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          text-transform: capitalize;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

        /* --- MOBILE RESPONSIVENESS --- */
        @media (max-width: 768px) {
          .ad-navbar { padding: 12px 16px; }
          .ad-nav-right { gap: 10px; }
          .ad-profile { padding: 4px; background: transparent; }
          .ad-user-info { display: none; }
          .ad-signout span { display: none; }
          .ad-signout { padding: 8px 10px; }
          .ad-brand-title { font-size: 20px; }
          .ad-brand-subtitle { font-size: 14px; }
          
          .ad-main { padding: 24px 16px; }
          .ad-header { flex-direction: column; align-items: flex-start; gap: 12px; }
          .ad-title { font-size: 24px; }
          
          .ad-filters-grid { grid-template-columns: 1fr; }
          .ad-filter-footer { flex-direction: row; justify-content: space-between; align-items: center; }
          .ad-section-search { max-width: 100%; }
          .ad-grid { grid-template-columns: 1fr; }
          
          .ad-modal-grid { grid-template-columns: 1fr; }
          .ad-modal-header-row { flex-direction: column; gap: 12px; }
        }
      `}</style>

      {/* NAVBAR */}
      <nav className="ad-navbar">
        <div className="ad-nav-left">
          <img src={logoImg} alt="Haruhay Logo" className="ad-logo-img" />
          <div className="ad-brand-text">
            <span className="ad-brand-title">HARUHAY</span>
            <span className="ad-brand-subtitle">REALTY</span>
          </div>
        </div>
        <div className="ad-nav-right">
          <div className="ad-profile">
            <div className="ad-avatar">{initials}</div>
            <div className="ad-user-info">
              <span className="ad-user-name">{displayName}</span>
              <span className="ad-user-role">Agent</span>
            </div>
          </div>
          <button type="button" className="ad-signout" onClick={signOut} title="Sign Out">
            <LogOutIcon />
            <span>Sign Out</span>
          </button>
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="ad-main">
        {/* HEADER */}
        <header className="ad-header">
          <div>
            <div className="ad-subtitle">Agent Dashboard</div>
            <h1 className="ad-title">Welcome back, {greetingName}!</h1>
          </div>
          <div className="ad-stats">
            <div className="ad-stat-pill available">
              <div className="ad-dot"></div>
              Available: {availableCount}
            </div>
            <div className="ad-stat-pill reserved">
              <div className="ad-dot"></div>
              Reserved: {reservedCount}
            </div>
            <button
              type="button"
              className="ad-btn-outline with-icon"
              onClick={() => setModalType('sold_properties')}
            >
              <CheckCircleIcon />
              <span>Sold Properties ({allSoldProperties.length})</span>
            </button>
          </div>
        </header>

        {/* FILTERS */}
        <section className="ad-filters-container">
          <div className="ad-filters-grid">
            <div className="ad-filter-group">
              <label className="ad-filter-label">SEARCH PROPERTY</label>
              <div className="ad-input-wrapper">
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Title No. or Location..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="ad-filter-group">
              <label className="ad-filter-label">MAX PRICE (₱)</label>
              <input
                type="number"
                min="0"
                step="1"
                className="ad-number-input"
                placeholder="e.g. 500000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>
            <div className="ad-filter-group">
              <label className="ad-filter-label">STATUS</label>
              <select
                className="ad-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>

          <div className="ad-filter-footer">
            <span className="ad-showing-text">
              Showing <b>{activeSortedProperties.length}</b> out of <b>{properties.length}</b> properties
            </span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button type="button" className="ad-reset-btn" onClick={fetchDashboardData}>
                Refresh
              </button>
              <button
                type="button"
                className="ad-reset-btn"
                onClick={() => {
                  setSearch('');
                  setMaxPrice('');
                  setStatusFilter('all');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
                Reset Filters
              </button>
            </div>
          </div>
        </section>

        {/* ACTIVE PROPERTIES GRID (AVAILABLE -> RESERVED) */}
        <section className="ad-grid">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#6b7280' }}>
              Loading properties from database...
            </div>
          ) : error ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#dc2626' }}>
              {error}
            </div>
          ) : activeSortedProperties.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', gridColumn: '1 / -1', color: '#6b7280' }}>
              {statusFilter.toLowerCase() === 'sold'
                ? 'Sold properties are available in the Sold Properties modal above.'
                : 'No available or reserved properties found matching your filters.'}
            </div>
          ) : (
            activeSortedProperties.map((prop, index) => renderPropertyCard(prop, index))
          )}
        </section>

        {/* ASSIGNED PROPERTIES SECTION */}
        <section className="ad-section">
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
                  placeholder="Search assigned properties..."
                  value={assignedPropSearch}
                  onChange={(e) => setAssignedPropSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="ad-section-empty">Loading assigned properties...</div>
            ) : filteredAssignedProperties.length === 0 ? (
              <div className="ad-section-empty">
                {assignedPropSearch.trim()
                  ? 'No assigned properties match your search.'
                  : 'No properties currently assigned to you.'}
              </div>
            ) : (
              <div className="ad-table-wrapper">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Title No.</th>
                      <th>Location</th>
                      <th>Area (sqm)</th>
                      <th>Status</th>
                      <th>Sold To</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssignedProperties.map((prop, idx) => {
                      const soldToClient = getSoldToClientName(prop);
                      const isSold = String(prop.status || '').toLowerCase() === 'sold';
                      return (
                        <tr key={getPropertyId(prop) ?? idx}>
                          <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {getPropertyTitle(prop)}
                          </td>
                          <td>{prop.location || getPropertyRecord(prop)?.location || '—'}</td>
                          <td>{getPropertyArea(prop).toLocaleString()} sqm</td>
                          <td>{renderStatusPill(prop.status)}</td>
                          <td style={{ fontWeight: isSold ? 600 : 400 }}>
                            {soldToClient}
                          </td>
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
            )}
          </div>
        </section>

        {/* ASSIGNED CLIENTS SECTION */}
        <section className="ad-section">
          <div className="ad-section-card">
            <div className="ad-section-header">
              <div className="ad-section-title-group">
                <h2 className="ad-section-title">Assigned Clients</h2>
                <span className="ad-section-count">{filteredAssignedClients.length}</span>
              </div>
              <div className="ad-input-wrapper ad-section-search">
                <SearchIcon />
                <input
                  type="text"
                  placeholder="Search assigned clients..."
                  value={assignedClientSearch}
                  onChange={(e) => setAssignedClientSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="ad-section-empty">Loading assigned clients...</div>
            ) : filteredAssignedClients.length === 0 ? (
              <div className="ad-section-empty">
                {assignedClientSearch.trim()
                  ? 'No assigned clients match your search.'
                  : 'No clients currently assigned to you.'}
              </div>
            ) : (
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
                    {filteredAssignedClients.map((client, idx) => (
                      <tr key={client.id ?? idx}>
                        <td>CL-{String(client.id ?? idx + 1).padStart(4, '0')}</td>
                        <td style={{ fontWeight: 600 }}>{client.full_name || '—'}</td>
                        <td>{client.contact_no || '—'}</td>
                        <td>{client.address || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* SOLD PROPERTIES MODAL */}
      {modalType === 'sold_properties' && (
        <div className="ad-modal-overlay" onClick={closeSoldModal}>
          <div className="ad-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-header-title">Sold Properties ({filteredModalSoldProperties.length})</h2>
              <button type="button" className="ad-modal-close" onClick={closeSoldModal} aria-label="Close sold properties modal">
                <CloseIcon />
              </button>
            </div>
            <div className="ad-modal-body ad-modal-scroll">
              <div style={{ marginBottom: '14px', maxWidth: '320px' }}>
                <div className="ad-input-wrapper">
                  <SearchIcon />
                  <input
                    type="text"
                    placeholder="Search sold properties..."
                    value={soldModalSearch}
                    onChange={(e) => setSoldModalSearch(e.target.value)}
                  />
                </div>
              </div>
              <div className="ad-table-wrapper">
                <table className="ad-table">
                  <thead>
                    <tr>
                      <th>Property ID</th>
                      <th>Title No.</th>
                      <th>Location</th>
                      <th>Area (sqm)</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModalSoldProperties.length === 0 ? (
                      <tr><td colSpan="5" style={{ textAlign: 'center' }}>No sold properties found.</td></tr>
                    ) : (
                      filteredModalSoldProperties.map((prop) => (
                        <tr key={prop._id}>
                          <td>PR-{String(prop._id).padStart(4, '0')}</td>
                          <td style={{ fontWeight: 600 }}>{getPropertyTitle(prop)}</td>
                          <td>{prop.location || getPropertyRecord(prop)?.location || '—'}</td>
                          <td>{getPropertyArea(prop).toLocaleString()} sqm</td>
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
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={closeSoldModal}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* PROPERTY DETAILS & MULTI-PHOTO GALLERY MODAL */}
      {selectedProperty && (
        <div className="ad-modal-overlay top-layer" onClick={closePropertyModal}>
          <div className="ad-modal ad-modal-scroll" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="ad-modal-close" onClick={closePropertyModal} aria-label="Close modal">
              <CloseIcon />
            </button>

            <div className="ad-gallery-stage">
              <img
                src={activeModalPhoto}
                alt={`${getPropertyTitle(selectedProperty)} photo ${safeGalleryIndex + 1}`}
                className="ad-modal-img"
              />

              {modalPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="ad-gallery-nav-btn prev"
                    onClick={() =>
                      setGalleryIndex((prev) => (prev - 1 + modalPhotos.length) % modalPhotos.length)
                    }
                    aria-label="Previous photo"
                    title="Previous photo"
                  >
                    <ChevronLeftIcon />
                  </button>
                  <button
                    type="button"
                    className="ad-gallery-nav-btn next"
                    onClick={() => setGalleryIndex((prev) => (prev + 1) % modalPhotos.length)}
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
                  <h2 className="ad-modal-title">{getPropertyTitle(selectedProperty)}</h2>
                  <div className="ad-modal-subtitle">
                    <MapPinIcon />
                    {selectedProperty.location || getPropertyRecord(selectedProperty)?.location || 'Location not specified'}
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
                  <div className="ad-modal-data-value">{getPropertyArea(selectedProperty).toLocaleString()} sqm.</div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Block No.</div>
                  <div className="ad-modal-data-value">{selectedProperty.block_no || getPropertyRecord(selectedProperty)?.block_no || 'N/A'}</div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Lot No.</div>
                  <div className="ad-modal-data-value">{selectedProperty.lot_no || getPropertyRecord(selectedProperty)?.lot_no || 'N/A'}</div>
                </div>
                {String(selectedProperty.status || '').toLowerCase() === 'sold' && (
                  <>
                    <div>
                      <div className="ad-modal-data-label">Sold To</div>
                      <div className="ad-modal-data-value">{getSoldToClientName(selectedProperty)}</div>
                    </div>
                    <div>
                      <div className="ad-modal-data-label">Sold Price</div>
                      <div className="ad-modal-data-value" style={{ color: 'var(--primary)' }}>
                        {formatPrice(getPropertySoldPrice(selectedProperty))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="ad-modal-section-title">Description</div>
              <div className="ad-modal-desc">
                {selectedProperty.description || getPropertyRecord(selectedProperty)?.description || 'No description provided for this property.'}
              </div>

              {selectedProperty.features && Object.keys(selectedProperty.features).length > 0 && (
                <>
                  <div className="ad-modal-section-title">Features</div>
                  <div className="ad-modal-features">
                    {Object.entries(selectedProperty.features).map(([key, value]) => (
                      <span key={key} className="ad-feature-tag">
                        {key}: {String(value)}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}