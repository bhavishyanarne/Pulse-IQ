# Pulse IQ

Full-stack biometric readiness, HRV telemetry analytics, and downloadable source archive separated cleanly into `frontend/`, `backend/`, and `database/` layers.

## Project Architecture

```text
pulse-iq/
├── frontend/                  # React + Tailwind CSS client application
│   ├── api/pulseClient.ts     # Typed HTTP client for backend endpoints
│   ├── components/            # Modular dashboard, waveform lab, ledger & archive views
│   ├── data/                  # Client helpers & readiness calculation
│   ├── types/                 # Shared TypeScript interfaces
│   ├── App.tsx                # Workspace shell
│   └── index.css              # Tailwind CSS v4 configuration
├── backend/                   # Express REST API & middleware
│   ├── config/env.ts          # Environment variable loader
│   ├── controllers/           # Request validation & ZIP packaging logic
│   ├── routes/                # Modular Express routers (/api/health, /api/readings, /api/download-zip)
│   └── app.ts                 # Express + Vite/static application factory
├── database/                  # SQLite persistence layer (node:sqlite)
│   ├── connection.ts          # Connection manager with WAL mode & schema bootstrap
│   ├── schema.sql             # SQL DDL for pulse_readings table
│   ├── seed.ts                # Idempotent initial biometric dataset seeder
│   └── readingsRepository.ts  # Parameterized SQL queries (select, insert, delete)
└── server.ts                  # Application entry point
```

## Local Development

```bash
npm install
npm run dev
```

The Express API, SQLite database, and Vite frontend run together on `http://localhost:3000`.

## Production Build

```bash
npm run build
NODE_ENV=production npm start
```
