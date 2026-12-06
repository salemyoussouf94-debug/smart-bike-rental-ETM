const pool = require('../config/db');
const httpError = require('../utils/httpError');

async function createReport(userId, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { description, bike_id } = input;

  if (
    typeof description !== 'string' ||
    description.trim().length === 0 ||
    description.trim().length > 5000
  ) {
    throw httpError(
      400,
      'Description must contain between 1 and 5000 characters'
    );
  }

  const bikeId = bike_id === undefined || bike_id === null
    ? null
    : bike_id;

  if (
    bikeId !== null &&
    (
      !Number.isInteger(bikeId) ||
      bikeId <= 0 ||
      bikeId > 2147483647
    )
  ) {
    throw httpError(
      400,
      'Bike ID must be a positive 32-bit integer'
    );
  }

  try {
    const result = await pool.query(
      `INSERT INTO reports (
         user_id, bike_id, description,
         status, created_at
       )
       SELECT $1, $2, $3, 'submitted', clock_timestamp()
       WHERE $2::integer IS NULL
          OR EXISTS (
            SELECT 1
            FROM bikes
            WHERE bike_id = $2
          )
       RETURNING report_id, user_id, bike_id,
                 description, status,
                 reviewed_by, created_at`,
      [userId, bikeId, description.trim()]
    );

    if (result.rowCount === 0) {
      throw httpError(404, 'Bike not found');
    }

    return result.rows[0];
  } catch (error) {
    if (
      error.code === '23503' &&
      error.constraint === 'reports_bike_id_fkey'
    ) {
      throw httpError(404, 'Bike not found');
    }

    throw error;
  }
}

async function listReports(filters = {}) {
  const { status, bike_id } = filters;
  const conditions = [];
  const values = [];

  if (status !== undefined) {
    if (!['submitted', 'reviewed', 'resolved'].includes(status)) {
      throw httpError(400, 'Invalid report status');
    }

    values.push(status);
    conditions.push(`r.status = $${values.length}`);
  }

  if (bike_id !== undefined) {
    if (
      typeof bike_id !== 'string' ||
      !/^[1-9]\d*$/.test(bike_id) ||
      Number(bike_id) > 2147483647
    ) {
      throw httpError(
        400,
        'Bike ID must be a positive 32-bit integer'
      );
    }

    values.push(Number(bike_id));
    conditions.push(`r.bike_id = $${values.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const result = await pool.query(
    `SELECT r.report_id, r.user_id,
            u.email AS reporter_email,
            r.bike_id, r.description, r.status,
            r.reviewed_by, r.created_at
     FROM reports r
     JOIN users u ON u.user_id = r.user_id
     ${where}
     ORDER BY r.created_at DESC, r.report_id DESC`,
    values
  );

  return result.rows;
}

module.exports = {
  createReport,
  listReports
};