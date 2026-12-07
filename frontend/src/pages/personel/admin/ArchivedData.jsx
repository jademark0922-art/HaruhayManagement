// src/pages/admin/ArchivedData.jsx
import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../../../api/axiosClient';
import { ARCHIVE_TABS, extractRows, getApiError } from '../../../utils/adminHelpers';

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export default function ArchivedData() {
  const [archiveTab, setArchiveTab] = useState('properties');
  const [archivedRows, setArchivedRows] = useState([]);
  const [loadingArchive, setLoadingArchive] = useState(true);
  const [busyArchiveKey, setBusyArchiveKey] = useState('');
  const [archiveError, setArchiveError] = useState('');
  const [archiveSuccess, setArchiveSuccess] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);

  const loadArchivedTab = useCallback(async (tabKey) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === tabKey);
    if (!cfg) return;
    setLoadingArchive(true);
    setArchiveError('');
    try {
      const { data } = await axiosClient.get(cfg.listUrl);
      setArchivedRows(extractRows(data));
    } catch (err) {
      setArchiveError(getApiError(err, `Failed to load archived ${cfg.label.toLowerCase()}.`));
      setArchivedRows([]);
    } finally {
      setLoadingArchive(false);
    }
  }, []);

  useEffect(() => {
    loadArchivedTab(archiveTab);
  }, [archiveTab, loadArchivedTab]);

  const getRecordId = (row) =>
    row?.id ?? row?.sale_id ?? row?.agent_id ?? row?.property_id ?? row?.client_id ?? row?.staff_id;

  const handleRestoreArchived = async (row) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === archiveTab);
    const id = getRecordId(row);
    if (!cfg || id == null) return;

    setArchiveError('');
    setArchiveSuccess('');
    setBusyArchiveKey(`restore-${id}`);
    try {
      if (archiveTab === 'sales') {
        await axiosClient.put('/sales/restore', { sale_id: id });
      } else if (cfg.restoreUrl) {
        await axiosClient.put(cfg.restoreUrl(id));
      }
      setArchiveSuccess(`Restored ${cfg.label.slice(0, -1).toLowerCase()} #${id}.`);
      await loadArchivedTab(archiveTab);
    } catch (err) {
      setArchiveError(getApiError(err, 'Failed to restore record.'));
    } finally {
      setBusyArchiveKey('');
    }
  };

  const handlePermanentDelete = (row) => {
    const cfg = ARCHIVE_TABS.find((t) => t.key === archiveTab);
    const id = getRecordId(row);
    if (!cfg || id == null) return;

    setConfirmModal({
      title: 'Permanently Delete Record',
      message: `Permanently delete this archived ${cfg.label.slice(0, -1).toLowerCase()} (ID: ${id})? This cannot be undone.`,
      onConfirm: async () => {
        setArchiveError('');
        setArchiveSuccess('');
        setBusyArchiveKey(`delete-${id}`);
        try {
          await axiosClient.delete(cfg.deleteUrl(id));
          setArchiveSuccess(`Permanently deleted record #${id}.`);
          await loadArchivedTab(archiveTab);
        } catch (err) {
          setArchiveError(
            getApiError(err, 'Cannot delete record because it may still be in use.')
          );
        } finally {
          setBusyArchiveKey('');
        }
      },
    });
  };

  return (
    <>
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Admin Workspace</div>
          <h1 className="ad-title">Archived Data</h1>
        </div>
        <button
          type="button"
          className="ad-btn-outline"
          onClick={() => loadArchivedTab(archiveTab)}
          disabled={loadingArchive}
        >
          {loadingArchive ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="ad-section-card" aria-label="Archived Data">
        <div className="ad-subtabs" role="tablist">
          {ARCHIVE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={archiveTab === t.key}
              className={`ad-subtab${archiveTab === t.key ? ' active' : ''}`}
              onClick={() => {
                setArchiveSuccess('');
                setArchiveTab(t.key);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {archiveSuccess && (
          <div className="ad-banner success" role="status">
            {archiveSuccess}
          </div>
        )}
        {archiveError && (
          <div className="ad-banner error" role="alert">
            {archiveError}
          </div>
        )}

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Details</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingArchive ? (
                <tr>
                  <td colSpan="3" className="ad-empty">
                    Loading archived records…
                  </td>
                </tr>
              ) : archivedRows.length === 0 ? (
                <tr>
                  <td colSpan="3" className="ad-empty">
                    No archived records found.
                  </td>
                </tr>
              ) : (
                archivedRows.map((row, idx) => {
                  const id = getRecordId(row) ?? idx;
                  const label =
                    row.name ||
                    row.title_no ||
                    row.title ||
                    row.full_name ||
                    row.client_name ||
                    `Record #${id}`;
                  const isRestoring = busyArchiveKey === `restore-${id}`;
                  const isDeleting = busyArchiveKey === `delete-${id}`;
                  return (
                    <tr key={id}>
                      <td>{id}</td>
                      <td style={{ fontWeight: 600 }}>{label}</td>
                      <td>
                        <div className="ad-btn-group">
                          <button
                            type="button"
                            className="ad-btn-outline"
                            disabled={isRestoring || isDeleting}
                            onClick={() => handleRestoreArchived(row)}
                          >
                            {isRestoring ? 'Restoring…' : 'Restore'}
                          </button>
                          <button
                            type="button"
                            className="ad-btn-danger"
                            disabled={isRestoring || isDeleting}
                            onClick={() => handlePermanentDelete(row)}
                          >
                            {isDeleting ? 'Deleting…' : 'Delete'}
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
      </section>

      {confirmModal && (
        <div className="ad-modal-overlay" onClick={() => setConfirmModal(null)}>
          <div className="ad-modal small" onClick={(e) => e.stopPropagation()}>
            <div className="ad-modal-header">
              <h2 className="ad-modal-title">{confirmModal.title}</h2>
              <button type="button" className="ad-modal-close" onClick={() => setConfirmModal(null)}>
                <CloseIcon />
              </button>
            </div>
            <div className="ad-modal-body">
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, color: 'var(--text-dark)' }}>
                {confirmModal.message}
              </p>
            </div>
            <div className="ad-modal-footer">
              <button type="button" className="ad-btn-outline" onClick={() => setConfirmModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="ad-btn-danger"
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await action();
                }}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}