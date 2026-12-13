# Debugging AI & Mapping APIs

## 1. AI Proxy (`/api/ai/chat`)

AI requests are sent by `src/app/lib/ai.ts` to `/api/ai/chat` (proxied by Vite in development to `http://localhost:4000/api/ai/chat`).

Check backend health and AI key detection:

```bash
curl http://localhost:4000/api/health
```

The response reports `aiConfigured: { groq: boolean, gemini: boolean }`.

If AI responses fall back to curated local responses:
1. Ensure the backend server is running (`npm run server:dev`).
2. Verify `GROQ_API_KEY` or `GEMINI_API_KEY` is set in `server/.env` without placeholder values (`your_*`).
3. Check the backend terminal for upstream API warning logs.

## 2. TomTom Maps & Routing

Map configuration lives in `src/app/config/tomtom.ts` (`VITE_TOMTOM_API_KEY` in `.env`).

- If `VITE_TOMTOM_API_KEY` is unset or rate-limited, ManzilMaps automatically falls back to OpenStreetMap tiles, Nominatim geocoding, and OSRM / offline Haversine route optimization.
- To test Route Optimization: open `/trip?section=itinerary`, add at least 2 stops (or click the map to pin places), and click **Optimize Route**.

## 3. Running Automated Tests

```bash
npm run typecheck
npm test
```
