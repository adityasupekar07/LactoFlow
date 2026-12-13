# Smart Dairy (LactoFlow)

A full-stack, multi-tenant **Dairy Collection Center & Milk Society OS** built with **Node.js, Express 5, TypeScript, Prisma, PostgreSQL, Redis, React 19, Vite, and Tailwind CSS v4**, featuring a **Multilingual AI Voice & Analytics Assistant** and a dedicated **Super Admin SaaS Control Panel**.

---

## Key Features

### 1. Dairy Owner Operations (`frontend/` — Port `5173`)
- **Authentication & Multi-Tenant Isolation**: HttpOnly cookie JWT auth with Redis session caching, phone/password + Firebase OTP support, and strict tenant scoping per `Admin` (dairy).
- **Morning & Evening Milk Collection**: Shift-wise milk intake (`COW`, `BUFFALO`, `MIX`) with real-time FAT/SNF rate lookup, immutable calculation snapshots, audit trails (`MilkEntryAudit`), offline retry queue, and printable receipts.
- **Dynamic Rate Charts**: Supports `BASE_DIFFERENTIAL` formulas and `RATE_TABLE` (FAT × SNF) Excel matrix imports with full table preview, enable/disable controls, and custom delete confirmation modals.
- **Farmer Directory & Plan Limits**: Register and manage farmers (`Customer`) with unique numeric codes, milk types, and automatic enforcement of the active subscription plan's `maxFarmers` limit.
- **Cattle Feed & Cash Advances**: Manage feed dealers, purchases (`FoodPurchase`), feed sales (`FoodSale`), stock levels, and farmer cash advances (`Advance` / `AdvanceTransaction`).
- **Billing & Settlements**: Periodic `BillSettlement` runs (`DAILY`, `WEEKLY`, `TEN_DAY`, `BIWEEKLY`, `MONTHLY`) with SHA-256 preview fingerprinting, FIFO deduction of feed and advances, carry-forward balances, and printable bill sheets.
- **Multilingual UI (English, Hindi & Marathi)**: Complete translation across the Landing Page, Dashboard, Rate Charts, Billing, AI Assistant, and Subscription & Plans.

### 2. AI Voice & Analytics Assistant (`ai-service/` — Port `8080`)
- **Voice & Text Chat**: Powered by **Vercel AI SDK** (`@ai-sdk/google`, Gemini models), **Groq Whisper** (`whisper-large-v3-turbo`) for Speech-to-Text, and **Google Cloud Text-to-Speech** (with multi-language audio playback in English, Hindi, and Marathi).
- **12 Read-Only Dairy Analytics Tools**: Query today's milk collection, 7-day trends, farmer details, pending balances, rate charts, and feed inventory directly from the live database.
- **Strict Scope & Tenant Isolation**: Responds strictly within Smart Dairy operations using HS256 internal JWT + RBAC authentication and isolated `ai_assistant` Prisma schema + SSE streaming.

### 3. Subscriptions, Free Trial & Razorpay Billing (`backend/` + `frontend/`)
- **Configurable Free Trial**: New dairies automatically receive a configurable free trial (default 15 days, managed from the Super Admin panel).
- **First-Time Trial Bonus**: When a dairy activates a paid plan for the first time, configured free trial days are added on top of the selected plan duration.
- **Razorpay Checkout & Signature Verification**: Secure server-side Razorpay order creation (`NEW` and `EXTEND` modes) and HMAC-SHA256 signature verification.
- **Extend Current Plan**: Dairy owners can extend their active plan via Razorpay from their remaining expiry date without losing unused days.
- **Strict Access Control & Support Popup**: Suspended or expired dairies are blocked at both the API middleware (`403 ACCOUNT_SUSPENDED` / `403 SUBSCRIPTION_EXPIRED`) and UI levels, with a post-login popup displaying support contact details and a **Request Access** form.

### 4. Super Admin SaaS Control Panel (`admin-frontend/` — Port `5175`)
- **Platform Overview & Analytics**: MRR/revenue metrics, active vs. trial vs. expired dairy counts, and expiring-soon alerts.
- **Registered Dairies & Individual Detail View**: Search, filter, inspect full dairy profiles (owner info, location, farmer count, total milk collected/entries, rate charts, settlements, feed sales, advances, subscription & payment history), edit details, suspend/activate access, renew/assign plans, and **Extend Access Till Date**.
- **Subscription Plans & Trial Settings**: Create/update subscription tiers (`maxFarmers`, monthly/yearly pricing, AI access, features) and configure default free trial days/plan.
- **Payments, Renewals & Audit Logs**: Track Razorpay and manual payments (`UPI`, `BANK_TRANSFER`, `CASH`), manage Super Admin team roles (`SUPER_ADMIN`, `SUPPORT_ADMIN`, `BILLING_ADMIN`), and view audit logs.
- **Live Access Request Notifications**: Header notification bell polling `DAIRY_ACCESS_REQUESTED` events so Super Admins can review and restore dairy access immediately.

