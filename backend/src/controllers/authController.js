import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  validateEmail,
  validatePassword,
  validateUserPayload,
} from '../validators/schemas.js';

function signToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function signup(req, res, next) {
  try {
    const { name, email, password, address } = req.body ?? {};
    const errors = validateUserPayload({ name, email, password, address });
    if (errors) {
      throw new AppError('Validation failed.', 400, errors);
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedAddress = address.trim();
    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, 'USER')
       RETURNING id, name, email, address, role, created_at`,
      [normalizedName, normalizedEmail, passwordHash, normalizedAddress]
    );

    const user = sanitizeUser(rows[0]);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    const emailErr = validateEmail(email);
    if (emailErr || typeof password !== 'string' || password.length === 0) {
      throw new AppError('Valid email and password are required.', 400);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query(
      `SELECT id, name, email, password_hash, address, role, created_at
       FROM users
       WHERE email = $1`,
      [normalizedEmail]
    );

    if (rows.length === 0) {
      throw new AppError('Invalid email or password.', 401);
    }

    const userRow = rows[0];
    const isMatch = await bcrypt.compare(password, userRow.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user);

    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: req.user });
}

export async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body ?? {};

    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      throw new AppError('Current password is required.', 400, {
        currentPassword: 'Current password is required.',
      });
    }

    const newPasswordErr = validatePassword(newPassword, 'New password');
    if (newPasswordErr) {
      throw new AppError('Validation failed.', 400, { newPassword: newPasswordErr });
    }

    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (rows.length === 0) {
      throw new AppError('User not found.', 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!isMatch) {
      throw new AppError('Current password is incorrect.', 400, {
        currentPassword: 'Current password is incorrect.',
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}
