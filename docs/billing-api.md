# Rental Billing and Ride Metrics

Owner: Omar Elgammal.

## Billing

Billing runs inside POST /api/rentals/:id/end.

Rental completion, bike return, ride metrics, charge creation,
and any wallet payment share one database transaction.

Configuration:

    RENTAL_TARIFF_ID=1
    CO2_SAVED_G_PER_KM=120
    CALORIES_PER_KM=40

The selected development tariff charges 1.00 per 60 seconds,
rounded up. This is test pricing, not a confirmed client tariff.

Monetary calculations use PostgreSQL NUMERIC.

Verified GIU students receive a 10% rental discount.
Staff and unverified students receive no student discount.

## Wallet payment

A missing wallet is created with a zero balance.

With sufficient funds, the exact charge is deducted and a
successful rental_payment transaction is recorded.

Development policy: insufficient funds leave the charge unpaid
and allow the bike return to complete. The client policy remains
open. Outstanding charges can be settled through the wallet payment endpoint.

Zero-value charges require no payment transaction.

Repeating rental completion returns 409 and does not charge again.

## Ride estimates

Active rentals accumulate Haversine distances between successive
device GPS updates. Distance is stored to three decimal places.

On completion:
- Estimated CO2 saved = distance_km * CO2_SAVED_G_PER_KM.
- Estimated calories = distance_km * CALORIES_PER_KM.

The configured factors are demonstration assumptions, not
client-approved scientific values. GPS gaps, noise and per-update
rounding affect accuracy. The final station-location reset does
not add an extra distance segment.

These values are estimates. A carbon-saving percentage comparison
with a car trip is not implemented.

## Wallet endpoints

All endpoints require a rider's Bearer JWT.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/wallets/me | View balance and outstanding charges |
| POST | /api/wallets/me/charges/:id/pay | Pay an outstanding charge |
| POST | /api/wallets/me/demo-top-up | Add simulated funds |

Demo recharge requires ENABLE_DEMO_TOP_UP=true.
It is disabled by default in .env.example.

Send the amount as a decimal string:

    { "amount": "10.00" }

Amounts must be greater than zero and at most 1000.
Each successful request adds funds again; retries are not idempotent.
This simulates recharge and does not process real money.

Payment checks charge ownership and sufficient balance.
Already-paid charges return 409 without another deduction.

## Manual verification

- Zero balance left a 1.00 charge unpaid.
- A funded wallet paid 1.00 and decreased from 100.00 to 99.00.
- Verified student discount reduced 1.00 to 0.90.
- Repeated completion did not deduct funds again.
- Charge records matched successful payment records.
- Simulated GPS movement recorded 0.222 km.
- Ride estimates were 26.64 g CO2 and 8.88 calories.
- User statistics included the completed rides and saved metrics.
- Wallet retrieval showed the balance and outstanding charge.
- Outstanding charge payment deducted exactly 1.00.
- Duplicate payment was rejected without another deduction.
- Paid charge disappeared from the outstanding list.
- Demo recharge added 10.00 with a matching transaction.
- Negative recharge returned 400.
- Wallet access without a token returned 401.

## Pending work

- Wallet viewing, recharge and outstanding-charge settlement APIs.
- Multi-minute rounding and zero-value charge tests.
- Concurrent payment and rollback tests.
- Postman automation.
- Real payment-provider integration; recharge currently uses demo funds.
- Disabled demo recharge, admin rejection and cross-user access tests.