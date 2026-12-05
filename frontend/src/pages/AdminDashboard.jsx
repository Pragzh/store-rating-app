import { useCallback, useEffect, useState } from 'react';
import { Eye, Plus, Star, Store, Users, X } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { RoleBadge } from '../components/RoleBadge.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';
import { AddStoreModal } from '../components/admin/AddStoreModal.jsx';
import { AddUserModal } from '../components/admin/AddUserModal.jsx';
import { UserDetailsModal } from '../components/admin/UserDetailsModal.jsx';

export function AdminDashboard() {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [activeTab, setActiveTab] = useState('stores');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [storeSort, setStoreSort] = useState({ sortBy: 'name', sortOrder: 'asc' });

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userFilters, setUserFilters] = useState({ name: '', email: '', address: '', role: '' });
  const [userSort, setUserSort] = useState({ sortBy: 'name', sortOrder: 'asc' });
  const [storeOwners, setStoreOwners] = useState([]);

  const [addUserOpen, setAddUserOpen] = useState(false);
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/dashboard');
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard stats.');
    }
  }, []);

  const fetchStoreOwners = useCallback(async () => {
    try {
      const data = await apiRequest('/admin/users', {
        params: { role: 'STORE_OWNER', sortBy: 'name', sortOrder: 'asc' },
      });
      setStoreOwners(data.users);
    } catch {
      // handled in main loaders
    }
  }, []);

  const fetchStores = useCallback(async () => {
    setStoresLoading(true);
    try {
      const data = await apiRequest('/admin/stores', {
        params: { ...storeFilters, ...storeSort },
      });
      setStores(data.stores);
    } catch (err) {
      setError(err.message || 'Failed to load stores.');
    } finally {
      setStoresLoading(false);
    }
  }, [storeFilters, storeSort]);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const data = await apiRequest('/admin/users', {
        params: { ...userFilters, ...userSort },
      });
      setUsers(data.users);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [userFilters, userSort]);

  useEffect(() => {
    fetchStats();
    fetchStoreOwners();
  }, [fetchStats, fetchStoreOwners]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUserCreated = (createdUser) => {
    setNotice(`User "${createdUser.name}" added successfully.`);
    fetchStats();
    fetchUsers();
    if (createdUser.role === 'STORE_OWNER') {
      fetchStoreOwners();
    }
  };

  const handleStoreCreated = (createdStore) => {
    setNotice(`Store "${createdStore.name}" added successfully.`);
    fetchStats();
    fetchStores();
    fetchUsers();
    fetchStoreOwners();
  };

  const storeColumns = [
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
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'ownerName',
      label: 'Store Owner',
      sortable: false,
      render: (row) =>
        row.ownerName ? (
          <span>{row.ownerName}</span>
        ) : (
          <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Unassigned</span>
        ),
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      render: (row) => <RatingBadge rating={row.rating} count={row.ratingCount} />,
    },
  ];

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <div className="entity-cell">
          <span className="entity-monogram" aria-hidden="true">
            {row.name?.[0]?.toUpperCase() || 'U'}
          </span>
          <span style={{ fontWeight: 600 }}>{row.name}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'address', label: 'Address', sortable: true },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (row) => <RoleBadge role={row.role} />,
    },
    {
      key: 'rating',
      label: 'Owner Rating',
      sortable: true,
      render: (row) =>
        row.role === 'STORE_OWNER' ? (
          <RatingBadge rating={row.storeRating} count={row.ratingCount} />
        ) : (
          <span style={{ color: 'var(--text-light)' }}>—</span>
        ),
    },
    {
      key: 'actions',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setSelectedUserId(row.id)}
        >
          <Eye size={14} />
          <span>View</span>
        </button>
      ),
    },
  ];

  const hasStoreFilters = Boolean(
    storeFilters.name || storeFilters.email || storeFilters.address
  );
  const hasUserFilters = Boolean(
    userFilters.name || userFilters.email || userFilters.address || userFilters.role
  );

  return (
    <main className="container">
      <div className="page-header">
        <div>
          <div className="page-kicker">Platform Control</div>
          <h1 className="page-title">System Administrator Dashboard</h1>
          <p className="page-subtitle">
            Manage stores, normal users, store owners, and platform-wide ratings.
          </p>
        </div>

        <div className="header-buttons">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setAddUserOpen(true)}
          >
            <Plus size={16} />
            <span>Add User</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setAddStoreOpen(true)}
          >
            <Plus size={16} />
            <span>Add Store</span>
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="ledger-strip">
        <div className="ledger-cell">
          <div className="stat-label">Total Users</div>
          <div className="stat-value-row">
            <div className="stat-value">{stats.totalUsers}</div>
            <Users size={20} color="var(--text-light)" />
          </div>
          <div className="stat-caption">Admins, owners & shoppers</div>
        </div>

        <div className="ledger-cell">
          <div className="stat-label">Total Stores</div>
          <div className="stat-value-row">
            <div className="stat-value">{stats.totalStores}</div>
            <Store size={20} color="var(--text-light)" />
          </div>
          <div className="stat-caption">Active registered storefronts</div>
        </div>

        <div className="ledger-cell ledger-cell-accent">
          <div className="stat-label">Submitted Ratings</div>
          <div className="stat-value-row">
            <div className="stat-value">{stats.totalRatings}</div>
            <Star size={20} fill="#E5A024" color="#E5A024" />
          </div>
          <div className="stat-caption">Verified 1–5 star reviews</div>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'stores' ? 'active' : ''}`}
          onClick={() => setActiveTab('stores')}
        >
          <Store size={15} />
          <span>Stores ({stores.length})</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <Users size={15} />
          <span>Users ({users.length})</span>
        </button>
      </div>

      {activeTab === 'stores' && (
        <section className="card">
          <div className="filters-bar">
            <div className="form-group">
              <label className="form-label" htmlFor="admin-store-name">
                Filter by Name
              </label>
              <input
                id="admin-store-name"
                type="text"
                className="input"
                placeholder="Store name..."
                value={storeFilters.name}
                onChange={(e) => setStoreFilters((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-store-email">
                Filter by Email
              </label>
              <input
                id="admin-store-email"
                type="text"
                className="input"
                placeholder="Store email..."
                value={storeFilters.email}
                onChange={(e) => setStoreFilters((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-store-address">
                Filter by Address
              </label>
              <input
                id="admin-store-address"
                type="text"
                className="input"
                placeholder="Store address..."
                value={storeFilters.address}
                onChange={(e) => setStoreFilters((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            {hasStoreFilters && (
              <div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setStoreFilters({ name: '', email: '', address: '' })}
                >
                  <X size={15} />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>

          <SortableTable
            columns={storeColumns}
            data={stores}
            sortBy={storeSort.sortBy}
            sortOrder={storeSort.sortOrder}
            onSort={(sortBy, sortOrder) => setStoreSort({ sortBy, sortOrder })}
            loading={storesLoading}
            emptyMessage="No stores match the current filters."
          />
        </section>
      )}

      {activeTab === 'users' && (
        <section className="card">
          <div className="filters-bar">
            <div className="form-group">
              <label className="form-label" htmlFor="admin-user-name">
                Filter by Name
              </label>
              <input
                id="admin-user-name"
                type="text"
                className="input"
                placeholder="User name..."
                value={userFilters.name}
                onChange={(e) => setUserFilters((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-user-email">
                Filter by Email
              </label>
              <input
                id="admin-user-email"
                type="text"
                className="input"
                placeholder="User email..."
                value={userFilters.email}
                onChange={(e) => setUserFilters((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-user-address">
                Filter by Address
              </label>
              <input
                id="admin-user-address"
                type="text"
                className="input"
                placeholder="User address..."
                value={userFilters.address}
                onChange={(e) => setUserFilters((p) => ({ ...p, address: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-user-role">
                Filter by Role
              </label>
              <select
                id="admin-user-role"
                className="select"
                value={userFilters.role}
                onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="">All Roles</option>
                <option value="USER">Normal User</option>
                <option value="ADMIN">System Admin</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>
            {hasUserFilters && (
              <div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() =>
                    setUserFilters({ name: '', email: '', address: '', role: '' })
                  }
                >
                  <X size={15} />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>

          <SortableTable
            columns={userColumns}
            data={users}
            sortBy={userSort.sortBy}
            sortOrder={userSort.sortOrder}
            onSort={(sortBy, sortOrder) => setUserSort({ sortBy, sortOrder })}
            loading={usersLoading}
            emptyMessage="No users match the current filters."
          />
        </section>
      )}

      <AddUserModal
        isOpen={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        onCreated={handleUserCreated}
      />

      <AddStoreModal
        isOpen={addStoreOpen}
        onClose={() => setAddStoreOpen(false)}
        storeOwners={storeOwners}
        onCreated={handleStoreCreated}
      />

      <UserDetailsModal
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />
    </main>
  );
}
