# ManzilMaps 🌍

A full-stack, Wanderlog-inspired travel planning application featuring **TomTom Maps & Search**, **Route Optimization**, **AI Itinerary Generation**, **Offline PWA Access**, **Budget & Group Expense Splitting**, **Packing Checklists**, and **Reservations/Flight Tracking**.

## Key Features

- **Unified Home & Dashboard**: Seamless navigation between discovery, recent destinations, and saved user trips.
- **TomTom Maps, Search & Traffic**: Autocomplete place search, reverse geocoding (click anywhere on the map to pin stops), and optional live traffic tile overlay (with automatic OpenStreetMap / Nominatim fallback when no TomTom key is provided).
- **Route Optimization**: Nearest-neighbor + 2-opt TSP + TomTom Routing API (`computeBestOrder=true`) to auto-arrange stops, draw road polylines, show distance/time per leg, and export to Google Maps.
- **Offline Access (PWA)**: Service Worker (`public/sw.js`) + Web App Manifest (`public/manifest.json`) + Offline Trip Manager to cache trips and nearby map tiles locally, plus JSON, `.ics` calendar, and printable PDF exports.
- **AI Travel Assistant & Trip Wizard**: Multi-step AI itinerary builder, smart packing lists, and chat assistant proxied securely through the Express backend (`/api/ai/chat`).
- **Full-Stack Persistence**: Express + Prisma + SQLite backend with HTTP-only JWT cookies, bcrypt passwords, demo login, and trip CRUD.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite 6, Tailwind CSS 4, Framer Motion (`motion`), Leaflet / React-Leaflet, Lucide Icons, Sonner
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, SQLite, JWT, bcrypt
- **APIs**: TomTom Maps/Search/Routing (OSM/OSRM fallback), Groq / Gemini AI (proxied via `/api/ai/chat`)

## Quick Start

### 1. Configure Environment Variables

Copy the example environment files and insert your own API keys:

```bash
cp .env.example .env
cp server/.env.example server/.env
```

- **Frontend (`.env`)**: `VITE_TOMTOM_API_KEY` (optional; falls back to OpenStreetMap if omitted)
- **Backend (`server/.env`)**: `DATABASE_URL="file:./dev.db"`, `JWT_SECRET`, and `GROQ_API_KEY` or `GEMINI_API_KEY`

### 2. Install Dependencies & Initialize Database

```bash
npm install
cd server && npm install
npx prisma generate && npx prisma db push
cd ..
```

### 3. Run Development Servers

Start the backend (`http://localhost:4000`) and frontend (`http://localhost:5173`):

```bash
# Terminal 1 — Backend
npm run server:dev

# Terminal 2 — Frontend (proxies /api to localhost:4000)
npm run dev
```

## Production Build

```bash
npm run build
npm run server:build
```
