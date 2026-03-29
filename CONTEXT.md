# Project Context: Trust Pulse (Vendor Risk Intelligence)

You are an expert full-stack developer and cloud architect helping me win a 24-hour fintech hackathon. We are building Trust Pulse: live vendor intelligence for faster, safer decisions.

## Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS, Recharts (for dashboards), Lucide React (for icons).
- **Backend/AI:** Python script acting as a background cron job, using `google-generativeai` (Gemini Flash).
- **Database:** Firebase Firestore (NoSQL) for real-time syncing between backend and frontend.

## Core Architecture & Data Schema

We have a decoupled architecture. The Python backend evaluates risk and pushes to Firestore. The Next.js frontend listens to Firestore via `onSnapshot` and updates the UI in real-time.

**Firestore Collections:**

1. `vendors`: { id: string, name: string, baseSla: number, currentRiskScore: number (0-100), status: "Safe" | "Warning" | "Critical" }
2. `risk_events`: { id: string, vendorId: string, type: "OSINT" | "SLA" | "Policy", severity: number, description: string, timestamp: timestamp }

## Hackathon Constraints

- Write modular, clean, production-looking code.
- DO NOT use real paid APIs for news or uptime. Generate realistic, hardcoded mock data functions that we can trigger manually to simulate real-time events during the demo.
- Focus heavily on UI/UX polish and real-time state updates.
