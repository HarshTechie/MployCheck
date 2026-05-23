# VerifyFlow

> A role-based verification/approval workflow built end-to-end with **Angular 21 + Node.js/Express + MongoDB Atlas**.

Workspace members ("users") submit records — passport scans, address proofs, employment letters, etc. — and administrators review them, marking each as **Verified** or **Rejected**. Every action streams into a live activity feed.

---

## 🔑 Test Credentials (seeded dummy data)

After running `npm run seed` once, these accounts exist in MongoDB:

| Role              | User ID    | Password     | What you can do |
|-------------------|-----------:|--------------|-----------------|
| **Administrator** | `admin`    | `Admin123!`  | Full access — manage users, verify/reject any record, see workspace analytics |
| General User      | `neha.k`   | `Neha1234!`  | Submit & track own records |
| General User      | `raj.m`    | `Raj12345!`  | Submit & track own records |
| General User      | `priya.s`  | `Priya123!`  | Submit & track own records |

> ⚠️ Make sure to select the **matching role** in the login dropdown. The backend enforces that the selected role equals the account's actual role (returns `403 AUTH_ROLE_MISMATCH` otherwise).

The seed also inserts **32 sample records** across all owners and **25+ activity events** so the dashboard has real data on first boot.

You can also **self-register** a new account from the login page → "Create one". Self-registered accounts are always created as `USER` role (only existing admins can promote them).

---

## 🚀 Quick Start

### Prerequisites
- **Node.js ≥ 20**
- **MongoDB Atlas account** (free tier works — get a connection string from Database → Connect → Drivers)

### 1. Backend setup
```powershell
cd backend
copy .env.example .env
```

Edit `.env`:

```ini
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/verifyflow?retryWrites=true&w=majority
JWT_ACCESS_SECRET=<generate with command below>
JWT_REFRESH_SECRET=<generate with command below — must differ>
CORS_ORIGIN=http://localhost:4200
```

Generate each secret with:
```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Whitelist your IP in **Atlas → Network Access** (`0.0.0.0/0` is fine for local dev).

Install and seed:
```powershell
npm install
npm run seed       # populates users + records + activity
npm run dev        # starts API on http://localhost:4000
```

### 2. Frontend setup
```powershell
cd ../frontend
npm install
npm start          # opens http://localhost:4200
```

### 3. Log in
Open `http://localhost:4200` → use one of the credentials above.

---

## 🧪 What to Try (5-Minute Tour)

### As **Administrator** (`admin / Admin123!`)
1. Land on dashboard — see KPI cards with live sparklines, records table (all workspace records), live activity feed
2. **Sidebar → Users** → table with search/filter — click "Add user" → create a new member
3. Edit a record via row menu → flip its status to **Verified** → watch the activity feed pick up the event within ~15 s
4. **Topbar → bell icon** → notifications panel showing recent activity with unread badge
5. **Topbar → search bar** (or press **⌘K / Ctrl+K**) → type "passport" → see grouped results across records & users → click a result to jump
6. **Topbar → sun/moon icon** → light/dark theme toggle (preference persists across reloads)

### As **General User** (`neha.k / Neha1234!`)
1. Land on dashboard — see only your own records
2. Notice the sidebar has **no Users link** and no admin widgets (role-based UI rendering via `*vfHasRole` directive)
3. Click **"New record"** → submit a record → it appears with status **PENDING**
4. Try the row menu — you can edit/delete only your own **pending** records (backend enforces this too)
5. Try the row menu on a record you don't own (admin view) — you'll see only "View" (backend would reject the rest with 403)

### As a **brand new account** (self-register)
1. Login page → click **"Create one"** → fill the form → submit
2. Auto-signed-in, land on dashboard
3. See the welcome empty state with **"Submit your first record"** CTA → click → fill the dialog → first record created

---

## ✨ Feature Highlights

