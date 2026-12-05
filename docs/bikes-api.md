# Bikes API

All endpoints require an Authorization: Bearer <token> header.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | /api/bikes | Rider or admin | List bikes |
| POST | /api/bikes | Admin | Create a bike with a QR code |
| PATCH | /api/bikes/:id/status | Admin | Change availability or maintenance status |

## Listing

Optional filters: status and station_id.
Status values: available, in_use, maintenance.
Example: /api/bikes?status=available&station_id=3

Bike listings exclude QR payloads.

## Creation

Send a numeric station_id.
New bikes are available and locked.
The response includes qr_payload and a PNG data URL in qr_image.
Creation checks station existence and capacity inside a transaction.

## Status updates

Send status as available or maintenance.
The in_use status is managed through rental operations.
Updates reject bikes with active rentals.
Making a bike available requires a station and no open maintenance record.

## Manual verification

- Bike listing and combined filters returned expected results.
- Admin creation returned a locked, available bike and QR data.
- Admin status update to maintenance succeeded.
- Rider status update returned 403.
- Invalid status returned 400.
- Listing without a token returned 401.

## Pending verification

- Confirm restoration from maintenance to available.
- Missing/full station and active-rental conflict checks.
- Rider bike-creation rejection.
- QR image scanning.
- Postman automation.