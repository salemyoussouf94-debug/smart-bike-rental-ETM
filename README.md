# Smart Bike Rental App — ETM

Software Engineering — GIU Cairo

- Milestone 2: Database Design and Implementation
- Milestone 3: Backend API and Testing
- Milestone 4: Frontend, PWA and Integration Testing

## Overview

A full-stack smart bike rental application built with
React, Vite, Node.js, Express, and PostgreSQL.

The project includes database design, authentication,
station and bike management, QR-based rental operations,
device simulation, location updates, billing, wallets,
problem reports, and administration statistics.

The frontend provides Rider and Admin interfaces,
interactive maps, responsive layouts, ride history,
profile management, and Progressive Web App (PWA) support.

Requirements are based on the final Milestone 1 backlog.
Some business rules use documented demonstration assumptions.

## Team

Responsibilities describe the assigned modules.
Contributions and reviews are recorded through commits
and pull requests.

| Name | Student ID | Milestone 3 responsibility |
|---|---|---|
| Youssef Salem | 19003975 | Team leadership, integration, README, review, and submission |
| Moaz Mohamed | 19002962 | Authentication and user profiles |
| Mohamed Sherif | 19002916 | Bike location updates and retrieval |
| Youssef Barakat | 19002937 | Postman testing and verification evidence |
| Amr Darwish | 19007143 | Bike management, QR generation, and status |
| Yassin Mohamed | 19002454 | Device authentication, lock status, and device simulator |
| Omay Hisham | 19005847 | Problem reports and administration statistics |
| Omar Elgammal | 19001272 | Billing, wallets, student discount, and ride metrics |
| Abdelaziz Elshimy | 19008381 | Station management and availability |
| Ahmed Dorgham | 19007813 | Rental start, completion, and history |

## Technology

- Node.js and Express
- PostgreSQL 18
- pgAdmin 4
- JWT authentication
- bcrypt password hashing
- QR code generation
- Postman Desktop
- GitHub branches and pull requests

## Project Structure

- src/controllers — HTTP request and response handling
- src/services — business rules and database operations
- src/routes — endpoint definitions
- src/middleware — authentication and error handling
- src/utils — shared utilities and ride calculations
- schema — database creation, sample data, and migration
- scripts — device simulator
- docs — API documentation, ERD, and testing evidence
- postman/collections — exported API test collection

## Database Setup

Create an empty PostgreSQL database named
smart_bike_rental.

Run these scripts in numeric order using the pgAdmin
Query Tool:

1. schema/01_create_tables.sql
2. schema/03_seed_data.sql
3. schema/04_milestone3_updates.sql

The first script creates tables, constraints, and indexes.
The second inserts fictional sample data.
The third adds the Milestone 3 user and rental fields.

Run each script once for a new database. For an existing
Milestone 2 database, apply only the Milestone 3 migration
if it has not already been applied.

Do not rerun creation or seed scripts against a populated
database.

Seed password placeholders are not usable login hashes.
Create a rider through POST /api/auth/register.
An administrator must be provisioned separately by a
trusted database operator; public registration must not
grant the Admin role.

The Postman collection expects existing test accounts:

- rider.m3@example.com
- admin.m3@example.com

Use dedicated demonstration accounts. Login request
bodies must match the accounts configured locally.

## Backend Setup

Install dependencies from the repository root:

    npm install

Copy .env.example to .env and configure:

    PORT=3001
    DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/smart_bike_rental
    JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
    DEVICE_KEY=REPLACE_WITH_A_RANDOM_DEVICE_SECRET
    RENTAL_TARIFF_ID=1
    CO2_SAVED_G_PER_KM=120
    CALORIES_PER_KM=40
    ENABLE_DEMO_TOP_UP=false

RENTAL_TARIFF_ID must reference an existing tariff.
The seed tariffs are fictional demonstration rates.

Start the development server:

    npm run dev

For Windows PowerShell installations that block npm.ps1:

    npm.cmd run dev

Start without the development watcher:

    npm start

Default local base URL:

    http://localhost:3001

