# Dragosien Companion

Private, mobile-first companion app for tracking Dragosien economy data. This initial scaffold uses manual data entry only. It does not automate browser actions, scrape Dragosien, or access game accounts.

## Architecture

- `apps/web`: React + TypeScript + Vite + installable PWA frontend.
- `apps/api`: Node.js + Express + TypeScript backend.
- `packages/shared/prisma`: PostgreSQL data model (Prisma).
- Future AI clients (Companion chat and ChatGPT/MCP) will call the same authenticated backend tools and calculation services.

## Requirements

- Node.js 20.19+ or 22.12+
- Docker Desktop / Docker Engine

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
