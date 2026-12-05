const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const httpError = require('../utils/httpError');

function validateCredentials(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { email, password } = input;

  if (
    typeof email !== 'string' ||
    email.trim().length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw httpError(400, 'A valid email is required');
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw httpError(400, 'Password must be at least 8 characters and at most 72 bytes');
  }

  return { email: email.trim().toLowerCase(), password };
}

async function register(input) {
  const { email, password } = validateCredentials(input);
  const { giu_affiliation, phone_number, role } = input;

  if (role !== undefined && role !== 'rider') {
    throw httpError(400, 'Public registration only creates riders');
  }

  if (!['student', 'staff'].includes(giu_affiliation)) {
    throw httpError(400, 'GIU affiliation must be student or staff');
  }

  if (
    phone_number !== undefined &&
    (typeof phone_number !== 'string' || phone_number.trim().length > 30)
  ) {
    throw httpError(400, 'Phone number must be a string of at most 30 characters');
  }

  const existing = await pool.query(
    'SELECT user_id FROM users WHERE LOWER(email) = $1',
    [email]
  );

  if (existing.rowCount > 0) {
    throw httpError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await pool.query(
      `INSERT INTO users
         (email, password_hash, role, giu_affiliation, phone_number)
       VALUES ($1, $2, 'rider', $3, $4)
       RETURNING user_id, email, role, giu_affiliation, phone_number`,
      [email, passwordHash, giu_affiliation, phone_number?.trim() || null]
    );

    return result.rows[0];
  } catch (error) {
    if (error.code === '23505') {
      throw httpError(409, 'Email is already registered');
    }
    throw error;
  }
}

async function login(input) {
  const { email, password } = validateCredentials(input);

  const result = await pool.query(
    `SELECT user_id, email, password_hash, role
     FROM users WHERE LOWER(email) = $1`,
    [email]
  );

  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw httpError(401, 'Incorrect email or password');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw httpError(500, 'Authentication is not configured');
  }

  const token = jwt.sign(
    { role: user.role },
    secret,
    {
      algorithm: 'HS256',
      subject: String(user.user_id),
      expiresIn: '1h'
    }
  );

  return {
    token,
    user: {
      user_id: user.user_id,
      email: user.email,
      role: user.role
    }
  };
}

module.exports = { register, login };