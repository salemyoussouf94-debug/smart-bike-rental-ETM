# Reports and Admin Statistics

Owner: Omay Hisham.

## Endpoints

All endpoints require a Bearer JWT.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/reports | Rider | Submit a problem report |
| GET | /api/reports | Admin | List and filter reports |
| GET | /api/admin/stats | Admin | View service totals |

## Report creation

Send:

    {
      "bike_id": 8,
      "description": "Bike brake needs inspection."
    }

bike_id is optional and may be null for a general service report.
When supplied, it must be a positive 32-bit integer identifying
an existing bike.

Description must contain 1–5000 characters after trimming.

Successful creation returns 201 with status submitted.
The reporter is taken from the authenticated account.
Submitting a report does not automatically change bike status.

## Report listing

Admins may filter by:
- status: submitted, reviewed or resolved.
- bike_id: a positive 32-bit integer.

Example:

    GET /api/reports?bike_id=8&status=submitted

Results include reporter email and are ordered newest first.
Report status updates are not implemented in this module.

## Admin statistics

Returns totals for:
- Riders, stations and bikes.
- Available, in-use and maintenance bikes.
- Active and completed rentals.
- Completed-ride distance and estimated CO2/calories.
- Total and submitted reports.
- Successful rental payments and outstanding rental charges.

Wallet top-ups are excluded from collected rental payments.
Monetary totals are decimal strings.
Totals include existing seed and test records.

## Manual verification

- Rider created a submitted report for bike 8.
- Admin retrieved the report using bike and status filters.
- Admin statistics returned successfully.
- Rider access to report listing and admin statistics returned 403.
- Blank report description returned 400.
- Missing-token access to both GET endpoints returned 401.

## Pending verification

- General reports without a bike.
- Invalid and missing bike IDs.
- Invalid report filters and oversized descriptions.
- Confirm report submission leaves bike availability unchanged.
- Compare all statistics with database queries.
- Postman automation.