Keep the server running while using Postman or the
device simulator.

Passwords, connection credentials, JWT secrets, and
device keys must not be committed.

## Authentication

Rider and Admin API routes use Bearer JWT authentication.
Permissions are checked on the server.

Device routes use the x-device-key header with the
configured DEVICE_KEY.

Public registration creates rider accounts.
Passwords are hashed with bcrypt.

## Main API Endpoints

Paths below are relative to the base URL.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/register | Public | Register a rider |
| POST | /api/auth/login | Public | Obtain a JWT |
| GET | /api/users/me | JWT | View own profile |
| PATCH | /api/users/me | JWT | Update full name or phone |
| GET | /api/users/me/stats | JWT | View own ride totals |
| GET | /api/stations | JWT | List station availability |
| POST | /api/stations | Admin | Create a station |
| GET | /api/bikes | JWT | List and filter bikes |
| POST | /api/bikes | Admin | Create a bike and QR |
| PATCH | /api/bikes/:id/status | Admin | Change available/maintenance status |
| GET | /api/bikes/:id/lock-status | Device key | Read lock state |
| POST | /api/bikes/:id/location | Device key | Update location |
| GET | /api/bikes/:id/location | JWT | Read latest location |
| POST | /api/bikes/:id/unlock | Rider | Start a rental using a QR payload |
| POST | /api/rentals/:id/end | Rider | Complete own rental |
| GET | /api/rentals/history | Rider | View own rental history |
| GET | /api/wallets/me | Rider | View balance and unpaid charges |
| POST | /api/wallets/me/charges/:id/pay | Rider | Pay an unpaid charge |
| POST | /api/wallets/me/demo-top-up | Rider | Add demonstration funds when enabled |
| POST | /api/reports | Rider | Submit a problem report |
| GET | /api/reports | Admin | List and filter reports |
| GET | /api/admin/stats | Admin | View service totals |

## Rental and Billing Behaviour

Starting a rental checks the rider, QR payload, bike
availability, maintenance records, and existing active
rentals.

Rental creation and bike state changes occur within
a database transaction.

Completing a rental checks ownership, active status,
the return station, and available capacity.

Completion records the return, locks the simulated bike,
calculates billing, and attempts wallet payment within
the same transaction.

Demonstration billing uses:

- The configured tariff's rate and billing unit
- Round-up billing
- A 10% discount for a student whose verification flag
  is enabled

If the wallet has insufficient funds, the rental can
complete and the charge remains unpaid.

An unpaid charge can be settled later.
Repeated successful payment of the same charge is rejected.

Demo top-up is disabled by default. Enable it locally with
ENABLE_DEMO_TOP_UP=true for demonstration testing.
It is not a real payment gateway, and repeated top-up
requests add funds again.

## Location and Ride Metrics

Authenticated devices submit bike coordinates.
Location updates accumulate distance for an active rental.

Completed rentals store:

- distance_km
- co2_saved_g
- calories_burned

The default factors of 120 grams of CO2 and 40 calories
per kilometre are demonstration estimates, not approved
scientific values or measured health results.

Distance depends on received coordinate samples.
Sparse samples, noise, and numeric rounding affect accuracy.

## Device Simulator

Run the simulator with a bike ID:

    node scripts/device-client.js 11

Replace 11 with the bike being demonstrated.

The simulator uses DEVICE_KEY and polls the lock-status
endpoint. It prints simulated lock and unlock actions.

This demonstrates software state changes; it does not
verify a physical lock or physical unlock acknowledgement.

## Endpoint to User-Story Mapping

Mappings indicate backend support, not completion of
every acceptance criterion or frontend workflow.

