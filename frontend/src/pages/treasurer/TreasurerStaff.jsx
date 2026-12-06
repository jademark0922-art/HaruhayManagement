// src/pages/treasurer/TreasurerStaff.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import axiosClient from '../../api/axiosClient';
import { extractList, formatApiError } from '../../utils/treasurerHelpers';

// --- ICONS ---
const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
);
const ArchiveIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
);
const EditIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);
const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);

const PAGE_SIZE = 20;

const splitStaffName = (full = '') => {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] || '', lastName: '' };
  const lastName = parts.pop();
  return { firstName: parts.join(' '), lastName };
};

const matchesStaffQuery = (staff, rawQuery) => {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const idVal = staff.id ?? staff.staff_id ?? '';
  const idCode = `st-${String(idVal).padStart(4, '0')}`;
  const nameVal = staff.full_name || staff.name || '';
  const posVal = staff.position || staff.role || '';
  return (
    idCode.includes(q) ||
    String(idVal).toLowerCase().includes(q) ||
    String(nameVal).toLowerCase().includes(q) ||
    String(posVal).toLowerCase().includes(q) ||
    String(staff.contact_no || '').toLowerCase().includes(q)
  );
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

function StaffFormModal({ editingStaff, onClose, onSaved, onError }) {
  const initialName = useMemo(
    () => splitStaffName(editingStaff?.full_name || editingStaff?.name || ''),
    [editingStaff]
  );

  const [firstName, setFirstName] = useState(initialName.firstName);
  const [lastName, setLastName] = useState(initialName.lastName);
  const [position, setPosition] = useState(
    editingStaff?.position || editingStaff?.role || ''
  );
  const [contactNo, setContactNo] = useState(editingStaff?.contact_no || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    const trimmedPosition = position.trim();
    const trimmedContact = contactNo.trim();

    if (!fullName) {
      onError('Validation Error', 'First name or last name is required.');
      return;
    }

    const payload = {
      full_name: fullName,
      position: trimmedPosition,
      role: trimmedPosition,
      contact_no: trimmedContact,
    };

    setSubmitting(true);
    try {
      if (editingStaff) {
        const staffId = editingStaff.id ?? editingStaff.staff_id;
        if (!staffId) {
          onError('Error Updating Staff', 'Missing staff ID for update.');
          return;
        }

        const bodyWithId = {
          ...payload,
          id: staffId,
          staff_id: staffId,
        };

        try {
          await axiosClient.put(`/staff/${staffId}`, bodyWithId);
        } catch (err) {
          if (err?.response?.status === 404 || err?.response?.status === 405) {
            await axiosClient.put('/staff', bodyWithId);
          } else {
            throw err;
          }
        }
      } else {
        await axiosClient.post('/staff', payload);
      }

      await onSaved();
    } catch (err) {
      onError('Error Saving Staff', formatApiError(err, 'Unable to save staff.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tr-modal-overlay" onClick={onClose}>
      <div className="tr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tr-modal-header">
          <h2 className="tr-modal-title">{editingStaff ? 'Edit Staff' : 'Add Staff'}</h2>
          <button type="button" className="tr-modal-close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="tr-modal-body">
            <div className="tr-form-two-col">
              <div className="tr-form-group">
                <label className="tr-form-label" htmlFor="staff-first-name">
                  First Name
                </label>
                <input
                  id="staff-first-name"
                  type="text"
                  name="first_name"
                  required
                  className="tr-form-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div className="tr-form-group">
                <label className="tr-form-label" htmlFor="staff-last-name">
                  Last Name
                </label>
                <input
                  id="staff-last-name"
                  type="text"
                  name="last_name"
                  required
                  className="tr-form-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>
            <div className="tr-form-group">
              <label className="tr-form-label" htmlFor="staff-position">
                Position
              </label>
              <input
                id="staff-position"
                type="text"
                name="position"
                required
                className="tr-form-input"
                placeholder="e.g. Accountant, Liaison"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
              />
            </div>
            <div className="tr-form-group">
              <label className="tr-form-label" htmlFor="staff-contact-no">
                Contact No.
              </label>
              <input
                id="staff-contact-no"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                name="contact_no"
                className="tr-form-input"
                placeholder="e.g. 09123456789"
                value={contactNo}
                onChange={(e) => setContactNo(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>
          <div className="tr-modal-footer">
            <button type="button" className="tr-btn-outline" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="tr-btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TreasurerStaff() {
  const [staffList, setStaffList] = useState([]);
  const [archivedStaff, setArchivedStaff] = useState([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [archivedStaffSearch, setArchivedStaffSearch] = useState('');

  const [staffPage, setStaffPage] = useState(1);
  const [archivedStaffPage, setArchivedStaffPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalType, setModalType] = useState(null); // 'staff' | 'archived_staff'
  const [editingStaff, setEditingStaff] = useState(null);
  const [noticeModal, setNoticeModal] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);

  const showNotice = (title, message) => setNoticeModal({ title, message });
  const askConfirm = (title, message, onConfirm, confirmLabel = 'Confirm') => {
    setConfirmModal({ title, message, onConfirm, confirmLabel });
  };

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [staffRes, archStaffRes] = await Promise.all([
        axiosClient.get('/staff'),
        axiosClient.get('/staff/archived').catch(() => ({ data: [] })),
      ]);
      setStaffList(extractList(staffRes));
      setArchivedStaff(extractList(archStaffRes));
    } catch (err) {
      setError(formatApiError(err, 'Failed to load staff records.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  useEffect(() => {
    setStaffPage(1);
  }, [staffSearch]);

  useEffect(() => {
    setArchivedStaffPage(1);
  }, [archivedStaffSearch]);

  const closeModal = () => {
    setModalType(null);
    setEditingStaff(null);
    setArchivedStaffSearch('');
  };

  const filteredStaff = useMemo(
    () => staffList.filter((s) => matchesStaffQuery(s, staffSearch)),
    [staffList, staffSearch]
  );

  const filteredArchivedStaff = useMemo(
    () => archivedStaff.filter((s) => matchesStaffQuery(s, archivedStaffSearch)),
    [archivedStaff, archivedStaffSearch]
  );

  const paginatedStaff = usePagination(filteredStaff, staffPage, setStaffPage);
  const paginatedArchivedStaff = usePagination(
    filteredArchivedStaff,
    archivedStaffPage,
    setArchivedStaffPage
  );

  const handleArchiveStaff = (staff) => {
    const staffId = staff.id ?? staff.staff_id;
    const label = staff.full_name || staff.name || `Staff #${staffId}`;
    askConfirm(
      'Archive Staff Member',
      `Are you sure you want to archive ${label}?`,
      async () => {
        try {
          await axiosClient.put(`/staff/${staffId}/archive`);
          await fetchStaff();
          showNotice('Staff Archived', `${label} has been archived.`);
        } catch (err) {
          showNotice('Archive Failed', formatApiError(err, 'Unable to archive staff member.'));
        }
      },
      'Archive'
    );
  };

  const handleRestoreStaff = async (staffId) => {
    try {
      await axiosClient
        .put(`/staff/${staffId}/restore`)
        .catch(() => axiosClient.put('/staff/restore', { staff_id: staffId }));
      await fetchStaff();
      showNotice('Staff Restored', 'Staff member has been restored to active directory.');
    } catch (err) {
      showNotice('Restore Failed', formatApiError(err, 'Unable to restore staff member.'));
    }
  };

  const modalKey = editingStaff
    ? `edit-${editingStaff.id ?? editingStaff.staff_id ?? 'staff'}`
    : 'create-staff';

  return (
    <div>
      <header className="tr-header">
        <div className="tr-subtitle">Team &amp; Personnel</div>
        <h1 className="tr-title">Staff Management</h1>
      </header>

      <div className="tr-panel-card">
        {error && (
          <div className="tr-error-banner" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div className="tr-section-title">
          <span>Staff Directory</span>
          <div className="tr-btn-group">
            <button
              type="button"
              className="tr-btn-primary"
              onClick={() => {
                setEditingStaff(null);
                setModalType('staff');
              }}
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
              onClick={() => {
                setArchivedStaffSearch('');
                setArchivedStaffPage(1);
                setModalType('archived_staff');
              }}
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
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>
                    Loading...
                  </td>
                </tr>
              ) : paginatedStaff.pageItems.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center' }}>
                    No staff records found.
                  </td>
                </tr>
              ) : (
                paginatedStaff.pageItems.map((s) => {
                  const staffId = s.id ?? s.staff_id;
                  return (
                    <tr key={staffId}>
                      <td>ST-{String(staffId).padStart(4, '0')}</td>
                      <td style={{ fontWeight: 600 }}>{s.full_name || s.name || '—'}</td>
                      <td>{s.position || s.role || '—'}</td>
                      <td>{s.contact_no || '—'}</td>
                      <td>
                        <div className="tr-btn-group">
                          <button
                            type="button"
                            className="tr-btn-neutral"
                            onClick={() => {
                              setEditingStaff(s);
                              setModalType('staff');
                            }}
                            title="Edit Staff"
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="tr-btn-danger"
                            onClick={() => handleArchiveStaff(s)}
                            title="Archive Staff"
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
          <PaginationBar pagination={paginatedStaff} onPageChange={setStaffPage} label="staff" />
        )}
      </div>

      {/* ADD / EDIT STAFF MODAL */}
      {modalType === 'staff' && (
        <StaffFormModal
          key={modalKey}
          editingStaff={editingStaff}
          onClose={closeModal}
          onSaved={async () => {
            const wasEditing = Boolean(editingStaff);
            closeModal();
            await fetchStaff();
            showNotice(
              'Staff Saved',
              wasEditing ? 'Staff member details have been updated.' : 'Staff member details have been saved.'
            );
          }}
          onError={showNotice}
        />
      )}

      {/* ARCHIVED STAFF MODAL */}
      {modalType === 'archived_staff' && (
        <div className="tr-modal-overlay" onClick={closeModal}>
          <div className="tr-modal wide" onClick={(e) => e.stopPropagation()}>
            <div className="tr-modal-header">
              <h2 className="tr-modal-title">
                Archived Staff ({filteredArchivedStaff.length}
                {archivedStaffSearch.trim() ? ` of ${archivedStaff.length}` : ''})
              </h2>
              <button type="button" className="tr-modal-close" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>
            <div className="tr-modal-body">
              <div className="tr-toolbar tr-archive-modal-toolbar">
                <div className="tr-search-input-wrapper tr-archive-modal-search">
                  <SearchIcon />
                  <input
                    type="text"
                    placeholder="Search archived staff ID, name, position, contact..."
                    value={archivedStaffSearch}
                    onChange={(e) => setArchivedStaffSearch(e.target.value)}
                  />
                  {archivedStaffSearch && (
                    <button
                      type="button"
                      className="tr-clear-search"
                      onClick={() => setArchivedStaffSearch('')}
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
                      <th>Staff ID</th>
                      <th>Full Name</th>
                      <th>Position</th>
                      <th>Contact No.</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedArchivedStaff.pageItems.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center' }}>
                          {archivedStaffSearch.trim()
                            ? 'No matching archived staff found.'
                            : 'No archived staff found.'}
                        </td>
                      </tr>
                    ) : (
                      paginatedArchivedStaff.pageItems.map((s) => {
                        const staffId = s.id ?? s.staff_id;
                        return (
                          <tr key={staffId}>
                            <td>ST-{String(staffId).padStart(4, '0')}</td>
                            <td style={{ fontWeight: 600 }}>
                              {s.full_name || s.name || '—'}
                            </td>
                            <td>{s.position || s.role || '—'}</td>
                            <td>{s.contact_no || '—'}</td>
                            <td>
                              <button
                                type="button"
                                className="tr-btn-outline"
                                onClick={() => handleRestoreStaff(staffId)}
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
                pagination={paginatedArchivedStaff}
                onPageChange={setArchivedStaffPage}
                label="archived staff"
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