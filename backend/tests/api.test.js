import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import app from '../src/app.js';
import { pool, query } from '../src/config/db.js';
import { seedDatabase } from '../src/db/seed.js';

let server;
let baseUrl;
const createdUserEmails = [];
const createdStoreEmails = [];

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { status: res.status, data };
}

test.before(async () => {
  await seedDatabase();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (createdStoreEmails.length > 0) {
    await query('DELETE FROM stores WHERE email = ANY($1)', [createdStoreEmails]);
  }
  if (createdUserEmails.length > 0) {
    await query('DELETE FROM users WHERE email = ANY($1)', [createdUserEmails]);
  }
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('health endpoint reports connected database', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.status, 'ok');
  assert.equal(res.data.database, 'connected');
});

test('signup enforces all PDF form validation rules', async () => {
  const shortName = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Short Name',
      email: 'bad.user@example.com',
      address: '123 Main Street',
      password: 'Password@1',
    },
  });
  assert.equal(shortName.status, 400);
  assert.ok(shortName.data.errors.name);

  const badPassword = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Valid Twenty Character Name',
      email: 'bad.pass@example.com',
      address: '123 Main Street',
      password: 'lowercaseonly1',
    },
  });
  assert.equal(badPassword.status, 400);
  assert.ok(badPassword.data.errors.password);

  const longAddress = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Valid Twenty Character Name',
      email: 'bad.addr@example.com',
      address: 'A'.repeat(401),
      password: 'Password@1',
    },
  });
  assert.equal(longAddress.status, 400);
  assert.ok(longAddress.data.errors.address);

  const badEmail = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Valid Twenty Character Name',
      email: 'not-an-email',
      address: '123 Main Street',
      password: 'Password@1',
    },
  });
  assert.equal(badEmail.status, 400);
  assert.ok(badEmail.data.errors.email);
});

