# 🚀 Active-VRM (Evidence-Based Material Change Tracker)

> A proactive vendor risk management dashboard that tracks third-party SLA health, monitors live threat alerts, and uses AI to automate vendor communication during critical incidents.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Gemini](https://img.shields.io/badge/GenAI-Gemini_Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)

## ✨ Description
Active-VRM is a working fintech-style demo built to showcase **real-time risk intelligence** and **automated remediation workflows** for third-party vendor oversight.

The platform continuously evaluates vendor risk from SLA and OSINT-like signals, streams updates into Firestore, and reflects those updates in a live dashboard without manual refresh.

This project was designed for hackathon execution speed while keeping an enterprise-ready architecture:
- decoupled backend risk engine
- real-time frontend snapshot listeners
- AI-assisted communication flow for remediation

## 🧠 Elevator Pitch
Banks cannot wait for post-incident reports. Active-VRM detects material changes in vendor risk as they happen, visualizes impact in real time, and generates immediate, contextual inquiry drafts to accelerate incident response.

## 🏗️ Architecture
```text
Python Risk Engine (Gemini + mock signals)
      -> writes vendors + risk_events
      -> Firestore
      -> Next.js Dashboard (onSnapshot listeners)
      -> Live vendor grid, alerts, metrics, AI inquiry workflow
```

## 🌟 Key Features
### 1) Dynamic Vendor Grid
- Tracks risk score, SLA baseline, and vendor status (`Safe`, `Warning`, `Critical`)
- Includes trend sparklines with dramatic historical movement for demo storytelling
- Supports **search, filter, and sort** controls for scalable ops feel

### 2) Live Alert Feed
- Streams latest `risk_events` from Firestore in real time
- Highlights newly arriving alerts to draw attention during demos
- Displays event severity, type, timestamp, and contextual alert narrative

### 3) AI-Powered Remediation
- `Generate Inquiry` opens an AI-style modal with a short "thinking" phase
- Drafts contextual, professional vendor communications from active signals
- Keeps human-in-the-loop editing before sending

### 4) Executive Metrics
- Total vendors monitored
- Active critical alerts
- Average system health
- Estimated revenue at risk per hour (business impact lens)

### 5) Simulation Trigger
- `Run Simulation` button triggers backend execution via local API route
- Returns status, duration, and concise run summary in header for judge-facing clarity

## 🧰 Tech Stack
### Frontend
- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- Recharts
- Lucide React
- Firebase Web SDK (Firestore)

### Backend
- Python 3.x
- firebase-admin
- google-generativeai
- python-dotenv

### Data Layer
- Firebase Firestore (real-time snapshots)

## 📁 Project Structure
```text
idea2.0/
├─ backend/
│  ├─ engine.py
│  ├─ .env
│  ├─ .env.example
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
└─ README.md
```

## 🛠️ Getting Started
### Prerequisites
- Node.js 18+
- Python 3.11+ recommended
- Firebase project with Firestore enabled
- Gemini API key

### 1) Clone and install
```bash
git clone <YOUR_REPO_URL>
cd idea2.0
npm --prefix frontend install
```

### 2) Backend setup
```bash
python -m venv .venv
# Windows
.\.venv\Scripts\activate
pip install -r backend/requirements.txt
```

Create `backend/.env`:
```env
GEMINI_API_KEY="your_gemini_key"
GOOGLE_MODEL="gemini-2.5-flash"
FIREBASE_CREDENTIALS_PATH="./firebase-credentials.json"
FIRESTORE_PROJECT_ID="your_project_id"
FIRESTORE_DATABASE_ID="default"
ENGINE_LOOP_INTERVAL_SECONDS=0
```

Place your Firebase Admin JSON key at:
```text
backend/firebase-credentials.json
```

### 3) Frontend setup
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

### 4) Run locally
```bash
# Terminal 1 (frontend)
npm --prefix frontend run dev

# Terminal 2 (backend)
python backend/engine.py
```

## 👀 Can I See the Web App Just by Cloning?
Yes. After cloning, installing dependencies, and adding the required environment values, you can run the app locally and view it at:

- `http://localhost:3000` (or the next available port)

## 🎬 Demo Script (Fast)
1. Open dashboard in browser.
2. Click `Run Simulation`.
3. Watch header status update (`success`, `duration`, `summary`).
4. Observe live alert feed and vendor score/status transitions.
5. Open `Generate Inquiry` to showcase AI-assisted remediation flow.

## 🖼️ Screenshots
Add your screenshots to `docs/screenshots/` using these names for instant rendering:

- `dashboard-overview.png`
- `vendor-grid-alert-feed.png`
- `ai-inquiry-modal.png`
- `simulation-success-header.png`

Then they will render here:

![Dashboard Overview](docs/screenshots/dashboard-overview.png)
![Vendor Grid and Live Feed](docs/screenshots/vendor-grid-alert-feed.png)
![AI Inquiry Modal](docs/screenshots/ai-inquiry-modal.png)
![Simulation Header Status](docs/screenshots/simulation-success-header.png)

## 🌍 Deployment
### Live Project URL
> Add this once deployed:

`https://your-live-url-here`

### Recommended deployment split
- Frontend: Vercel (Next.js)
- Backend: Render/Railway/Fly.io (Python worker/API)
- Database: Firebase Firestore

> Note: GitHub Pages is static hosting and does not run this project end-to-end because this demo uses a server route and a Python backend process.

## 🔮 Future Scope
- Visual dependency/blast-radius graph: map vendor outage impact on internal systems.
- Deep evidence view: per-alert source snippets and machine-readable audit trail.
- Vendor detail drilldown: 30-day SLA vs actual trend + compliance posture panel.
- Deployed GenAI endpoint for real-time inquiry generation in production.

## 🤝 Team Notes
This repository is optimized for hackathon demonstrations and rapid iteration, while preserving clean modular boundaries for post-hackathon hardening.

## 📜 License
Add your preferred license (MIT/Apache-2.0) before publishing.
