# API Keys & External Services

ManzilMaps keeps all API keys in local environment files (`.env` and `server/.env`), which are excluded from Git via `.gitignore`.

## 1. TomTom Maps, Search & Routing API (Frontend)

Used for map tiles, live traffic overlays, autocomplete place search, reverse geocoding, and route optimization.

- Create a free key at [TomTom Developer Portal](https://developer.tomtom.com/) (2,500 free daily transactions).
- Set it in root `.env`:

```env
VITE_TOMTOM_API_KEY=your_tomtom_api_key_here
```

> If `VITE_TOMTOM_API_KEY` is omitted or left as a placeholder, ManzilMaps automatically falls back to OpenStreetMap tiles, Nominatim geocoding, and OSRM / offline Haversine routing.

## 2. Groq / Google Gemini AI (Backend Proxy)

Used for AI itinerary generation, travel assistant chat, destination suggestions, and smart packing checklists. Requests are proxied through `POST /api/ai/chat` so keys are never exposed in the frontend bundle.

- Get a Groq key at [Groq Console](https://console.groq.com/) or Gemini key at [Google AI Studio](https://aistudio.google.com/apikey).
- Set one or both in `server/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

> If neither AI key is configured, `/api/ai/chat` returns HTTP `503` with `{ fallback: true }`, and the frontend provides built-in travel guidance so the app remains usable.

## 3. Authentication & Database (`server/.env`)

ManzilMaps uses SQLite via Prisma (`file:./dev.db`) and HTTP-only JWT cookies:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=4000
NODE_ENV="development"
CLIENT_URL="http://localhost:5173"
```

Initialize or update the database schema with:

```bash
npm run prisma:setup
```
