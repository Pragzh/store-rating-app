import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { parseSortParams } from '../validators/schemas.js';

export async function getOwnerDashboard(req, res, next) {
  try {
    const { storeId = '' } = req.query;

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
         END AS average_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1
       GROUP BY s.id
       ORDER BY s.name ASC`,
      [req.user.id]
    );

    const stores = storeRows.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      address: s.address,
      ratingCount: s.rating_count,
      averageRating: s.average_rating,
    }));

    const params = [req.user.id];
    const conditions = ['s.owner_id = $1'];

    if (typeof storeId === 'string' && storeId.trim()) {
      const parsedStoreId = Number(storeId);
      if (!Number.isInteger(parsedStoreId) || parsedStoreId <= 0) {
        throw new AppError('Invalid storeId filter.', 400);
      }
      params.push(parsedStoreId);
      conditions.push(`s.id = $${params.length}`);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const { rows: summaryRows } = await query(
      `SELECT
         COUNT(r.id)::int AS total_ratings,
         CASE
           WHEN COUNT(r.id) > 0 THEN ROUND(AVG(r.rating)::numeric, 2)::float
           ELSE NULL
         END AS average_rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       ${whereClause}`,
      params
    );

    const { rows: breakdownRows } = await query(
      `SELECT r.rating, COUNT(*)::int AS count
       FROM ratings r
       INNER JOIN stores s ON s.id = r.store_id
       ${whereClause}
       GROUP BY r.rating
       ORDER BY r.rating DESC`,
      params
    );

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of breakdownRows) {
      distribution[row.rating] = row.count;
    }

    const { sortColumn, sortOrder } = parseSortParams(
      req.query,
      {
        name: 'u.name',
        email: 'u.email',
        address: 'u.address',
        rating: 'r.rating',
        storeName: 's.name',
        updatedAt: 'r.updated_at',
      },
      'updatedAt',
      'desc'
    );

    const { rows: raterRows } = await query(
      `SELECT
         r.id AS rating_id,
         r.rating,
         r.created_at,
         r.updated_at,
         s.id AS store_id,
         s.name AS store_name,
         u.id AS user_id,
         u.name AS user_name,
         u.email AS user_email,
         u.address AS user_address
       FROM ratings r
       INNER JOIN stores s ON s.id = r.store_id
       INNER JOIN users u ON u.id = r.user_id
       ${whereClause}
       ORDER BY ${sortColumn} ${sortOrder}, r.id ASC`,
      params
    );

    return res.json({
      stores,
      averageRating: summaryRows[0].average_rating,
      totalRatings: summaryRows[0].total_ratings,
      distribution,
      ratings: raterRows.map((row) => ({
        id: row.rating_id,
        rating: row.rating,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        storeId: row.store_id,
        storeName: row.store_name,
        userId: row.user_id,
        userName: row.user_name,
        userEmail: row.user_email,
        userAddress: row.user_address,
      })),
    });
  } catch (err) {
    return next(err);
  }
}
