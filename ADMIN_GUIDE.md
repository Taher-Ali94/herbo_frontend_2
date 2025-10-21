# Herbomark Admin Guide

Updated: 2025-10-21

This guide explains how the Admin features work after migrating from Firebase/Supabase to the main Node/Express backend (folder: `backend`). It also lists setup steps, roles-based access, endpoints in use, and common troubleshooting tips.

## Architecture overview
- Frontend: `herbomark` (Vite + React + TypeScript)
- Backend (source of truth): `backend` (Express + MongoDB + JWT auth)
- Communication: Axios with Authorization: Bearer access tokens, plus HTTP-only refresh cookie for silent token renewal
- Storage: Product data in MongoDB via backend models. No Firebase/Supabase in use.

## What changed (important)
- Authentication is JWT-based; Admin access is derived from user roles contained in the access token (not by hard-coded emails).
- Products, Orders, and Customers are fetched from the main backend:
  - Products: `/api/products`
  - Payments/Orders: `/api/payments/*`
  - Admin customers: `/users/all-customers` (admin-only)
- Image uploads: frontend now accepts a Product Image URL field only. There is no Firebase Storage. Host images wherever you prefer and paste the URL.
- Auto refresh: when the access token expires, the frontend tries `GET /users/refresh` (using the refresh cookie) and retries the original request.

## Environment configuration
Create `.env` files in both apps.

Frontend (`herbomark/.env`):
```
VITE_API_URL="http://localhost:3500/api"
VITE_AUTH_API_URL="http://localhost:3500"
```

Backend (`backend/.env`):
```
PORT=3500
MONGO_URL=<your-mongodb-connection>
ACCESS_TOKEN_SECRET=<32-byte-hex>
REFRESH_TOKEN_SECRET=<32-byte-hex>
# For local HTTP testing (not HTTPS), allow non-secure cookie:
COOKIE_SECURE=false
# Razorpay (only if you want online payments during dev/test)
RAZORPAY_KEY_ID=<test_key_id>
RAZORPAY_KEY_SECRET=<test_key_secret>
```

Notes
- In production, serve over HTTPS and set `COOKIE_SECURE=true` (or omit it and rely on NODE_ENV=production behavior). Add your frontend origin to backend CORS allowed origins.
- The frontend reads its base URLs from the two VITE_* variables above and uses them across services.

## Running locally
1) Backend
- Terminal: `cd backend && npm install`
- Configure `backend/.env` as above
- Start: `npx nodemon server.js` (or `node server.js`)

2) Frontend
- Terminal: `cd herbomark && npm install`
- Configure `herbomark/.env` as above
- Start: `npm run dev` (Vite) → visit http://localhost:5173

## Admin access and roles
- Admin access is based on roles present in the access token (e.g., `Admin`).
- After login, the app decodes the token and exposes `isAdmin` in the UI. Non-admins are redirected away from admin routes.
- Making an admin:
  - Option A (quickest): in MongoDB, set the user document’s `roles` to include `"Admin"`.
  - Option B: implement an admin-promotion route in the backend if you want to manage roles via UI (not included by default).

## Admin routes in the app
- Dashboard and Product CRUD: `/admin`
- Orders (admin): `/admin/orders`
- Customers (admin): `/admin/customers`

Accessing the admin area
1) Register or log in at `/auth` (email acts as the backend username).
2) Ensure your user has the `Admin` role.
3) Use the profile menu → Admin, or navigate directly to the routes above.

## Product management (fields and mapping)
The backend Product model uses these fields:
- `title` (name)
- `description`
- `price`
- `category`
- `qty` (stock)
- `imgSrc` (image URL)

In the Admin form, the labels map to these backend fields. Images are referenced by URL only.

Endpoints used by the UI:
- Create: `POST /api/products`
- List: `GET /api/products`
- Get by id: `GET /api/products/:id`
- Update: `PUT /api/products/:id`
- Delete: `DELETE /api/products/:id`
All write operations require a valid Bearer token for a user with `Admin` role.

## Orders and payments
- Users can place orders via Cash on Delivery (COD) or Razorpay online payment.
- Relevant endpoints:
  - `GET /api/payments/key` — frontend obtains the Razorpay public key
  - `POST /api/payments/checkout` — creates a Razorpay order (auth required)
  - `POST /api/payments/verify` — verifies payment signature and records order (auth required)
  - `POST /api/payments/cod` — records a COD order (auth required)
  - `GET /api/payments/my` — current user’s orders (auth required)
  - `GET /api/payments` — all orders (admin-only)

## Customers (admin)
- `GET /users/all-customers` — requires Admin role; returns all users with `Customer` role.

## Authentication flow (frontend)
- The access token is stored in localStorage under the `token` key and attached as `Authorization: Bearer <token>`.
- A response interceptor attempts `GET /users/refresh` on 401/403, stores the new token, and retries once.
- Logging out clears the token locally and calls `POST /users/logout` to clear the refresh cookie.

## Troubleshooting
- 401/403 errors on admin routes: ensure your user has the `Admin` role and the access token hasn’t expired. The app retries once after refresh.
- Refresh not working locally: if you’re not using HTTPS, set `COOKIE_SECURE=false` in the backend `.env` so the browser accepts the refresh cookie.
- CORS errors: add your Vite dev origin (e.g., http://localhost:5173) to backend allowed origins.
- Payments failing: confirm `RAZORPAY_KEY_ID/SECRET` are present (use Razorpay test keys for dev) and the amount is in paise.
- Images not uploading: uploads are not built-in; provide a direct image URL (CDN, S3, etc.).

## Firebase/Supabase status
- All Firebase and Supabase integrations have been removed from the build. If you still see a `supabase` or `firebase` folder, it is a legacy artifact and can be deleted safely; it is not referenced by the app.

## Is the project finished?
Functionally, yes — the frontend and backend are fully integrated:
- Auth with roles + refresh
- Product list/details + admin CRUD
- Orders for users + admin orders and customers
- Payments via Razorpay (plus COD)

What remains for production readiness (optional but recommended):
- Configure real domains, HTTPS, and secure cookies
- Fill real Razorpay keys and run end-to-end payment tests
- Add an admin role management UI if you prefer not to update MongoDB directly
- Harden rate limiting, logging, and monitoring on the backend

If you only need the features listed above, the project is complete and ready for your content/data.
