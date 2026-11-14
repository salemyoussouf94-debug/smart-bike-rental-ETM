-- Fictional test accounts.
-- Password placeholders cannot be used for real authentication.
INSERT INTO users (
    email, password_hash, role,
    giu_affiliation, phone_number,
    student_discount_verified
)
VALUES
(
    'student@example.com', 'TEST_ONLY_NOT_A_REAL_HASH',
    'rider', 'student', '01000000001', TRUE
),
(
    'staff@example.com', 'TEST_ONLY_NOT_A_REAL_HASH',
    'rider', 'staff', '01000000002', FALSE
),
(
    'admin@example.com', 'TEST_ONLY_NOT_A_REAL_HASH',
    'admin', NULL, NULL, FALSE
);
-- Fictional station names, locations, and capacities for testing.
INSERT INTO stations (
    name, latitude, longitude, capacity, station_type
)
VALUES
    ('Test Campus North', 30.000000, 31.700000, 10, 'campus'),
    ('Test Campus South', 30.001000, 31.701000, 8, 'campus'),
    ('Test Monorail Station', 30.002000, 31.702000, 15, 'monorail');
	INSERT INTO bikes (
    qr_code, status, is_locked, station_id,
    latitude, longitude, location_updated_at
)
SELECT
    sample.qr_code,
    sample.status,
    TRUE,
    stations.station_id,
    stations.latitude,
    stations.longitude,
    NOW()
FROM (
    VALUES
        ('TEST-BIKE-001', 'available', 'Test Campus North'),
        ('TEST-BIKE-002', 'maintenance', 'Test Campus South'),
        ('TEST-BIKE-003', 'available', 'Test Monorail Station')
) AS sample(qr_code, status, station_name)
JOIN stations ON stations.name = sample.station_name;
-- Start at zero; successful top-ups will fund these wallets later.
INSERT INTO wallets (user_id, balance)
SELECT user_id, 0.00
FROM users
WHERE email IN (
    'student@example.com',
    'staff@example.com'
);
-- Fictional test prices, not approved business rates.
INSERT INTO tariffs (
    name, rate_per_unit, billing_unit_seconds, rounding_rule
)
VALUES
    ('TEST minute tariff A', 1.00, 60, 'round_up'),
    ('TEST minute tariff B', 1.50, 60, 'round_up'),
    ('TEST minute tariff C', 2.00, 60, 'round_up');
	INSERT INTO rentals (
    user_id, bike_id, start_station_id,
    end_station_id, started_at, ended_at, status
)
SELECT
    u.user_id,
    b.bike_id,
    s.station_id,
    s.station_id,
    sample.start_time,
    sample.end_time,
    'completed'
FROM (
    VALUES
        (
            'student@example.com', 'TEST-BIKE-001',
            'Test Campus North',
            TIMESTAMPTZ '2026-11-10 09:00:00+02',
            TIMESTAMPTZ '2026-11-10 09:20:00+02'
        ),
        (
            'staff@example.com', 'TEST-BIKE-003',
            'Test Monorail Station',
            TIMESTAMPTZ '2026-11-10 10:00:00+02',
            TIMESTAMPTZ '2026-11-10 10:30:00+02'
        ),
        (
            'student@example.com', 'TEST-BIKE-001',
            'Test Campus North',
            TIMESTAMPTZ '2026-11-11 11:00:00+02',
            TIMESTAMPTZ '2026-11-11 11:15:00+02'
        )
) AS sample(email, qr_code, station_name, start_time, end_time)
JOIN users u ON u.email = sample.email
JOIN bikes b ON b.qr_code = sample.qr_code
JOIN stations s ON s.name = sample.station_name;
-- Uses test tariff A: 1.00 per minute.
-- Applies a 10% test discount to the verified student.
INSERT INTO rental_charges (
    rental_id, tariff_id, base_amount,
    discount_amount, total_amount, calculated_at
)
SELECT
    r.rental_id,
    t.tariff_id,
    sample.base_amount,
    sample.discount_amount,
    sample.base_amount - sample.discount_amount,
    r.ended_at
FROM (
    VALUES
        (
            'student@example.com',
            TIMESTAMPTZ '2026-11-10 09:00:00+02',
            20.00, 2.00
        ),
        (
            'staff@example.com',
            TIMESTAMPTZ '2026-11-10 10:00:00+02',
            30.00, 0.00
        ),
        (
            'student@example.com',
            TIMESTAMPTZ '2026-11-11 11:00:00+02',
            15.00, 1.50
        )
) AS sample(email, start_time, base_amount, discount_amount)
JOIN users u ON u.email = sample.email
JOIN rentals r
    ON r.user_id = u.user_id
    AND r.started_at = sample.start_time
