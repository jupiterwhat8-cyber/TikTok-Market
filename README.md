# Tiktok Market

A responsive multi-vendor reseller marketplace built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and SQLite. The starter includes a seeded product warehouse, seller registration and KYC uploads, admin review, wallet records, order dispatch and settlement, notifications, and polling-based customer support chat.

## Run locally

Requirements: Node.js 20.9 or later and npm.

```powershell
npm install
npm run db:setup
npm run dev
```

Open `http://localhost:3000`. The included `.env` is configured for a local SQLite database. For deployment, copy `.env.example`, set a unique `SESSION_SECRET` (at least 32 random bytes), and configure `DATABASE_URL` for the database you use.

## Seeded administrator

- Email: `jupiterwhat8@gmail.com`
- Password: `12344321`
- Admin dashboard: `/admin`

The seed stores a bcrypt hash, not the password. Change the seeded credentials before deploying publicly. User passwords and withdrawal PINs are also stored only as bcrypt hashes and are never returned by APIs.

## Database and seed commands

- `npm run db:generate` generates the Prisma client.
- `npm run db:push` applies the current Prisma schema to the configured database.
- `npm run db:seed` seeds the administrator, catalog, profit tiers, and payment settings.
- `npm run db:setup` runs schema setup and the seed script.
- `npm run images:generate` downloads the pinned, non-premium Unsplash product photographs and writes their attribution and catalog manifest.
- `npm run images:verify` checks the photo count, JPEG signatures, source attribution, catalog mapping, and SHA-256 uniqueness.
- `npm run build` generates the client and builds the production app.
- `npm run build:pages` verifies and builds the isolated static catalog preview, then copies the complete image catalog to `static-site/out` for GitHub Pages.
- `npm start` starts the production server.

The default Prisma datasource is SQLite. To use PostgreSQL, change the datasource provider in `prisma/schema.prisma` to `postgresql`, update `DATABASE_URL`, and generate/apply the schema using your deployment migration process.

## Included workflows

- Phone/email registration, country calling-code selector, image-based KYC upload, approval states, and atomic user + support-thread + welcome-message creation.
- Product catalog with 36 seeded products, search/category filters, favorites, likes, shop imports, and direct order creation for imported products.
- Seller wallet, receipt-backed deposit requests, PIN-protected withdrawals, admin financial approvals, and transaction history.
- Incoming order confirmation, capital reservation, countdown settlement, admin force-complete, and notifications.
- Admin seller/KYC, order, finance, payment settings, profit-tier, and customer-support inbox screens.
- Customer support text/image messages refreshed by polling, plus a server-side settlement worker for long-lived Node deployments.
- Persistent language selection and translated navigation/common labels for English, Burmese, Chinese, Thai, Lao, Vietnamese, Japanese, Korean, Spanish, French, Arabic, Hindi, and Russian.

## Deployment notes

GitHub Pages publishes a separate, static catalog preview from `static-site` to `https://jupiterwhat8-cyber.github.io/TikTok-Market/`; the workflow deploys on pushes to `main`. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository. The Pages export includes the 36 curated product photographs and source credits, but Pages cannot host the full seller application, APIs, SQLite database, uploads, chat, or settlement worker. For the complete service, run the root Next.js app on a persistent Node.js host. Uploads are stored under `public/uploads`, so this configuration is intended for a persistent host with a writable filesystem. For multi-instance/serverless production, use private object storage and a shared job/cron worker instead of local files and the in-process timer. Payment instructions and approvals are manual; connect a compliant payment provider before handling real funds. Configure HTTPS, rotate the seeded admin password and session secret, and complete legal, privacy, KYC, and financial compliance review before public launch.
