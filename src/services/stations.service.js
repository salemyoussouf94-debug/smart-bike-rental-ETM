const pool = require('../config/db');
const httpError = require('../utils/httpError');

async function listStations() {
  const result = await pool.query(
    `SELECT s.station_id, s.name, s.latitude, s.longitude,
            s.capacity, s.station_type,
            COUNT(b.bike_id)::INTEGER AS parked_bikes,
            COUNT(b.bike_id) FILTER (
              WHERE b.status = 'available' AND b.is_locked = TRUE
            )::INTEGER AS available_bikes,
            GREATEST(
              s.capacity - COUNT(b.bike_id)::INTEGER, 0
            ) AS free_slots
     FROM stations s
     LEFT JOIN bikes b ON b.station_id = s.station_id
     GROUP BY s.station_id
     ORDER BY s.station_id`
  );

  return result.rows;
}

async function createStation(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  const { name, latitude, longitude, capacity, station_type } = input;

  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    name.trim().length > 100
  ) {
    throw httpError(400, 'Station name must contain 1 to 100 characters');
  }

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

  if (
    !Number.isInteger(capacity) ||
    capacity <= 0 ||
    capacity > 2147483647
  ) {
    throw httpError(400, 'Capacity must be a positive 32-bit integer');
  }

  if (!['campus', 'monorail'].includes(station_type)) {
    throw httpError(400, 'Station type must be campus or monorail');
  }

  const result = await pool.query(
    `INSERT INTO stations
       (name, latitude, longitude, capacity, station_type)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING station_id, name, latitude, longitude,
               capacity, station_type`,
    [name.trim(), latitude, longitude, capacity, station_type]
  );

  return result.rows[0];
}

module.exports = { listStations, createStation };