const crypto = require('crypto');
const QRCode = require('qrcode');

const pool = require('../config/db');
const httpError = require('../utils/httpError');
const { distanceKm } = require('../utils/rideMetrics');

function validateBikeId(bikeId) {
  if (
    typeof bikeId !== 'string' ||
    !/^[1-9]\d*$/.test(bikeId) ||
    Number(bikeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid bike ID');
  }

  return Number(bikeId);
}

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
      throw httpError(
        400,
        'Station ID must be a positive 32-bit integer'
      );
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
    throw httpError(
      400,
      'Station ID must be a positive 32-bit integer'
    );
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
      `INSERT INTO bikes (
         qr_code, status, is_locked, station_id,
         latitude, longitude, location_updated_at
       )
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
  const id = validateBikeId(bikeId);

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { status } = input;

  if (!['available', 'maintenance'].includes(status)) {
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
      [id]
    );

    if (bikeResult.rowCount === 0) {
      throw httpError(404, 'Bike not found');
    }

    const bike = bikeResult.rows[0];

    const activeRentalResult = await client.query(
      `SELECT rental_id
       FROM rentals
       WHERE bike_id = $1
         AND status = 'active'
       LIMIT 1`,
      [id]
    );

    if (
      bike.status === 'in_use' ||
      activeRentalResult.rowCount > 0
    ) {
      throw httpError(
        409,
        'Cannot change the status of a bike with an active rental'
      );
    }

    if (status === 'available') {
      if (bike.station_id === null) {
        throw httpError(
          409,
          'Bike must be assigned to a station before becoming available'
        );
      }

      const maintenanceResult = await client.query(
        `SELECT 1
         FROM maintenance_records
         WHERE bike_id = $1
           AND completed_at IS NULL
         LIMIT 1`,
        [id]
      );

      if (maintenanceResult.rowCount > 0) {
        throw httpError(
          409,
          'Bike has an open maintenance record'
        );
      }
    }

    const result = await client.query(
      `UPDATE bikes
       SET status = $1,
           is_locked = TRUE
       WHERE bike_id = $2
       RETURNING bike_id, status, is_locked, station_id`,
      [status, id]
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
  const id = validateBikeId(bikeId);

  const result = await pool.query(
    `SELECT bike_id, is_locked, status
     FROM bikes
     WHERE bike_id = $1`,
    [id]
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
  const id = validateBikeId(bikeId);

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
    throw httpError(
      400,
      'Latitude must be a number between -90 and 90'
    );
  }

  if (
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw httpError(
      400,
      'Longitude must be a number between -180 and 180'
    );
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Serialize GPS updates with rental start/end operations.
    const bikeResult = await client.query(
      `SELECT bike_id, latitude, longitude
       FROM bikes
       WHERE bike_id = $1
       FOR UPDATE`,
      [id]
    );

    if (bikeResult.rowCount === 0) {
      throw httpError(404, 'Bike not found');
    }

    const previousLocation = bikeResult.rows[0];

    const segmentDistance = distanceKm(
      previousLocation.latitude,
      previousLocation.longitude,
      latitude,
      longitude
    );

    // Only active rentals accumulate distance.
    await client.query(
      `UPDATE rentals
       SET distance_km = distance_km + $1::numeric
       WHERE bike_id = $2
         AND status = 'active'`,
      [segmentDistance, id]
    );

    const result = await client.query(
      `UPDATE bikes
       SET latitude = $1,
           longitude = $2,
           location_updated_at = clock_timestamp()
       WHERE bike_id = $3
       RETURNING bike_id, latitude, longitude,
                 location_updated_at`,
      [latitude, longitude, id]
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

async function getBikeLocation(bikeId) {
  const id = validateBikeId(bikeId);

  const result = await pool.query(
    `SELECT bike_id, latitude, longitude, location_updated_at
     FROM bikes
     WHERE bike_id = $1`,
    [id]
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