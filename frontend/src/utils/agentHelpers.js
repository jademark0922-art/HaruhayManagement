// src/utils/agentHelpers.js
export const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop';

export const parseNumericValue = (raw) => {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw).replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  if (!cleaned) return 0;
  const num = Number(cleaned[0]);
  return Number.isFinite(num) ? num : 0;
};

export const formatPrice = (amount) => {
  const num = parseNumericValue(amount);
  if (num <= 0) return '₱0';
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 0,
  }).format(num);
};

export const extractList = (res) => {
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
    root.data?.sales,
  ];
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

export const getPropertyRecord = (prop) =>
  prop?.property && typeof prop.property === 'object' ? prop.property : prop;

export const getPropertyId = (prop) => {
  const rec = getPropertyRecord(prop);
  return prop?.id ?? prop?.property_id ?? rec?.id ?? rec?.property_id ?? null;
};

export const getPropertyTitle = (prop) => {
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
    rec?.name,
  ];
  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return 'No Title';
};

export const getPropertyOriginalPrice = (prop) => {
  const rec = getPropertyRecord(prop);
  return (
    parseNumericValue(
      prop?.asking_price ?? prop?.price ?? rec?.asking_price ?? rec?.price ?? 0
    ) || 0
  );
};

export const getPropertyArea = (prop) => {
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
    rec?.lot_size,
  ];
  for (const val of candidates) {
    if (val !== null && val !== undefined && String(val).trim() !== '') {
      return parseNumericValue(val);
    }
  }
  return 0;
};

export const extractPropertyPhotos = (prop) => {
  const rec = getPropertyRecord(prop);
  const urls = [];
  const pushUrl = (val) => {
    if (!val) return;
    const str =
      typeof val === 'string'
        ? val
        : val.file_url || val.url || val.path || val.image_url || '';
    if (str && !urls.includes(str)) urls.push(str);
  };

  [prop, rec].forEach((source) => {
    if (!source) return;
    if (Array.isArray(source.property_photos)) source.property_photos.forEach(pushUrl);
    if (Array.isArray(source.photos)) source.photos.forEach(pushUrl);
    if (Array.isArray(source.photo_urls)) source.photo_urls.forEach(pushUrl);
    if (Array.isArray(source.image_urls)) source.image_urls.forEach(pushUrl);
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

export const sortAvailableThenReserved = (list) =>
  [...list].sort((a, b) => getStatusSortRank(a?.status) - getStatusSortRank(b?.status));