| Area | What's there |
|---|---|
| **Auth** | Login, register, JWT access tokens (15min) + opaque refresh tokens in HttpOnly cookies (7 days), token rotation on every refresh, reuse-detection auto-revoke |
| **Role-based access** | 3 enforcement layers — `roleGuard` on routes, `*vfHasRole` directive in templates, `requireRole(...)` middleware on backend routes |
| **Records CRUD** | Create / Read / Update / Delete with row-scoped visibility — owners see theirs only, admins see everything; only admins can change status to Verified/Rejected |
| **Users CRUD** | Admin-only — list, search, role + status filters, add/edit dialog, soft-delete with confirm |
| **Live activity feed** | 15-second polling with `shareReplay`, severity-tinted events, filter chips (records/users/comments) |
| **Notifications** | Bell dropdown in topbar with unread badge, last-seen timestamp persisted to localStorage |
| **Global search** | ⌘K/Ctrl+K shortcut, debounced typeahead across records (+ users for admin), grouped dropdown, click-to-navigate with query-param prefill |
| **Theme system** | Light / Dark / System modes — Material 21 M3 tokens + custom CSS variables, persisted preference |
| **Loading UX** | Skeleton rows on every async list, artificial 400–900 ms latency on dev API to exercise the loaders |
| **Error handling** | Backend `ApiError` envelope, frontend interceptor maps to friendly snackbars, 401 auto-logout |

---

## 🏗️ Architecture

### Frontend — `frontend/src/app/`
```
core/        # Auth service, guards, interceptors, models, low-level services
shared/      # Reusable atoms (glass-card, stat-card, skeleton, confirm-dialog, page-header, empty-state, has-role directive, pipes)
layouts/     # App shell (sidebar, topbar, scrim) with role-aware nav + responsive drawer
features/
  ├── auth/        # Login + Register pages, lazy-loaded
  ├── dashboard/   # Overview page, analytics-grid, records-table, activity-feed, record dialogs
  ├── records/     # Standalone records page
  ├── users/       # Admin users CRUD page + dialogs
  ├── profile/     # User profile page
  └── settings/    # Theme + preferences page
```

- **Standalone components throughout**, `ChangeDetectionStrategy.OnPush`, **signals + RxJS interop** (`toSignal`)
- **Lazy-loaded feature routes** (`loadComponent` / `loadChildren`)
- **Material 21 M3** with `mat.theme()` + custom design tokens
- **Glassmorphism** dark theme + a clean white light theme

### Backend — `backend/src/`
```
config/      # zod-validated env, Mongoose connect (retry+backoff), Pino logger, constants
utils/       # ApiError class, asyncHandler, jwt sign/verify, password hash/verify, response helpers
middleware/  # auth, rbac, validate (zod), error handler, rate limit, latency simulator
models/      # User, Record, RefreshToken, Activity (Mongoose 8 + bcrypt hooks)
api/
  ├── auth/        # login, register, refresh, logout, me
  ├── users/       # CRUD + filters (admin-only)
  ├── records/     # CRUD with role-scoped list filtering
  ├── analytics/   # /summary — KPIs + 7-day sparkline series
  └── activity/    # workspace events feed
app.ts       # Express composition (helmet, cors, compression, cookie-parser, rate-limit)
server.ts    # Bootstrap with graceful shutdown
```

- **TypeScript end-to-end** with strict mode
- **Mongoose 8** with bcrypt password hashing, TTL indexes for refresh tokens & activity events
- **MVC architecture** — routes → controllers → services → models
- **All inputs validated with zod**, errors mapped to a stable JSON envelope

---

## 📡 API Reference (base: `http://localhost:4000/api/v1`)

