const crypto = require('crypto');
const QRCode = require('qrcode');
const pool = require('../config/db');
const httpError = require('../utils/httpError');

async function listBikes(filters = {}) {
  const { status, station_id } = filters;
  const conditions = [];
  const values = [];

  if (status !== undefined) {
    if (!['available', 'in_use', 'maintenance'].includes(status)) {
      throw httpError(400, 'Invalid bike status');
    }

    values.push(status);
    conditions.push(`b.status = $${values.length}`);
  }

  if (station_id !== undefined) {
    if (
      typeof station_id !== 'string' ||
      !/^[1-9]\d*$/.test(station_id) ||
      Number(station_id) > 2147483647
    ) {
      throw httpError(400, 'Station ID must be a positive 32-bit integer');
    }

    values.push(Number(station_id));
    conditions.push(`b.station_id = $${values.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const result = await pool.query(
    `SELECT b.bike_id, b.status, b.is_locked, b.station_id,
            s.name AS station_name,
            b.latitude, b.longitude, b.location_updated_at
     FROM bikes b
     LEFT JOIN stations s ON s.station_id = b.station_id
     ${where}
     ORDER BY b.bike_id`,
    values
  );

  return result.rows;
}

async function createBike(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { station_id } = input;

  if (
    !Number.isInteger(station_id) ||
    station_id <= 0 ||
    station_id > 2147483647
  ) {
    throw httpError(400, 'Station ID must be a positive 32-bit integer');
  }

  const qrPayload = crypto.randomUUID();
  const qrImage = await QRCode.toDataURL(qrPayload);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const stationResult = await client.query(
      `SELECT station_id, capacity, latitude, longitude
       FROM stations
       WHERE station_id = $1
       FOR UPDATE`,
      [station_id]
    );

    if (stationResult.rowCount === 0) {
      throw httpError(404, 'Station not found');
    }

    const station = stationResult.rows[0];

    const countResult = await client.query(
      `SELECT COUNT(*)::INTEGER AS total
       FROM bikes
       WHERE station_id = $1`,
      [station_id]
    );

    if (countResult.rows[0].total >= station.capacity) {
      throw httpError(409, 'Station is full');
    }

    const result = await client.query(
      `INSERT INTO bikes
         (qr_code, status, is_locked, station_id,
          latitude, longitude, location_updated_at)
       VALUES ($1, 'available', TRUE, $2, $3, $4, NOW())
       RETURNING bike_id, status, is_locked, station_id,
                 latitude, longitude, location_updated_at`,
      [
        qrPayload,
        station_id,
        station.latitude,
        station.longitude
      ]
    );

    await client.query('COMMIT');

    return {
      ...result.rows[0],
      qr_payload: qrPayload,
      qr_image: qrImage
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function updateBikeStatus(bikeId, input) {
  if (
    typeof bikeId !== 'string' ||
    !/^[1-9]\d*$/.test(bikeId) ||
    Number(bikeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid bike ID');
  }

  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    !['available', 'maintenance'].includes(input.status)
  ) {
    throw httpError(400, 'Status must be available or maintenance');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bikeResult = await client.query(
      `SELECT bike_id, status, station_id
       FROM bikes
       WHERE bike_id = $1
       FOR UPDATE`,
      [Number(bikeId)]
    );

    if (bikeResult.rowCount === 0) {
      throw httpError(404, 'Bike not found');
    }

    const bike = bikeResult.rows[0];

    const activeRental = await client.query(
      `SELECT rental_id
       FROM rentals
       WHERE bike_id = $1 AND status = 'active'`,
      [Number(bikeId)]
    );

    if (bike.status === 'in_use' || activeRental.rowCount > 0) {
      throw httpError(409, 'Cannot change status during an active rental');
    }

    if (input.status === 'available') {
      if (bike.station_id === null) {
        throw httpError(
          409,
          'An available bike must be assigned to a station'
        );
      }

      const maintenance = await client.query(
        `SELECT 1
         FROM maintenance_records
         WHERE bike_id = $1 AND completed_at IS NULL`,
        [Number(bikeId)]
      );

      if (maintenance.rowCount > 0) {
        throw httpError(
          409,
          'Complete the open maintenance record first'
        );
      }
    }

    const result = await client.query(
      `UPDATE bikes
       SET status = $2, is_locked = TRUE
       WHERE bike_id = $1
       RETURNING bike_id, status, is_locked, station_id`,
      [Number(bikeId), input.status]
    );

    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getLockStatus(bikeId) {
  if (
    typeof bikeId !== 'string' ||
    !/^[1-9]\d*$/.test(bikeId) ||
    Number(bikeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid bike ID');
  }

  const result = await pool.query(
    `SELECT bike_id, is_locked, status
     FROM bikes
     WHERE bike_id = $1`,
    [Number(bikeId)]
  );

  if (result.rowCount === 0) {
    throw httpError(404, 'Bike not found');
  }

  const bike = result.rows[0];

  return {
    bike_id: bike.bike_id,
    is_locked: bike.is_locked,
    lock_state: bike.is_locked ? 'locked' : 'unlocked',
    status: bike.status
  };
}

async function updateBikeLocation(bikeId, input) {
  if (
    typeof bikeId !== 'string' ||
    !/^[1-9]\d*$/.test(bikeId) ||
    Number(bikeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid bike ID');
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { latitude, longitude } = input;

  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw httpError(400, 'Latitude must be a number between -90 and 90');
  }

  if (
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw httpError(400, 'Longitude must be a number between -180 and 180');
  }

  const result = await pool.query(
    `UPDATE bikes
     SET latitude = $1,
         longitude = $2,
         location_updated_at = NOW()
     WHERE bike_id = $3
     RETURNING bike_id, latitude, longitude, location_updated_at`,
    [latitude, longitude, Number(bikeId)]
  );

  if (result.rowCount === 0) {
    throw httpError(404, 'Bike not found');
  }

  return result.rows[0];
}

async function getBikeLocation(bikeId) {
  if (
    typeof bikeId !== 'string' ||
    !/^[1-9]\d*$/.test(bikeId) ||
    Number(bikeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid bike ID');
  }

  const result = await pool.query(
    `SELECT bike_id, latitude, longitude, location_updated_at
     FROM bikes
     WHERE bike_id = $1`,
    [Number(bikeId)]
  );

  if (result.rowCount === 0) {
    throw httpError(404, 'Bike not found');
  }

  return result.rows[0];
}

module.exports = {
  listBikes,
  createBike,
  updateBikeStatus,
  getLockStatus,
  updateBikeLocation,
  getBikeLocation
};