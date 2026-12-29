# Hotel Rate Comparator using Temporal Workflows

A full-stack TypeScript application where users search for the cheapest hotel rate across two mock suppliers in parallel, orchestrated reliably using **Temporal.io**.

## Live Demo

- **Frontend (UI):** https://hotel-rate-comparator-frontend.onrender.com
- **Backend Health Check:** https://hotel-rate-comparator-vkt9.onrender.com/health

> **Note:** Hosted on Render's Free tier—the first search after 15 minutes of inactivity may take ~30–60 seconds to wake up, after which searches run normally.

## Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Backend:** Node.js + Express + TypeScript + Temporal SDK
- **Testing:** Jest + `ts-jest` + `@temporalio/testing`
- **Local Orchestration:** Docker (Temporal dev server, Worker, and workflow test runner)

## Prerequisites
- Node.js (v18+ LTS)
- Docker Desktop (running)

## Project Structure
```text
Hotel_rate_comparator/
├── .gitignore
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── jest.config.js
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── server.ts
│   │   ├── types.ts
│   │   ├── routes/
│   │   │   └── searchHotels.ts
│   │   ├── suppliers/
│   │   │   └── mockSuppliers.ts
│   │   ├── temporal/
│   │   │   ├── activities.ts
│   │   │   ├── worker.ts
│   │   │   └── workflows.ts
│   │   └── utils/
│   │       └── compareRates.ts
│   └── tests/
│       ├── compareRates.test.ts
│       └── workflow.test.ts
└── frontend/
    ├── public/
    │   └── bg.jpg
    ├── src/
    │   ├── App.tsx
    │   └── index.css
    ├── package.json
    └── vite.config.ts
```

## Setup & Running Locally

### 1. Start the Temporal Server (Terminal 1)
```bash
docker run --rm -p 7233:7233 -p 8233:8233 temporalio/temporal:latest server start-dev --ip 0.0.0.0
```
Temporal Web UI is available at `http://localhost:8233`.

### 2. Start the Backend API Server (Terminal 2)
```bash
cd backend
npm install
npm run dev:server
```
Serves mock suppliers (`/supplierA/hotels`, `/supplierB/hotels`) and `/api/search-hotels` at `http://localhost:3001`.

### 3. Start the Temporal Worker (Terminal 3)
*Via Docker (recommended on Windows to avoid Smart App Control blocking native binaries):*
```bash
cd backend
docker build -t hotel-worker .
docker run --rm -e TEMPORAL_ADDRESS=host.docker.internal:7233 -e SUPPLIER_BASE_URL=http://host.docker.internal:3001 hotel-worker
```
*(Or natively on macOS/Linux: `cd backend && npm run dev:worker`)*

### 4. Start the React Frontend (Terminal 4)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

## Running Tests
Includes 5 unit tests (`compareRates.test.ts`) and 10 Temporal workflow tests (`workflow.test.ts`: 7 basic + 3 advanced scenarios):

```bash
cd backend
docker build -t hotel-worker .
docker run --rm hotel-worker npm test
```
*(Or natively on macOS/Linux: `cd backend && npm test`)*

### Covered Scenarios
- **Basic (7):** Supplier A cheaper, Supplier B cheaper, deterministic tie-break (Supplier A), Supplier A fails while B succeeds, both fail (error), one empty (uses available result), both empty (`"No hotels found"`).
- **Advanced (3):** Supplier taking >5s times out and proceeds with the other result, Supplier A fails 2x before succeeding on attempt 3, user cancels request mid-way (workflow stops gracefully).

## Mock Supplier Modes
Both `GET /supplierA/hotels` and `GET /supplierB/hotels` accept `?city=<city>&mode=<mode>`:
- `normal` (default): 200ms response with hotel list
- `delay`: 1.5s delay
- `timeout`: 8s delay (exceeds 5s workflow timeout)
- `empty`: returns `[]`
- `error`: returns HTTP 500

## Known Limitations & Assumptions
- Supplier APIs are mocked in memory with fixed hotel lists and pricing.
- When both suppliers return the exact same cheapest price, **Supplier A** is chosen deterministically.
- Each supplier activity enforces a 5-second `startToCloseTimeout` / `scheduleToCloseTimeout` and allows up to 3 attempts (2 retries on transient failure).
- On Windows 11 with Smart App Control enabled, the Temporal CLI and native worker binary are run via Docker containers (`ca-certificates` installed in `Dockerfile` for downloading the Temporal test server over HTTPS).
- Workflow tests use Node's `--experimental-vm-modules` flag inside Jest so Temporal's workflow bundler can resolve dynamic imports cleanly.
