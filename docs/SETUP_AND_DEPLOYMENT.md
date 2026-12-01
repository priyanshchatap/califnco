# Califnco Setup & Deployment Guide

## 1. Firebase Project Setup (Shared by Mobile, Admin & Automation)

1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Cloud Firestore** database.
4. Register a **Web App** in Firebase Project Settings and copy the `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
5. Register an **Android App** with package name `com.califnco.app`, download `google-services.json`, and place it at `califnco/mobile/google-services.json` (needed for native Android FCM builds).
6. Generate a **Service Account Private Key** under *Project Settings → Service Accounts* for `admin/` API routes and `automation/` CLI scripts.

## 2. Deploy Firestore Rules & Indexes (`automation/`)

```bash
cd califnco/automation
npm install
npx firebase-tools login
npx firebase-tools use <your-firebase-project-id>
npx firebase-tools deploy --only firestore:rules,firestore:indexes
```

### Seed Initial Products & Promote Admin

Set credentials from `automation/.env.example` in your shell, then run:

```bash
cd califnco/automation
# Create an admin user first in Firebase Auth Console, then promote:
node scripts/promote-admin.mjs admin@califnco.com

# Seed initial Califnco water purifiers:
node scripts/seed-products.mjs
```

## 3. Admin Panel Setup & Vercel Deployment (`admin/`)

1. Copy `califnco/admin/.env.example` to `califnco/admin/.env.local` and fill in:
   - `NEXT_PUBLIC_FIREBASE_*`
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
   - Optional: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
2. Run locally:
   ```bash
   cd califnco/admin
   npm install
   npm run dev
   ```
3. Deploy to **Vercel**:
   - Import the repository in Vercel and set **Root Directory** to `califnco/admin` (or `admin` if `califnco` is the repo root).
   - Add all environment variables from `.env.example` in Vercel Project Settings.
   - Deploy (`vercel.json` is preconfigured for Next.js).

## 4. Android Mobile App Setup (`mobile/`)

1. Copy `califnco/mobile/.env.example` to `califnco/mobile/.env` and fill in `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_ADMIN_API_URL` (your Vercel URL).
2. Run in development:
   ```bash
   cd califnco/mobile
   npm install
   npx expo start
   ```
3. For Android builds with native **Firebase Cloud Messaging (FCM)**:
   - Place `google-services.json` in `califnco/mobile/google-services.json`.
   - Build an Android Development Build or APK via EAS:
     ```bash
     npx eas build --platform android --profile development
     ```
