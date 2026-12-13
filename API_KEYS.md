# API Keys & External Services Documentation

ManzilMaps keeps all sensitive API keys in environment variables (`.env` and `server/.env`), which are excluded via `.gitignore`.

## 1. TomTom Maps, Search & Routing API (Frontend)

Used for map tiles, traffic overlays, autocomplete search, reverse geocoding, and route optimization.

- Get a free key at [TomTom Developer Portal](https://developer.tomtom.com/) (2,500 free daily transactions).
- Add to root `.env`:

```env
VITE_TOMTOM_API_KEY=your_tomtom_api_key_here
```

> If `VITE_TOMTOM_API_KEY` is omitted, ManzilMaps automatically falls back to OpenStreetMap tiles, Nominatim search, and OSRM / Haversine routing.

## 2. Groq / Google Gemini AI (Backend Proxy)

Used for AI itinerary generation, travel assistant chat, destination suggestions, and smart packing checklists. Calls are proxied through `POST /api/ai/chat` so keys are never exposed in the browser bundle.

- Get a Groq key at [Groq Console](https://console.groq.com/) or Gemini key at [Google AI Studio](https://aistudio.google.com/apikey).
- Add to `server/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

## 3. Authentication & Database (`server/.env`)

ManzilMaps uses SQLite via Prisma (`file:./dev.db`) and JWT cookies:

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
PORT=4000
NODE_ENV="development"
CLIENT_URL="http://localhost:5173"
```

Initialize the database with:

```bash
cd server
npx prisma generate
npx prisma db push
```