JOIN tariffs t ON t.name = 'TEST minute tariff A';
INSERT INTO reports (
    user_id, bike_id, description,
    status, reviewed_by, created_at
)
SELECT
    u.user_id,
    b.bike_id,
    sample.description,
    'submitted',
    NULL,
    sample.report_time
FROM (
    VALUES
        (
            'student@example.com',
            'TEST-BIKE-002',
            'Test report: brakes need inspection.',
            TIMESTAMPTZ '2026-11-12 09:00:00+02'
        ),
        (
            'staff@example.com',
            'TEST-BIKE-002',
            'Test report: brake problem reported again.',
            TIMESTAMPTZ '2026-11-12 10:00:00+02'
        ),
        (
            'student@example.com',
            NULL,
            'Test service report: help needed with the wallet.',
            TIMESTAMPTZ '2026-11-12 11:00:00+02'
        )
) AS sample(email, qr_code, description, report_time)
JOIN users u ON u.email = sample.email
LEFT JOIN bikes b ON b.qr_code = sample.qr_code;
-- Fictional maintenance history.
INSERT INTO maintenance_records (
    bike_id, admin_id, decision_notes,
    started_at, completed_at
)
SELECT
    b.bike_id,
    u.user_id,
    sample.notes,
    sample.start_time,
    sample.end_time
FROM (
    VALUES
        (
            'TEST-BIKE-001',
            'Test: inspection completed.',
            TIMESTAMPTZ '2026-11-08 09:00:00+02',
            TIMESTAMPTZ '2026-11-08 10:00:00+02'
        ),
        (
            'TEST-BIKE-003',
            'Test: tyre repair completed.',
            TIMESTAMPTZ '2026-11-09 09:00:00+02',
            TIMESTAMPTZ '2026-11-09 10:00:00+02'
        ),
        (
            'TEST-BIKE-002',
            'Test: admin approved brake inspection after repeated reports.',
            TIMESTAMPTZ '2026-11-12 12:00:00+02',
            NULL
        )
) AS sample(qr_code, notes, start_time, end_time)
JOIN bikes b ON b.qr_code = sample.qr_code
JOIN users u ON u.email = 'admin@example.com';
INSERT INTO chat_conversations (
    rider_id, admin_id, status, created_at
)
SELECT
    rider.user_id,
    admin.user_id,
    sample.status,
    sample.chat_time
FROM (
    VALUES
        (
            'student@example.com', 'closed',
            TIMESTAMPTZ '2026-11-12 11:05:00+02'
        ),
        (
            'staff@example.com', 'closed',
            TIMESTAMPTZ '2026-11-12 13:00:00+02'
        ),
        (
            'student@example.com', 'open',
            TIMESTAMPTZ '2026-11-13 09:00:00+02'
        )
) AS sample(email, status, chat_time)
JOIN users rider ON rider.email = sample.email
JOIN users admin ON admin.email = 'admin@example.com';
INSERT INTO chat_messages (
    chat_conversation_id, sender_id, message_text, sent_at
)
SELECT
    c.chat_conversation_id,
    sender.user_id,
    sample.message_text,
    sample.sent_time
FROM (
    VALUES
        (
            TIMESTAMPTZ '2026-11-12 11:05:00+02',
            'student@example.com',
            'Test: I need help with my wallet.',
            TIMESTAMPTZ '2026-11-12 11:06:00+02'
        ),
        (
            TIMESTAMPTZ '2026-11-12 11:05:00+02',
            'admin@example.com',
            'Test: Please describe the wallet problem.',
            TIMESTAMPTZ '2026-11-12 11:07:00+02'
        ),
        (
            TIMESTAMPTZ '2026-11-12 13:00:00+02',
            'staff@example.com',
            'Test: Where can I return my bike?',
            TIMESTAMPTZ '2026-11-12 13:01:00+02'
        ),
        (
            TIMESTAMPTZ '2026-11-12 13:00:00+02',
            'admin@example.com',
            'Test: Check the station map for return spaces.',
            TIMESTAMPTZ '2026-11-12 13:02:00+02'
        ),
        (
            TIMESTAMPTZ '2026-11-13 09:00:00+02',
            'student@example.com',
            'Test: I need help starting a rental.',
            TIMESTAMPTZ '2026-11-13 09:01:00+02'
        )
) AS sample(chat_time, sender_email, message_text, sent_time)
JOIN chat_conversations c ON c.created_at = sample.chat_time
JOIN users sender ON sender.email = sample.sender_email;
-- Fictional targets and busy periods for testing only.
INSERT INTO station_supply_targets (
    station_id, target_bikes, period_start, period_end
)
SELECT
    s.station_id,
    sample.target_bikes,
    sample.period_start,
    sample.period_end
