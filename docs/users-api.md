# Users API

All endpoints require an Authorization: Bearer <token> header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/users/me | Get the signed-in user's profile |
| PATCH | /api/users/me | Update full_name and/or phone_number |
| GET | /api/users/me/stats | Get completed rental count, distance_km, co2_saved_g, and calories_burned |

Profile updates accept only full_name and phone_number.
Role, email, and discount verification cannot be changed here.
Responses exclude password hashes.

## Database setup

For an existing Milestone 2 database, run
schema/04_milestone3_updates.sql once before using these endpoints.
Existing rentals receive zero statistics until actual values are recorded.
The created_at value for existing users records migration time.

## Manual verification

- Profile retrieval returned the authenticated user's details.
- Profile update saved the name and phone number.
- A new rider's statistics returned zero totals.
- Attempting to update role returned 400.
- Access without a token returned 401.

Postman automation and statistics with completed rides remain pending.