test('full role-based workflow: signup, login, admin, user ratings, owner dashboard, password update', async () => {
  const uniqueSuffix = Date.now();
  const userEmail = `test.normal.${uniqueSuffix}@example.com`;
  createdUserEmails.push(userEmail);

  // 1. Signup Normal User
  const signupRes = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Test Normal User Full Name',
      email: userEmail,
      address: '500 Test Boulevard, Bengaluru',
      password: 'UserPass@123',
    },
  });
  assert.equal(signupRes.status, 201);
  assert.equal(signupRes.data.user.role, 'USER');
  const userToken = signupRes.data.token;

  // Duplicate email fails with 409
  const dupRes = await api('/api/auth/signup', {
    method: 'POST',
    body: {
      name: 'Test Normal User Full Name',
      email: userEmail,
      address: '500 Test Boulevard, Bengaluru',
      password: 'UserPass@123',
    },
  });
  assert.equal(dupRes.status, 409);

  // RBAC check: Normal User cannot access admin or owner routes
  const forbiddenAdmin = await api('/api/admin/dashboard', { token: userToken });
  assert.equal(forbiddenAdmin.status, 403);
  const forbiddenOwner = await api('/api/owner/dashboard', { token: userToken });
  assert.equal(forbiddenOwner.status, 403);

  // 2. Admin login & dashboard
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@storerate.com', password: 'Password@123' },
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.role, 'ADMIN');
  const adminToken = adminLogin.data.token;

  const statsRes = await api('/api/admin/dashboard', { token: adminToken });
  assert.equal(statsRes.status, 200);
  assert.ok(statsRes.data.totalUsers >= 5);
  assert.ok(statsRes.data.totalStores >= 3);
  assert.ok(statsRes.data.totalRatings >= 4);

  // Admin creates a new store with inline Store Owner
  const newOwnerEmail = `test.owner.${uniqueSuffix}@example.com`;
  const newStoreEmail = `test.store.${uniqueSuffix}@example.com`;
  createdUserEmails.push(newOwnerEmail);
  createdStoreEmails.push(newStoreEmail);

  const createStoreRes = await api('/api/admin/stores', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Test Boutique Bookshop Store',
      email: newStoreEmail,
      address: '42 Residency Road, Bengaluru',
      newOwner: {
        name: 'Test Store Owner Full Name',
        email: newOwnerEmail,
        address: '42 Residency Road, Bengaluru',
        password: 'OwnerPass@123',
      },
    },
  });
  assert.equal(createStoreRes.status, 201);
  const createdStoreId = createStoreRes.data.store.id;
  const createdOwnerId = createStoreRes.data.store.ownerId;

  // Admin filters users by role and sorts descending
  const filteredUsers = await api(
    '/api/admin/users?role=STORE_OWNER&sortBy=name&sortOrder=desc',
    { token: adminToken }
  );
  assert.equal(filteredUsers.status, 200);
  assert.ok(filteredUsers.data.users.every((u) => u.role === 'STORE_OWNER'));

  // 3. Normal User searches for the new store and submits + modifies a rating
  const searchStores = await api('/api/stores?search=Boutique&sortBy=name&sortOrder=asc', {
    token: userToken,
  });
  assert.equal(searchStores.status, 200);
  assert.equal(searchStores.data.stores.length, 1);
  assert.equal(searchStores.data.stores[0].id, createdStoreId);
  assert.equal(searchStores.data.stores[0].userRating, null);

  // Invalid rating (6) rejected
  const badRating = await api(`/api/stores/${createdStoreId}/rating`, {
    method: 'POST',
    token: userToken,
    body: { rating: 6 },
  });
  assert.equal(badRating.status, 400);

  // Submit rating 4
  const submitRating = await api(`/api/stores/${createdStoreId}/rating`, {
    method: 'POST',
    token: userToken,
    body: { rating: 4 },
  });
  assert.equal(submitRating.status, 200);
  assert.equal(submitRating.data.userRating, 4);
  assert.equal(submitRating.data.overallRating, 4);

  // Modify rating to 5
  const modifyRating = await api(`/api/stores/${createdStoreId}/rating`, {
    method: 'PUT',
    token: userToken,
    body: { rating: 5 },
  });
  assert.equal(modifyRating.status, 200);
  assert.equal(modifyRating.data.userRating, 5);
  assert.equal(modifyRating.data.overallRating, 5);

  // Admin views Store Owner details and sees their Rating = 5
  const ownerDetailRes = await api(`/api/admin/users/${createdOwnerId}`, { token: adminToken });
  assert.equal(ownerDetailRes.status, 200);
  assert.equal(ownerDetailRes.data.user.storeRating, 5);
  assert.equal(ownerDetailRes.data.user.stores.length, 1);

  // 4. Store Owner logs in and views dashboard
  const ownerLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: newOwnerEmail, password: 'OwnerPass@123' },
  });
  assert.equal(ownerLogin.status, 200);
  assert.equal(ownerLogin.data.user.role, 'STORE_OWNER');
  const ownerToken = ownerLogin.data.token;

  const ownerDash = await api('/api/owner/dashboard?sortBy=rating&sortOrder=desc', {
    token: ownerToken,
  });
  assert.equal(ownerDash.status, 200);
  assert.equal(ownerDash.data.averageRating, 5);
  assert.equal(ownerDash.data.totalRatings, 1);
  assert.equal(ownerDash.data.ratings[0].userEmail, userEmail);

  // 5. Normal User updates password and logs in with new password
  const updatePassRes = await api('/api/auth/password', {
    method: 'PATCH',
    token: userToken,
    body: {
      currentPassword: 'UserPass@123',
      newPassword: 'NewUserPass@456',
    },
  });
  assert.equal(updatePassRes.status, 200);

  const reLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: userEmail, password: 'NewUserPass@456' },
  });
  assert.equal(reLogin.status, 200);
});