### 5. Farmer / User Portal (`user-frontend/` — Port `5176`)
- **Mobile + OTP Login**: Farmers authenticate with their registered 10-digit mobile number and OTP (`/api/v1/farmer-portal/auth/otp-login`).
- **Registered-Dairy Discovery & Switcher**: Shows **only** the dairies (`Admin`) where a dairy owner registered the user's mobile number, with a persistent header switcher to move between dairies.
- **Scoped Farmer Analytics**: Read-only **Overview**, **Milk Collection** (shift/date filters), **Advances**, **Feed & Sales**, and **Bill Settlements** (with printable receipt) in **English, Hindi, and Marathi**, strictly isolated per `(adminId, mobile)`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend API (`backend/`)** | Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL, Redis, Zod, `decimal.js`, Winston, Razorpay REST API |
| **Dairy Frontend (`frontend/`)** | React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, TanStack React Query, React Hook Form, Lucide Icons, Oxlint |
| **Super Admin Frontend (`admin-frontend/`)** | React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, TanStack React Query, Lucide Icons |
| **AI Microservice (`ai-service/`)** | Node.js 24, Express 5, TypeScript, Vercel AI SDK (`@ai-sdk/google`), Groq Whisper STT, Google Cloud TTS, Prisma (`ai_assistant` schema), Redis, Winston |

---

## Project Structure

```text
.
├── admin-frontend/      # React + Vite Super Admin Panel (port 5175)
├── ai-service/          # Node.js + TypeScript AI & Voice microservice (port 8080)
├── backend/             # Express + TypeScript + Prisma API server (port 5000)
├── frontend/            # React + Vite + Tailwind CSS Dairy Web App (port 5173)
├── user-frontend/       # React + Vite Farmer / User Portal (port 5176)
├── docker-compose.yml   # Full-stack Docker setup (Postgres, Redis, Backend, AI, Frontend)
├── features.md          # AI, Agents & automation roadmap
└── .env.example         # Root Docker Compose environment template
```

---

## Getting Started

### Prerequisites
- **Node.js** v20+ (v24 LTS recommended for `ai-service`)
- **PostgreSQL** 17 (or compatible Postgres instance)
- **Redis** 7 (for session, rate-chart, and AI caching)

### 1. Backend Setup (`:5000`)
```bash
cd backend
cp .env.example .env
# Configure DATABASE_URL, DIRECT_URL, JWT_SECRET, REDIS_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, SUPER_ADMIN_*
npm install
npx prisma generate
npx prisma db push
npm run seed:super-admin   # Seed initial Super Admin & default subscription plans
npm run dev
```

### 2. AI Service Setup (`:8080`)
```bash
cd ai-service
cp .env.example .env
# Configure DATABASE_URL, REDIS_URL, GOOGLE_GENERATIVE_AI_API_KEY, GROQ_API_KEY, INTERNAL_JWT_SECRET
npm install
npx prisma generate
npm run dev
```

### 3. Dairy Frontend Setup (`:5173`)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

### 4. Super Admin Frontend Setup (`:5175`)
```bash
cd admin-frontend
npm install
npm run dev
```

### Docker Compose (Production / Full Stack)
```bash
cp .env.example .env
# Update all placeholder secrets and credentials in .env
docker compose up -d --build
```

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start development server (`nodemon` + `tsx`)
- `npm run build` / `npx tsc --noEmit` — Type-check and compile TypeScript
- `npm start` — Run compiled server (`node dist/server.js`)
- `npm run seed:super-admin` — Seed Super Admin user, default plans, and platform trial settings
- `npm run test:phase2a` .. `test:phase2e` — Run rate chart and API contract tests

### AI Service (`ai-service/`)
- `npm run dev` — Start development server (`nodemon` + `tsx`)
- `npm run build` — Compile TypeScript (`tsc`)
- `npm run test:day1` .. `test:day4` — Run unit and contract tests

### Dairy Frontend (`frontend/`) & Admin Frontend (`admin-frontend/`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check and build for production (`tsc -b && vite build`)
- `npm run lint` — Run linter
- `npm run preview` — Preview production build