| Method | Endpoint | User stories |
|---|---|---|
| POST | /api/auth/register | US-001, US-003, US-004 |
| POST | /api/auth/login | US-002, US-030 |
| GET | /api/users/me | US-001, US-004 |
| PATCH | /api/users/me | US-004 |
| GET | /api/users/me/stats | US-029: supporting trip metrics only |
| GET | /api/stations | US-005, US-007, US-008, US-009 |
| POST | /api/stations | US-028 |
| GET | /api/bikes | US-008, US-025 |
| POST | /api/bikes | US-010, US-028 |
| PATCH | /api/bikes/:id/status | US-024, US-025, US-028 |
| POST | /api/bikes/:id/unlock | US-010, US-011, US-013, US-025 |
| GET | /api/bikes/:id/lock-status | US-010, US-011, US-012 |
| POST | /api/bikes/:id/location | US-014 |
| GET | /api/bikes/:id/location | US-014 |
| POST | /api/rentals/:id/end | US-009, US-012, US-016, US-017, US-018 |
| GET | /api/rentals/history | US-017, US-029: supporting trip records |
| GET | /api/wallets/me | US-015, US-016 |
| POST | /api/wallets/me/charges/:id/pay | US-016 |
| POST | /api/wallets/me/demo-top-up | US-015: demonstration only |
| POST | /api/reports | US-020 |
| GET | /api/reports | US-021, US-024, US-028 |
| GET | /api/admin/stats | US-023, US-028, US-030 |

### Coverage limits

- US-005: station coordinates support a future map;
  this milestone has no frontend map.
- US-011 and US-012: lock behaviour is simulated.
  Physical unlock acknowledgement and confirmation
  that the bike is locked before completion remain open.
- US-013: rejected unlocks do not create rentals or charges;
  the support interface remains future work.
- US-015: top-up uses demonstration funds, not a payment provider.
- US-017 and US-018: tariff and discount assumptions
  still need final client confirmation.
- US-029: estimated grams are available; the requested
  percentage comparison with a car trip is not implemented.
- US-006, US-019, US-022, US-026, and US-027 have no
  completed endpoint workflow in this milestone.
  
## API Documentation

- [User API](docs/users-api.md)
- [Station API](docs/stations-api.md)
- [Bike API](docs/bikes-api.md)
- [Device API](docs/device-api.md)
- [Location API](docs/location-api.md)
- [Rental API](docs/rentals-api.md)
- [Billing and wallet API](docs/billing-api.md)
- [Reports and administration API](docs/reports-admin-api.md)

## Postman Tests

