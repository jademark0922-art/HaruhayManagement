// src/pages/treasurer/Properties.jsx
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axiosClient from '../../api/axiosClient';
import { uploadPropertyPhotos } from '../../api/propertyService';
import {
  formatPrice,
  formatDateTime,
  extractList,
  formatApiError,
} from '../../utils/treasurerHelpers';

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
const UploadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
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
const TableViewIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
);
const GridViewIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>
);

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const PAGE_SIZE = 10;
const GRID_COLS = 8;
const GRID_ROWS = 10;
const GRID_PAGE_SIZE = GRID_COLS * GRID_ROWS;

const TIME_OPTIONS = Array.from({ length: 96 }, (_, idx) => {
  const totalMinutes = idx * 15;
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const value = `${String(hours24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const label = `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
  return { value, label };
});

const getLocalTodayDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const combineDateAndTimeToDate = (dateStr, timeStr) => {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const [hours = 23, minutes = 59] = String(timeStr || '23:59')
    .split(':')
    .map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
};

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

const getShortCellLabel = (prop, fallbackIdx) => {
  const title = String(prop?.title_no || '').trim();
  if (!title) return `P${fallbackIdx + 1}`;
  const parts = title.split(/[-_\s]+/);
  const last = parts[parts.length - 1] || title;
  return last.length <= 6 ? last : title.slice(0, 6);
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

const DYNAMIC_MODAL_STYLES = `
  .tr-view-switch {
    display: inline-flex;
    align-items: center;
    background: var(--bg-muted, #f3f4f6);
    border: 1px solid var(--border-color, #e5e7eb);
    border-radius: 8px;
    padding: 3px;
    gap: 2px;
  }

  .tr-view-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--text-light, #4b5563);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }

  .tr-view-btn.active {
    background: #ffffff;
    color: var(--text-dark, #111827);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .tr-matrix-shell {
    display: flex;
    align-items: stretch;
    gap: 16px;
    margin-top: 16px;
  }

  .tr-matrix-board {
    flex: 1 1 auto;
    min-width: 0;
    border: 1px solid var(--border-color, #e5e7eb);
    border-radius: 12px;
    background: #ffffff;
    overflow: hidden;
    box-shadow: var(--shadow-sm, 0 1px 3px rgba(15, 23, 42, 0.05));
    display: flex;
    flex-direction: column;
  }

  .tr-matrix-left {
    padding: 18px 20px 16px;
    min-width: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .tr-matrix-legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px;
    margin-bottom: 14px;
    font-size: 12px;
    color: var(--text-light, #6b7280);
  }

  .tr-matrix-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .tr-matrix-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
  }

  .tr-matrix-dot.available { background: #10b981; }
  .tr-matrix-dot.reserved { background: #f59e0b; }
  .tr-matrix-dot.sold { background: #6b7280; }

  .tr-matrix-grid-wrap {
    overflow-x: auto;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
  }

  .tr-matrix-grid {
    display: grid;
    grid-template-columns: 34px repeat(8, minmax(56px, 1fr));
    grid-template-rows: repeat(10, minmax(40px, 1fr)) 24px;
    gap: 6px;
    align-items: stretch;
    min-width: 480px;
    flex: 1 1 auto;
  }

  .tr-matrix-row-label {
    font-size: 11px;
    font-weight: 600;
    color: #9ca3af;
    text-align: right;
    padding-right: 4px;
    user-select: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }

  .tr-matrix-col-label {
    font-size: 11px;
    font-weight: 600;
    color: #9ca3af;
    text-align: center;
    padding-top: 2px;
    user-select: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .tr-matrix-cell {
    position: relative;
    height: 100%;
    min-height: 40px;
    border-radius: 6px;
    border: 1px solid transparent;
    font-size: 11.5px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0 4px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: transform 0.12s ease, box-shadow 0.12s ease, border-color 0.12s ease;
  }

  .tr-matrix-cell:hover {
    transform: translateY(-1px);
    filter: brightness(0.97);
  }

  .tr-matrix-cell.available {
    background: #d1fae5;
    color: #065f46;
    border-color: #a7f3d0;
  }

  .tr-matrix-cell.reserved {
    background: #fef3c7;
    color: #92400e;
    border-color: #fde68a;
  }

  .tr-matrix-cell.sold {
    background: #e5e7eb;
    color: #374151;
    border-color: #d1d5db;
  }

  .tr-matrix-cell.selected {
    border-color: var(--primary, #15803d);
    box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px rgba(21, 128, 61, 0.35);
    z-index: 1;
  }

  .tr-matrix-cell-photo-dot {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: currentColor;
    opacity: 0.7;
  }

  .tr-matrix-inspector {
    flex: 0 0 340px;
    width: 340px;
    height: 580px;
    border: 1px solid var(--border-color, #e5e7eb);
    border-radius: 12px;
    background: #ffffff;
    box-shadow: var(--shadow-sm, 0 1px 3px rgba(15, 23, 42, 0.06));
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
    overflow: hidden;
  }

  .tr-badge.sold {
    background: #e5e7eb;
    color: #374151;
  }

  .tr-inspector-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }

  .tr-inspector-heading {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    color: var(--text-dark, #111827);
    word-break: break-word;
  }

  .tr-inspector-sub {
    margin: 3px 0 0;
    font-size: 12px;
    color: var(--text-light, #6b7280);
    font-weight: 500;
  }

  .tr-inspector-close-btn {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    border: 1px solid var(--border-color, #e5e7eb);
    background: #ffffff;
    color: #4b5563;
    font-size: 15px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .tr-inspector-meta-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 12px;
    padding: 10px 0;
    border-top: 1px solid #f3f4f6;
    border-bottom: 1px solid #f3f4f6;
    flex-shrink: 0;
  }

  .tr-inspector-meta-label {
    font-size: 10.5px;
    color: #9ca3af;
  }

  .tr-inspector-meta-value {
    font-size: 12px;
    font-weight: 700;
    color: var(--text-dark, #111827);
    margin-top: 1px;
    word-break: break-word;
  }

  .tr-inspector-photo-box {
    border: 1px solid var(--border-color, #e5e7eb);
    border-radius: 8px;
    overflow: hidden;
    background: #f9fafb;
    flex-shrink: 0;
  }

  .tr-inspector-photo-box img {
    width: 100%;
    height: 136px;
    object-fit: cover;
    display: block;
  }

  .tr-inspector-photo-empty {
    height: 136px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-size: 11.5px;
    color: #9ca3af;
  }

  .tr-inspector-photo-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 6px 8px;
    background: #ffffff;
    border-top: 1px solid #f3f4f6;
  }

  .tr-inspector-thumbs {
    display: flex;
    gap: 5px;
    overflow-x: auto;
    min-width: 0;
    flex: 1 1 auto;
  }

  .tr-inspector-thumbs img {
    width: 36px;
    height: 28px;
    object-fit: cover;
    border-radius: 4px;
    border: 1.5px solid #e5e7eb;
    cursor: pointer;
    flex-shrink: 0;
  }

  .tr-inspector-thumbs img.active {
    border-color: var(--primary, #15803d);
  }

  .tr-inspector-download-actions {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }

  .tr-inspector-download-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid var(--border-color, #d1d5db);
    background: #ffffff;
    color: var(--text-dark, #111827);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }

  .tr-inspector-download-btn:hover:not(:disabled) {
    background: #f9fafb;
  }

  .tr-inspector-description {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding-right: 2px;
  }

  .tr-inspector-description-title {
    font-size: 11px;
    font-weight: 700;
    color: var(--text-dark, #111827);
  }

  .tr-inspector-description-text {
    font-size: 11.5px;
    line-height: 1.45;
    color: #374151;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .tr-inspector-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 6px;
    flex-shrink: 0;
  }

  @media (max-width: 1024px) {
    .tr-matrix-shell {
      flex-direction: column;
    }

    .tr-matrix-board,
    .tr-matrix-inspector {
      width: 100%;
      flex: none;
      height: auto;
      max-height: 580px;
    }
  }

  @media (max-width: 640px) {
    .tr-matrix-left {
      padding: 14px 12px;
    }

    .tr-matrix-grid {
      grid-template-columns: 28px repeat(4, minmax(60px, 1fr));
      min-width: 0;
    }

    .tr-matrix-col-label:nth-child(n + 6) {
      display: none;
    }
  }

  .tr-modal-overlay {
    padding: 16px;
    box-sizing: border-box;
    overflow-y: auto;
  }

  .tr-modal,
  .tr-modal * {
    box-sizing: border-box;
  }

  .tr-modal.tr-dynamic-modal {
    width: 100%;
    max-width: 560px;
    max-height: calc(100vh - 32px);
    max-height: calc(100dvh - 32px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    margin: auto;
  }

  .tr-modal.tr-dynamic-modal.wide {
    max-width: 860px;
  }

  .tr-modal.tr-dynamic-modal.small {
    max-width: 440px;
  }

  .tr-modal.tr-dynamic-modal .tr-modal-header {
    flex-shrink: 0;
  }

  .tr-modal.tr-dynamic-modal form {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  .tr-modal.tr-dynamic-modal .tr-modal-body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 18px 22px;
  }

  .tr-modal.tr-dynamic-modal .tr-modal-footer {
    flex-shrink: 0;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    background: #ffffff;
  }

  .tr-modal.tr-dynamic-modal .tr-form-group {
    width: 100%;
    min-width: 0;
  }

  .tr-modal.tr-dynamic-modal .tr-form-input,
  .tr-modal.tr-dynamic-modal .tr-form-select,
  .tr-modal.tr-dynamic-modal .tr-form-textarea {
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .tr-modal.tr-dynamic-modal .tr-form-two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
  }

  .tr-dynamic-dropzone {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    border: 1.5px dashed #d1d5db;
    border-radius: 10px;
    padding: 12px;
    background: #f9fafb;
    display: flex;
    flex-direction: column;
    gap: 8px;
    overflow: hidden;
  }

  .tr-dynamic-dropzone-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }

  .tr-dynamic-pick-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    font-size: 13px;
    font-weight: 600;
    color: #1f2937;
    background: #ffffff;
    border: 1px solid #d1d5db;
    border-radius: 7px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    flex-shrink: 0;
  }

  .tr-dynamic-pick-btn:hover {
    background: #f3f4f6;
    border-color: #9ca3af;
  }

  .tr-dynamic-photo-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
    gap: 10px;
    width: 100%;
    max-height: 220px;
    overflow-y: auto;
    padding-right: 2px;
  }

  .tr-dynamic-photo-card {
    position: relative;
    min-width: 0;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    padding: 6px;
    background: #ffffff;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .tr-dynamic-photo-thumb {
    width: 100%;
    height: 78px;
    object-fit: cover;
    border-radius: 6px;
    display: block;
    background: #e5e7eb;
  }

  .tr-dynamic-photo-remove {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: none;
    background: rgba(17, 24, 39, 0.78);
    color: #ffffff;
    font-size: 14px;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 0;
  }

  .tr-dynamic-photo-remove:hover {
    background: #dc2626;
  }

  @media (max-width: 520px) {
    .tr-modal-overlay {
      padding: 10px;
    }

    .tr-modal.tr-dynamic-modal {
      max-height: calc(100vh - 20px);
      max-height: calc(100dvh - 20px);
    }

    .tr-modal.tr-dynamic-modal .tr-modal-body {
      padding: 14px 16px;
    }

    .tr-modal.tr-dynamic-modal .tr-form-two-col {
      grid-template-columns: 1fr;
    }

    .tr-modal.tr-dynamic-modal .tr-modal-footer button {
      flex: 1 1 auto;
      justify-content: center;
    }
  }
`;

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [archivedProperties, setArchivedProperties] = useState([]);
  const [activeReservations, setActiveReservations] = useState([]);
  const [clients, setClients] = useState([]);
  const [agents, setAgents] = useState([]);

  const [viewMode, setViewMode] = useState('table');
  const [selectedGridPropertyId, setSelectedGridPropertyId] = useState(null);
  const [inspectorPhotoIndex, setInspectorPhotoIndex] = useState(0);

  const [propertyStatusFilter, setPropertyStatusFilter] = useState('all');
  const [propertySearch, setPropertySearch] = useState('');
  const [soldSearch, setSoldSearch] = useState('');
  const [archivedSearch, setArchivedSearch] = useState('');

  const [newPropertyFiles, setNewPropertyFiles] = useState([]);
  const [newPropertyCaption, setNewPropertyCaption] = useState('');
  const [uploadPhotoFiles, setUploadPhotoFiles] = useState([]);
  const [uploadPhotoCaption, setUploadPhotoCaption] = useState('');
  const [downloadingPhotoIndex, setDownloadingPhotoIndex] = useState(null);
  const [downloadingAllPhotos, setDownloadingAllPhotos] = useState(false);
  const [downloadingInspectorPhoto, setDownloadingInspectorPhoto] = useState(false);
  const [downloadingInspectorAll, setDownloadingInspectorAll] = useState(false);

  const [reserveClientId, setReserveClientId] = useState('');
  const [reserveAgentId, setReserveAgentId] = useState('');
  const [reserveExpiryDate, setReserveExpiryDate] = useState('');
  const [reserveExpiryTime, setReserveExpiryTime] = useState('23:45');
  const [reserveNotes, setReserveNotes] = useState('');
  const [activeReservationDetail, setActiveReservationDetail] = useState(null);
  const [loadingReservationDetail, setLoadingReservationDetail] = useState(false);

  const [propertiesPage, setPropertiesPage] = useState(1);
  const [soldPropertiesPage, setSoldPropertiesPage] = useState(1);
  const [archivedPropertiesPage, setArchivedPropertiesPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [editingEntity, setEditingEntity] = useState(null);
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const newPropFileInputRef = useRef(null);
  const addPhotoFileInputRef = useRef(null);
  const reserveDateInputRef = useRef(null);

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
    setSelectedGridPropertyId(null);
  }, [propertySearch, propertyStatusFilter, viewMode]);

  useEffect(() => {
    setSoldPropertiesPage(1);
  }, [soldSearch]);

  useEffect(() => {
    setArchivedPropertiesPage(1);
  }, [archivedSearch]);

  const closeModal = () => {
    clearPhotoPickers();
    setModalType(null);
    setEditingEntity(null);
    setReserveClientId('');
    setReserveAgentId('');
    setReserveExpiryDate('');
    setReserveExpiryTime('23:45');
    setReserveNotes('');
    setActiveReservationDetail(null);
    setSoldSearch('');
    setArchivedSearch('');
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

  const matchesPropertyQuery = useCallback((prop, rawQuery) => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;
    const propId = prop._id ?? prop.id ?? prop.property_id ?? '';
    const idCode = `pr-${String(propId).padStart(4, '0')}`;
    const areaVal = prop.area_sqm ?? prop.lot_area ?? '';
    const priceVal = prop.asking_price ?? prop.price ?? '';
    const statusVal = String(prop.status || '').toLowerCase();
    return (
      idCode.includes(q) ||
      String(propId).toLowerCase().includes(q) ||
      String(prop.title_no || '').toLowerCase().includes(q) ||
      String(prop.location || '').toLowerCase().includes(q) ||
      String(areaVal).toLowerCase().includes(q) ||
      String(priceVal).toLowerCase().includes(q) ||
      statusVal.includes(q)
    );
  }, []);

  const soldProperties = useMemo(() => {
    return properties
      .map((prop, idx) => ({ ...prop, _id: prop.id ?? prop.property_id ?? idx + 1 }))
      .filter((prop) => String(prop.status || '').toLowerCase() === 'sold')
      .filter((prop) => matchesPropertyQuery(prop, soldSearch));
  }, [properties, soldSearch, matchesPropertyQuery]);

  const filteredArchivedProperties = useMemo(() => {
    return archivedProperties
      .map((prop, idx) => ({ ...prop, _id: prop.id ?? prop.property_id ?? idx + 1 }))
      .filter((prop) => matchesPropertyQuery(prop, archivedSearch));
  }, [archivedProperties, archivedSearch, matchesPropertyQuery]);

  const nonSoldActiveProperties = useMemo(() => {
    return properties.filter((p) => String(p.status || 'available').toLowerCase() !== 'sold');
  }, [properties]);

  const propertyCounts = useMemo(() => {
    return {
      all: nonSoldActiveProperties.length,
      available: nonSoldActiveProperties.filter(
        (p) => String(p.status || 'available').toLowerCase() === 'available'
      ).length,
      reserved: nonSoldActiveProperties.filter(
        (p) => String(p.status || '').toLowerCase() === 'reserved'
      ).length,
    };
  }, [nonSoldActiveProperties]);

  const gridSourceProperties = useMemo(() => {
    return properties.filter((prop, idx) => {
      const propId = prop.id ?? prop.property_id ?? idx + 1;
      const statusVal = String(prop.status || 'available').toLowerCase();

      if (propertyStatusFilter !== 'all' && statusVal !== propertyStatusFilter) {
        return false;
      }

      return matchesPropertyQuery({ ...prop, _id: propId }, propertySearch);
    });
  }, [properties, propertyStatusFilter, propertySearch, matchesPropertyQuery]);

  const activeList = useMemo(() => {
    if (viewMode === 'grid') return gridSourceProperties;
    return nonSoldActiveProperties.filter((prop, idx) => {
      const propId = prop.id ?? prop.property_id ?? idx + 1;
      const statusVal = String(prop.status || 'available').toLowerCase();
      if (propertyStatusFilter !== 'all' && statusVal !== propertyStatusFilter) {
        return false;
      }
      return matchesPropertyQuery({ ...prop, _id: propId }, propertySearch);
    });
  }, [
    viewMode,
    gridSourceProperties,
    nonSoldActiveProperties,
    propertyStatusFilter,
    propertySearch,
    matchesPropertyQuery,
  ]);

  const activePageSize = viewMode === 'grid' ? GRID_PAGE_SIZE : PAGE_SIZE;
  const paginatedProperties = usePagination(
    activeList,
    propertiesPage,
    setPropertiesPage,
    activePageSize
  );
  const paginatedSoldProperties = usePagination(
    soldProperties,
    soldPropertiesPage,
    setSoldPropertiesPage
  );
  const paginatedArchivedProperties = usePagination(
    filteredArchivedProperties,
    archivedPropertiesPage,
    setArchivedPropertiesPage
  );

  const selectedGridProperty = useMemo(() => {
    if (viewMode !== 'grid' || selectedGridPropertyId === null) return null;
    const found = gridSourceProperties.find((prop, idx) => {
      const propId = prop.id ?? prop.property_id ?? idx + 1;
      return Number(propId) === Number(selectedGridPropertyId);
    });
    if (!found) return null;
    const propId = found.id ?? found.property_id ?? 1;
    return { ...found, id: propId };
  }, [viewMode, selectedGridPropertyId, gridSourceProperties]);

  const matrixRows = useMemo(() => {
    const items = paginatedProperties.pageItems;
    return Array.from({ length: GRID_ROWS }, (_, rowIdx) => {
      const slice = items.slice(rowIdx * GRID_COLS, (rowIdx + 1) * GRID_COLS);
      const label = `R${String(GRID_ROWS - rowIdx).padStart(2, '0')}`;
      return { label, items: slice };
    });
  }, [paginatedProperties.pageItems]);

  const handleSelectMatrixCell = (propId) => {
    setInspectorPhotoIndex(0);
    setSelectedGridPropertyId((prev) => (Number(prev) === Number(propId) ? null : propId));
  };

  const triggerPhotoDownload = async (photoUrl, titleFallback, index = 0) => {
    if (!photoUrl) return;
    const titleSlug = String(titleFallback || 'property_photo')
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
    } catch {
      const link = document.createElement('a');
      link.href = photoUrl;
      link.download = `${titleSlug}_photo_${index + 1}.jpg`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadPropertyPhoto = async (photoUrl, index = 0) => {
    if (!photoUrl) return;
    setDownloadingPhotoIndex(index);
    try {
      await triggerPhotoDownload(
        photoUrl,
        editingEntity?.title_no || `property-${editingEntity?.id || 'photo'}`,
        index
      );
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

  const handleDownloadInspectorPhoto = async (photoUrl, index = 0) => {
    if (!photoUrl || !selectedGridProperty) return;
    setDownloadingInspectorPhoto(true);
    try {
      await triggerPhotoDownload(
        photoUrl,
        selectedGridProperty.title_no || `property-${selectedGridProperty.id}`,
        index
      );
    } finally {
      setDownloadingInspectorPhoto(false);
    }
  };

  const handleDownloadInspectorAllPhotos = async (photoItems) => {
    if (!Array.isArray(photoItems) || photoItems.length === 0 || !selectedGridProperty) return;
    setDownloadingInspectorAll(true);
    try {
      for (let i = 0; i < photoItems.length; i += 1) {
        await triggerPhotoDownload(
          photoItems[i].url,
          selectedGridProperty.title_no || `property-${selectedGridProperty.id}`,
          i
        );
      }
    } finally {
      setDownloadingInspectorAll(false);
    }
  };

  const openReservePropertyModal = (prop) => {
    setEditingEntity(prop);
    setReserveClientId('');
    setReserveAgentId('');
    setReserveExpiryDate('');
    setReserveExpiryTime('23:45');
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

    if (reserveExpiryDate) {
      const parsedDate = combineDateAndTimeToDate(reserveExpiryDate, reserveExpiryTime);
      if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
        showNotice(
          'Invalid Expiry Date & Time',
          'Please choose a future date and time for the reservation expiration.'
        );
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
      const fetched = res?.data?.reservation || res?.data?.data?.reservation || res?.data?.data || null;
      if (fetched && typeof fetched === 'object') {
        setActiveReservationDetail((prev) => ({ ...(prev || {}), ...fetched }));
      }
    } catch {
      // Fallback to cached reservation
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
          if (Number(selectedGridPropertyId) === Number(prop.id)) {
            setSelectedGridPropertyId(null);
          }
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

  const resolvedReservedClient = useMemo(() => {
    if (!activeReservationDetail) return '—';
    if (activeReservationDetail.client_name) return activeReservationDetail.client_name;
    if (activeReservationDetail.reserved_for) return activeReservationDetail.reserved_for;
    if (activeReservationDetail.client_id) {
      const matched = clients.find(
        (c) => Number(c.id) === Number(activeReservationDetail.client_id)
      );
      return matched?.full_name || `Client #${activeReservationDetail.client_id}`;
    }
    return '—';
  }, [activeReservationDetail, clients]);

  const resolvedReservedAgent = useMemo(() => {
    if (!activeReservationDetail) return 'Unassigned';
    if (activeReservationDetail.agent_name) return activeReservationDetail.agent_name;
    if (activeReservationDetail.agent_id) {
      const matched = agents.find(
        (a) => Number(a.id) === Number(activeReservationDetail.agent_id)
      );
      return matched?.name || `Agent #${activeReservationDetail.agent_id}`;
    }
    return 'Unassigned';
  }, [activeReservationDetail, agents]);

  const timeSelectOptions = useMemo(() => {
    if (reserveExpiryTime && !TIME_OPTIONS.some((opt) => opt.value === reserveExpiryTime)) {
      return [{ value: reserveExpiryTime, label: reserveExpiryTime }, ...TIME_OPTIONS];
    }
    return TIME_OPTIONS;
  }, [reserveExpiryTime]);

  const inspectorPhotos = useMemo(
    () => (selectedGridProperty ? extractPropertyPhotos(selectedGridProperty) : []),
    [selectedGridProperty]
  );

  const activeInspectorPhoto =
    inspectorPhotos[inspectorPhotoIndex] || inspectorPhotos[0] || null;

  const selectedPropertyReservation = useMemo(() => {
    if (!selectedGridProperty) return null;
    return reservationsByPropertyId.get(Number(selectedGridProperty.id)) || null;
  }, [selectedGridProperty, reservationsByPropertyId]);

  return (
    <div>
      <style>{DYNAMIC_MODAL_STYLES}</style>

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
          <span>Properties Inventory</span>
          <div className="tr-btn-group">
            <div className="tr-view-switch" role="group" aria-label="Property layout view">
              <button
                type="button"
                className={`tr-view-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <TableViewIcon />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`tr-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <GridViewIcon />
                <span>Grid</span>
              </button>
            </div>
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
                placeholder="Search title no., location, area, price..."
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
          </div>

          <div className="tr-toolbar-right">
            <button
              type="button"
              className="tr-btn-outline with-icon"
              onClick={() => {
                setSoldSearch('');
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
                setArchivedSearch('');
                setArchivedPropertiesPage(1);
                setModalType('archived_properties');
              }}
            >
              <ArchiveIcon />
              <span>Archived Properties ({archivedProperties.length})</span>
            </button>
          </div>
        </div>

        {viewMode === 'table' && (
          <>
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
                  ) : (
                    paginatedProperties.pageItems.map((prop, idx) => {
                      const propId = prop.id ?? prop.property_id ?? idx + 1;
                      const statusVal = String(prop.status || 'available').toLowerCase();
                      const areaVal = prop.area_sqm ?? prop.lot_area;
                      const priceVal = prop.asking_price ?? prop.price;
                      const photoCount = extractPropertyPhotos(prop).length;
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
                          </td>
                          <td>
                            <div className="tr-btn-group">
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
          </>
        )}
      </div>

      {viewMode === 'grid' && (
        <section className="tr-matrix-shell" aria-label="Property inventory grid">
          <div className="tr-matrix-board">
            <div className="tr-matrix-left">
              <div className="tr-matrix-legend">
                <span className="tr-matrix-legend-item">
                  <span className="tr-matrix-dot available" /> Available {propertyCounts.available}
                </span>
                <span className="tr-matrix-legend-item">
                  <span className="tr-matrix-dot reserved" /> Reserved {propertyCounts.reserved}
                </span>
                <span className="tr-matrix-legend-item">
                  <span className="tr-matrix-dot sold" /> Sold {soldProperties.length}
                </span>
              </div>

              {loading ? (
                <div className="tr-empty-message">Loading properties...</div>
              ) : (
                <div className="tr-matrix-grid-wrap">
                  <div className="tr-matrix-grid">
                    {matrixRows.map((row, rIdx) => (
                      <FragmentMatrixRow
                        key={`row-${rIdx}`}
                        row={row}
                        rIdx={rIdx}
                        selectedGridPropertyId={selectedGridProperty?.id}
                        onSelect={handleSelectMatrixCell}
                      />
                    ))}

                    <span className="tr-matrix-row-label" aria-hidden="true" />
                    {Array.from({ length: GRID_COLS }, (_, colIdx) => (
                      <span key={`col-${colIdx}`} className="tr-matrix-col-label">
                        {String.fromCharCode(65 + colIdx)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {!loading && (
                <PaginationBar
                  pagination={paginatedProperties}
                  onPageChange={setPropertiesPage}
                  label="properties"
                />
              )}
            </div>
          </div>

          {selectedGridProperty && (
            <aside className="tr-matrix-inspector" aria-label="Selected property details">
              <div className="tr-inspector-top">
                <span
                  className={`tr-badge ${String(selectedGridProperty.status || 'available').toLowerCase()}`}
                >
                  {String(selectedGridProperty.status || 'available').toLowerCase()}
                </span>
                <button
                  type="button"
                  className="tr-inspector-close-btn"
                  onClick={() => setSelectedGridPropertyId(null)}
                  aria-label="Close property details"
                >
                  ×
                </button>
              </div>

              <div>
                <h3 className="tr-inspector-heading">
                  {selectedGridProperty.title_no || 'Untitled Property'}
                </h3>
                <p className="tr-inspector-sub">
                  PR-{String(selectedGridProperty.id).padStart(4, '0')} ·{' '}
                  {selectedGridProperty.area_sqm ?? selectedGridProperty.lot_area ?? '—'} sqm
                </p>
              </div>

              <div className="tr-inspector-meta-grid">
                <div>
                  <div className="tr-inspector-meta-label">Asking price</div>
                  <div className="tr-inspector-meta-value">
                    {formatPrice(
                      selectedGridProperty.asking_price ?? selectedGridProperty.price
                    )}
                  </div>
                </div>
                <div>
                  <div className="tr-inspector-meta-label">Reserved for</div>
                  <div className="tr-inspector-meta-value">
                    {selectedPropertyReservation?.client_name ||
                      selectedPropertyReservation?.reserved_for ||
                      '—'}
                  </div>
                </div>
                <div>
                  <div className="tr-inspector-meta-label">Location</div>
                  <div className="tr-inspector-meta-value">
                    {selectedGridProperty.location || '—'}
                  </div>
                </div>
                <div>
                  <div className="tr-inspector-meta-label">Photos</div>
                  <div className="tr-inspector-meta-value">
                    {inspectorPhotos.length} attached
                  </div>
                </div>
              </div>

              <div className="tr-inspector-photo-box">
                {activeInspectorPhoto?.url ? (
                  <img
                    src={activeInspectorPhoto.url}
                    alt={selectedGridProperty.title_no || 'Property preview'}
                  />
                ) : (
                  <div className="tr-inspector-photo-empty">
                    <ImageIcon />
                    <span>No property photos attached</span>
                  </div>
                )}
                {inspectorPhotos.length > 0 && (
                  <div className="tr-inspector-photo-toolbar">
                    <div className="tr-inspector-thumbs">
                      {inspectorPhotos.map((p, idx) => (
                        <img
                          key={`${p.url}-${idx}`}
                          src={p.url}
                          alt={p.caption || `Thumbnail ${idx + 1}`}
                          className={idx === inspectorPhotoIndex ? 'active' : ''}
                          onClick={() => setInspectorPhotoIndex(idx)}
                        />
                      ))}
                    </div>
                    <div className="tr-inspector-download-actions">
                      <button
                        type="button"
                        className="tr-inspector-download-btn"
                        disabled={downloadingInspectorPhoto || !activeInspectorPhoto?.url}
                        onClick={() =>
                          handleDownloadInspectorPhoto(
                            activeInspectorPhoto?.url,
                            inspectorPhotoIndex
                          )
                        }
                        title="Download selected photo"
                      >
                        <DownloadIcon />
                        <span>{downloadingInspectorPhoto ? 'Saving...' : 'Download'}</span>
                      </button>
                      {inspectorPhotos.length > 1 && (
                        <button
                          type="button"
                          className="tr-inspector-download-btn"
                          disabled={downloadingInspectorAll}
                          onClick={() => handleDownloadInspectorAllPhotos(inspectorPhotos)}
                          title="Download all photos"
                        >
                          <span>{downloadingInspectorAll ? 'Saving...' : 'All'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="tr-inspector-description">
                <div className="tr-inspector-description-title">Description</div>
                <div className="tr-inspector-description-text">
                  {selectedGridProperty.description?.trim()
                    ? selectedGridProperty.description
                    : 'No description provided.'}
                </div>
                {selectedPropertyReservation && (
                  <div className="tr-inspector-description-text" style={{ marginTop: '4px' }}>
                    Reserved by {selectedPropertyReservation.agent_name || 'Assigned agent'}
                    {selectedPropertyReservation.reserved_at
                      ? ` · ${formatDateTime(selectedPropertyReservation.reserved_at)}`
                      : ''}
                    {selectedPropertyReservation.expires_at
                      ? ` · Expires ${formatDateTime(selectedPropertyReservation.expires_at)}`
                      : ''}
                  </div>
                )}
              </div>

              <div className="tr-inspector-actions">
                {String(selectedGridProperty.status || 'available').toLowerCase() ===
                'available' ? (
                  <button
                    type="button"
                    className="tr-btn-warn"
                    onClick={() => openReservePropertyModal(selectedGridProperty)}
                  >
                    <BookmarkIcon />
                    <span>Reserve</span>
                  </button>
                ) : String(selectedGridProperty.status || '').toLowerCase() ===
                  'reserved' ? (
                  <button
                    type="button"
                    className="tr-btn-warn"
                    onClick={() => openReservationDetailsModal(selectedGridProperty)}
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
                    setEditingEntity(selectedGridProperty);
                    setModalType('property_photos');
                  }}
                >
                  <ImageIcon />
                  <span>Photos</span>
                </button>

                <button
                  type="button"
                  className="tr-btn-danger"
                  onClick={() => handleArchiveProperty(selectedGridProperty)}
                >
                  <ArchiveIcon />
                  <span>Archive</span>
                </button>
              </div>
            </aside>
          )}
        </section>
      )}

      {/* RESERVE PROPERTY MODAL */}
      {modalType === 'reserve_property' && editingEntity && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal tr-dynamic-modal" onClick={(e) => e.stopPropagation()}>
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
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) 135px',
                      gap: '10px',
                      alignItems: 'center',
                    }}
                  >
                    <div
                      className="tr-date-picker-group"
                      style={{ width: '100%', minWidth: 0, justifyContent: 'space-between' }}
                    >
                      <input
                        ref={reserveDateInputRef}
                        type="date"
                        min={getLocalTodayDate()}
                        className="tr-date-input"
                        style={{ flex: 1, minWidth: 0 }}
                        value={reserveExpiryDate}
                        onChange={(e) => setReserveExpiryDate(e.target.value)}
                        aria-label="Reservation Expiry Date"
                      />
                      {reserveExpiryDate && (
                        <button
                          type="button"
                          className="tr-clear-search"
                          onClick={() => setReserveExpiryDate('')}
                          title="Clear expiration date"
                        >
                          ×
                        </button>
                      )}
                      <button
                        type="button"
                        className="tr-calendar-btn"
                        onClick={() => {
                          if (reserveDateInputRef.current?.showPicker) {
                            reserveDateInputRef.current.showPicker();
                          } else {
                            reserveDateInputRef.current?.focus();
                          }
                        }}
                        title="Open calendar"
                        aria-label="Open calendar"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                      </button>
                    </div>

                    <select
                      className="tr-form-select"
                      style={{ height: '38px', padding: '0 10px' }}
                      value={reserveExpiryTime}
                      disabled={!reserveExpiryDate}
                      onChange={(e) => setReserveExpiryTime(e.target.value)}
                      aria-label="Reservation Expiry Time"
                    >
                      {timeSelectOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="tr-form-hint">
                    Pick a date from the calendar and select an expiration time, or leave blank for
                    no expiry.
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
          <div className="tr-modal tr-dynamic-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Reservation Details</h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-info-callout" style={{ marginBottom: '14px' }}>
                <strong>
                  {editingEntity.title_no ||
                    `PR-${String(editingEntity.id).padStart(4, '0')}`}
                </strong>
                {editingEntity.location ? ` · ${editingEntity.location}` : ''}
              </div>

              {loadingReservationDetail && !activeReservationDetail ? (
                <div className="tr-empty-message" style={{ marginTop: 0 }}>
                  Loading reservation details...
                </div>
              ) : activeReservationDetail ? (
                <dl
                  style={{
                    margin: 0,
                    display: 'grid',
                    gridTemplateColumns: '125px minmax(0, 1fr)',
                    rowGap: '10px',
                    columnGap: '12px',
                    fontSize: '13.5px',
                  }}
                >
                  <dt style={{ color: 'var(--text-light)', fontWeight: 600 }}>Reserved For</dt>
                  <dd style={{ margin: 0, fontWeight: 600, color: 'var(--text-dark)', wordBreak: 'break-word' }}>
                    {resolvedReservedClient}
                  </dd>

                  <dt style={{ color: 'var(--text-light)', fontWeight: 600 }}>Assigned Agent</dt>
                  <dd style={{ margin: 0, color: 'var(--text-dark)', wordBreak: 'break-word' }}>
                    {resolvedReservedAgent}
                  </dd>

                  <dt style={{ color: 'var(--text-light)', fontWeight: 600 }}>Reserved At</dt>
                  <dd style={{ margin: 0, color: 'var(--text-dark)' }}>
                    {activeReservationDetail.reserved_at
                      ? formatDateTime(activeReservationDetail.reserved_at)
                      : '—'}
                  </dd>

                  <dt style={{ color: 'var(--text-light)', fontWeight: 600 }}>Expires At</dt>
                  <dd style={{ margin: 0, color: 'var(--text-dark)' }}>
                    {activeReservationDetail.expires_at
                      ? formatDateTime(activeReservationDetail.expires_at)
                      : 'No expiry'}
                  </dd>

                  <dt style={{ color: 'var(--text-light)', fontWeight: 600 }}>Notes</dt>
                  <dd style={{ margin: 0, color: 'var(--text-dark)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {activeReservationDetail.notes?.trim()
                      ? activeReservationDetail.notes
                      : 'None'}
                  </dd>
                </dl>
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
          <div className="tr-modal tr-dynamic-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">Sold Properties ({soldProperties.length})</h2>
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
                    placeholder="Search sold properties by ID, title no., location, price..."
                    value={soldSearch}
                    onChange={(e) => setSoldSearch(e.target.value)}
                  />
                  {soldSearch && (
                    <button
                      type="button"
                      className="tr-clear-search"
                      onClick={() => setSoldSearch('')}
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

      {/* ARCHIVED PROPERTIES MODAL */}
      {modalType === 'archived_properties' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal tr-dynamic-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Archived Properties ({filteredArchivedProperties.length})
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
                    placeholder="Search archived properties by ID, title no., location, price..."
                    value={archivedSearch}
                    onChange={(e) => setArchivedSearch(e.target.value)}
                  />
                  {archivedSearch && (
                    <button
                      type="button"
                      className="tr-clear-search"
                      onClick={() => setArchivedSearch('')}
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
                      <th>ID</th>
                      <th>Title No.</th>
                      <th>Location</th>
                      <th>Area (sqm)</th>
                      <th>Asking Price</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedProperties.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center' }}>
                          No archived properties found.
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedProperties.pageItems.map((prop) => {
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
                              <span className="tr-badge sold">archived</span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-outline"
                                onClick={() => handleRestoreProperty(prop._id)}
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
                pagination={paginatedArchivedProperties}
                onPageChange={setArchivedPropertiesPage}
                label="archived properties"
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
          <div className="tr-modal tr-dynamic-modal" onClick={(e) => e.stopPropagation()}>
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
                  <div className="tr-dynamic-dropzone">
                    <input
                      ref={newPropFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={handleNewPropertyFileChange}
                    />
                    <div className="tr-dynamic-dropzone-bar">
                      <button
                        type="button"
                        className="tr-dynamic-pick-btn"
                        onClick={() => newPropFileInputRef.current?.click()}
                      >
                        <UploadIcon />
                        <span>
                          {newPropertyFiles.length > 0 ? 'Add More Photos' : 'Choose Photos'}
                        </span>
                      </button>
                      {newPropertyFiles.length > 0 && (
                        <span
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--primary)',
                            fontWeight: 600,
                          }}
                        >
                          {newPropertyFiles.length} photo file(s) selected
                        </span>
                      )}
                    </div>
                    <span className="tr-form-hint" style={{ margin: 0 }}>
                      Choose one or more image files (JPG, PNG, WEBP — max 10 MB each).
                    </span>
                    {newPropertyFiles.length > 0 && (
                      <div className="tr-dynamic-photo-grid">
                        {newPropertyFiles.map((item) => (
                          <div key={item.id} className="tr-dynamic-photo-card">
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="tr-dynamic-photo-thumb"
                            />
                            <button
                              type="button"
                              className="tr-dynamic-photo-remove"
                              onClick={() => handleRemoveNewPropertyFile(item.id)}
                              title="Remove file"
                              aria-label={`Remove ${item.file.name}`}
                            >
                              ×
                            </button>
                            <div
                              style={{
                                fontSize: '11px',
                                color: 'var(--text-light)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={item.file.name}
                            >
                              {item.file.name}
                            </div>
                          </div>
                        ))}
                      </div>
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
                <div className="tr-form-group" style={{ marginBottom: 0 }}>
                  <label className="tr-form-label">Description</label>
                  <textarea
                    name="description"
                    rows={2}
                    className="tr-form-textarea"
                    style={{ minHeight: '64px', resize: 'vertical' }}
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
          <div className="tr-modal tr-dynamic-modal" onClick={(e) => e.stopPropagation()}>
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
                          flexWrap: 'wrap',
                        }}
                      >
                        <label className="tr-form-label" style={{ margin: 0 }}>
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
                      <div className="tr-dynamic-photo-grid" style={{ marginTop: '8px' }}>
                        {existingPhotos.map((photo, i) => (
                          <div key={`${photo.url}-${i}`} className="tr-dynamic-photo-card">
                            <img
                              src={photo.url}
                              alt={photo.caption || `Property photo ${i + 1}`}
                              className="tr-dynamic-photo-thumb"
                            />
                            <button
                              type="button"
                              className="tr-btn-outline"
                              style={{
                                width: '100%',
                                padding: '4px 6px',
                                fontSize: '11px',
                                justifyContent: 'center',
                              }}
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
                  <div className="tr-dynamic-dropzone">
                    <input
                      ref={addPhotoFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      style={{ display: 'none' }}
                      onChange={handleUploadPhotoFileChange}
                    />
                    <div className="tr-dynamic-dropzone-bar">
                      <button
                        type="button"
                        className="tr-dynamic-pick-btn"
                        onClick={() => addPhotoFileInputRef.current?.click()}
                      >
                        <UploadIcon />
                        <span>
                          {uploadPhotoFiles.length > 0 ? 'Add More Photos' : 'Choose Photos'}
                        </span>
                      </button>
                      {uploadPhotoFiles.length > 0 && (
                        <span
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--primary)',
                            fontWeight: 600,
                          }}
                        >
                          {uploadPhotoFiles.length} file(s) ready to upload
                        </span>
                      )}
                    </div>
                    <span className="tr-form-hint" style={{ margin: 0 }}>
                      Select one or more image files from your device (max 10 MB each).
                    </span>
                    {uploadPhotoFiles.length > 0 && (
                      <div className="tr-dynamic-photo-grid">
                        {uploadPhotoFiles.map((item) => (
                          <div key={item.id} className="tr-dynamic-photo-card">
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="tr-dynamic-photo-thumb"
                            />
                            <button
                              type="button"
                              className="tr-dynamic-photo-remove"
                              onClick={() => handleRemoveUploadPhotoFile(item.id)}
                              title="Remove file"
                              aria-label={`Remove ${item.file.name}`}
                            >
                              ×
                            </button>
                            <div
                              style={{
                                fontSize: '11px',
                                color: 'var(--text-light)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={item.file.name}
                            >
                              {item.file.name}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="tr-form-group" style={{ marginBottom: 0 }}>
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
          <div className="tr-modal tr-dynamic-modal small" onClick={(e) => e.stopPropagation()}>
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
          <div className="tr-modal tr-dynamic-modal small" onClick={(e) => e.stopPropagation()}>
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

function FragmentMatrixRow({ row, rIdx, selectedGridPropertyId, onSelect }) {
  return (
    <>
      <span className="tr-matrix-row-label">{row.label}</span>
      {Array.from({ length: GRID_COLS }, (_, colIdx) => {
        const prop = row.items[colIdx];
        if (!prop) {
          return <span key={`empty-${rIdx}-${colIdx}`} aria-hidden="true" />;
        }
        const propId = prop.id ?? prop.property_id ?? rIdx * GRID_COLS + colIdx + 1;
        const statusVal = String(prop.status || 'available').toLowerCase();
        const isSelected =
          selectedGridPropertyId !== null &&
          selectedGridPropertyId !== undefined &&
          Number(selectedGridPropertyId) === Number(propId);
        const hasPhotos = extractPropertyPhotos(prop).length > 0;
        const label = getShortCellLabel(prop, rIdx * GRID_COLS + colIdx);

        return (
          <button
            key={propId}
            type="button"
            className={`tr-matrix-cell ${statusVal} ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelect(propId)}
            title={`${prop.title_no || `PR-${propId}`} · ${prop.location || '—'} · ${statusVal}`}
          >
            {hasPhotos && <span className="tr-matrix-cell-photo-dot" aria-hidden="true" />}
            <span>{label}</span>
          </button>
        );
      })}
    </>
  );
}