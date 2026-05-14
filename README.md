# SmartDesk (prototype)

Internal helpdesk: **Express API** + **React (Vite)** + **MongoDB**, with **JWT** auth.

## Prerequisites

- Node.js 20+ (LTS recommended)
- MongoDB running locally or a connection string (e.g. Docker: `docker run -d -p 27017:27017 mongo:7`)

## Setup

1. Install dependencies from the repo root:

   ```bash
   npm install
   ```

2. API environment — copy `apps/api/.env.example` to `apps/api/.env` and set values:

   - `MONGODB_URI` — e.g. `mongodb://127.0.0.1:27017/smartdesk`
   - `JWT_SECRET` — long random string for local dev
   - Optional: `IT_SEED_EMAIL` / `IT_SEED_PASSWORD` for the seed script

3. Create an IT user (one-time):

   ```bash
   npm run seed:it
   ```

   This uses `IT_SEED_EMAIL` / `IT_SEED_PASSWORD` from `apps/api/.env` (see `apps/api/.env.example`).

4. Run API + web together:

   ```bash
   npm run dev
   ```

- Web UI: http://localhost:5173 (proxies `/api` to the API)
- API: http://localhost:4000

## Usage

- Register as an **employee** from the UI (role is always `employee` from registration).
- Log in as **IT** using the seeded email/password.
- Employees see only their tickets; IT sees all tickets and can assign / change status.

## Roles

- **employee**: create tickets, view own tickets, comment on own tickets.
- **it**: view all tickets, assign, change status, comment on any ticket.
