# Bike Location API

Owner: Mohamed Sherif .

## Endpoints

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | /api/bikes/:id/location | x-device-key | Update bike location |
| GET | /api/bikes/:id/location | Bearer JWT | Retrieve latest location |

## Location updates

Send a JSON object containing:
- latitude: a finite number between -90 and 90.
- longitude: a finite number between -180 and 180.

Example:

    {
      "latitude": 30.004,
      "longitude": 31.704
    }

Successful updates return 200 with bike_id, latitude,
longitude and location_updated_at.

The server records the update timestamp.
Only the latest location is stored; this is not a route history.

## Location retrieval

Authenticated riders and admins can retrieve the latest
saved coordinates and timestamp.

PostgreSQL numeric coordinates are returned as JSON strings.
Coordinates may be null if no location has been recorded.

## Error responses

- 400: Invalid bike ID or invalid coordinates.
- 401: Missing or invalid authentication credentials.
- 404: Bike not found.

## Manual verification

- Device location update returned 200.
- Rider retrieved the saved coordinates and timestamp.
- Invalid latitude was rejected.
- Invalid longitude returned 400.
- Missing bike during update returned 404.
- GET without a user JWT returned 401.
- POST without a device key returned 401.

## Pending verification

- Incorrect device key on location update.
- Invalid bike IDs on both endpoints.
- Missing bike during location retrieval.
- Postman automation.