const pool = require('../config/db');
const httpError = require('../utils/httpError');

async function getProfile(userId) {
  const result = await pool.query(
    `SELECT user_id, email, full_name, phone_number, role,
            giu_affiliation, student_discount_verified, created_at
     FROM users
     WHERE user_id = $1`,
    [userId]
  );

  if (result.rowCount === 0) {
    throw httpError(404, 'User not found');
  }

  return result.rows[0];
}

async function updateProfile(userId, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const keys = Object.keys(input);
  const allowed = ['full_name', 'phone_number'];

  if (keys.length === 0 || keys.some((key) => !allowed.includes(key))) {
    throw httpError(400, 'Only full_name and phone_number can be updated');
  }

  if (
    input.full_name !== undefined &&
    (
      typeof input.full_name !== 'string' ||
      input.full_name.trim().length === 0 ||
      input.full_name.trim().length > 100
    )
  ) {
    throw httpError(400, 'Full name must contain 1 to 100 characters');
  }

  if (
    input.phone_number !== undefined &&
    input.phone_number !== null &&
    (
      typeof input.phone_number !== 'string' ||
      input.phone_number.trim().length > 30
    )
  ) {
    throw httpError(400, 'Phone number must be null or a string of at most 30 characters');
  }

  const hasName = Object.hasOwn(input, 'full_name');
  const hasPhone = Object.hasOwn(input, 'phone_number');

  const result = await pool.query(
    `UPDATE users
     SET full_name = CASE WHEN $2 THEN $3 ELSE full_name END,
         phone_number = CASE WHEN $4 THEN $5 ELSE phone_number END
     WHERE user_id = $1
     RETURNING user_id, email, full_name, phone_number, role,
               giu_affiliation, student_discount_verified, created_at`,
    [
      userId,
      hasName,
      hasName ? input.full_name.trim() : null,
      hasPhone,
      hasPhone ? input.phone_number?.trim() || null : null
    ]
  );

  if (result.rowCount === 0) {
    throw httpError(404, 'User not found');
  }

  return result.rows[0];
}

async function getStats(userId) {
  await getProfile(userId);

  const result = await pool.query(
    `SELECT COUNT(*)::INTEGER AS completed_rentals,
            COALESCE(SUM(distance_km), 0)::DOUBLE PRECISION AS distance_km,
            COALESCE(SUM(co2_saved_g), 0)::DOUBLE PRECISION AS co2_saved_g,
            COALESCE(SUM(calories_burned), 0)::DOUBLE PRECISION AS calories_burned
     FROM rentals
     WHERE user_id = $1 AND status = 'completed'`,
    [userId]
  );

  return result.rows[0];
}

module.exports = { getProfile, updateProfile, getStats };