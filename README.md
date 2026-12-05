# WorkNexus — Integrated Job Board, Corporate Hiring & Freelance Marketplace

A production-grade full-stack platform uniting **corporate/startup hiring**, a **fixed-scope & custom-brief freelance marketplace**, a **Contributing Partner Company portal (`شركة مساهمة`)**, and a **Platform Supporter recognition hub (`داعم للموقع`)** across Web (Next.js) and Mobile (Flutter).

**Live Web Deployment:** https://worknexus-platform.vercel.app

## Project Structure

- `backend/` — Express + TypeScript + SQLite (`node:sqlite`) REST API (`http://localhost:4001/api`)
- `web/` — Next.js 15 App Router + TypeScript + Tailwind CSS web application (Vercel-ready)
- `flutter/` — Cross-platform Flutter mobile app sharing the same REST API

## 1. Backend Server & Database Setup / Seed

Requires **Node.js 22+** (uses built-in `node:sqlite`, zero native compilation required).

```bash
cd backend
npm install
npm run seed    # Seeds SQLite database at backend/data/worknexus.db
npm run dev     # Starts REST API at http://localhost:4001
```

Environment variables (optional):
- `PORT=4001`
- `JWT_SECRET=your-secret-key`
- `DATA_DIR=./data`

## 2. Web Frontend Dev / Build / Deployment

```bash
cd web
npm install
npm run dev     # Starts Next.js web app at http://localhost:3001
npm run build   # Production build verification
```

Environment variables (optional):
- `BACKEND_URL=http://localhost:4001` — When set, `/api/*` proxies to the Express+SQLite backend; when omitted (e.g., Vercel serverless deployment), `/api/[...path]` runs directly on Next.js serverless routes with pre-seeded demo data.
- `JWT_SECRET=your-secret-key`

### Seeded Demo Accounts (Password: `DemoPass123!`)
- **Candidate:** `layla@candidate.dev`
- **Recruiter:** `marcus@veridiancloud.io`
- **Freelancer:** `tariq@haddadstudio.dev`
- **Client / Buyer:** `daniel@novapay.co`
- **Contributing Partner (`شركة مساهمة`):** `nadia@qimmah.vc`
- **Platform Supporter (`داعم للموقع`):** `omar@atlasfoundation.org`

## 3. Flutter Mobile App

```bash
cd flutter
flutter pub get
flutter analyze
flutter test
flutter run
```

To point the Flutter app at a custom or live API URL:
```bash
flutter run --dart-define=API_BASE_URL=https://your-live-domain.vercel.app/api
```
By default, Android emulators target `http://10.0.2.2:4001/api` and desktop/iOS targets `http://localhost:4001/api`.
