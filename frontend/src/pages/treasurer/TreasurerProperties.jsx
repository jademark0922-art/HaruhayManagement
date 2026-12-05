// src/pages/treasurer/TreasurerProperties.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import { uploadPropertyPhotos } from '../../api/propertyService';
import {
  formatPrice,
  formatDateTime,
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
const CheckCircleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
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
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024; // 10MB per image
const PAGE_SIZE = 20;

const PROPERTY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' },
];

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
      (item) =>
        item.file.name === file.name &&
        item.file.size === file.size &&
        item.file.lastModified === file.lastModified
    );
    if (!alreadyAdded) {
      validItems.push({
        id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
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

export default function TreasurerProperties() {
  const [properties, setProperties] = useState([]);
  const [archivedProperties, setArchivedProperties] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [clients, setClients] = useState([]);
  const [agents, setAgents] = useState([]);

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

  const [propertiesPage, setPropertiesPage] = useState(1);
  const [soldPropertiesPage, setSoldPropertiesPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null);
  // 'property' | 'property_photos' | 'reserve_property' | 'reservation_details' | 'sold_properties'
  const [editingEntity, setEditingEntity] = useState(null);
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const newPropFileInputRef = useRef(null);
  const addPhotoFileInputRef = useRef(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const clearPhotoPickers = useCallback(() => {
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
  }, []);

  const fetchPropertiesData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [propRes, archPropRes, resvRes, cliRes, agRes] = await Promise.all([
        axiosClient.get('/properties', { params: { limit: 1000 } }),
        axiosClient.get('/properties/archived').catch(() => ({ data: [] })),
        axiosClient
          .get('/properties/reservations', { params: { status: 'active' } })
          .catch(() => ({ data: [] })),
        axiosClient.get('/clients').catch(() => ({ data: [] })),
        axiosClient.get('/agents').catch(() => ({ data: [] })),
      ]);
      setProperties(extractList(propRes));
      setArchivedProperties(extractList(archPropRes));
      setActiveReservations(extractList(resvRes));
      if (extractList(cliRes).length > 0) setClients(extractList(cliRes));
      if (extractList(agRes).length > 0) setAgents(extractList(agRes));
    } catch (err) {
      setError(formatApiError(err, 'Failed to load properties.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPropertiesData();
  }, [fetchPropertiesData]);

  useEffect(() => {
    setPropertiesPage(1);
    setSoldPropertiesPage(1);
  }, [propertySearch, propertyStatusFilter, showArchivedProperties]);

  const closeModal = () => {
    clearPhotoPickers();
    setModalType(null);
    setEditingEntity(null);
    setReserveClientId('');
    setReserveAgentId('');
    setReserveExpiresAt('');
    setReserveNotes('');
    setActiveReservationDetail(null);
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

  const soldProperties = useMemo(() => {
    const q = propertySearch.trim().toLowerCase();
    return properties
      .map((prop, idx) => ({ ...prop, _id: prop.id ?? prop.property_id ?? idx + 1 }))
      .filter((prop) => String(prop.status || '').toLowerCase() === 'sold')
      .filter((prop) => {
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
    return properties.filter((p) => String(p.status || 'available').toLowerCase() !== 'sold');
  }, [properties]);

  const propertyCounts = useMemo(() => {
    const source = showArchivedProperties ? archivedProperties : nonSoldActiveProperties;
    return {
      all: source.length,
      available: source.filter(
        (p) => String(p.status || 'available').toLowerCase() === 'available'
      ).length,
      reserved: source.filter((p) => String(p.status || '').toLowerCase() === 'reserved')
        .length,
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

      if (
        !showArchivedProperties &&
        propertyStatusFilter !== 'all' &&
        statusVal !== propertyStatusFilter
      ) {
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
  }, [
    nonSoldActiveProperties,
    archivedProperties,
    showArchivedProperties,
    propertyStatusFilter,
    propertySearch,
    reservationsByPropertyId,
  ]);

  const paginatedProperties = usePagination(
    filteredProperties,
    propertiesPage,
    setPropertiesPage
  );
  const paginatedSoldProperties = usePagination(
    soldProperties,
    soldPropertiesPage,
    setSoldPropertiesPage
  );

  // Download single photo from Property Photos modal
  const handleDownloadPropertyPhoto = async (photoUrl, index = 0) => {
    if (!photoUrl) return;
    setDownloadingPhotoIndex(index);
    const titleSlug = String(
      editingEntity?.title_no || `property-${editingEntity?.id || 'photo'}`
    )
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_');

    try {
      const response = await fetch(photoUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('Unable to fetch image');
      const blob = await response.blob();
      const mimeExt = (blob.type && blob.type.split('/')[1]) || '';
      const cleanUrlExt = photoUrl.split('?')[0].split('.').pop();
      const ext = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(
        cleanUrlExt?.toLowerCase()
      )
        ? cleanUrlExt.toLowerCase()
        : mimeExt === 'jpeg'
          ? 'jpg'
          : mimeExt || 'jpg';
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

  // Reserve Property Modal Helpers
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
    const foundClient = clients.find((c) => Number(c.id) === Number(clientIdStr));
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
      notes: reserveNotes.trim() || '',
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
      await fetchPropertiesData();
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
          await fetchPropertiesData();
          showNotice('Reservation Cancelled', 'Reservation cancelled. The lot is available again.');
        } catch (err) {
          showNotice(
            'Cancellation Failed',
            formatApiError(err, 'Unable to cancel reservation.')
          );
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
    const res = await axiosClient
      .get('/properties', { params: { limit: 1000 } })
      .catch(() => null);
    const list = extractList(res);
    const matched = list.find(
      (p) =>
        String(p.title_no || '').trim().toLowerCase() ===
        String(titleNo || '').trim().toLowerCase()
    );
    return matched?.id ?? matched?.property_id ?? null;
  };

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    if (newPropertyFiles.length === 0) {
      showNotice(
        'Photo Required',
        'Please select at least one property photo using the file picker.'
      );
      return;
    }

    const form = e.target;
    const titleNo = form.title_no.value.trim();
    const location = form.location.value.trim();
    const areaSqm = parseFloat(form.area_sqm.value);
    const askingPrice = parseFloat(form.asking_price.value);
    const description = form.description.value.trim();

    const payload = {
      title_no: titleNo,
      location,
      area_sqm: areaSqm,
      asking_price: askingPrice,
      status: 'available',
      description,
    };

    try {
      const res = await axiosClient.post('/properties', payload);
      const createdRaw = res?.data?.data || res?.data?.property || res?.data || {};
      const resolvedId =
        createdRaw.id ?? createdRaw.property_id ?? (await resolvePropertyIdByTitle(titleNo));

      let uploadResult = { uploadedCount: 0, warning: null };
      if (resolvedId) {
        uploadResult = await uploadFilesToProperty(
          resolvedId,
          newPropertyFiles,
          newPropertyCaption
        );
      } else {
        uploadResult.warning =
          'Property was created, but its ID could not be resolved immediately to attach the selected photo files.';
      }

      closeModal();
      setShowArchivedProperties(false);
      await fetchPropertiesData();

      if (uploadResult.warning) {
        showNotice('Property Created', uploadResult.warning);
      } else {
        showNotice(
          'Property Created',
          `Property created and ${uploadResult.uploadedCount} photo file(s) uploaded.`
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

    const currentStatus = String(prop.status || '').toLowerCase();
    if (currentStatus === 'reserved') {
      handleCancelPropertyReservation(prop);
      return;
    }

    try {
      await axiosClient
        .put(`/properties/${prop.id}/status`, { status: normalizedNext })
        .catch(() => axiosClient.put(`/properties/${prop.id}`, { status: normalizedNext }));
      fetchPropertiesData();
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
      await fetchPropertiesData();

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
          fetchPropertiesData();
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive property.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreProperty = async (propId) => {
    try {
      await axiosClient
        .put(`/properties/${propId}/restore`)
        .catch(() => axiosClient.put('/properties/restore', { property_id: propId }));
      fetchPropertiesData();
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore property.'));
    }
  };

  const selectedReserveClient = useMemo(
    () => clients.find((c) => Number(c.id) === Number(reserveClientId)) || null,
    [clients, reserveClientId]
  );

  const selectedReserveClientAgent = useMemo(
    () =>
      selectedReserveClient?.assigned_agent_id
        ? agents.find((a) => Number(a.id) === Number(selectedReserveClient.assigned_agent_id)) ||
          null
        : null,
    [agents, selectedReserveClient]
  );

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Property Management</div>
        <h1 className="tr-title">Properties</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div className="tr-section-title">
          <span>{showArchivedProperties ? 'Archived Properties' : 'Properties Inventory'}</span>
          <div className="tr-btn-group">
            <button
              type="button"
              className="tr-btn-primary"
              onClick={() => {
                clearPhotoPickers();
                setEditingEntity(null);
                setModalType('property');
              }}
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
                <label className="tr-control-label" htmlFor="tr-property-filter">
                  Status
                </label>
                <select
                  id="tr-property-filter"
                  className="tr-filter-select"
                  value={propertyStatusFilter}
                  onChange={(e) => setPropertyStatusFilter(e.target.value)}
                >
                  {PROPERTY_FILTERS.map((f) => (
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
              onClick={() => {
                setSoldPropertiesPage(1);
                setModalType('sold_properties');
              }}
            >
              <CheckCircleIcon />
              <span>Sold Properties ({soldProperties.length})</span>
            </button>

            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setShowArchivedProperties((prev) => !prev);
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
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center' }}>
                    Loading properties...
                  </td>
                </tr>
              ) : paginatedProperties.pageItems.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center' }}>
                    No properties found.
                  </td>
                </tr>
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
                      <td>
                        {areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}
                      </td>
                      <td>{formatPrice(priceVal)}</td>
                      <td>
                        <span className={`tr-badge ${statusVal}`}>{statusVal}</span>
                        {statusVal === 'reserved' && resv && (
                          <div className="tr-resv-meta">
                            Client:{' '}
                            <strong>{resv.client_name || `#${resv.client_id}`}</strong>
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
                            onChange={(e) =>
                              handleSetPropertyStatus(
                                { ...prop, id: propId, status: statusVal },
                                e.target.value
                              )
                            }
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
                              onClick={() =>
                                openReservationDetailsModal({ ...prop, id: propId })
                              }
                              title="View or Cancel Reservation"
                            >
                              <BookmarkIcon />
                              <span>Reservation</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="tr-btn-neutral"
                            onClick={() => {
                              clearPhotoPickers();
                              setEditingEntity({ ...prop, id: propId });
                              setModalType('property_photos');
                            }}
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
                      <td>
                        {areaVal !== undefined && areaVal !== null ? `${areaVal} sqm` : '—'}
                      </td>
                      <td>{formatPrice(priceVal)}</td>
                      <td>
                        <span className="tr-badge sold">archived</span>
                      </td>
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
        {!loading && (
          <PaginationBar
            pagination={paginatedProperties}
            onPageChange={setPropertiesPage}
            label="properties"
          />
        )}
      </div>

      {/* RESERVE PROPERTY MODAL */}
      {modalType === 'reserve_property' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Reserve Property —{' '}
                {editingEntity.title_no || `PR-${String(editingEntity.id).padStart(4, '0')}`}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSubmitReserveProperty}>
              <div className="tr-modal-body">
                <div className="tr-info-callout">
                  <strong>{editingEntity.title_no || `Property #${editingEntity.id}`}</strong>
                  {editingEntity.location ? ` · ${editingEntity.location}` : ''}
                  {editingEntity.asking_price !== undefined
                    ? ` · ${formatPrice(editingEntity.asking_price)}`
                    : ''}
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
                    {clients.map((c) => (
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
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        AG-{String(a.id).padStart(4, '0')} — {a.name}
                      </option>
                    ))}
                  </select>
                  <span className="tr-form-hint">
                    Automatically pre-fills from the selected client&apos;s assigned agent, or
                    choose a specific approved agent.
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
                    Leave blank for no expiry, or pick a future date/time when the hold
                    automatically expires.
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
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary">
                  Confirm Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESERVATION DETAILS & CANCEL MODAL */}
      {modalType === 'reservation_details' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Active Reservation —{' '}
                {editingEntity.title_no || `PR-${String(editingEntity.id).padStart(4, '0')}`}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              {loadingReservationDetail && !activeReservationDetail ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  Loading reservation details...
                </div>
              ) : activeReservationDetail ? (
                <div className="tr-balance-grid">
                  <div className="tr-balance-item">
                    <div className="tr-balance-label">Reserved Client</div>
                    <div className="tr-balance-val" style={{ fontSize: '14px' }}>
                      {activeReservationDetail.client_name ||
                        `Client #${activeReservationDetail.client_id}`}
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
                      {activeReservationDetail.expires_at
                        ? formatDateTime(activeReservationDetail.expires_at)
                        : 'No expiry'}
                    </div>
                  </div>
                  {activeReservationDetail.notes && (
                    <div className="tr-balance-item" style={{ gridColumn: '1 / -1' }}>
                      <div className="tr-balance-label">Notes</div>
                      <div style={{ fontSize: '13px', color: 'var(--text-dark)' }}>
                        {activeReservationDetail.notes}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  This lot is marked as reserved, but detailed reservation metadata was not
                  returned.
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
              <button type="button" className="tr-btn-outline" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SOLD PROPERTIES MODAL */}
      {modalType === 'sold_properties' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Sold Properties ({soldProperties.length})</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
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
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center' }}>
                          No sold properties found.
                        </td>
                      </tr>
                    ) : (
                      paginatedSoldProperties.pageItems.map((prop) => {
                        const areaVal = prop.area_sqm ?? prop.lot_area;
                        const priceVal = prop.asking_price ?? prop.price;
                        return (
                          <tr key={prop._id}>
                            <td>PR-{String(prop._id).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>{prop.title_no || '—'}</td>
                            <td>{prop.location || '—'}</td>
                            <td>
                              {areaVal !== undefined && areaVal !== null
                                ? `${areaVal} sqm`
                                : '—'}
                            </td>
                            <td>{formatPrice(priceVal)}</td>
                            <td>
                              <span className="tr-badge sold">sold</span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                pagination={paginatedSoldProperties}
                onPageChange={setSoldPropertiesPage}
                label="sold properties"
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

      {/* CREATE PROPERTY MODAL */}
      {modalType === 'property' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Add New Property</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleCreateProperty}>
              <div className="tr-modal-body">
                <div className="tr-form-group">
                  <label className="tr-form-label">Title No.</label>
                  <input
                    type="text"
                    name="title_no"
                    required
                    className="tr-form-input"
                    placeholder="e.g. TCT-12345"
                  />
                </div>
                <div className="tr-form-group">
                  <label className="tr-form-label">Location</label>
                  <input
                    type="text"
                    name="location"
                    required
                    className="tr-form-input"
                    placeholder="e.g. Block 4, Lot 12"
                  />
                </div>
                <div className="tr-form-two-col">
                  <div className="tr-form-group">
                    <label className="tr-form-label">Area (sqm)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      name="area_sqm"
                      required
                      className="tr-form-input"
                      placeholder="e.g. 120"
                    />
                  </div>
                  <div className="tr-form-group">
                    <label className="tr-form-label">Asking Price (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="asking_price"
                      required
                      className="tr-form-input"
                      placeholder="0.00"
                    />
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
                    <span className="tr-form-hint">
                      Choose one or more image files (JPG, PNG, WEBP — max 10 MB each).
                    </span>
                    {newPropertyFiles.length > 0 && (
                      <>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--primary)',
                            fontWeight: 600,
                          }}
                        >
                          {newPropertyFiles.length} photo file(s) selected
                        </span>
                        <div className="tr-photo-preview-grid">
                          {newPropertyFiles.map((item) => (
                            <div key={item.id} className="tr-photo-preview-card">
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="tr-photo-preview-thumb"
                              />
                              <button
                                type="button"
                                className="tr-photo-remove-btn"
                                onClick={() => handleRemoveNewPropertyFile(item.id)}
                                title="Remove file"
                              >
                                ×
                              </button>
                              <div className="tr-photo-preview-name" title={item.file.name}>
                                {item.file.name}
                              </div>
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
                  <input
                    type="text"
                    name="description"
                    className="tr-form-input"
                    placeholder="Optional notes..."
                  />
                </div>
              </div>
              <div className="tr-modal-footer">
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="tr-btn-primary">
                  Create Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPLOAD & DOWNLOAD PROPERTY PHOTOS MODAL */}
      {modalType === 'property_photos' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Property Photos —{' '}
                {editingEntity.title_no || `Property #${editingEntity.id}`}
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleUploadPropertyPhotos}>
              <div className="tr-modal-body">
                {(() => {
                  const existingPhotos = extractPropertyPhotos(editingEntity);
                  if (existingPhotos.length === 0) return null;
                  return (
                    <div className="tr-form-group">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <label className="tr-form-label">
                          Current Photos ({existingPhotos.length})
                        </label>
                        {existingPhotos.length > 1 && (
                          <button
                            type="button"
                            className="tr-btn-outline"
                            disabled={downloadingAllPhotos}
                            onClick={() => handleDownloadAllPropertyPhotos(existingPhotos)}
                          >
                            <DownloadIcon />
                            <span>
                              {downloadingAllPhotos ? 'Downloading...' : 'Download All'}
                            </span>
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
                              <span>
                                {downloadingPhotoIndex === i ? 'Saving...' : 'Download'}
                              </span>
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
                    <span className="tr-form-hint">
                      Select one or more image files from your device (max 10 MB each).
                    </span>
                    {uploadPhotoFiles.length > 0 && (
                      <>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--primary)',
                            fontWeight: 600,
                          }}
                        >
                          {uploadPhotoFiles.length} file(s) ready to upload
                        </span>
                        <div className="tr-photo-preview-grid">
                          {uploadPhotoFiles.map((item) => (
                            <div key={item.id} className="tr-photo-preview-card">
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="tr-photo-preview-thumb"
                              />
                              <button
                                type="button"
                                className="tr-photo-remove-btn"
                                onClick={() => handleRemoveUploadPhotoFile(item.id)}
                                title="Remove file"
                              >
                                ×
                              </button>
                              <div className="tr-photo-preview-name" title={item.file.name}>
                                {item.file.name}
                              </div>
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
                <button type="button" className="tr-btn-outline" onClick={closeModal}>
                  Close
                </button>
                <button type="submit" className="tr-btn-primary">
                  Upload Photos
                </button>
              </div>
            </form>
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