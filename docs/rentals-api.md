# Rentals API

Owner: Ahmed Dorgham.

## Endpoints

All endpoints require a rider's Bearer JWT.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/bikes/:id/unlock | Unlock a bike and start a rental |
| POST | /api/rentals/:id/end | End the rider's active rental |
| GET | /api/rentals/history | Retrieve the signed-in rider's rentals |

## Unlock

Send:

    { "qr_payload": "<bike QR payload>" }

Returns 201 with the rental and bike.

Checks the QR payload, bike availability, lock state,
station assignment and open maintenance records.
Rejects an existing active rental for the rider or bike.

Starting a rental sets the bike to in_use and unlocked,
and clears its current station assignment.

## End rental

Send a numeric return station ID:

    { "end_station_id": 7 }

Returns 200 with the completed rental and bike.

Only the rental owner can end it.
The return station must exist and have capacity.
The bike becomes available and locked at that station.
Its location is set to the return station coordinates.

## History

Returns only rentals belonging to the authenticated rider,
ordered newest first, including station names and ride metrics.

## Transactions and concurrency

Rental starts and endings use database transactions.
Rider and bike row locks serialize conflicting operations.
Return station row locks protect capacity checks.
Database unique indexes prevent multiple active rentals
for the same rider or bike.

## Manual verification

- Empty rental history returned successfully.
- Fake QR payload returned 400.
- Valid unlock created an active rental.
- Bike became in_use, unlocked and unassigned from its station.
- Repeated unlock returned 409.
- Device simulator read unlocked and printed UNLOCK.
- Ending the rental completed it and returned the bike locked.
- Repeated ending returned 409.
- History included the completed rental.
- History without authentication returned 401.

## Pending integration and testing

- Billing, wallet deductions and ride metric calculations.
- Concurrent request tests.
- Full and missing return station tests.
- Cross-user rental ownership tests.
- Admin rejection and remaining invalid-input tests.
- Postman automation.