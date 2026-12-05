import bcrypt from 'bcryptjs';
import { pool, query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  VALID_ROLES,
  parseSortParams,
  validateStorePayload,
  validateUserPayload,
} from '../validators/schemas.js';

export async function getDashboardStats(_req, res, next) {
  try {
    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS total_users,
        (SELECT COUNT(*)::int FROM stores) AS total_stores,
        (SELECT COUNT(*)::int FROM ratings) AS total_ratings
    `);

    const row = rows[0];
    return res.json({
      totalUsers: row.total_users,
      totalStores: row.total_stores,
      totalRatings: row.total_ratings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const { name, email, password, address, role = 'USER' } = req.body ?? {};
    const errors = validateUserPayload(
      { name, email, password, address, role },
      { requireRole: true }
    );
    if (errors) {
      throw new AppError('Validation failed.', 400, errors);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), passwordHash, address.trim(), role]
    );

    const created = rows[0];
    return res.status(201).json({
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        address: created.address,
        role: created.role,
        createdAt: created.created_at,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { name = '', email = '', address = '', role = '' } = req.query;
    const conditions = [];
    const params = [];

    if (typeof name === 'string' && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`u.name ILIKE $${params.length}`);
    }
    if (typeof email === 'string' && email.trim()) {
      params.push(`%${email.trim()}%`);
      conditions.push(`u.email ILIKE $${params.length}`);
    }
    if (typeof address === 'string' && address.trim()) {
      params.push(`%${address.trim()}%`);
      conditions.push(`u.address ILIKE $${params.length}`);
    }
    if (typeof role === 'string' && role.trim()) {
      const normalizedRole = role.trim().toUpperCase();
      if (!VALID_ROLES.includes(normalizedRole)) {
        throw new AppError(`Invalid role filter. Must be one of: ${VALID_ROLES.join(', ')}`, 400);
      }
      params.push(normalizedRole);
      conditions.push(`u.role = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { sortColumn, sortOrder } = parseSortParams(
      req.query,
      {
        name: 'u.name',
        email: 'u.email',
        address: 'u.address',
        role: 'u.role',
        rating: 'COALESCE(AVG(r.rating), 0)',
        createdAt: 'u.created_at',
      },
      'name',
      'asc'
    );

    const sql = `
      SELECT
        u.id,
        u.name,
        u.email,
        u.address,
        u.role,
        u.created_at,
        COUNT(DISTINCT s.id)::int AS store_count,
        COUNT(r.id)::int AS rating_count,
        CASE
          WHEN u.role = 'STORE_OWNER' AND COUNT(r.id) > 0
            THEN ROUND(AVG(r.rating)::numeric, 2)::float
          ELSE NULL
        END AS store_rating
      FROM users u
      LEFT JOIN stores s ON s.owner_id = u.id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY u.id
      ORDER BY ${sortColumn} ${sortOrder}, u.id ASC
    `;

    const { rows } = await query(sql, params);
    return res.json({
      users: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        address: row.address,
        role: row.role,
        createdAt: row.created_at,
        storeCount: row.store_count,
        ratingCount: row.rating_count,
        storeRating: row.store_rating,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getUserById(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError('Invalid user ID.', 400);
    }

    const { rows: userRows } = await query(
      `SELECT id, name, email, address, role, created_at
       FROM users
       WHERE id = $1`,
      [userId]
    );

    if (userRows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const userRow = userRows[0];
    let storeRating = null;
    let ratingCount = 0;
    let stores = [];

    if (userRow.role === 'STORE_OWNER') {
      const { rows: storeRows } = await query(
        `SELECT
           s.id,
           s.name,
           s.email,
           s.address,
           COUNT(r.id)::int AS rating_count,
           CASE
             WHEN COUNT(r.id) > 0 THEN ROUND(AVG(r.rating)::numeric, 2)::float
             ELSE NULL
           END AS rating
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1
         GROUP BY s.id
         ORDER BY s.name ASC`,
        [userId]
      );

      stores = storeRows.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        address: s.address,
        ratingCount: s.rating_count,
        rating: s.rating,
      }));

      const { rows: aggRows } = await query(
        `SELECT
           COUNT(r.id)::int AS rating_count,
           CASE
             WHEN COUNT(r.id) > 0 THEN ROUND(AVG(r.rating)::numeric, 2)::float
             ELSE NULL
           END AS store_rating
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_id = $1`,
        [userId]
      );
      storeRating = aggRows[0].store_rating;
      ratingCount = aggRows[0].rating_count;
    }

    return res.json({
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        address: userRow.address,
        role: userRow.role,
        createdAt: userRow.created_at,
        storeRating,
        ratingCount,
        stores,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createStore(req, res, next) {
  const client = await pool.connect();
  try {
    const { name, email, address, ownerId = null, newOwner = null } = req.body ?? {};
    const storeErrors = validateStorePayload({ name, email, address });
    if (storeErrors) {
      throw new AppError('Validation failed.', 400, storeErrors);
    }

    if (ownerId && newOwner) {
      throw new AppError('Provide either an existing ownerId or newOwner, not both.', 400);
    }

    if (newOwner) {
      const ownerErrors = validateUserPayload(
        { ...newOwner, role: 'STORE_OWNER' },
        { requireRole: true }
      );
      if (ownerErrors) {
        const prefixedErrors = Object.fromEntries(
          Object.entries(ownerErrors).map(([k, v]) => [`newOwner.${k}`, v])
        );
        throw new AppError('Store owner validation failed.', 400, prefixedErrors);
      }
    }

    await client.query('BEGIN');

    let resolvedOwnerId = null;

    if (ownerId !== null && ownerId !== undefined && ownerId !== '') {
      const parsedOwnerId = Number(ownerId);
      if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
        throw new AppError('Invalid ownerId.', 400, { ownerId: 'Invalid store owner selected.' });
      }
      const { rows: ownerRows } = await client.query(
        'SELECT id, role FROM users WHERE id = $1',
        [parsedOwnerId]
      );
      if (ownerRows.length === 0 || ownerRows[0].role !== 'STORE_OWNER') {
        throw new AppError('Selected user must exist and have the STORE_OWNER role.', 400, {
          ownerId: 'Selected user must have the Store Owner role.',
        });
      }
      resolvedOwnerId = parsedOwnerId;
    } else if (newOwner) {
      const passwordHash = await bcrypt.hash(newOwner.password, 10);
      const { rows: insertedOwner } = await client.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, 'STORE_OWNER')
         RETURNING id`,
        [
          newOwner.name.trim(),
          newOwner.email.trim().toLowerCase(),
          passwordHash,
          newOwner.address.trim(),
        ]
      );
      resolvedOwnerId = insertedOwner[0].id;
    }

    const { rows: storeRows } = await client.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id, created_at`,
      [name.trim(), email.trim().toLowerCase(), address.trim(), resolvedOwnerId]
    );

    await client.query('COMMIT');

    const store = storeRows[0];
    return res.status(201).json({
      store: {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address,
        ownerId: store.owner_id,
        rating: null,
        ratingCount: 0,
        createdAt: store.created_at,
      },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

export async function listStores(req, res, next) {
  try {
    const { name = '', email = '', address = '' } = req.query;
    const conditions = [];
    const params = [];

    if (typeof name === 'string' && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
    }
    if (typeof email === 'string' && email.trim()) {
      params.push(`%${email.trim()}%`);
      conditions.push(`s.email ILIKE $${params.length}`);
    }
    if (typeof address === 'string' && address.trim()) {
      params.push(`%${address.trim()}%`);
      conditions.push(`s.address ILIKE $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { sortColumn, sortOrder } = parseSortParams(
      req.query,
      {
        name: 's.name',
        email: 's.email',
        address: 's.address',
        rating: 'COALESCE(AVG(r.rating), 0)',
        createdAt: 's.created_at',
      },
      'name',
      'asc'
    );

    const sql = `
      SELECT
        s.id,
        s.name,
        s.email,
        s.address,
        s.owner_id,
        u.name AS owner_name,
        u.email AS owner_email,
        s.created_at,
        COUNT(r.id)::int AS rating_count,
        CASE
          WHEN COUNT(r.id) > 0 THEN ROUND(AVG(r.rating)::numeric, 2)::float
          ELSE NULL
        END AS rating
      FROM stores s
      LEFT JOIN users u ON u.id = s.owner_id
      LEFT JOIN ratings r ON r.store_id = s.id
      ${whereClause}
      GROUP BY s.id, u.name, u.email
      ORDER BY ${sortColumn} ${sortOrder}, s.id ASC
    `;

    const { rows } = await query(sql, params);
    return res.json({
      stores: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        address: row.address,
        ownerId: row.owner_id,
        ownerName: row.owner_name,
        ownerEmail: row.owner_email,
        ratingCount: row.rating_count,
        rating: row.rating,
        createdAt: row.created_at,
      })),
    });
  } catch (err) {
    return next(err);
  }
}
