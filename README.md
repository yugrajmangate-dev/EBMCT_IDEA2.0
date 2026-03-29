# Trust Pulse

Live vendor intelligence for faster, safer decisions.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Gemini](https://img.shields.io/badge/GenAI-Gemini_Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

## Overview

Trust Pulse is a real-time vendor risk intelligence platform for financial operations, risk, and compliance teams.

It continuously evaluates third-party risk signals, updates a live dashboard, and accelerates response with AI-assisted inquiry drafting.

## Why It Matters

Most organizations discover vendor risk too late, after service impact has already reached customers or operations.

Trust Pulse shifts teams from reactive reporting to proactive monitoring by delivering:

- live risk status for each vendor
- immediate alerting when risk changes materially
- one-click remediation workflow support

## Core Capabilities

### 1) Live Vendor Grid

- Monitors each vendor with a clear status: Safe, Warning, Critical
- Displays risk trend sparkline and current score
- Supports fast search, filter, and sort

### 2) Real-Time Alert Feed

- Streams latest `risk_events` from Firestore without refresh
- Highlights newly arrived events to focus operator attention
- Shows severity, type, description, and timestamp context

### 3) AI-Assisted Inquiry Workflow

- `Generate Inquiry` creates a professional draft message for vendor escalation
- Keeps human review in control before sending
- Reduces response preparation time during incidents

### 4) Executive Monitoring Metrics

- Total vendors monitored
- Active critical alerts
- Average system health
- Estimated revenue at risk per hour

### 5) Controlled Simulation Run

- `Run Simulation` triggers the backend risk cycle from the UI
- Returns run outcome, duration, and concise summary

## Architecture

```text
Python Risk Engine (Gemini + mock SLA/OSINT signals)
      -> writes vendors + risk_events
      -> Firestore
      -> Next.js Dashboard (onSnapshot listeners)
      -> Live UI updates + inquiry workflow
```

## Tech Stack

### Frontend

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- Recharts
- Lucide React
- Firebase Web SDK (Firestore)

### Backend

- Python 3.11+
- firebase-admin
- google-generativeai
- python-dotenv

### Data Layer

- Firebase Firestore real-time collections (`vendors`, `risk_events`)

## Reliability Notes

Recent hardening added safeguards for local simulation stability:

- bounded child-process stdout/stderr buffering in the simulation API route
- deterministic one-shot simulation execution from API calls
- improved timer lifecycle cleanup in UI event highlighting

These changes reduce memory pressure and avoid runaway process behavior during repeated demo runs.

## Project Structure

```text
idea2.0/
├─ backend/
│  ├─ engine.py
│  ├─ .env
│  └─ requirements.txt
├─ frontend/
│  ├─ app/
│  │  ├─ page.tsx
│  │  └─ api/run-simulation/route.ts
│  ├─ components/
│  ├─ hooks/
│  ├─ lib/
│  └─ .env.local
├─ docs/screenshots/
├─ CONTEXT.md
└─ README.md
```

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+
- Firebase project with Firestore enabled
- Gemini API key

### 1) Install frontend dependencies

```bash
npm --prefix frontend install
```

### 2) Create Python environment and install backend dependencies

```bash
python -m venv .venv
# Windows
.\.venv\Scripts\activate
pip install -r backend/requirements.txt
```

### 3) Configure backend environment

Create `backend/.env`:

```env
GEMINI_API_KEY="your_gemini_key"
GOOGLE_MODEL="gemini-2.5-flash"
FIREBASE_CREDENTIALS_PATH="./firebase-credentials.json"
FIRESTORE_PROJECT_ID="your_project_id"
FIRESTORE_DATABASE_ID="default"
ENGINE_LOOP_INTERVAL_SECONDS=0
```

Place service account file at `backend/firebase-credentials.json`.

### 4) Configure frontend environment

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY="your_api_key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your_project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your_project_id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your_project.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your_sender_id"
NEXT_PUBLIC_FIREBASE_APP_ID="your_app_id"
NEXT_PUBLIC_FIREBASE_DATABASE_ID="default"
```

### 5) Run locally

```bash
# Terminal 1
npm --prefix frontend run dev

# Terminal 2
python backend/engine.py
```

Open `http://localhost:3000`.

## Deployment Guidance

Recommended production split:

- Frontend: Vercel
- Backend Python service/worker: Render or Railway
- Database: Firebase Firestore

Note: The local simulation route that spawns Python is meant for local demos. For production, expose backend simulation via a hosted API endpoint and call that endpoint from the frontend.

## Demo Flow (2 Minutes)

1. Open dashboard and show vendor statuses.
2. Trigger `Run Simulation`.
3. Show live alert feed updates and score changes.
4. Open `Generate Inquiry` on a risky vendor.
5. Close with business value: faster detection, faster response, safer decisions.

## License

Add your preferred license before publishing publicly.
