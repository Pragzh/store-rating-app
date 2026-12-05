import { useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge, StarRatingInput } from '../components/StarRating.jsx';

export function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const [editingStoreId, setEditingStoreId] = useState(null);
  const [draftRating, setDraftRating] = useState(0);
  const [savingStoreId, setSavingStoreId] = useState(null);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/stores', {
        params: {
          name: nameFilter,
          address: addressFilter,
          sortBy,
          sortOrder,
        },
      });
      setStores(data.stores);
    } catch (err) {
      setError(err.message || 'Failed to load stores.');
    } finally {
      setLoading(false);
    }
  }, [nameFilter, addressFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleSort = (col, order) => {
    setSortBy(col);
    setSortOrder(order);
  };

  const startEditing = (store) => {
    setEditingStoreId(store.id);
    setDraftRating(store.userRating || 5);
    setFeedback('');
    setError('');
  };

  const saveRating = async (store) => {
    if (!draftRating || draftRating < 1 || draftRating > 5) {
      setError('Please select a rating between 1 and 5.');
      return;
    }

    setSavingStoreId(store.id);
    setError('');
    try {
      const method = store.userRating ? 'PUT' : 'POST';
      const result = await apiRequest(`/stores/${store.id}/rating`, {
        method,
        body: { rating: draftRating },
      });

      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? {
                ...s,
                userRating: result.userRating,
                overallRating: result.overallRating,
                ratingCount: result.ratingCount,
              }
            : s
        )
      );
      setEditingStoreId(null);
      setFeedback(
        `${store.userRating ? 'Updated' : 'Submitted'} ${result.userRating}-star rating for ${
          store.name
        }.`
      );
    } catch (err) {
      setError(err.message || 'Could not save rating.');
    } finally {
      setSavingStoreId(null);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      render: (row) => (
        <div className="entity-cell">
          <span className="entity-monogram" aria-hidden="true">
            {row.name?.[0]?.toUpperCase() || 'S'}
          </span>
          <span style={{ fontWeight: 600 }}>{row.name}</span>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
    },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortable: true,
      render: (row) => <RatingBadge rating={row.overallRating} count={row.ratingCount} />,
    },
    {
      key: 'userRating',
      label: 'Your Submitted Rating',
      sortable: true,
      render: (row) =>
        row.userRating ? (
          <RatingBadge rating={row.userRating} />
        ) : (
          <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Not submitted</span>
        ),
    },
    {
      key: 'actions',
      label: 'Submit / Modify Rating',
      sortable: false,
      render: (row) => {
        const isEditing = editingStoreId === row.id;
        if (isEditing) {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <StarRatingInput
                value={draftRating}
                onChange={setDraftRating}
                disabled={savingStoreId === row.id}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={savingStoreId === row.id}
                onClick={() => saveRating(row)}
              >
                {savingStoreId === row.id ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={savingStoreId === row.id}
                onClick={() => setEditingStoreId(null)}
              >
                Cancel
              </button>
            </div>
          );
        }

        return (
          <button
            type="button"
            className={`btn btn-sm ${row.userRating ? 'btn-secondary' : 'btn-primary'}`}
            onClick={() => startEditing(row)}
          >
            {row.userRating ? 'Modify Rating' : 'Submit Rating'}
          </button>
        );
      },
    },
  ];

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <div className="page-kicker">Store Directory</div>
          <h1 className="page-title">Registered Stores</h1>
          <p className="page-subtitle">
            Browse local storefronts, search by name or address, and submit or refine your 1–5 star ratings.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <section className="card">
        <div className="filters-bar">
          <div className="form-group">
            <label className="form-label" htmlFor="filter-store-name">
              Search by Store Name
            </label>
            <input
              id="filter-store-name"
              type="text"
              className="input"
              placeholder="e.g. FreshMart..."
              value={nameFilter}
              onChange={(e) => setNameFilter(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-store-address">
              Search by Address
            </label>
            <input
              id="filter-store-address"
              type="text"
              className="input"
              placeholder="e.g. Indiranagar, Bengaluru..."
              value={addressFilter}
              onChange={(e) => setAddressFilter(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-ink"
              onClick={fetchStores}
              title="Refresh list"
            >
              <Search size={15} />
              <span>Search</span>
            </button>
            {(nameFilter || addressFilter) && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setNameFilter('');
                  setAddressFilter('');
                }}
              >
                <X size={15} />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <SortableTable
          columns={columns}
          data={stores}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          loading={loading}
          emptyMessage="No stores match your search criteria."
        />
      </section>
    </main>
  );
}
