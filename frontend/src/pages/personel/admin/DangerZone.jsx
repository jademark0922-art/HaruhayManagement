// src/pages/admin/AdminDangerZone.jsx
import { useState } from 'react';
import axiosClient from '../../../api/axiosClient';
import { getApiError } from '../../../utils/adminHelpers';

export default function AdminDangerZone() {
  const [dangerConfirmText, setDangerConfirmText] = useState('');
  const [purging, setPurging] = useState(false);
  const [purgeError, setPurgeError] = useState('');
  const [purgeResult, setPurgeResult] = useState(null);

  const handlePurgeArchive = async (e) => {
    e.preventDefault();
    if (dangerConfirmText !== 'DELETE') return;

    setPurgeError('');
    setPurgeResult(null);
    setPurging(true);
    try {
      const { data } = await axiosClient.post('/admin/purge-archive', {
        confirm: 'DELETE',
      });
      setPurgeResult(data);
      setDangerConfirmText('');
    } catch (err) {
      setPurgeError(getApiError(err, 'Failed to purge archive.'));
    } finally {
      setPurging(false);
    }
  };

  return (
    <>
      <header className="ad-header">
        <div>
          <div className="ad-subtitle">Admin Workspace</div>
          <h1 className="ad-title" style={{ color: '#b91c1c' }}>
            Danger Zone — Purge Archive
          </h1>
        </div>
      </header>

      <section
        className="ad-section-card"
        style={{ borderColor: '#fecaca' }}
        aria-label="Danger Zone"
      >
        <p style={{ marginTop: 0, fontSize: 14, color: '#4b5563' }}>
          This permanently deletes archived records that are no longer referenced. Type{' '}
          <strong>DELETE</strong> to enable purging.
        </p>

        <form onSubmit={handlePurgeArchive}>
          <div className="ad-purge-box">
            <input
              type="text"
              className="ad-input"
              style={{ flex: 1, maxWidth: 280 }}
              placeholder='Type "DELETE"'
              value={dangerConfirmText}
              onChange={(e) => setDangerConfirmText(e.target.value)}
              disabled={purging}
            />
            <button
              type="submit"
              className="ad-btn-purge"
              disabled={dangerConfirmText !== 'DELETE' || purging}
            >
              {purging ? 'Purging…' : 'Purge Archive'}
            </button>
          </div>
        </form>

        {purgeError && (
          <div className="ad-banner error" style={{ marginTop: 16 }} role="alert">
            {purgeError}
          </div>
        )}

        {purgeResult && (
          <div style={{ marginTop: 16 }}>
            <div className="ad-banner success">
              {purgeResult.message || 'Archive purge complete.'}
            </div>
            <div className="ad-purge-summary">
              <div className="ad-summary-card">
                <strong>Deleted</strong>
                {purgeResult.summary?.deleted &&
                Object.keys(purgeResult.summary.deleted).length > 0 ? (
                  <ul>
                    {Object.entries(purgeResult.summary.deleted).map(([k, v]) => (
                      <li key={k}>
                        {k}: {String(v)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ marginTop: 6, color: '#6b7280' }}>None</div>
                )}
              </div>

              <div className="ad-summary-card">
                <strong>Kept Because Still in Use</strong>
                {purgeResult.summary?.kept_because_still_in_use &&
                Object.keys(purgeResult.summary.kept_because_still_in_use).length > 0 ? (
                  <ul>
                    {Object.entries(purgeResult.summary.kept_because_still_in_use).map(
                      ([k, v]) => (
                        <li key={k}>
                          {k}: {String(v)}
                        </li>
                      )
                    )}
                  </ul>
                ) : (
                  <div style={{ marginTop: 6, color: '#6b7280' }}>None</div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}