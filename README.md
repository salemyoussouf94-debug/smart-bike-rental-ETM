# Smart Bike Rental App — ETM

Software Engineering — GIU Cairo  
Milestone 2: Database Design and Implementation

## Overview

A PostgreSQL database design for a smart bike rental service.
The design is based on the final Milestone 1 backlog.

This milestone includes data modelling, an ERD, SQL schema,
sample data, and database verification.

## Team

The responsibilities below describe the planned task allocation.
Actual contributions are recorded through commits and pull requests.

| Name | Student ID | Assigned responsibility |
|---|---|---|
| Youssef Salem | 19003975 | Team leader, repository, README, integration, and submission |
| Moaz Mohamed | 19002962 | User accounts and related sample data |
| Mohamed Sherif | 19002916 | ERD review, relationships, and comparison with SQL |
| Youssef Barakat | 19002937 | Database testing and verification |
| Amr Darwish | 19007143 | Bikes and related sample data |
| Yassin Mohamed | 19002454 | Chat tables and related sample data |
| Omay Hisham | 19005847 | Reports, maintenance, and related sample data |
| Omar Elgammal | 19001272 | Wallets, tariffs, charges, penalties, transactions, and financial sample data |
| Abdelaziz Elshimy | 19008381 | Stations, bike movements, supply targets, and related sample data |
| Ahmed Dorgham | 19007813 | Rentals and related sample data |


## ERD

Editable diagram: [erd.drawio](docs/erd.drawio)

![ERD](docs/erd.png)

The ERD contains 15 entities and 27 relationships.
Primary keys, foreign keys, data types, and relationship
cardinalities are shown in the diagram.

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

US-003 is supported by having no age-based eligibility constraint.
US-013 does not require a failed unlock to create an active rental
or a charge.

## Database

- DBMS: PostgreSQL 18
- Management tool: pgAdmin 4
- Main database: smart_bike_rental
- Verification database: smart_bike_rental_test

### Scripts

1. schema/01_create_tables.sql
   Creates all tables, foreign keys, constraints, and indexes.
2. schema/03_seed_data.sql
   Inserts fictional sample data into every table.

Constraints and indexes are included in 01_create_tables.sql,
so a separate 02_constraints_indexes.sql is not required.

### Running the Scripts

1. Create an empty database named smart_bike_rental.
2. Open its Query Tool in pgAdmin.
3. Open and execute the entire 01_create_tables.sql file.
4. Open and execute the entire 03_seed_data.sql file once.
5. Check the Messages panel for errors.

Run the scripts in numeric order.
They are intended for an empty database, not repeated execution
against an already populated database.

Passwords and local connection credentials must not be committed.

## Design Notes

- Tables use plural lowercase snake_case names.
- Each table has a primary key.
- Relationships are implemented using foreign keys.
- UNIQUE constraints protect email addresses, bike QR codes,
  one wallet per user, and one charge per rental.
- CHECK constraints validate statuses, coordinates, amounts,
  and relevant time ranges.
- Partial unique indexes prevent multiple active rentals for
  the same bike or rider.
- Partial unique indexes prevent multiple successful payments
  for the same rental charge or penalty.
- Each foreign key has an explicit ON DELETE rule with a
  justification in the SQL comments.
- Successful seed payments and top-ups update transaction
  records and wallet balances together.
- Available-bike counts, return spaces, rental duration, and
  user statistics can be derived from stored data.

Cross-table business rules, such as checking Admin/Rider roles,
station capacity, maintenance availability, and locking before
trip completion, are not fully enforced by this schema alone.

## Verification Results

The scripts were executed on an empty smart_bike_rental_test
database.

| Verification | Result |
|---|---|
| Full table-creation script | Passed |
| Full seed-data script | Passed |
| All 15 tables contain sample data | Passed |
| Duplicate email rejected by UNIQUE constraint | Passed |
| Nonexistent user rejected by wallet foreign key | Passed |
| Invalid bike status rejected by CHECK constraint | Passed |
| Test staff wallet balance | 70.00 |
| Test student wallet balance | 68.50 |

The pgAdmin-generated ERD was opened for comparison with
the draw.io design.

### Expected Sample Row Counts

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

All accounts, locations, prices, penalties, and supply targets
in the seed script are fictional testing values.
Password placeholders are not usable authentication hashes.
The two sample penalties remain unpaid.

## Open Requirements

The following details still require confirmation:

- Valid return-location conditions.
- Wallet top-up methods and insufficient-funds policy.
- Actual rental rates, billing units, and rounding rules.
- Student verification and discount eligibility.
- Penalty amount and applicability to staff.
- Tracking permissions and required user statistics.
- Redistribution workflow, busy periods, and supply targets.
- Carbon-savings calculation and required trip data.

The final backlog contains Rider and Admin stories but no
Company stories. Milestone 2 requests Company-role coverage.
This discrepancy requires clarification with the TA.

The optional carbon-savings feature is deferred until its
calculation method is confirmed.
