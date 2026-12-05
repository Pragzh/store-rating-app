import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';
import { initializeSchema } from './init.js';

export async function seedDatabase() {
  await initializeSchema();

  const passwordHash = await bcrypt.hash('Password@123', 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: existingUsers } = await client.query('SELECT COUNT(*)::int AS count FROM users');
    if (existingUsers[0].count > 0) {
      await client.query('COMMIT');
      return { skipped: true };
    }

    const usersToInsert = [
      {
        name: 'System Administrator Account',
        email: 'admin@storerate.com',
        address: '100 Central Plaza, Suite 400, Bengaluru, Karnataka 560001',
        role: 'ADMIN',
      },
      {
        name: 'Vikram Malhotra Store Owner',
        email: 'owner.freshmart@storerate.com',
        address: '24 MG Road, Indiranagar, Bengaluru, Karnataka 560038',
        role: 'STORE_OWNER',
      },
      {
        name: 'Meera Nair Coffee Proprietor',
        email: 'owner.artisan@storerate.com',
        address: '88 Church Street, Shanthala Nagar, Bengaluru, Karnataka 560001',
        role: 'STORE_OWNER',
      },
      {
        name: 'Aarav Sharma Regular User',
        email: 'aarav.user@storerate.com',
        address: '412 Koramangala 4th Block, Bengaluru, Karnataka 560034',
        role: 'USER',
      },
      {
        name: 'Priya Patel Platform Member',
        email: 'priya.user@storerate.com',
        address: '77 Jayanagar 3rd Block East, Bengaluru, Karnataka 560011',
        role: 'USER',
      },
    ];

    const insertedUsers = {};
    for (const u of usersToInsert) {
      const { rows } = await client.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, role`,
        [u.name, u.email, passwordHash, u.address, u.role]
      );
      insertedUsers[u.email] = rows[0];
    }

    const storesToInsert = [
      {
        name: 'FreshMart Organic Superstore',
        email: 'contact@freshmart-organic.com',
        address: '12 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
        ownerId: insertedUsers['owner.freshmart@storerate.com'].id,
      },
      {
        name: 'Artisan Roast Coffee Roasters',
        email: 'hello@artisanroast.com',
        address: '88 Church Street, Central Business District, Bengaluru 560001',
        ownerId: insertedUsers['owner.artisan@storerate.com'].id,
      },
      {
        name: 'TechHaven Electronics Emporium',
        email: 'support@techhaven-electronics.com',
        address: '215 Brigade Road, Ashok Nagar, Bengaluru, Karnataka 560025',
        ownerId: insertedUsers['owner.freshmart@storerate.com'].id,
      },
    ];

    const insertedStores = [];
    for (const s of storesToInsert) {
      const { rows } = await client.query(
        `INSERT INTO stores (name, email, address, owner_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name`,
        [s.name, s.email, s.address, s.ownerId]
      );
      insertedStores.push(rows[0]);
    }

    const aaravId = insertedUsers['aarav.user@storerate.com'].id;
    const priyaId = insertedUsers['priya.user@storerate.com'].id;

    const ratingsToInsert = [
      { userId: aaravId, storeId: insertedStores[0].id, rating: 5 },
      { userId: priyaId, storeId: insertedStores[0].id, rating: 4 },
      { userId: aaravId, storeId: insertedStores[1].id, rating: 4 },
      { userId: priyaId, storeId: insertedStores[2].id, rating: 3 },
    ];

    for (const r of ratingsToInsert) {
      await client.query(
        `INSERT INTO ratings (user_id, store_id, rating)
         VALUES ($1, $2, $3)`,
        [r.userId, r.storeId, r.rating]
      );
    }

    await client.query('COMMIT');
    return { skipped: false };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDatabase()
    .then((res) => {
      console.log(res.skipped ? 'Database already seeded; skipped.' : 'Database seeded successfully.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      process.exit(1);
    });
}
