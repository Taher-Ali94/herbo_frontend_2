## Frontend (Vite + React)

Scripts:
- `npm run dev` — start Vite dev server on `http://localhost:8080`
- `npm run build` — production build
- `npm run preview` — preview built app

API base URL:
- Defaults to `http://localhost:3500/api`.
- You may set `VITE_AUTH_API_URL` or `VITE_API_URL` in `.env` to point to your backend.

Quick start:
```bash
npm install
npm run dev
```

Notes:
- Auth uses access token in `localStorage` and an HTTP-only refresh cookie from the backend.
- CORS is enabled at the backend for localhost ports 8080 and 3000.
