# Trust Pulse Frontend

This directory contains the Trust Pulse web dashboard built with Next.js.

## Purpose

The frontend provides:

- live vendor risk visualization
- real-time alert feed
- simulation trigger controls
- AI-assisted inquiry draft workflow

## Local Development

From repository root:

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Open `http://localhost:3000`.

## Environment Variables

Create `frontend/.env.local` with:

```env
NEXT_PUBLIC_FIREBASE_API_KEY="your_api_key"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="your_project.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="your_project_id"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="your_project.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your_sender_id"
NEXT_PUBLIC_FIREBASE_APP_ID="your_app_id"
NEXT_PUBLIC_FIREBASE_DATABASE_ID="default"
```

## Key Files

- `app/page.tsx`: primary dashboard experience
- `app/api/run-simulation/route.ts`: local simulation trigger endpoint
- `hooks/useVendorRiskData.ts`: Firestore real-time subscriptions
- `components/InquiryModal.tsx`: inquiry draft workflow

## Deployment

Deploy this frontend folder to Vercel as the project root directory.
