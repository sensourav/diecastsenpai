# DiecastSenpai

A cross-platform **1:64 scale diecast collection manager & valuation ledger** built as an offline-capable Progressive Web App (PWA) for mobile and desktop.

![DiecastSenpai Dashboard Preview](docs/home-preview.png)

---

## Features

- **1:64 Collector Garage:** Catalog castings across Hot Wheels, Matchbox, Majorette, Tomica, CM Model, Kaido House, Mini GT, plus unlimited custom brands and scales (`1:64`, `1:43`, `1:24`, `1:18`).
- **Display Case Shelf, Photo Grid & Ledger Table:** Switch between Photo Grid, an illuminated Acrylic Display Case **Shelf** view with collector nameplates, and a compact sortable Table view.
- **Collector Spec Sheet & Fullscreen Lightbox:** Inspect full casting specs in a clean detail sheet and expand photos into a zoomable (`1x` / `1.75x`) fullscreen lightbox with keyboard navigation.
- **Camera & Photo Galleries:** Capture real photos directly from your phone or webcam with automatic compression, multi-photo galleries, and primary cover selection. Unphotographed castings display tailored blueprint silhouettes (`Sports / Coupe`, `GT3 / Race Wing`, `Muscle / Classic`, `JDM Hatch / Wagon`, `4x4 / Off-Road`, `Supercar / Prototype`).
- **Paint Finish Swatches, Edition Tiers & Storage Locations:** Tag castings with curated paint swatches or custom hex colors, mark `Chase / STH`, `Limited / Numbered`, `Custom / Wheel Swap`, or `Error` editions with serial numbers, and track physical display case/shelf locations.
- **Wishlist / Hunt List & Live Barcode Scanner:** Track target castings separately from your owned collection without inflating portfolio KPIs. Scan UPC/EAN packaging barcodes via device camera (`@zxing/browser`) to detect owned duplicates, prefill new entries, or mark wishlist hunts as acquired in one tap.
- **Multi-Currency Valuation Ledger & Showroom Mode:** Track purchase price, current market value, unrealized gain/loss, and historical portfolio valuation charts in **INR (₹)**, **USD ($)**, **PHP (₱)**, **THB (฿)**, **MYR (RM)**, or **IDR (Rp)**—or toggle **Showroom Mode** to hide all prices during public showcases.
- **Collection Goals & Shareable PNG Showcase Card:** Set **Total Count** or **Target Value** milestones with progress bars, and export a themed `1200×675` PNG Showcase Card of your top castings directly from the dashboard.
- **CSV Backup & Import:** Export full spreadsheets (with formula-injection protection) and import CSV files back into your garage.
- **11 Collector Themes + Dark/Light Mode:** Switch between Light/Dark mode and 11 diecast-inspired color themes.
- **Offline PWA + Cloud Sync:** Works offline out of the box using Local Preview Mode (`localStorage`) and syncs automatically across devices with Firebase Auth (Google Sign-In) + Firestore offline persistence (`IndexedDB`).

---

## Quick Start (Local Preview Mode)

Clone this repository using the **Code** menu, then run DiecastSenpai locally without configuring Firebase.

```bash
cd diecastsenpai
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. All starter data and edits in Local Preview Mode stay in your browser's `localStorage`.

---

## Bring Your Own Firebase Setup (Cloud Sync)

This repository intentionally excludes personal Firebase credentials (`firebase-applet-config.json` and `.env*` are gitignored) so anyone who forks or self-hosts DiecastSenpai connects to **their own** Firebase project and database.

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. In **Authentication → Sign-in method**, enable **Google**.
3. In **Authentication → Settings → Authorized domains**, add every domain where you will host the app (e.g. `localhost`, your Vercel/Netlify/Firebase Hosting domain).
4. In **Firestore Database**, create a database (standard `(default)` database in Production mode).
5. In **Project Settings → Your apps**, register a **Web app (`</>`)** to get your Firebase config keys.

### 2. Add Your Firebase Credentials
Choose **either** Option A (recommended for Vercel/Netlify/CI) **or** Option B (JSON config file):

#### Option A: Using `.env` (Environment Variables)
```bash
cp .env.example .env
```
Fill in your Firebase Web App values in `.env`:
```env
VITE_FIREBASE_API_KEY="your-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="your-app-id"
VITE_FIREBASE_FIRESTORE_DATABASE_ID="(default)"
```

#### Option B: Using `firebase-applet-config.json`
```bash
cp firebase-applet-config.example.json firebase-applet-config.json
```
Replace the placeholder values in `firebase-applet-config.json` with your Firebase Web App configuration. (This file is listed in `.gitignore` so you won't accidentally commit your project config.)

### 3. Deploy Firestore Security Rules & Composite Indexes
This repository includes hardened owner-isolated security rules (`firestore.rules`), schema documentation (`firebase-blueprint.json`), and composite index definitions (`firestore.indexes.json`).

Install the Firebase CLI and deploy rules + indexes to your project:

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
firebase deploy --only firestore
```

> **Note on Security Rules:** Every collection (`/users/{userId}/diecasts`, `/photos`, `/valuationHistory`, `/preferences`, `/goals`) restricts read/write access strictly to the verified authenticated owner (`request.auth.uid == userId`). Always review `firestore.rules` before deploying to production.

---

## Optional: Local Development with Firebase Emulators

If you want to test Google Sign-In and Firestore syncing completely offline on your machine without touching a live cloud project:

1. Ensure the Firebase CLI is installed (`npm install -g firebase-tools`).
2. Start the Auth & Firestore emulators defined in `firebase.json`:
   ```bash
   firebase emulators:start --only auth,firestore
   ```
3. Set `VITE_USE_FIREBASE_EMULATOR="true"` in `.env` (alongside any dummy `VITE_FIREBASE_PROJECT_ID="demo-diecastsenpai"` and `VITE_FIREBASE_API_KEY="demo-key"`).
4. Start the app with `npm run dev`.

---

## Production Build & Hosting

```bash
npm run build
```

This builds the static PWA bundle into `dist/`. You can host `dist/` anywhere:
- **Firebase Hosting:** `firebase deploy --only hosting` (pre-configured in `firebase.json` with SPA rewrites).
- **Vercel / Netlify / Cloudflare Pages:** Connect your forked repo, set build command `npm run build` and output directory `dist`, and add your `VITE_FIREBASE_*` variables in the host's environment settings.
- **iPhone PWA Install:** Open your hosted HTTPS URL in Safari on iPhone → tap **Share** → **Add to Home Screen** for full-screen standalone launch and offline caching.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local Vite dev server on port `3000` |
| `npm run build` | Build production bundle + PWA service worker into `dist/` |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Validate Firestore security rules with `@firebase/eslint-plugin-security-rules` |

---

## License

DiecastSenpai is licensed under the [Apache License 2.0](LICENSE).

Copyright © 2026 Sourav Sen.

## Third-party brands and artwork

Third-party brand names, logos, and trademarks mentioned or shown in DiecastSenpai belong to their respective owners. They are used to identify the vehicles and models featured in the app.

The bundled demo artwork was generated with Google AI Studio.

## Credits

DiecastSenpai was designed and created by **Sourav Sen** ([@sensourav](https://github.com/sensourav)).

If you fork or self-host DiecastSenpai, please consider crediting Sourav and linking back to this repository.
