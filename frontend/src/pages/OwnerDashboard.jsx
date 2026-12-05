import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Star, Store } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';

export function OwnerDashboard() {
  const [data, setData] = useState({
    stores: [],
    averageRating: null,
    totalRatings: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    ratings: [],
  });
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/owner/dashboard', {
        params: {
          storeId: selectedStoreId,
          sortBy,
          sortOrder,
        },
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load store owner dashboard.');
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, sortBy, sortOrder]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleSort = (col, order) => {
    setSortBy(col);
    setSortOrder(order);
  };

  const columns = [
    {
      key: 'name',
      label: 'User Name',
      sortable: true,
      render: (row) => (
        <div className="entity-cell">
          <span className="entity-monogram" aria-hidden="true">
            {row.userName?.[0]?.toUpperCase() || 'U'}
          </span>
          <span style={{ fontWeight: 600 }}>{row.userName}</span>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (row) => row.userEmail,
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      render: (row) => row.userAddress,
    },
    {
      key: 'storeName',
      label: 'Store',
      sortable: true,
      render: (row) => row.storeName,
    },
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortable: true,
      render: (row) => <RatingBadge rating={row.rating} />,
    },
    {
      key: 'updatedAt',
      label: 'Last Updated',
      sortable: true,
      render: (row) => new Date(row.updatedAt).toLocaleDateString(),
    },
  ];

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <div className="page-kicker">Proprietor Portal</div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">
            Monitor your store&apos;s average rating and view customers who submitted ratings.
          </p>
        </div>

        {data.stores.length > 1 && (
          <div className="form-group" style={{ minWidth: 250 }}>
            <label className="form-label" htmlFor="owner-store-filter">
              Filter by Owned Store
            </label>
            <select
              id="owner-store-filter"
              className="select"
              value={selectedStoreId}
              onChange={(e) => setSelectedStoreId(e.target.value)}
            >
              <option value="">All My Stores ({data.stores.length})</option>
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="ledger-strip">
        <div className="ledger-cell ledger-cell-accent">
          <div className="stat-label">Average Store Rating</div>
          <div className="stat-value-row">
            <div className="stat-value">
              {data.averageRating !== null ? `${data.averageRating} / 5` : 'N/A'}
            </div>
            <Star size={20} fill="#E5A024" color="#E5A024" />
          </div>
          <div className="stat-caption">Across selected storefront(s)</div>
        </div>

        <div className="ledger-cell">
          <div className="stat-label">Total Ratings Received</div>
          <div className="stat-value-row">
            <div className="stat-value">{data.totalRatings}</div>
            <MessageSquare size={20} color="var(--text-light)" />
          </div>
          <div className="stat-caption">Verified customer scores</div>
        </div>

        <div className="ledger-cell">
          <div className="stat-label">Managed Stores</div>
          <div className="stat-value-row">
            <div className="stat-value">{data.stores.length}</div>
            <Store size={20} color="var(--text-light)" />
          </div>
          <div className="stat-caption">Assigned to your account</div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div className="card card-body">
          <h2 style={{ margin: '0 0 0.9rem', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            Rating Distribution
          </h2>
          {[5, 4, 3, 2, 1].map((star) => {
            const count = data.distribution?.[star] || 0;
            const pct = data.totalRatings > 0 ? Math.round((count / data.totalRatings) * 100) : 0;
            return (
              <div className="dist-row" key={star}>
                <span style={{ width: 42, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                  {star} ★
                </span>
                <div className="dist-bar-bg">
                  <div className="dist-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span
                  style={{
                    width: 42,
                    textAlign: 'right',
                    color: 'var(--text-light)',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        <div className="card card-body">
          <h2 style={{ margin: '0 0 0.9rem', fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
            Your Store(s)
          </h2>
          {data.stores.length === 0 ? (
            <p style={{ color: 'var(--text-light)', margin: 0 }}>
              No stores have been assigned to your account yet.
            </p>
          ) : (
            <div className="form-stack" style={{ gap: '0.75rem' }}>
              {data.stores.map((s) => (
                <div
                  key={s.id}
                  style={{
                    padding: '0.85rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    background: '#fcfaf6',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-light)' }}>
                      {s.address}
                    </div>
                  </div>
                  <RatingBadge rating={s.averageRating} count={s.ratingCount} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="card">
        <div
          style={{
            padding: '1.05rem 1.35rem',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
            Users Who Rated Your Store
          </h2>
        </div>

        <SortableTable
          columns={columns}
          data={data.ratings}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          loading={loading}
          emptyMessage="No users have submitted ratings for your store yet."
        />
      </section>
    </main>
  );
}
