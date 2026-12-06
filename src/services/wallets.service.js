const pool = require('../config/db');
const httpError = require('../utils/httpError');

async function getWallet(userId) {
  await pool.query(
    `INSERT INTO wallets (user_id, balance)
     VALUES ($1, 0)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId]
  );

  const walletResult = await pool.query(
    `SELECT wallet_id, balance
     FROM wallets
     WHERE user_id = $1`,
    [userId]
  );

  const outstandingResult = await pool.query(
    `SELECT rc.rental_charge_id, rc.rental_id,
            rc.total_amount, rc.calculated_at
     FROM rental_charges rc
     JOIN rentals r ON r.rental_id = rc.rental_id
     WHERE r.user_id = $1
       AND rc.total_amount > 0
       AND NOT EXISTS (
         SELECT 1
         FROM wallet_transactions wt
         WHERE wt.rental_charge_id = rc.rental_charge_id
           AND wt.transaction_type = 'rental_payment'
           AND wt.status = 'successful'
       )
     ORDER BY rc.calculated_at, rc.rental_charge_id`,
    [userId]
  );

  return {
    ...walletResult.rows[0],
    outstanding_charges: outstandingResult.rows
  };
}

async function payCharge(userId, chargeId) {
  if (
    typeof chargeId !== 'string' ||
    !/^[1-9]\d*$/.test(chargeId) ||
    Number(chargeId) > 2147483647
  ) {
    throw httpError(400, 'Invalid charge ID');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Match the rider-first locking order used by rental billing.
    const userResult = await client.query(
      `SELECT user_id
       FROM users
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw httpError(404, 'User not found');
    }

    const chargeResult = await client.query(
      `SELECT rc.rental_charge_id, rc.rental_id, rc.total_amount
       FROM rental_charges rc
       JOIN rentals r ON r.rental_id = rc.rental_id
       WHERE rc.rental_charge_id = $1
         AND r.user_id = $2
       FOR UPDATE OF rc`,
      [Number(chargeId), userId]
    );

    if (chargeResult.rowCount === 0) {
      throw httpError(404, 'Charge not found');
    }

    const charge = chargeResult.rows[0];

    const existingPayment = await client.query(
      `SELECT wallet_transaction_id
       FROM wallet_transactions
       WHERE rental_charge_id = $1
         AND transaction_type = 'rental_payment'
         AND status = 'successful'
       LIMIT 1`,
      [charge.rental_charge_id]
    );

    if (existingPayment.rowCount > 0) {
      throw httpError(409, 'Charge is already paid');
    }

    if (Number(charge.total_amount) === 0) {
      throw httpError(409, 'This charge requires no payment');
    }

    await client.query(
      `INSERT INTO wallets (user_id, balance)
       VALUES ($1, 0)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId]
    );

    const walletResult = await client.query(
      `SELECT wallet_id
       FROM wallets
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    const wallet = walletResult.rows[0];

    const debitResult = await client.query(
      `UPDATE wallets
       SET balance = balance - $1::numeric
       WHERE wallet_id = $2
         AND balance >= $1::numeric
       RETURNING balance`,
      [charge.total_amount, wallet.wallet_id]
    );

    if (debitResult.rowCount === 0) {
      throw httpError(409, 'Insufficient wallet balance');
    }

    const paymentResult = await client.query(
      `INSERT INTO wallet_transactions (
         wallet_id, rental_charge_id,
         transaction_type, amount, status, created_at
       )
       VALUES (
         $1, $2, 'rental_payment',
         $3, 'successful', clock_timestamp()
       )
       RETURNING wallet_transaction_id, rental_charge_id,
                 amount, status, created_at`,
      [
        wallet.wallet_id,
        charge.rental_charge_id,
        charge.total_amount
      ]
    );

    await client.query('COMMIT');

    return {
      payment: paymentResult.rows[0],
      wallet_balance: debitResult.rows[0].balance
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function demoTopUp(userId, input) {
  if (process.env.ENABLE_DEMO_TOP_UP !== 'true') {
    throw httpError(403, 'Demo wallet recharge is disabled');
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'A JSON object is required');
  }

  // Require a decimal string to avoid floating-point money errors.
  const { amount } = input;

  if (
    typeof amount !== 'string' ||
    !/^(0|[1-9]\d{0,3})(\.\d{1,2})?$/.test(amount) ||
    Number(amount) <= 0 ||
    Number(amount) > 1000
  ) {
    throw httpError(
      400,
      'Amount must be a decimal string greater than 0 and at most 1000'
    );
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `SELECT user_id
       FROM users
       WHERE user_id = $1
       FOR UPDATE`,
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw httpError(404, 'User not found');
    }

    await client.query(
      `INSERT INTO wallets (user_id, balance)
       VALUES ($1, 0)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId]
    );

    const walletResult = await client.query(
      `UPDATE wallets
       SET balance = balance + $1::numeric
       WHERE user_id = $2
       RETURNING wallet_id, balance`,
      [amount, userId]
    );

    const wallet = walletResult.rows[0];

    const transactionResult = await client.query(
      `INSERT INTO wallet_transactions (
         wallet_id, transaction_type,
         amount, status, created_at
       )
       VALUES (
         $1, 'top_up', $2,
         'successful', clock_timestamp()
       )
       RETURNING wallet_transaction_id, amount,
                 status, created_at`,
      [wallet.wallet_id, amount]
    );

    await client.query('COMMIT');

    return {
      demo: true,
      wallet_balance: wallet.balance,
      transaction: transactionResult.rows[0]
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  getWallet,
  payCharge,
  demoTopUp
};