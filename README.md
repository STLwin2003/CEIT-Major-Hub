# CEIT Major Hub

Community platform for the Computer Engineering and Information Technology (CEIT) major at Pathein Technological University.

## Project structure

- `frontend/` — React, Vite, and TypeScript client.
- `backend/` — Node.js and TypeScript REST API, Express routes, and Prisma schema/migrations.
- `docs/system-design.md` — Phase 2 architecture and data design.
- `supabase/` — Supabase setup and security notes.

## Requirements

- Node.js 20 or newer and npm.
- Node.js 20 or newer and npm (Node.js is used by the frontend and backend).
- A Supabase project for Auth, PostgreSQL, and private Storage.

## Local setup

1. Copy `.env.example` to `.env` and fill in local Supabase project values. Keep `.env` private.
2. Start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

3. Start the backend in another terminal:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

4. The frontend is served at `http://localhost:5173`; the API is at `http://localhost:8000`.

The starter API exposes only health endpoints. The frontend Supabase and Axios clients are configured from public project/API URL settings, but login and business workflows will be added in later milestones. Prisma migrations use `DIRECT_URL`; API runtime database access uses `DATABASE_URL`. Keep both database credentials in trusted backend/deployment environments and use a restricted runtime database role. Never use a Supabase service-role key in the browser.
