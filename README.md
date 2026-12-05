# StoreRate — FullStack Store Rating Platform

A role-based full-stack web application built with **Express.js**, **PostgreSQL**, and **React.js** (Vite) where users can browse registered stores and submit/modify 1–5 star ratings.

## Tech Stack
- **Backend**: Node.js, Express.js, JWT authentication, `bcryptjs`, `pg`
- **Database**: PostgreSQL (`users`, `stores`, `ratings` normalized schema with check constraints, unique constraints, triggers, and indexes)
- **Frontend**: React 18, React Router, Vite, Lucide Icons

## Project Structure
- `backend/` — Express API server, PostgreSQL schema/seed, validation, integration tests
- `frontend/` — React SPA with role-based views for System Admin, Normal User, and Store Owner
- `render.yaml` — Render Blueprint for 1-click deployment (PostgreSQL + single Web Service)

## Setup & Run Locally

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Configure environment (`backend/.env`)**
   Update `DATABASE_URL` if your PostgreSQL credentials differ from:
   ```env
   DATABASE_URL=postgresql://postgres@localhost:5432/store_rating_db
   ```

3. **Initialize schema & seed demo data**
   ```bash
   npm run db:init
   npm run db:seed
   ```

4. **Start backend and frontend**
   In two terminals:
   ```bash
   npm run dev:backend
   ```
   ```bash
   npm run dev:frontend
   ```
   Open `http://localhost:5173`.

## Hosting on Render

This repo is configured so Express serves both `/api/*` and the built React frontend (`frontend/dist`) from a single Render Web Service connected to a Render PostgreSQL database, and automatically creates tables and seeds initial demo data on first boot.

### Option A: Render Blueprint (Recommended)
1. Push this `store-rating-app` folder to a GitHub repository.
2. In the [Render Dashboard](https://dashboard.render.com), click **New +** -> **Blueprint**.
3. Connect your GitHub repository — Render will automatically read `render.yaml` and provision:
   - **PostgreSQL**: `store-rating-db`
   - **Web Service**: `store-rating-app`
4. Click **Apply** and wait for the build & deploy to finish.

### Option B: Manual Render Setup
1. **Create PostgreSQL Database**: In Render -> **New +** -> **PostgreSQL**, create a database and copy its **Internal Database URL**.
2. **Create Web Service**: In Render -> **New +** -> **Web Service**, connect your repo with:
   - **Runtime**: `Node`
   - **Build Command**: `npm run render:build`
   - **Start Command**: `npm run render:start`
   - **Health Check Path**: `/api/health`
3. **Environment Variables**:
   - `NODE_ENV` = `production`
   - `SERVE_FRONTEND` = `true`
   - `AUTO_SEED` = `true` (seeds demo accounts/stores only if `users` table is empty)
   - `JWT_SECRET` = *(generate a strong random string)*
   - `DATABASE_URL` = *(paste your Render Internal Database URL)*

## Seeded Demo Accounts (Password: `Password@123`)
- **System Administrator**: `admin@storerate.com`
- **Normal User**: `aarav.user@storerate.com`
- **Store Owner**: `owner.freshmart@storerate.com`

## Running Backend Integration Tests
```bash
npm run test:backend
```
