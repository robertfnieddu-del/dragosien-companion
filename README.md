# Dragosien Companion

Private, mobile-first companion app for tracking Dragosien economy data. The current warehouse module supports manual stock entry, CSV import/export, and an append-only change history in the browser. It does not automate browser actions, scrape Dragosien, or access game accounts.

## Current warehouse module (v0.2.0)

- Resource catalogue with common Dragosien materials and custom resources.
- Manual entry of the new total stock for a resource.
- Every manual update and imported row creates a dated history record with previous quantity, new quantity, delta, source, and note.
- CSV import columns: `resource,quantity,unit,note`. `resource` and `quantity` are required. Quantities are absolute new stock totals, not movements. Existing resources are matched by name; unknown names are added to the catalogue.
- CSV export of current recorded stock.
- No historical sample balances are preloaded as current data.

## Data storage note

This first warehouse iteration stores data in the browser's local storage on the device and browser where it is entered. It is not yet shared across devices and can be lost if browser site data is cleared. Export CSV backups regularly. The next backend step will move this data to the authenticated API and PostgreSQL so the web app, Android app, and Chatty can use one shared source of truth.

## Architecture

- `apps/web`: React + TypeScript + Vite + installable PWA frontend.
- `apps/api`: Node.js + Express + TypeScript backend scaffold.
- `packages/shared/prisma`: PostgreSQL data model (Prisma).
- Future AI clients (Companion chat and ChatGPT/MCP) will call the same authenticated backend tools and calculation services.

## Start locally

1. Copy `.env.example` to `.env` and change the database password.
2. Start PostgreSQL: `docker compose up -d`
3. Install dependencies: `npm install`
4. Generate Prisma client: `npm run db:generate`
5. Create database tables: `npm run db:migrate`
6. Start web and API: `npm run dev`

Web: http://localhost:5173  
API health: http://localhost:4000/health

## Deployment direction

Deploy the web app and API as separate services, with a managed PostgreSQL instance in an EU region. Put the API behind HTTPS. Keep database credentials and AI provider keys server-side. Add authentication before exposing any service publicly.

## Important integration boundary

The first release is manually maintained. Any future automated game-data import must use an interface explicitly authorized by the Dragosien operator. Do not store Dragosien passwords or implement scraping/bots.
