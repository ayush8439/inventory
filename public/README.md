# 📱 Mobile Phone Inventory Management Web Application

A modern, commercial-grade, mobile-first web application for smartphone retail stores to manage inventory, track stock levels, record activity logs, generate QR codes, export/import data, and enforce role-based access control.

---

## 🌟 Key Features

1. **Role-Based Security**:
   - **Admin**: Full control (Add, Edit, Delete devices, Update stock levels, Import/Export JSON & CSV, Manage system settings).
   - **Viewer**: Read-only access (Search, Filter, View devices and details; Edit/Delete/Add buttons are strictly hidden).

2. **Smart Autocomplete & Auto-Suggestions**:
   - Automatically collects previously saved **Brand, Model, Variant, Color, RAM, Storage, and Supplier** entries from Firebase/LocalStorage.
   - Typing `Sa` instantly suggests `Samsung`, `iP` suggests `iPhone`, etc. Suggestions grow dynamically as more inventory items are registered.

3. **Real-time Multi-Criteria Search & Filtering**:
   - Search by Brand, Model, Variant, Color, RAM, Storage, IMEI, Serial, Supplier, Status, or remarks without page refresh.
   - Filter chips for Brand, Color, RAM, Storage, Status, Supplier, Price Range, and Stock Availability.

4. **Stock & Audit Log Management**:
   - Quick stock adjustments (Increase/Decrease stock, status changes: Available, Sold, Reserved, Damaged).
   - Complete audit trail logging for every add, update, delete, stock change, login, and logout with timestamp and user details.

5. **Premium Glassmorphic Mobile-First Design**:
   - Responsive layouts: Collapsible Sidebar on Desktop, Sticky Header, Mobile Bottom Navigation Bar, and Floating Action Button (FAB).
   - Dark Mode, Light Mode, and System Theme auto-detection.

6. **QR Code Generator & Data Export**:
   - Generates unique QR codes for inventory items.
   - Export filtered inventory list to CSV or Print.
   - Full JSON database backup and restore tool.

7. **Zero-Setup Demo Fallback**:
   - Includes a built-in **LocalStorage Mock Engine** with pre-populated demo data so you can test all features immediately without requiring an active Firebase connection!

---

## 🚀 Quick Start (Instant Preview)

1. Open `mobile-inventory/login.html` or `mobile-inventory/index.html` in any browser.
2. Click **Demo Admin** (Autofills `admin@mobileinventory.com` / `admin123`) to access full Admin privileges.
3. Click **Demo Viewer** (Autofills `viewer@mobileinventory.com` / `viewer123`) to test read-only Viewer access.

---

## 🔥 Firebase Setup & Integration

To connect the application to your live Firebase project:

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Enable **Firebase Authentication** (Email/Password method).
3. Enable **Firebase Realtime Database**.
4. Open `mobile-inventory/firebase.js` and update the `firebaseConfig` object with your project keys:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

5. Deploy security rules from `mobile-inventory/database.rules.json` to your Firebase Realtime Database.

---

## 📁 File Structure

```text
mobile-inventory/
├── index.html            # Landing & auth redirector
├── login.html            # Sign-in page with Admin / Viewer demo buttons
├── dashboard.html        # Overview metrics, alerts & recent entries
├── inventory.html        # Table & mobile glass card view with real-time search & filters
├── add-device.html       # Add / Edit form with smart auto-suggestions & margin calculator
├── activity.html         # Audit trail log timeline
├── settings.html         # Theme settings, JSON Backup / Restore, CSV export
├── styles.css            # Glassmorphism design system & CSS variables
├── firebase.js           # Firebase SDK adapter with fallback LocalStorage engine
├── auth.js               # Role-based authentication & session manager
├── inventory.js          # CRUD operations, stock management & QR generator
├── dashboard.js          # Analytics metrics calculator
├── search.js             # Real-time search engine & filter matcher
├── activity.js           # Activity timeline logger
├── app.js                # Global UI controller, theme switch, toasts & modals
├── FIREBASE_SCHEMA.json  # Reference database schema
├── database.rules.json   # Firebase Security Rules
└── README.md             # Documentation
```
