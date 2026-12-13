# ManzilMaps Installation Guide

## Prerequisites

- **Node.js** v18+
- **npm** v9+
- **Git**

## Setup

### 1. Environment Files

Create `.env` from `.env.example` in the project root:

```env
VITE_TOMTOM_API_KEY=your_tomtom_api_key_here
```

Create `server/.env` from `server/.env.example`:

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
cd server
npm install
npx prisma generate
npx prisma db push
cd ..
```

### 3. Run Locally

```bash
# Terminal 1 (Backend on http://localhost:4000)
npm run server:dev

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev
```

### 4. Production Build

```bash
npm run build
npm run server:build
```
