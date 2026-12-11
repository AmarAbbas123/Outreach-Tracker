# Outreach Tracker

> A full-stack web application to manage link-building outreach from one place — clients, campaigns, AI-assisted data cleaning, prospects database, Kanban pipeline, templates, manual outreach logs, follow-up tasks, won backlinks, and ROI analytics.

---

## Implemented Features (Phase 1 MVP Complete)

- **Authentication & Workspace Isolation** — Register, login, JWT access + HTTP-only refresh cookie rotation, and forgot/reset password flow.
- **Clients & Campaigns** — Organize work by client, track link goals, budgets, and campaign-level stats (completed campaigns enforced read-only unless reopened).
- **Data Cleaning Workspace (Module 4A)** — Upload CSV/TSV/XLSX (with multi-sheet picker), spreadsheet grid, rule & Gemini AI cleaning operations, 50-step undo/redo, deduplication, and validated handoff to Outreach Database.
- **Prospects Database (Module 4B)** — Strict CSV/XLSX import with downloadable `.xlsx` template, duplicate & blacklist checks, named prospect lists, search/filters, and bulk actions.
- **Kanban & Table Pipeline (Module 5)** — Drag-and-drop 9 stages from `New` to `Link Live` + automatic `Won Link` modal prompt and full status history tracking.
- **Email Templates (Module 6)** — Manage pitch & follow-up templates with `{{variable}}` merge tags, live prospect preview, and missing-contact warnings.
- **Outreach Log & Prospect Detail (Module 7)** — Compose from template, copy draft or launch `mailto:`, idempotent **Mark as Sent** (auto-schedules follow-up task), **Log Reply** (auto-closes open follow-ups), and full email + status timeline.
- **Tasks & Follow-ups (Module 8)** — `Today`, `Overdue`, `Upcoming`, and `Done` queues with timezone-accurate day boundaries, 1-click snooze, and sidebar urgency badge.
- **Won Links Tracker (Module 9)** — Standalone `/app/links` tracker with `live`/`pending`/`lost` states, `lostDate` tracking, filters, total/average cost metrics, and CSV export.
- **Dashboard & Reports (Module 10)** — Date-range filtered KPIs, conversion funnel, daily Emails Sent vs Replies activity chart, Recent Replies feed, and ROI breakdown exports.
- **Settings (Module 11)** — Profile, timezone, signature & follow-up delay defaults, Domain Blacklist CRUD, Workspace Tags Manager, full JSON/CSV data export, and password-confirmed Account Deletion.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4, React Router, TanStack Query |
| Backend | Node.js, Express 4, Zod validation, Multer, PapaParse, SheetJS (`xlsx`) |
| Database | MongoDB + Mongoose 8 |
| Auth | JWT access tokens + HTTP-only refresh token cookies (`bcryptjs` passwords) |
| AI | Google Gemini (`@google/genai`) |
| Testing | Node built-in test runner (`node:test`) |

---

## Local Development

```bash
# 1. Install frontend and backend dependencies
npm install
npm --prefix server install

# 2. Configure environment files
cp .env.example .env
cp server/.env.example server/.env
# Fill in MONGO_URI, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, and GEMINI_API_KEY in server/.env

# 3. Optional: Seed a complete demo workspace (demo@outreachtracker.io / DemoPass123!)
npm run seed

# 4. Run frontend (port 5173) and backend (port 5000) in separate terminals
npm run server:dev
npm run dev
```

### Share on the Same Wi-Fi

Start the backend and frontend using the commands above. The frontend listens on the local network, and its API requests follow the same host to your backend on port `5000`. On the computer running the app, find its Wi-Fi IPv4 address with `ipconfig` (Windows) or `ip addr` (Linux). On another device connected to that Wi-Fi, open `http://<computer-ip>:5173` (for example, `http://192.168.1.25:5173`). If prompted, allow Node.js through the computer's private-network firewall. Keep both development servers running while sharing.

### Running Tests & Type Checks

```bash
# Run Data Cleaning unit tests + Backend API tests (27 tests)
npm test

# Type check & production build
npx tsc --noEmit
npm run build
```

---

## Deployment Guide

### Option A: Split Deploy (Vercel Frontend + Render Backend — Recommended)

1. **Database (MongoDB Atlas):**
   - Ensure your production cluster user has read/write access and allow Render's outbound IPs (or `0.0.0.0/0` in Network Access if using Render dynamic IPs).
2. **Backend (Render Web Service via `render.yaml`):**
   - Connect your GitHub repo on [Render](https://render.com) → **New Blueprint** (uses [render.yaml](file:///d:/personal%20project/outreach-tracker/render.yaml)).
   - Set environment variables:
     - `NODE_ENV=production`
     - `MONGO_URI=<your-production-mongodb-uri>`
     - `CLIENT_URL=https://<your-vercel-domain>` (comma-separated if using custom + preview domains)
     - `COOKIE_SAMESITE=none` (required for cross-origin refresh cookies over HTTPS)
     - `GEMINI_API_KEY=<your-gemini-key>`
   - Verify `/api/v1/health` returns `200 OK`.
3. **Frontend (Vercel via `vercel.json`):**
   - Import the repo on [Vercel](https://vercel.com) ([vercel.json](file:///d:/personal%20project/outreach-tracker/vercel.json) configures Vite SPA rewrites).
   - Set Environment Variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`
   - Deploy and update `CLIENT_URL` on Render to match your live Vercel URL.

### Option B: Single-Host Deploy (Railway / Render / VPS)

```bash
npm install && npm --prefix server install
npm run build
SERVE_CLIENT=true NODE_ENV=production node server/server.js
```

Set `CLIENT_URL` and `VITE_API_URL` (e.g. `https://yourdomain.com/api/v1` or omit `VITE_API_URL` before build if hosting on the same origin `/api/v1`), and `COOKIE_SAMESITE=lax`.

---

## Part 10 Checklist — Launching Your First Real Campaign

1. Register your production account (do not use demo credentials in production).
2. Open **Settings**: verify your **Timezone**, **Email Signature**, **Default Follow-up Days** (e.g. 3 days), and add any blocked domains under **Domain Blacklist**.
3. Create your **Client** and first active **Campaign** (with Target URLs, Link Goal, and Budget).
4. Create at least 2 **Email Templates** (initial pitch + follow-up #1) and verify preview variable rendering.
5. Import prospects via **Data Cleaning** (try [sample-data/messy-prospects-demo.csv](file:///d:/personal%20project/outreach-tracker/sample-data/messy-prospects-demo.csv) first) or `.xlsx`/`.csv` strict import.
6. Run outreach from **Prospect Detail** (`Copy` / `Open in Mail App` → `Mark as Sent`), follow up via **Tasks**, log replies with **Log Reply**, drag wins to **Link Live**, and record links in **Won Links**.
