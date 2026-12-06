# بيبو الكلب | Bebo El-Kalb — E-Commerce Platform (Egypt)

A bilingual (Arabic RTL default + English LTR) full-stack e-commerce platform engineered for the Egyptian market (EGP piasters integer accounting, all Egyptian governorates shipping, Cash on Delivery, and Paymob Egypt integration), backed by Firebase Authentication, Cloud Firestore, and an atomic Express backend.

## Key Capabilities
- **Egyptian Market Native**: All financial values stored and computed in integer minor units (**piasters**, 1 EGP = 100 piasters), Egyptian mobile validation & normalization (`+2010/11/12/15XXXXXXXX`), governorate/city/area shipping zones, free-shipping thresholds, and COD availability rules.
- **Bilingual & Dual-Theme**: Instant Arabic (RTL, `Amiri` + `Cairo`) / English (LTR, `Cormorant Garamond` + `DM Sans`) switching and Light / Dark / System mode persistence.
- **Atomic Inventory & Order Engine**: Concurrency-locked per-SKU stock (`availableStock`, `reservedStock`, `committedStock`), timed payment reservations with automatic expiration release, idempotent checkout (`Idempotency-Key`), and single-restoration cancellation/refund protection.
- **Paymob Egypt Integration**: Server-side payment initiation (`paymob_card`, `paymob_wallet`) and HMAC-SHA512 webhook signature verification with duplicate callback protection and amount matching.
- **Admin Console (`/admin`)**: KPIs, products & variants CRUD, category management, order status transitions, COD cash collection confirmation, printable invoices, CSV export, SKU inventory adjustments & audit log, Egypt shipping zones editor, coupons, homepage banners, review moderation, and admin RBAC.

## 1. Installation & Running Locally
```bash
npm install
npm run dev
```
The Express + Vite server runs on `http://localhost:3000`.

Production build and start:
```bash
npm run build
npm start
```

## 2. Cloudflare Pages Deployment
Cloudflare Pages serves the Vite frontend and routes `/api/*` through `functions/api/[[path]].ts`. The commerce/admin API is the existing Express server and must also run on a Node.js host; Pages Functions cannot run this Express server or its filesystem-backed commerce store.

1. Deploy this repository to Cloudflare Pages with build command `npm run build` and output directory `dist`. Keep the `functions` directory at the repository root so Pages deploys the API proxy with the site.
2. Set the Pages environment variable `API_ORIGIN` to the HTTPS origin of the deployed Express API (for example, `https://api.example.com`, with no path). Keep the API on a host with persistent storage for its `.data/commerce-state.json`; ephemeral server filesystems lose admin changes, orders, and inventory on restart.
3. Configure the API host's `APP_URL` to the public Cloudflare Pages site URL. Configure `ADMIN_PASSCODE` and `ADMIN_SESSION_SECRET` as server-side secrets, and set any Paymob credentials only on the API host. Never put these values in `VITE_*` variables.
4. Visit `/api/health` on the Pages site to confirm the proxy can reach the API before using `/admin`.

If `API_ORIGIN` is absent, the proxy returns a clear `503` response; if the API host cannot be reached, it returns `502`. Cloudflare Pages alone is not a persistent backend for this Express application.

## 3. Firebase Configuration
1. Firebase client config is stored in `firebase-applet-config.json` (provisioned via AI Studio).
2. Security rules are defined in `firestore.rules` and schema definitions in `firebase-blueprint.json`.
3. Lint Firestore rules:
```bash
npm run lint:rules
```

## 4. Google OAuth & Facebook OAuth Setup
- **Google Sign-In**: Enabled automatically in Firebase Authentication via Google provider. Ensure your preview/production domain is listed under **Firebase Console -> Authentication -> Settings -> Authorized domains**.
- **Facebook Login**:
  1. Create an app at [Meta for Developers](https://developers.facebook.com/) and add **Facebook Login**.
  2. In **Firebase Console -> Authentication -> Sign-in method -> Facebook**, enable Facebook and paste your **App ID** and **App Secret**.
  3. Copy the OAuth Redirect URI shown in Firebase Console (`https://<project-id>.firebaseapp.com/__/auth/handler`) into Meta **Valid OAuth Redirect URIs**.

## 5. Paymob Egypt Configuration (Server Secrets Only)
Configure these environment variables in AI Studio Secrets or server `.env` (never expose in `VITE_*` variables):
- `PAYMOB_API_KEY`: Your Paymob merchant API key.
- `PAYMOB_INTEGRATION_ID_CARD`: Paymob online card integration ID.
- `PAYMOB_INTEGRATION_ID_WALLET`: Paymob mobile wallet integration ID.
- `PAYMOB_IFRAME_ID`: Paymob card iframe ID.
- `PAYMOB_HMAC_SECRET`: Paymob HMAC secret for SHA-512 callback signature verification.
- `PAYMOB_ENV`: `sandbox` or `live`.
- Webhook URL to configure in Paymob dashboard: `https://<APP_URL>/api/payments/paymob/webhook`.

## 6. Automated Testing
Run all 13 mandatory commerce, concurrency, security, Paymob HMAC, COD, coupon, and Firestore rules tests:
```bash
npm test
```
Tests run against an isolated in-memory `CommerceEngine(null)` instance and never touch production data.
