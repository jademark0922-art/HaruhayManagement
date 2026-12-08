// src/pages/agent/PropertyListingsPage.jsx
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import '../../styles/agent.css';
import axiosClient from '../../api/axiosClient';
import {
  FALLBACK_PHOTO,
  formatPrice,
  extractList,
  getPropertyRecord,
  getPropertyId,
  getPropertyTitle,
  getPropertyOriginalPrice,
  getPropertyArea,
  extractPropertyPhotos,
} from '../../utils/agentHelpers';

const CARDS_PER_PAGE = 8;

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
const CheckCircleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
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

export default function PropertyListingsPage() {
  const { user } = useAuth();

  const [properties, setProperties] = useState([]);
  const [agentProfile, setAgentProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const [soldModalSearch, setSoldModalSearch] = useState('');
  const [modalType, setModalType] = useState(null);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [downloadingPhoto, setDownloadingPhoto] = useState(false);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const [propRes, meRes] = await Promise.all([
        axiosClient.get('/properties'),
        axiosClient.get('/agents/me').catch(() => ({ data: {} })),
      ]);

      const activeProps = extractList(propRes).filter((p) => !p?.is_archived);
      setProperties(activeProps);
      setAgentProfile(meRes?.data?.agent || null);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch property listings:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load properties.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, maxPrice, statusFilter]);

  const greetingName = useMemo(() => {
    const rawName =
      String(
        agentProfile?.name ||
          user?.name ||
          user?.full_name ||
          [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
          'Agent'
      ).trim() || 'Agent';

    return String(user?.first_name || rawName.split(/\s+/)[0] || 'Agent').trim();
  }, [agentProfile, user]);

  const baseFilteredProperties = useMemo(() => {
    const parsedMax = maxPrice !== '' ? Number(maxPrice) : null;
    const hasValidMax = parsedMax !== null && Number.isFinite(parsedMax) && parsedMax >= 0;
    const searchLower = search.trim().toLowerCase();

    return properties.filter((prop) => {
      const title = getPropertyTitle(prop).toLowerCase();
      const location = String(
        prop.location || getPropertyRecord(prop)?.location || ''
      ).toLowerCase();
      const price = getPropertyOriginalPrice(prop);

      const matchesSearch =
        !searchLower || title.includes(searchLower) || location.includes(searchLower);
      const matchesPrice = !hasValidMax || price <= parsedMax;

      return matchesSearch && matchesPrice;
    });
  }, [properties, search, maxPrice]);

  const activeSortedProperties = useMemo(() => {
    const statusLower = statusFilter.toLowerCase();
    if (statusLower === 'sold') return [];

    return baseFilteredProperties.filter((prop) => {
      const propStatus = String(prop.status || '').toLowerCase();
      if (propStatus === 'sold' || propStatus === 'reserved') return false;
      if (statusLower === 'all') return true;
      return propStatus === statusLower;
    });
  }, [baseFilteredProperties, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(activeSortedProperties.length / CARDS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProperties = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * CARDS_PER_PAGE;
    return activeSortedProperties.slice(startIndex, startIndex + CARDS_PER_PAGE);
  }, [activeSortedProperties, safeCurrentPage]);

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
      const location = String(
        prop.location || getPropertyRecord(prop)?.location || ''
      ).toLowerCase();
      return idCode.includes(q) || title.includes(q) || location.includes(q);
    });
  }, [allSoldProperties, soldModalSearch]);

  const availableCount = properties.filter(
    (p) => String(p.status || '').toLowerCase() === 'available'
  ).length;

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
    await triggerPhotoDownload(
      activeModalPhoto,
      `${baseTitle}-photo-${safeGalleryIndex + 1}.jpg`
    );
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

  const pageStart =
    activeSortedProperties.length === 0 ? 0 : (safeCurrentPage - 1) * CARDS_PER_PAGE + 1;
  const pageEnd = Math.min(safeCurrentPage * CARDS_PER_PAGE, activeSortedProperties.length);

  return (
    <div
      className="agent-dashboard-wrapper"
      style={{
        minHeight: 'auto',
        backgroundColor: 'transparent',
      }}
    >
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Property Listings</div>
          <h1 className="ad-title">Welcome back, {greetingName}!</h1>
        </div>
        <div className="ad-stats">
          <div className="ad-stat-pill available">
            <div className="ad-dot" />
            Available: {availableCount}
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
              <option value="sold">Sold</option>
            </select>
          </div>
        </div>

        <div className="ad-filter-footer">
          <span className="ad-showing-text">
            {activeSortedProperties.length === 0 ? (
              <>
                Showing <b>0</b> out of <b>{properties.length}</b> properties
              </>
            ) : (
              <>
                Showing <b>{pageStart}–{pageEnd}</b> of <b>{activeSortedProperties.length}</b>{' '}
                filtered (<b>{properties.length}</b> total)
              </>
            )}
          </span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button type="button" className="ad-reset-btn" onClick={fetchListings}>
              Refresh
            </button>
            <button
              type="button"
              className="ad-reset-btn"
              onClick={() => {
                setSearch('');
                setMaxPrice('');
                setStatusFilter('all');
                setCurrentPage(1);
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      <section className="ad-grid">
        {loading ? (
          <div
            style={{
              padding: '40px',
              textAlign: 'center',
              gridColumn: '1 / -1',
              color: '#6b7280',
            }}
          >
            Loading properties from database...
          </div>
        ) : error ? (
          <div
            style={{
              padding: '40px',
              textAlign: 'center',
              gridColumn: '1 / -1',
              color: '#dc2626',
            }}
          >
            {error}
          </div>
        ) : paginatedProperties.length === 0 ? (
          <div
            style={{
              padding: '40px',
              textAlign: 'center',
              gridColumn: '1 / -1',
              color: '#6b7280',
            }}
          >
            {statusFilter.toLowerCase() === 'sold'
              ? 'Sold properties are available in the Sold Properties modal above.'
              : 'No available properties found matching your filters.'}
          </div>
        ) : (
          paginatedProperties.map((prop, index) => {
            const statusKey = String(prop.status || 'available').toLowerCase();
            const titleText = getPropertyTitle(prop);
            const areaVal = getPropertyArea(prop);
            const priceVal = getPropertyOriginalPrice(prop);
            const photos = extractPropertyPhotos(prop);
            const locationText =
              prop.location || getPropertyRecord(prop)?.location || 'Location not specified';

            return (
              <div
                key={getPropertyId(prop) ?? index}
                className="ad-card"
                onClick={() => {
                  setSelectedProperty(prop);
                  setGalleryIndex(0);
                }}
              >
                <div className="ad-card-img-wrapper">
                  <img src={photos[0]} alt={titleText} className="ad-card-img" />
                  <div className={`ad-badge ${statusKey}`}>
                    <div
                      className="ad-dot"
                      style={{
                        background: statusKey === 'available' ? '#2e7d32' : '#374151',
                      }}
                    />
                    {prop.status || 'Available'}
                  </div>
                  {photos.length > 1 && (
                    <div className="ad-photo-count-badge">{photos.length} photos</div>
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
          })
        )}
      </section>

      {/* PAGINATION CONTROLS */}
      {!loading && !error && activeSortedProperties.length > CARDS_PER_PAGE && (
        <nav
          aria-label="Property listings pagination"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '24px',
            padding: '14px 20px',
            background: 'var(--card-bg)',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
          }}
        >
          <span className="ad-showing-text">
            Page <b>{safeCurrentPage}</b> of <b>{totalPages}</b>
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ad-btn-outline"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeftIcon />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              const isActive = pageNum === safeCurrentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  className={isActive ? 'ad-btn-primary' : 'ad-btn-outline'}
                  style={{ minWidth: '36px', justifyContent: 'center' }}
                  onClick={() => setCurrentPage(pageNum)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              className="ad-btn-outline"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Next</span>
              <ChevronRightIcon />
            </button>
          </div>
        </nav>
      )}

      {/* SOLD PROPERTIES MODAL */}
      {modalType === 'sold_properties' && (
        <div
          className="ad-modal-overlay"
          onClick={() => {
            setModalType(null);
            setSoldModalSearch('');
          }}
        >
          <div className="ad-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-header-title">
                Sold Properties ({filteredModalSoldProperties.length})
              </h2>
              <button
                type="button"
                className="ad-modal-close"
                onClick={() => {
                  setModalType(null);
                  setSoldModalSearch('');
                }}
                aria-label="Close sold properties modal"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="ad-modal-body ad-modal-scroll">
              <div style={{ marginBottom: '14px', width: '100%' }}>
                <div className="ad-input-wrapper" style={{ width: '100%' }}>
                  <SearchIcon />
                  <input
                    type="text"
                    placeholder="Search sold properties by ID, title, or location..."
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
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredModalSoldProperties.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center' }}>
                          No sold properties found.
                        </td>
                      </tr>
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
                              onClick={() => {
                                setSelectedProperty(prop);
                                setGalleryIndex(0);
                              }}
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
              <button
                type="button"
                className="ad-btn-outline"
                onClick={() => {
                  setModalType(null);
                  setSoldModalSearch('');
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROPERTY DETAILS & MULTI-PHOTO GALLERY MODAL */}
      {selectedProperty && (
        <div
          className="ad-modal-overlay top-layer"
          onClick={() => {
            setSelectedProperty(null);
            setGalleryIndex(0);
            setDownloadingPhoto(false);
          }}
        >
          <div className="ad-modal ad-modal-scroll" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="ad-modal-close"
              onClick={() => {
                setSelectedProperty(null);
                setGalleryIndex(0);
                setDownloadingPhoto(false);
              }}
              aria-label="Close modal"
            >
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
                      setGalleryIndex(
                        (prev) => (prev - 1 + modalPhotos.length) % modalPhotos.length
                      )
                    }
                    aria-label="Previous photo"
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
                    {getPropertyArea(selectedProperty).toLocaleString()} sqm.
                  </div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Block No.</div>
                  <div className="ad-modal-data-value">
                    {selectedProperty.block_no ||
                      getPropertyRecord(selectedProperty)?.block_no ||
                      'N/A'}
                  </div>
                </div>
                <div>
                  <div className="ad-modal-data-label">Lot No.</div>
                  <div className="ad-modal-data-value">
                    {selectedProperty.lot_no ||
                      getPropertyRecord(selectedProperty)?.lot_no ||
                      'N/A'}
                  </div>
                </div>
              </div>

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
