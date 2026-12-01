# Califnco Water Purifier Platform

Full-stack e-commerce, wholesale dealer, and service management platform for **Califnco** built around a shared Firebase project (Authentication, Cloud Firestore, and Firebase Cloud Messaging).

## Repository Structure

```text
califnco/
├── mobile/       # Expo + React Native + TypeScript + Expo Router (Android Customer & Dealer app)
├── admin/        # Next.js + Tailwind CSS + TypeScript Admin Web Console (Vercel-ready)
├── automation/   # Firestore security rules, indexes, and Firebase Admin CLI scripts
└── docs/         # Architecture, schema, Firebase/FCM setup, and Vercel deployment guides
```

## Roles

1. **Customer (`mobile`)**: Browse water purifiers, filter by purification technology, manage cart, place retail orders (COD, UPI/UTR reference, or Razorpay API intent), view order history, book installation/AMC/repair services, and edit profile/address.
2. **Dealer (`mobile`)**: Separate Dealer login and application portal (`/(auth)/dealer-login`, `/(auth)/dealer-apply`), admin approval gate (`/(dealer)/pending`), wholesale dashboard with wholesale pricing and MOQ slabs, and bulk order checkout.
3. **Admin (`admin`)**: Web console for managing products (retail + wholesale pricing), reviewing orders & payment references, approving/rejecting dealer applications, dispatching technicians for service tickets, and sending FCM push notifications.

## Documentation

- [System Architecture & Data Model](docs/ARCHITECTURE.md)
- [Setup & Vercel / Android Deployment Guide](docs/SETUP_AND_DEPLOYMENT.md)
- [Razorpay Test Mode Setup & Integration Guide](docs/RAZORPAY_TEST_SETUP.md)
