import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { parseSortParams, validateRating } from '../validators/schemas.js';

export async function listStoresForUser(req, res, next) {
  try {
    const { search = '', name = '', address = '' } = req.query;
    const params = [req.user.id];
    const conditions = [];

    if (typeof search === 'string' && search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(s.name ILIKE $${params.length} OR s.address ILIKE $${params.length})`);
    }
    if (typeof name === 'string' && name.trim()) {
      params.push(`%${name.trim()}%`);
      conditions.push(`s.name ILIKE $${params.length}`);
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
        address: 's.address',
        overallRating: 'COALESCE(AVG(r.rating), 0)',
        userRating: 'COALESCE(ur.rating, 0)',
      },
      'name',
      'asc'
    );

    const sql = `
      SELECT
        s.id,
        s.name,
        s.address,
        COUNT(r.id)::int AS rating_count,
        CASE
          WHEN COUNT(r.id) > 0 THEN ROUND(AVG(r.rating)::numeric, 2)::float
          ELSE NULL
        END AS overall_rating,
        ur.rating AS user_rating,
        ur.updated_at AS user_rating_updated_at
      FROM stores s
      LEFT JOIN ratings r ON r.store_id = s.id
      LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
      ${whereClause}
      GROUP BY s.id, ur.rating, ur.updated_at
      ORDER BY ${sortColumn} ${sortOrder}, s.id ASC
    `;

    const { rows } = await query(sql, params);
    return res.json({
      stores: rows.map((row) => ({
        id: row.id,
        name: row.name,
        address: row.address,
        ratingCount: row.rating_count,
        overallRating: row.overall_rating,
        userRating: row.user_rating ?? null,
        userRatingUpdatedAt: row.user_rating_updated_at ?? null,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function upsertStoreRating(req, res, next) {
  try {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      throw new AppError('Invalid store ID.', 400);
    }

    const { rating } = req.body ?? {};
    const ratingErr = validateRating(rating);
    if (ratingErr) {
      throw new AppError(ratingErr, 400, { rating: ratingErr });
    }

    const { rows: storeCheck } = await query('SELECT id FROM stores WHERE id = $1', [storeId]);
    if (storeCheck.length === 0) {
      throw new AppError('Store not found.', 404);
    }

    const numericRating = Number(rating);
    await query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()`,
      [req.user.id, storeId, numericRating]
    );

    const { rows: aggRows } = await query(
      `SELECT
         COUNT(id)::int AS rating_count,
         ROUND(AVG(rating)::numeric, 2)::float AS overall_rating
       FROM ratings
       WHERE store_id = $1`,
      [storeId]
    );

    return res.json({
      message: 'Rating saved successfully.',
      storeId,
      userRating: numericRating,
      overallRating: aggRows[0].overall_rating,
      ratingCount: aggRows[0].rating_count,
    });
  } catch (err) {
    return next(err);
  }
}
