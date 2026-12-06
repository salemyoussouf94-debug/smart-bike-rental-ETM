const pool = require('../config/db');
const httpError = require('../utils/httpError');
const { settleRentalCharge } = require('./billing.service');
const { estimateRideMetrics } = require('../utils/rideMetrics');

function validateId(value, label) {
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d*$/.test(value) ||
    Number(value) > 2147483647
  ) {
    throw httpError(400, `Invalid ${label}`);
  }

  return Number(value);
}

async function unlockBike(userId, bikeId, input) {
  const id = validateId(bikeId, 'bike ID');

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  if (
    typeof input.qr_payload !== 'string' ||
    input.qr_payload.length === 0 ||
    input.qr_payload.length > 255
  ) {
    throw httpError(400, 'A valid qr_payload is required');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Serialize rental operations for the same rider.
    const userResult = await client.query(
      `SELECT user_id, role
       FROM users
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw httpError(404, 'User not found');
    }

    if (userResult.rows[0].role !== 'rider') {
      throw httpError(403, 'Only riders can unlock bikes');
    }

    // Prevent concurrent unlocks of the same bike.
    const bikeResult = await client.query(
      `SELECT bike_id, qr_code, status, is_locked, station_id
       FROM bikes
       WHERE bike_id = $1
       FOR UPDATE`,
      [id]
    );

    if (bikeResult.rowCount === 0) {
      throw httpError(404, 'Bike not found');
    }

    const bike = bikeResult.rows[0];

    if (bike.qr_code !== input.qr_payload) {
      throw httpError(400, 'Invalid QR payload');
    }

    const activeResult = await client.query(
      `SELECT rental_id
       FROM rentals
       WHERE status = 'active'
         AND (user_id = $1 OR bike_id = $2)
       LIMIT 1`,
      [userId, id]
    );

    if (activeResult.rowCount > 0) {
      throw httpError(
        409,
        'Rider or bike already has an active rental'
      );
    }

    if (
      bike.status !== 'available' ||
      !bike.is_locked ||
      bike.station_id === null
    ) {
      throw httpError(409, 'Bike is not available for rental');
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
      throw httpError(409, 'Bike has an open maintenance record');
    }

    const rentalResult = await client.query(
      `INSERT INTO rentals (
         user_id, bike_id, start_station_id,
         started_at, status
       )
       VALUES ($1, $2, $3, clock_timestamp(), 'active')
       RETURNING rental_id, user_id, bike_id,
                 start_station_id, end_station_id,
                 started_at, ended_at, status`,
      [userId, id, bike.station_id]
    );

    const updatedBikeResult = await client.query(
      `UPDATE bikes
       SET status = 'in_use',
           is_locked = FALSE,
           station_id = NULL
       WHERE bike_id = $1
       RETURNING bike_id, status, is_locked, station_id`,
      [id]
    );

    await client.query('COMMIT');

    return {
      rental: rentalResult.rows[0],
      bike: updatedBikeResult.rows[0]
    };
  } catch (error) {
    await client.query('ROLLBACK');

    if (error.code === '23505') {
      throw httpError(
        409,
        'Rider or bike already has an active rental'
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

async function getRentalHistory(userId) {
  const result = await pool.query(
    `SELECT r.rental_id, r.bike_id,
            r.start_station_id,
            start_station.name AS start_station_name,
            r.end_station_id,
            end_station.name AS end_station_name,
            r.started_at, r.ended_at, r.status,
            r.distance_km, r.co2_saved_g, r.calories_burned
     FROM rentals r
     JOIN stations start_station
       ON start_station.station_id = r.start_station_id
     LEFT JOIN stations end_station
       ON end_station.station_id = r.end_station_id
     WHERE r.user_id = $1
     ORDER BY r.started_at DESC, r.rental_id DESC`,
    [userId]
  );

  return result.rows;
}

async function endRental(userId, rentalId, input) {
  const id = validateId(rentalId, 'rental ID');

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { end_station_id } = input;

  if (
    !Number.isInteger(end_station_id) ||
    end_station_id <= 0 ||
    end_station_id > 2147483647
  ) {
    throw httpError(
      400,
      'End station ID must be a positive 32-bit integer'
    );
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Match the rider-first locking order used by unlockBike.
    const userResult = await client.query(
      `SELECT user_id, role, giu_affiliation,
              student_discount_verified
       FROM users
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw httpError(404, 'User not found');
    }

    const user = userResult.rows[0];

    if (user.role !== 'rider') {
      throw httpError(403, 'Only riders can end rentals');
    }

    const rentalResult = await client.query(
      `SELECT rental_id, bike_id, status
       FROM rentals
       WHERE rental_id = $1
         AND user_id = $2`,
      [id, userId]
    );

    if (rentalResult.rowCount === 0) {
      throw httpError(404, 'Rental not found');
    }

    const rental = rentalResult.rows[0];

    if (rental.status !== 'active') {
      throw httpError(409, 'Rental is already completed');
    }

    // Wait for any earlier GPS update to finish.
    const bikeResult = await client.query(
      `SELECT bike_id, status
       FROM bikes
       WHERE bike_id = $1
       FOR UPDATE`,
      [rental.bike_id]
    );

    if (
      bikeResult.rowCount === 0 ||
      bikeResult.rows[0].status !== 'in_use'
    ) {
      throw httpError(409, 'Bike is not in use');
    }

    const stationResult = await client.query(
      `SELECT station_id, capacity, latitude, longitude
       FROM stations
       WHERE station_id = $1
       FOR UPDATE`,
      [end_station_id]
    );

    if (stationResult.rowCount === 0) {
      throw httpError(404, 'Station not found');
    }

    const station = stationResult.rows[0];

    const countResult = await client.query(
      `SELECT COUNT(*)::INTEGER AS total
       FROM bikes
       WHERE station_id = $1`,
      [end_station_id]
    );

    if (countResult.rows[0].total >= station.capacity) {
      throw httpError(409, 'Return station is full');
    }

    // Read the latest accumulated distance while holding the bike lock.
    const distanceResult = await client.query(
      `SELECT distance_km
       FROM rentals
       WHERE rental_id = $1`,
      [id]
    );

    const metrics = estimateRideMetrics(
      Number(distanceResult.rows[0].distance_km)
    );

    const completedResult = await client.query(
      `UPDATE rentals
       SET end_station_id = $1,
           ended_at = clock_timestamp(),
           status = 'completed',
           distance_km = $4,
           co2_saved_g = $5,
           calories_burned = $6
       WHERE rental_id = $2
         AND user_id = $3
         AND status = 'active'
       RETURNING rental_id, user_id, bike_id,
                 start_station_id, end_station_id,
                 started_at, ended_at, status,
                 distance_km, co2_saved_g, calories_burned`,
      [
        end_station_id,
        id,
        userId,
        metrics.distance_km,
        metrics.co2_saved_g,
        metrics.calories_burned
      ]
    );

    if (completedResult.rowCount === 0) {
      throw httpError(409, 'Rental is no longer active');
    }

    const updatedBikeResult = await client.query(
      `UPDATE bikes
       SET status = 'available',
           is_locked = TRUE,
           station_id = $1,
           latitude = $2,
           longitude = $3,
           location_updated_at = clock_timestamp()
       WHERE bike_id = $4
       RETURNING bike_id, status, is_locked, station_id`,
      [
        end_station_id,
        station.latitude,
        station.longitude,
        rental.bike_id
      ]
    );

    // Rental completion, metrics, charge and payment commit together.
    const billing = await settleRentalCharge(
      client,
      completedResult.rows[0],
      user
    );

    await client.query('COMMIT');

    return {
      rental: completedResult.rows[0],
      bike: updatedBikeResult.rows[0],
      billing
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  unlockBike,
  getRentalHistory,
  endRental
};