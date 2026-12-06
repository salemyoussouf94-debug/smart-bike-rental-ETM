const pool = require('../config/db');

async function getAdminStats() {
  // One statement keeps all totals in the same database snapshot.
  const result = await pool.query(
    `SELECT
       (
         SELECT COUNT(*)::integer
         FROM users
         WHERE role = 'rider'
       ) AS total_riders,

       (
         SELECT COUNT(*)::integer
         FROM stations
       ) AS total_stations,

       (
         SELECT COUNT(*)::integer
         FROM bikes
       ) AS total_bikes,

       (
         SELECT COUNT(*)::integer
         FROM bikes
         WHERE status = 'available'
           AND is_locked = TRUE
           AND station_id IS NOT NULL
       ) AS available_bikes,

       (
         SELECT COUNT(*)::integer
         FROM bikes
         WHERE status = 'in_use'
       ) AS bikes_in_use,

       (
         SELECT COUNT(*)::integer
         FROM bikes
         WHERE status = 'maintenance'
       ) AS maintenance_bikes,

       (
         SELECT COUNT(*)::integer
         FROM rentals
         WHERE status = 'active'
       ) AS active_rentals,

       (
         SELECT COUNT(*)::integer
         FROM rentals
         WHERE status = 'completed'
       ) AS completed_rentals,

       (
         SELECT COALESCE(SUM(distance_km), 0)::double precision
         FROM rentals
         WHERE status = 'completed'
       ) AS distance_km,

       (
         SELECT COALESCE(SUM(co2_saved_g), 0)::double precision
         FROM rentals
         WHERE status = 'completed'
       ) AS co2_saved_g,

       (
         SELECT COALESCE(SUM(calories_burned), 0)::double precision
         FROM rentals
         WHERE status = 'completed'
       ) AS calories_burned,

       (
         SELECT COUNT(*)::integer
         FROM reports
       ) AS total_reports,

       (
         SELECT COUNT(*)::integer
         FROM reports
         WHERE status = 'submitted'
       ) AS submitted_reports,

       (
         SELECT COALESCE(SUM(amount), 0)
         FROM wallet_transactions
         WHERE transaction_type = 'rental_payment'
           AND status = 'successful'
       ) AS collected_rental_payments,

       (
         SELECT COALESCE(SUM(rc.total_amount), 0)
         FROM rental_charges rc
         WHERE rc.total_amount > 0
           AND NOT EXISTS (
             SELECT 1
             FROM wallet_transactions wt
             WHERE wt.rental_charge_id = rc.rental_charge_id
               AND wt.transaction_type = 'rental_payment'
               AND wt.status = 'successful'
           )
       ) AS outstanding_rental_amount`
  );

  return result.rows[0];
}

module.exports = {
  getAdminStats
};