# ManzilMaps

A full-stack, Wanderlog-inspired AI travel planning platform with **TomTom Maps & Search**, **Route Optimization**, **Offline PWA Access**, **Shareable Itineraries**, **Budget & Group Expense Splitting**, **Smart Packing Checklists**, and **Reservations Tracking**.

## Key Features

- **Unified Home & Trip Workspace**: Discover trending destinations, resume saved trips, and manage itineraries alongside a live split-screen map.
- **TomTom Maps, Search & Traffic**: Autocomplete place search, click-to-pin reverse geocoding, and optional live traffic tile overlay with automatic OpenStreetMap / Nominatim fallback when no API key is set.
- **Route Optimization**: Nearest-neighbor + 2-opt TSP refinement plus TomTom Routing (`computeBestOrder=true`) and OSRM / offline Haversine fallbacks, per-leg distance/time breakdown, and Google Maps export.
- **Offline PWA & Exports**: Service Worker (`public/sw.js`) + Web App Manifest (`public/manifest.json`) + Offline Manager to cache trips and map tiles locally, plus JSON, `.ics` calendar, and printable PDF views.
- **AI Travel Assistant & Trip Wizard**: 5-step AI itinerary builder, smart packing checklists, and context-aware AI assistant proxied securely through `/api/ai/chat` (Groq / Gemini with graceful fallback).
- **Full-Stack Persistence & Sharing**: Express + Prisma + SQLite backend with HTTP-only JWT cookies, bcrypt passwords, password management, persistent trip sharing (`/shared/:shareId`), and contact form persistence.

## Tech Stack

- **Frontend**: React 18, TypeScript, React Router 7, Vite 6, Tailwind CSS 4, Motion, Leaflet / React-Leaflet, Radix UI, Sonner
- **Backend**: Node.js, Express 4, TypeScript, Prisma ORM 5, SQLite, JWT, bcrypt
- **APIs**: TomTom Maps/Search/Routing (OSM/OSRM fallback), Groq / Google Gemini AI (server proxy)

## Project Structure

```text
ManzilMaps/
├── .github/                  # CI workflow, issue & PR templates
├── docs/                     # Installation, API key, and debugging guides
├── public/                   # PWA manifest, service worker, SVG favicon
├── server/                   # Express + Prisma + SQLite backend
│   ├── prisma/schema.prisma  # User, Trip, and ContactMessage models
│   ├── src/
│   │   ├── app.ts            # Express app factory & error handling
│   │   ├── index.ts          # HTTP server entry point & graceful shutdown
│   │   ├── lib/prisma.ts     # Shared Prisma client singleton
│   │   ├── middleware/       # JWT verification middleware
│   │   └── routes/           # auth, trips (incl. sharing), ai, contact
│   └── tests/api.test.mjs    # Backend API integration tests
├── src/
│   ├── app/
│   │   ├── components/       # Navigation, MapView, HeroMap, AIChatWidget, trip-views
│   │   ├── config/tomtom.ts  # TomTom & OpenStreetMap fallback config
│   │   ├── contexts/         # AuthContext & TripContext
│   │   ├── lib/              # API client, AI client, geocode, routing, offline
│   │   ├── pages/            # Landing, Home, CreateTrip, Trip, FinalItinerary, etc.
│   │   └── routes.tsx        # Application route definitions
│   └── styles/               # Tailwind & theme tokens
├── tests/core.test.mjs       # Routing, offline & config unit tests
├── tsconfig.json             # Frontend TypeScript config
└── vite.config.ts            # Vite bundler & /api dev proxy config
```

## Quick Start

### 1. Configure Environment Variables

```bash
cp .env.example .env
cp server/.env.example server/.env
```

- **Frontend (`.env`)**: `VITE_TOMTOM_API_KEY` (optional; falls back to OpenStreetMap if omitted)
- **Backend (`server/.env`)**: `DATABASE_URL="file:./dev.db"`, `JWT_SECRET`, and `GROQ_API_KEY` or `GEMINI_API_KEY`

See [docs/API_KEYS.md](docs/API_KEYS.md) for key setup details.

### 2. Install Dependencies & Initialize Database

```bash
npm install
npm --prefix server install
npm run prisma:setup
```

### 3. Run Development Servers

Start the backend (`http://localhost:4000`) and frontend (`http://localhost:5173`):

```bash
# Terminal 1 — Backend
npm run server:dev

# Terminal 2 — Frontend (proxies /api to localhost:4000)
npm run dev
```

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health and AI provider configuration flags |
| `POST` | `/api/auth/signup` | Create user account (sets HTTP-only JWT cookie) |
| `POST` | `/api/auth/login` | Sign in with email and password |
| `POST` | `/api/auth/demo` | Sign in with Demo Traveler account |
| `POST` | `/api/auth/change-password` | Update password for authenticated user |
| `GET/PUT` | `/api/auth/me` | Fetch or update authenticated user profile |
| `GET/POST` | `/api/trips` | List or create user trips |
| `GET/PUT/DELETE` | `/api/trips/:id` | Read, update, or delete an owned trip |
| `POST` | `/api/trips/:id/share` | Generate persistent share token for a trip |
| `GET` | `/api/trips/shared/:shareId` | Fetch public read-only view of a shared trip |
| `POST` | `/api/ai/chat` | Proxy chat/itinerary requests to Groq or Gemini |
| `POST` | `/api/contact` | Persist contact form submissions |

## Scripts & Verification

```bash
npm run typecheck     # Typecheck frontend and backend
npm test              # Run unit tests + backend API integration tests
npm run build         # Build production frontend bundle
npm run server:build  # Compile backend TypeScript to server/dist
npm run verify        # Run typecheck, tests, and production build
```

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [API Keys & Services](docs/API_KEYS.md)
- [Debugging Guide](docs/API_DEBUGGING.md)
- [Contributing](CONTRIBUTING.md)
- [Attributions](ATTRIBUTIONS.md)

## License

Released under the [MIT License](LICENSE).
