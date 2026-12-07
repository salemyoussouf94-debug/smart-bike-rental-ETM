# Milestone 3 API Testing

Assigned member: Youssef Barakat

## Automated tests

Collection: [Postman collection](../../postman/collections/smart-bike-rental-m3.postman_collection.json)

Run folders 01–06 in order using Postman Desktop.
Base URL: http://localhost:3001

Observed result: 61 assertions passed, 0 failed, 0 errors.
Conditional charge-payment requests did not run because
the main rider had no outstanding charges.

Set deviceKey locally to enable device tests.
Demo top-up requires runDemoTopUp=true and
ENABLE_DEMO_TOP_UP=true on the server.

## Manual payment verification

A separate test rider completed this sequence:

- Ended a rental with an empty wallet: charge remained unpaid.
- Added 10.00 in demo funds.
- Paid charge 11 for 3.00: balance became 7.00.
- Repeated payment: rejected with 409, "Charge is already paid".

The manual requests use existing test data and fixed IDs.
Prepare fresh data before repeating this scenario.
They are not included in the exported 39-request collection.

## Evidence

![Runner results](runner-results.webp)
![Successful payment](payment-success.webp)
![Duplicate payment rejected](duplicate-payment.webp)

## Credentials

Tokens and device keys must be supplied locally.
Do not commit the Local Tests environment with credentials.