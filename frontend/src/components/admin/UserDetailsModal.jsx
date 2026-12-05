import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import { RoleBadge } from '../RoleBadge.jsx';
import { RatingBadge } from '../StarRating.jsx';

export function UserDetailsModal({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    apiRequest(`/admin/users/${userId}`)
      .then((res) => {
        if (!cancelled) setUser(res.user);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load user details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title">User Details</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {loading && <p>Loading user details...</p>}
          {error && <div className="alert alert-error">{error}</div>}
          {!loading && user && (
            <div className="form-stack">
              <div className="detail-grid">
                <span className="detail-key">Name</span>
                <span style={{ fontWeight: 600 }}>{user.name}</span>

                <span className="detail-key">Email</span>
                <span>{user.email}</span>

                <span className="detail-key">Address</span>
                <span>{user.address}</span>

                <span className="detail-key">Role</span>
                <span>
                  <RoleBadge role={user.role} />
                </span>

                {user.role === 'STORE_OWNER' && (
                  <>
                    <span className="detail-key">Store Rating</span>
                    <span>
                      <RatingBadge rating={user.storeRating} count={user.ratingCount} />
                    </span>
                  </>
                )}
              </div>

              {user.role === 'STORE_OWNER' && (
                <div style={{ marginTop: '0.5rem' }}>
                  <h3 style={{ fontSize: '0.95rem', margin: '0 0 0.5rem' }}>
                    Owned Store(s) ({user.stores?.length || 0})
                  </h3>
                  {user.stores && user.stores.length > 0 ? (
                    <div className="form-stack" style={{ gap: '0.5rem' }}>
                      {user.stores.map((s) => (
                        <div
                          key={s.id}
                          style={{
                            padding: '0.65rem 0.85rem',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.75rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.name}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                              {s.address}
                            </div>
                          </div>
                          <RatingBadge rating={s.rating} count={s.ratingCount} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-light)', margin: 0, fontSize: '0.875rem' }}>
                      No stores assigned to this Store Owner yet.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
