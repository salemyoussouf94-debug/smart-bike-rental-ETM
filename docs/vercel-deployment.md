# Vercel + PostgreSQL demo deployment (Milestone 4)

The Vercel configuration deploys the Vite frontend and the existing Express API
on one HTTPS origin. Local development commands remain unchanged.

1. Use a Vercel Hobby project linked to this GitHub repository. Import the
   repository root (not the frontend subdirectory). The included vercel.json
   chooses the build commands, output folder, API rewrites and SPA deep links.
   Select Node.js 24.x in Project Settings if needed.
2. Create a new, empty **free** Neon PostgreSQL database (via the Vercel
   Marketplace or a separate Neon account). Connect it to the Vercel project's
   Production environment. Do not point the demo initialization at a real
   database. Use the provider's TLS-enabled pooled DATABASE_URL, and when
   available DATABASE_URL_UNPOOLED for initial migrations.
3. Configure these **server-only** environment variables in Vercel Production:

| Variable | Value |
|---|---|
| DATABASE_URL | Neon pooled connection string with TLS |
| DATABASE_URL_UNPOOLED | Direct connection string with TLS, optional |
| JWT_SECRET | Unique cryptographically random secret |
| DEVICE_KEY | Unique cryptographically random secret |
| DEMO_ADMIN_PASSWORD | Unique random password, 16–72 UTF-8 bytes |
| DEMO_RIDER_PASSWORD | Different unique random password, 16–72 UTF-8 bytes |
| SMARTBIKE_INIT_DEMO_DB | true |
| RENTAL_TARIFF_ID | 1 |
| CO2_SAVED_G_PER_KM | 120 |
| CALORIES_PER_KM | 40 |
| ENABLE_DEMO_TOP_UP | true |

Never commit secret values or prefix a secret with VITE_. The build uses
VITE_API_URL=/api for the browser, so a separate API domain is unnecessary.
4. Deploy main. The opt-in build initializer runs the repository's schema and
   fictional seed scripts in one transaction on a blank database, sets usable
   passwords for admin@example.com and student@example.com, and validates
   the schema. It skips reseeding an existing database and skips preview
   deployments. The staff account remains a disabled seed placeholder.
   Keep demo passwords private and share them only with authorized testers.
5. Open the assigned HTTPS URL, check /api/health, sign in using the demo
   accounts, verify bikes and stations from the database, and test the
   rental/payment flow and PWA. Add the verified deployment URL to README.

This is a university demonstration with simulated payments and fictional data.
The free plans have usage limits. Do not select a paid plan or enable paid
add-ons. The public deployment and end-to-end verification are still pending.