| Method | Path | Auth | Role | Purpose |
|---|---|---|---|---|
| POST | `/auth/login` | — | — | Sign in with `userId` + `password` + `role` |
| POST | `/auth/register` | — | — | Create a `USER` account |
| POST | `/auth/refresh` | refresh cookie | — | Rotate access token |
| POST | `/auth/logout` | bearer | any | Revoke current refresh token |
| GET  | `/auth/me` | bearer | any | Current user profile |
| GET  | `/records` | bearer | role-scoped | List records (owner-only for USER, all for ADMIN) |
| GET  | `/records/:id` | bearer | owner+admin | Fetch one |
| POST | `/records` | bearer | any | Submit new record (status defaults to PENDING) |
| PATCH | `/records/:id` | bearer | owner-while-pending or admin | Edit / verify / reject |
| DELETE | `/records/:id` | bearer | owner-while-pending or admin | Delete |
| GET  | `/users` | bearer | ADMIN | List users with search + filters |
| GET  | `/users/:id` | bearer | ADMIN | Fetch one |
| POST | `/users` | bearer | ADMIN | Create user (any role) |
| PATCH | `/users/:id` | bearer | ADMIN | Edit user (role, status, etc.) |
| DELETE | `/users/:id` | bearer | ADMIN | Soft-delete user |
| GET  | `/analytics/summary` | bearer | any | KPIs + sparkline series |
| GET  | `/activity?limit=20` | bearer | any | Recent workspace events |
| GET  | `/health` | — | — | Liveness probe |

**Response envelope** (consistent across all endpoints):
```json
{ "success": true,  "data": { ... }, "error": null, "meta": { "page": 1, "limit": 20, "total": 32 } }
{ "success": false, "data": null,    "error": { "code": "AUTH_INVALID_CREDENTIALS", "message": "..." } }
```

---

## 🛠️ Tech Stack

**Frontend** — Angular 21, Angular Material 21 (M3), TypeScript 5.9, RxJS 7, Signals, standalone components, lazy routing
**Backend** — Node.js 20+, Express 4, Mongoose 8, MongoDB Atlas, JWT (jsonwebtoken), bcrypt, zod, Pino, Helmet, express-rate-limit
**Tooling** — Nodemon + ts-node for dev, Angular CLI builder, dotenv

---

## 🐛 Troubleshooting

| Symptom | Fix |
|---|---|
| `[db] connect failed` on backend boot | Whitelist your current IP in MongoDB Atlas → Network Access |
| Login returns 403 `AUTH_ROLE_MISMATCH` | The selected role in the dropdown doesn't match the account's actual role — pick the right one from the credentials table |
| Dashboard KPIs all zero | Re-run `npm run seed` in `backend/` |
| `Cannot find module '@angular/material/*'` | Make sure `frontend/tsconfig.json` has `"moduleResolution": "bundler"` (not `"node"`) |
| `mat-icon` shows literal text "menu" | Material Icons font failed to load — check the Network tab; `index.html` includes the font link |
| 401 on every API call | Token expired — log out and back in, or wait for the silent refresh interceptor to handle it |

---

## 📁 Project Structure

```
MployCheck/
├── backend/
│   ├── src/
│   │   ├── config/        env, db, logger, constants
│   │   ├── utils/         ApiError, asyncHandler, jwt, password, response
│   │   ├── middleware/    auth, rbac, validate, error, rate-limit, delay
│   │   ├── models/        User, Record, RefreshToken, Activity
│   │   ├── api/           auth, users, records, analytics, activity
│   │   ├── scripts/       seed.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── nodemon.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/       auth, http, models, services
│   │   │   ├── shared/     components, directives, pipes, validators, imports
│   │   │   ├── layouts/    app-layout (sidebar, topbar)
│   │   │   ├── features/   auth, dashboard, records, users, profile, settings
│   │   │   ├── app.component.ts
│   │   │   ├── app.config.ts
│   │   │   └── app.routes.ts
│   │   ├── environments/
│   │   ├── main.ts
│   │   ├── index.html
│   │   └── styles.scss
│   ├── angular.json
│   ├── package.json
│   └── tsconfig.json
│
└── README.md          ← you are here
```

---

## ⚖️ License & Notes

This was built as an internship assignment demonstrating end-to-end full-stack patterns:
- Lazy-loaded standalone Angular components with signal-based state
- JWT auth with refresh-token rotation + reuse detection
- Role-based access at three layers (route, UI, API)
- Production-shaped backend (MVC + validation + error envelope + rate-limit + graceful shutdown)
- Modern UI with light/dark theme, glassmorphism, animations, responsive layout

The seeded data is intentionally realistic — KYC, employment verification, address proofs — to mirror a real back-office workflow tool.
