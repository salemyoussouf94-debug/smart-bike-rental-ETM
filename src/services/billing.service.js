const httpError = require('../utils/httpError');

async function settleRentalCharge(client, rental, user) {
  const tariffId = process.env.RENTAL_TARIFF_ID;

  if (
    !/^[1-9]\d*$/.test(tariffId || '') ||
    Number(tariffId) > 2147483647
  ) {
    throw httpError(500, 'Rental tariff is not configured correctly');
  }

  const tariffResult = await client.query(
    `SELECT tariff_id, rate_per_unit,
            billing_unit_seconds, rounding_rule
     FROM tariffs
     WHERE tariff_id = $1
     FOR SHARE`,
    [Number(tariffId)]
  );

  if (tariffResult.rowCount === 0) {
    throw httpError(500, 'Configured rental tariff not found');
  }

  const tariff = tariffResult.rows[0];

  if (tariff.rounding_rule !== 'round_up') {
    throw httpError(500, 'Unsupported tariff rounding rule');
  }

  const discountEligible =
    user.giu_affiliation === 'student' &&
    user.student_discount_verified === true;

  // PostgreSQL NUMERIC performs monetary calculations exactly.
  const chargeResult = await client.query(
    `WITH pricing AS (
       SELECT
         CEIL(
           GREATEST(
             EXTRACT(
               EPOCH FROM ($1::timestamptz - $2::timestamptz)
             ),
             0
           ) / $3::numeric
         ) * $4::numeric AS base_amount
     ),
     discounted AS (
       SELECT
         base_amount,
         CASE
           WHEN $5::boolean
             THEN ROUND(base_amount * 0.10, 2)
           ELSE 0::numeric
         END AS discount_amount
       FROM pricing
     )
     INSERT INTO rental_charges (
       rental_id, tariff_id, base_amount,
       discount_amount, total_amount, calculated_at
     )
     SELECT
       $6, $7, base_amount,
       discount_amount,
       base_amount - discount_amount,
       clock_timestamp()
     FROM discounted
     RETURNING rental_charge_id, rental_id, tariff_id,
               base_amount, discount_amount,
               total_amount, calculated_at`,
    [
      rental.ended_at,
      rental.started_at,
      tariff.billing_unit_seconds,
      tariff.rate_per_unit,
      discountEligible,
      rental.rental_id,
      tariff.tariff_id
    ]
  );

  const charge = chargeResult.rows[0];

  await client.query(
    `INSERT INTO wallets (user_id, balance)
     VALUES ($1, 0)
     ON CONFLICT (user_id) DO NOTHING`,
    [user.user_id]
  );

  const walletResult = await client.query(
    `SELECT wallet_id, balance
     FROM wallets
     WHERE user_id = $1
     FOR UPDATE`,
    [user.user_id]
  );

  const wallet = walletResult.rows[0];

  // Zero-value charges need no payment transaction.
  if (Number(charge.total_amount) === 0) {
    return {
      charge,
      payment_status: 'not_required',
      wallet_balance: wallet.balance
    };
  }

  const debitResult = await client.query(
    `UPDATE wallets
     SET balance = balance - $1::numeric
     WHERE wallet_id = $2
       AND balance >= $1::numeric
     RETURNING balance`,
    [charge.total_amount, wallet.wallet_id]
  );

  if (debitResult.rowCount === 0) {
    return {
      charge,
      payment_status: 'unpaid',
      reason: 'Insufficient wallet balance',
      wallet_balance: wallet.balance
    };
  }

  await client.query(
    `INSERT INTO wallet_transactions (
       wallet_id, rental_charge_id,
       transaction_type, amount, status, created_at
     )
     VALUES (
       $1, $2, 'rental_payment',
       $3, 'successful', clock_timestamp()
     )`,
    [
      wallet.wallet_id,
      charge.rental_charge_id,
      charge.total_amount
    ]
  );

  return {
    charge,
    payment_status: 'paid',
    wallet_balance: debitResult.rows[0].balance
  };
}

module.exports = {
  settleRentalCharge
};