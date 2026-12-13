# ManzilMaps Installation Guide

## Prerequisites

- **Node.js** v18+ (tested on Node 22)
- **npm** v9+
- **Git**

## Setup

### 1. Environment Files

Create `.env` from `.env.example` in the project root:

```bash
cp .env.example .env
```

```env
VITE_TOMTOM_API_KEY=your_tomtom_api_key_here
```

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-secret"
NODE_ENV="development"
PORT=4000
CLIENT_URL="http://localhost:5173"
GROQ_API_KEY="your_groq_api_key_here"
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 2. Install & Sync SQLite Database

```bash
npm install
npm --prefix server install
npm run prisma:setup
```

### 3. Run Locally

```bash
# Terminal 1 — Backend on http://localhost:4000
npm run server:dev

# Terminal 2 — Frontend on http://localhost:5173
npm run dev
```

### 4. Verify & Production Build

```bash
npm run verify
npm run server:build
```
