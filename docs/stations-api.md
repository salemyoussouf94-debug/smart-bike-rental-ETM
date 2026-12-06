# Stations API

Both endpoints require an Authorization: Bearer <token> header.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/stations | Rider or admin | List stations and availability |
| POST | /api/stations | Admin only | Create a station |

## Availability

- parked_bikes counts all bikes assigned to the station.
- available_bikes counts bikes with status available and is_locked true.
- free_slots is capacity minus parked bikes, with a minimum of zero.

## Station creation

Required fields:
- name: 1–100 characters after trimming.
- latitude: number between -90 and 90.
- longitude: number between -180 and 180.
- capacity: positive 32-bit integer.
- station_type: campus or monorail.

Successful creation returns 201 and the new station.

## Manual verification

- Authenticated station listing returned availability counts.
- A rider attempting station creation received 403.
- An admin successfully created a test station.
- Capacity zero was rejected with 400.
- Listing without a token returned 401.

Postman automation remains pending.