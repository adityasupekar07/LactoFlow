# Smart Dairy (LactoFlow)

A multi-tenant Dairy Collection Center & Milk Society OS built with Node.js, Express, Prisma, PostgreSQL, Redis, and React + TypeScript.

## Overview

Smart Dairy helps dairy collection centers and milk societies manage daily operations end-to-end, scoped per tenant (`Admin`):

- **Auth & Shift Settings**: HttpOnly cookie authentication with Redis session caching, configurable morning/evening shift hours, and payment cycles (`DAILY`, `WEEKLY`, `TEN_DAY`, `BIWEEKLY`, `MONTHLY`).
- **Farmer Management**: Register and manage farmers (`Customer`) with unique numeric codes and milk types (`COW` / `BUFFALO`).
- **Milk Collection**: Twice-daily milk entry (`MilkEntry`) with live rate calculation, immutable calculation snapshots, audit trails (`MilkEntryAudit`), offline retry queue, and receipt generation.
- **Rate Charts**: Configurable `RATE_TABLE` matrices and `BASE_DIFFERENTIAL` formulas with Excel import validation and Redis caching.
- **Cattle Feed & Advances**: Track feed dealers, purchases (`FoodPurchase`), sales (`FoodSale`), remaining stock, and farmer cash advances (`Advance` / `AdvanceTransaction`).
- **Billing & Settlements**: Periodic `BillSettlement` runs with SHA-256 preview fingerprinting, FIFO deduction of feed and advances, balance carry-forward, and printable bill sheets.
- **AI & Voice Assistant**: Read-only analytics endpoints (`/api/v1/ai/*`) and SSE/voice/TTS proxy to `ai-service` (Node.js + Vercel AI SDK + Gemini 2.5 Flash + Groq Whisper + Google Cloud TTS, with HS256 internal JWT + RBAC).

For the AI, voice-action, and n8n automation roadmap, see [features.md](./features.md).

## Tech Stack

- **Backend**: Node.js, Express 5, TypeScript, Prisma ORM, PostgreSQL 17, Redis 7, `decimal.js`, Zod, Winston
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, TanStack React Query, React Hook Form, Oxlint
- **AI Service**: Node.js 24, Express 5, TypeScript, Vercel AI SDK (`@ai-sdk/google`), Groq Whisper STT, Google Cloud TTS, Prisma (`ai_assistant` schema), Redis 7, Winston

## Project Structure

```text
.
├── ai-service/          # Node.js + TypeScript AI & Voice microservice (port 8080)
├── admin-frontend/      # React + Vite Super Admin Panel (port 5175)
├── backend/             # Express + TypeScript + Prisma API server (port 5000)
├── frontend/            # React + Vite + Tailwind CSS web app (port 5173)
├── docker-compose.yml   # Full-stack Docker setup (Postgres, Redis, Backend, AI, Nginx Frontend)
├── features.md          # AI, Agents & n8n automation blueprint
└── .env.example         # Root Docker Compose environment template
```

## Getting Started

### Option 1: Local Development

#### Prerequisites
- Node.js (v20+ recommended)
- PostgreSQL 17 (or compatible Postgres instance)
- Redis 7 (optional, for session/rate caching)

#### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL, DIRECT_URL, JWT secrets, and optional REDIS_URL
npm install
npx prisma generate
npx prisma db push
npm run dev
```
The backend runs on `http://localhost:5000` by default.

#### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Edit .env with your Firebase Web SDK config if needed
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` by default.

### Option 2: Docker Compose

```bash
cp .env.example .env
# Update all placeholder secrets/passwords in .env
docker compose up -d --build
```

The frontend is served via Nginx on `http://localhost:80` and proxies `/api/v1` to `node-backend:5000`.

## Available Scripts

### AI Service (`ai-service/`)
- `npm run dev` — Start development server with `nodemon` and `tsx`
- `npm run build` — Compile TypeScript (`tsc`)
- `npm start` — Run compiled server (`node dist/server.js`)
- `npm run test:day1` .. `test:day4` — Run unit and contract tests

### Backend (`backend/`)
- `npm run dev` — Start development server with `nodemon` and `tsx`
- `npm run build` — Compile TypeScript (`tsc`)
- `npm start` — Run compiled server (`node dist/server.js`)
- `npm run test:phase2a` .. `test:phase2e` — Run rate chart & API contract tests

### Frontend (`frontend/`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Type-check and build for production (`tsc -b && vite build`)
- `npm run lint` — Run Oxlint
- `npm run preview` — Preview production build