[Public Postman collection](https://documenter.getpostman.com/view/60753597/2sBYPxzWB8)
  
[Download the collection](postman/collections/smart-bike-rental-m3.postman_collection.json)

[Testing instructions and evidence](docs/testing/README.md)

Import the JSON collection into Postman Desktop.

Run folders 01–06 in order with one iteration.
The server and database must be running.

Supply deviceKey locally to enable device checks.
Enable runDemoTopUp only when intentionally testing the
demo top-up endpoint and when the server enables it.

Recorded local run:

- 61 assertions passed
- 0 failed assertions
- 0 runtime errors

Conditional charge-payment requests did not execute in
that run because the main rider had no outstanding charge.

A separate manual scenario verified:

- Rental completion with an empty wallet
- An unpaid charge
- Demo wallet top-up
- Successful charge payment
- Duplicate-payment rejection

The manual scenario used fixed test IDs and is documented
separately. It is not included in the exported 39-request
collection.

These results verify the recorded scenarios, not every
possible input or concurrent execution.

## ERD

[Editable diagram](docs/erd.drawio)

![ERD](docs/erd.png)

The ERD includes the Milestone 3 user profile and rental
metric fields added by schema/04_milestone3_updates.sql.
It contains 15 entities and 27 relationships.

## Traceability: Entities to User Stories

| Entity | Justifying user stories |
|---|---|
| users | US-001, US-002, US-003, US-004, US-018, US-028, US-030 |
| stations | US-005, US-006, US-007, US-008, US-009, US-026, US-027 |
| bikes | US-008, US-010, US-014, US-025 |
| rentals | US-010, US-011, US-012, US-013, US-023 |
| wallets | US-015, US-016 |
| tariffs | US-017 |
| rental_charges | US-016, US-017, US-018 |
| wallet_transactions | US-015, US-016, US-019 |
| reports | US-020, US-021, US-024 |
| maintenance_records | US-024, US-025 |
| chat_conversations | US-013, US-022 |
| chat_messages | US-022 |
| penalties | US-019 |
| bike_movements | US-026, US-027 |
| station_supply_targets | US-027 |

Database support for a story does not mean its complete
application workflow has been implemented.

US-003 has no age-based database eligibility restriction.
A rejected unlock does not create an active rental or charge.

## Database Design Notes

- Plural lowercase snake_case table names
- Primary keys on every table
- Foreign keys with explicit deletion rules
- Unique email addresses and bike QR codes
- One wallet per user and one charge per rental
- Checks for statuses, coordinates, amounts, and time ranges
- Partial unique indexes for one active rental per rider/bike
- Partial unique indexes against duplicate successful payments

Cross-table rules also require service-layer validation
and transaction handling.

## Milestone 2 Database Verification

The original schema and seed scripts were executed against
an empty smart_bike_rental_test database.

| Verification | Result |
|---|---|
| Full table-creation script | Passed |
| Full seed-data script | Passed |
| Sample data in all 15 tables | Passed |
| Duplicate email rejected | Passed |
| Invalid wallet user foreign key rejected | Passed |
| Invalid bike status rejected | Passed |
| Seed staff wallet balance | 70.00 |
| Seed student wallet balance | 68.50 |

These are the original Milestone 2 seed results, before
later API tests changed development data.

### Original Seed Row Counts

| Table | Rows |
|---|---:|
| users | 3 |
| stations | 3 |
| bikes | 3 |
| rentals | 3 |
| wallets | 2 |
| tariffs | 3 |
| rental_charges | 3 |
| wallet_transactions | 5 |
| reports | 3 |
| maintenance_records | 3 |
| chat_conversations | 3 |
| chat_messages | 5 |
| penalties | 2 |
| bike_movements | 4 |
| station_supply_targets | 3 |

Seed accounts, locations, prices, penalties, and supply
targets are fictional. The two seed penalties remain unpaid.

## Open Requirements and Limitations

The following need confirmation or further implementation:

- Physical device acknowledgement and lock verification
- Final return-location conditions
- Real payment provider integration
- Approved insufficient-funds policy
- Production tariffs, billing units, and rounding rules
- Student verification workflow and approved discount policy
- Penalty rules and applicability
- Tracking permissions and approved metric formulas
- Chat and redistribution workflows
- Busy-period definitions and supply targets
- Carbon-savings percentage calculation
- Broader concurrency and failure-path testing

The final backlog contains Rider and Admin stories.
The Milestone 2 brief also mentions Company-role coverage;
that discrepancy still requires TA clarification.

## Milestone 4 — Frontend and PWA Implementation

### Frontend Technology

- React and Vite
- React Router and Axios
- Leaflet and OpenStreetMap
- QR code scanning and manual entry
- Vite PWA Plugin
- Service Worker and Web App Manifest
- Responsive Rider and Admin interfaces

### Implemented Features

| Feature | Status |
|---|---|
| Rider registration and login | Implemented |
| Role-based access protection | Implemented |
| Interactive station map | Implemented |
| Station and bike availability | Implemented |
| QR-based bike unlocking | Implemented |
| Active rental timer | Implemented |
| Bike location tracking | Implemented |
| Rental completion and billing | Implemented |
| Ride history and wallet management | Implemented |
| Demo wallet recharge | Implemented |
| Outstanding charge payment | Implemented |
| User profile management | Implemented |
| Ride statistics | Implemented |
| Problem reporting | Implemented |
| Admin report management | Implemented |
| Admin station management | Implemented |
| Admin bike management | Implemented |
| Admin statistics dashboard | Implemented; live data and access restriction verified |
| QR code generation and download | Implemented |
| Responsive mobile layouts | Implemented |
| PWA installation | Implemented |
| Basic offline interface | Implemented |

### Frontend Setup

Keep PostgreSQL and the backend server running.

From the repository root:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm.cmd run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Health check: http://localhost:3001/api/health

Enable ENABLE_DEMO_TOP_UP=true in the backend environment
when testing demonstration wallet recharge.

### Frontend Page to User-Story Mapping

| Page | User stories supported |
|---|---|
| /register | US-001, US-003, US-004 |
| /login | US-002, US-030 |
| /stations | US-005, US-007, US-008, US-009 |
| /bikes | US-008, US-025 |
| /unlock/:bikeId | US-010, US-011, US-013, US-025 |
| /ride | US-012, US-014, US-016, US-017, US-018 |
| /history | US-015, US-016, US-017, US-029 |
| /profile | US-001, US-004, US-018, US-029 |
| /report (also /reports) | US-020 |
| /admin/stations | US-028 |
| /admin/bikes | US-024, US-025, US-028 |
| /admin/reports | US-021, US-024, US-028 |
| /admin/stats | US-023, US-028, US-030 |
| /offline.html | Offline PWA support (cross-cutting requirement) |

These mappings describe implemented support, not completion of all
acceptance criteria. Physical locking and payments are simulated,
and estimated trip metrics do not implement a car-trip percentage comparison.

### Production Build and Preview

From the frontend directory:

```powershell
npm.cmd run build
npm.cmd run preview
```

Production preview: http://localhost:4173

The backend CORS configuration supports the default
development and local production preview origins.

### Progressive Web App

The application includes:

- Web App Manifest
- Service Worker
- 192px and 512px application icons
- Maskable application icon
- Standalone application display
- Basic offline application shell and offline banner
- Install App button when the browser exposes its install prompt (iOS uses Add to Home Screen)
- Network-first GET data caching for stations, bikes, ride history and profile; session-scoped private cache with logout cleanup
- Limited runtime caching for requested OpenStreetMap tiles (no prefetch)
- Server unavailability error handling

PWA installation, login, navigation and offline interface
loading were tested using Microsoft Edge.

Live database operations require backend connectivity.
Offline transaction synchronization is not implemented. Wallet and admin
statistics are not cached, and mutation requests are never cached.

### Final PWA and Admin Statistics Smoke Checks

Final production update verified on 21 December 2026:

| Check | Result |
|---|---|
| Vercel build and production deployment after PR #38 | Passed |
| Admin statistics page loads live database totals | Passed (screenshot) |
| Install App button visible in Chrome | Passed (screenshot) |
| Rider opening /admin/stats redirects to /stations | Reported passed |

The screenshot showed two registered riders, three stations, three bikes,
two available bikes and one bike in maintenance. The values reflect the
demonstration database at the time of the check.

The earlier mobile/offline checks remain documented below. Repeat testing
of the new profile/bike caching, refresh action, installation prompt action,
and offline unlock with the final build is still recommended. Earlier
47-check manual and 61-assertion Postman results remain unchanged.

Copilot evidence: [PWA manifest setup screenshot](docs/copilot/pwa-manifest-setup.png)
and [Copilot-assisted frontend initialization commit](https://github.com/salemyoussouf94-debug/smart-bike-rental-ETM/commit/7d6b567493862f44ca2bce47fe381fd5381cb324).

### Final Integration Testing

| Test category | Passed | Failed |
|---|---:|---:|
| Admin functionality | 24 | 0 |
| Rider functionality | 23 | 0 |
| Total manual checks | 47 | 0 |

The reported manual checks covered authentication,
navigation, permissions, rentals, billing, profiles,
station management, bike management and problem reports.

These checks are separate from the 61 successful
Postman assertions recorded in Milestone 3.

### Mobile Responsiveness Testing

Mobile layout testing was performed using Microsoft Edge
with an iPhone 16 simulated viewport of 393 x 852 pixels.

| Interface | Result |
|---|---|
| Login | Passed |
| Bike Stations | Passed |
| Station map | Passed with occasional loading delays |
| Bike unlocking | Passed |
| Active ride | Passed |
| Rental completion | Passed |
| History and Billing | Reviewed successfully |
| My Profile | Reviewed successfully |
| Report a Problem | Passed |
| Admin bike management | Reviewed successfully |
| Admin station management | Reviewed successfully |
| Admin report management | Reviewed successfully |

The reviewed sections fitted the simulated mobile viewport.

### Mobile Rental Verification

| Verification | Result |
|---|---|
| Bike ID | 5 |
| Rental ID | 18 |
| Manual QR validation | Passed |
| Rental creation | Passed |
| Ride timer | Passed |
| Bike location display | Passed |
| Rental completion | Passed |
| Rental charge | 4.00 EGP |
| Payment status | Paid |
| Initial wallet balance | 24.00 EGP |
| Final wallet balance | 20.00 EGP |

The wallet deduction matched the rental charge.

Distance, estimated CO2 savings and calories remained
zero because no new GPS movement was recorded during
this rental.

### Production Build Results

| Verification | Result |
|---|---|
| Production compilation | Passed |
| Build duration | 0.508 seconds |
| PWA version | 2.0.0 |
| Service worker generation | Passed |
| PWA generation mode | generateSW |
| Precached entries | 15 |
| Precache size | 934.39 KiB |
| Offline station information | Passed |
| Offline wallet protection | Passed |
| Dedicated offline page | Passed |
| Offline page caching | Passed |
| Try Again button | Passed |
| Online connectivity recovery | Passed |
| Live station data restoration | Passed |
| Mobile responsive testing | Passed (browser emulation) |
| Online browser console errors | None observed in earlier testing |

Generated files include:

- dist/sw.js
- dist/offline.html
- Generated Workbox JavaScript file

The dedicated offline page was successfully tested using mobile browser emulation with network connectivity disabled. Online recovery was verified after restoring connectivity.

Automatic navigation to the dedicated offline page still requires further verification. A subsequent physical iPhone smoke test is recorded below.

The build reported a non-blocking bundle-size warning.
Code splitting remains a potential performance improvement.

### Live HTTPS Deployment and Physical Mobile Check

- **Live application:** https://smart-bike-rental-etm.vercel.app
- **API health:** https://smart-bike-rental-etm.vercel.app/api/health
- Hosting: Vercel Hobby (frontend and Express API).
- Database: Neon PostgreSQL Free, connected to the production deployment.
- [Deployment configuration and setup instructions](docs/vercel-deployment.md)

The deployed database uses fictional demonstration records, not
the local development database. Secrets and demo passwords are
configured outside GitHub.

Manual deployment verification on 21 December 2026:

| Verification | Result |
|---|---|
| Vercel production deployment | Ready |
| HTTPS API health endpoint | Passed |
| Admin and rider login | Passed |
| Live station data and map | Passed |
| Rider history, profile, reports and demo recharge checks | Reported passed |
| Physical iPhone rider login | Reported passed |
| Offline station behavior on physical iPhone | Reported passed |
| Return to online live data after reconnection | Reported passed |

Deployment status, health response and desktop login results were
shown in screenshots. Additional rider and physical phone results
were reported by the tester. Full device-specific camera, automatic
offline-page navigation and hardware-lock testing remain outstanding.
This deployment is a university demonstration, not a real-money
payment or production hardware service.

### Milestone 4 Limitations

- External map tiles may take additional time to load.
- Offline support includes the application interface and previously saved station information.
- Cached station availability may be outdated until connectivity is restored.
- Starting and completing rentals requires an active backend connection.
- Wallet payments and demo recharge require backend connectivity.
- Offline ride history is limited to previously cached data when available.
- The comprehensive mobile layout checks used browser emulation; a subsequent physical iPhone smoke test covered login, offline station behavior and connectivity recovery.
- Physical camera scanning requires further verification.
- Physical bike-lock integration requires hardware testing.
- Wallet recharge uses demonstration funds.
- Earlier unresolved business requirements remain applicable. 

### Final Integration and Contributions

The frontend and backend were integrated through Rider
and Admin workflows, mobile layout checks, rental and
billing verification, PWA installation and production
compilation.

Team contributions and reviews are recorded through
GitHub commits and pull requests.