FROM (
    VALUES
        (
            5,
            TIMESTAMPTZ '2026-11-15 07:00:00+02',
            TIMESTAMPTZ '2026-11-15 09:00:00+02'
        ),
        (
            7,
            TIMESTAMPTZ '2026-11-15 15:00:00+02',
            TIMESTAMPTZ '2026-11-15 17:00:00+02'
        ),
        (
            4,
            TIMESTAMPTZ '2026-11-16 07:00:00+02',
            TIMESTAMPTZ '2026-11-16 09:00:00+02'
        )
) AS sample(target_bikes, period_start, period_end)
JOIN stations s ON s.name = 'Test Monorail Station';
INSERT INTO bike_movements (
    bike_id, admin_id, from_station_id,
    to_station_id, moved_at
)
SELECT
    b.bike_id,
    u.user_id,
    source.station_id,
    destination.station_id,
    sample.move_time
FROM (
    VALUES
        (
            'TEST-BIKE-001',
            'Test Campus North', 'Test Campus South',
            TIMESTAMPTZ '2026-11-09 12:00:00+02'
        ),
        (
            'TEST-BIKE-001',
            'Test Campus South', 'Test Campus North',
            TIMESTAMPTZ '2026-11-09 13:00:00+02'
        ),
        (
            'TEST-BIKE-003',
            'Test Monorail Station', 'Test Campus North',
            TIMESTAMPTZ '2026-11-09 14:00:00+02'
        ),
        (
            'TEST-BIKE-003',
            'Test Campus North', 'Test Monorail Station',
            TIMESTAMPTZ '2026-11-09 15:00:00+02'
        )
) AS sample(qr_code, source_name, destination_name, move_time)
JOIN bikes b ON b.qr_code = sample.qr_code
JOIN users u ON u.email = 'admin@example.com'
JOIN stations source ON source.name = sample.source_name
JOIN stations destination
    ON destination.name = sample.destination_name;
	-- Fictional penalties for database testing only.
INSERT INTO penalties (
    rental_id, admin_id, amount, reason, issued_at
)
SELECT
    r.rental_id,
    admin.user_id,
    sample.amount,
    'TEST ONLY: fictional penalty for database testing.',
    r.ended_at + INTERVAL '5 minutes'
FROM (
    VALUES
        (TIMESTAMPTZ '2026-11-10 09:00:00+02', 5.00),
        (TIMESTAMPTZ '2026-11-11 11:00:00+02', 7.00)
) AS sample(start_time, amount)
JOIN users rider ON rider.email = 'student@example.com'
JOIN rentals r
    ON r.user_id = rider.user_id
    AND r.started_at = sample.start_time
JOIN users admin ON admin.email = 'admin@example.com';

-- Fund each test wallet once when seeding an empty database.
BEGIN;

WITH top_ups AS (
    INSERT INTO wallet_transactions (
        wallet_id, transaction_type,
        amount, status, created_at
    )
    SELECT
        w.wallet_id,
        'top_up',
        100.00,
        'successful',
        TIMESTAMPTZ '2026-11-10 08:00:00+02'
    FROM wallets w
    JOIN users u ON u.user_id = w.user_id
    WHERE u.email IN (
        'student@example.com',
        'staff@example.com'
    )
    RETURNING wallet_id, amount
)
UPDATE wallets w
SET balance = w.balance + t.amount
FROM top_ups t
WHERE w.wallet_id = t.wallet_id;

COMMIT;
BEGIN;

WITH payments AS (
    INSERT INTO wallet_transactions (
        wallet_id, rental_charge_id,
        transaction_type, amount, status, created_at
    )
    SELECT
        w.wallet_id,
        c.rental_charge_id,
        'rental_payment',
        c.total_amount,
        'successful',
        c.calculated_at + INTERVAL '1 minute'
    FROM rental_charges c
    JOIN rentals r ON r.rental_id = c.rental_id
    JOIN wallets w ON w.user_id = r.user_id
    JOIN users u ON u.user_id = w.user_id
    WHERE u.email IN (
        'student@example.com',
        'staff@example.com'
    )
      AND NOT EXISTS (
          SELECT 1
          FROM wallet_transactions t
          WHERE t.rental_charge_id = c.rental_charge_id
            AND t.status = 'successful'
            AND t.transaction_type = 'rental_payment'
      )
    RETURNING wallet_id, amount
),
totals AS (
    SELECT wallet_id, SUM(amount) AS amount
    FROM payments
    GROUP BY wallet_id
)
UPDATE wallets w
SET balance = w.balance - totals.amount
FROM totals
WHERE w.wallet_id = totals.wallet_id;

COMMIT;