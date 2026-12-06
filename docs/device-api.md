# Device Lock API

Owner: Yassin Mohamed.

## Endpoint

GET /api/bikes/:id/lock-status

Requires the x-device-key header matching DEVICE_KEY.
A user JWT is not required for this endpoint.

Successful responses include:
- bike_id
- is_locked
- lock_state: locked or unlocked
- status

## Responses

- 200: Bike lock state returned.
- 400: Invalid bike ID.
- 401: Missing or incorrect device key.
- 404: Bike not found.

## Simulated device

Set DEVICE_KEY in the root .env file.
Start the API server, then run:

    node scripts/device-client.js 8

Replace 8 with an existing bike ID.

The client polls every three seconds and prints a simulated
LOCK or UNLOCK action when the state changes.
Press Ctrl+C to stop.

This simulates an actuator using the database lock state.
It does not confirm a physical hardware action.

## Manual verification

- Missing device key returned 401.
- Incorrect device key returned 401.
- Correct device key returned 200 for bike 8.
- Simulator read the locked state and printed LOCK.
- Invalid bike ID returned 400.
- Missing bike returned 404.

## Pending verification

- Unlocked-state transition after rental unlock is implemented.
- Postman automation.