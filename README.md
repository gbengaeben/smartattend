# SmartAttend

Role-aware attendance app with QR check-in, manual attendance, sessions, roster, and reports.

- Frontend: React + Vite
- Default storage: browser `localStorage`
- Optional shared API: `server/index.js` with a JSON data file

Demo accounts (no password):

- `admin@smartattend.app`
- `facilitator@smartattend.app`
- `member@smartattend.app`

## Local development

```bash
npm install
npm run dev
```

Vite serves the app and the bundled `/api` on the same origin. Shared dev data is stored at `server/data/attendance.json`. The QR uses the detected LAN address, so a phone on the same Wi-Fi can check in.

## Build and verify

```bash
npm run lint
npm run build
```

The production build is written to `dist/`.

## Static deployment (Vercel / Netlify / Cloudflare Pages)

Static hosts run only the frontend. Set `VITE_STORAGE_DRIVER=local` so QR check-ins are stored per device/browser; they will **not** sync across devices.

All three providers use:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_STORAGE_DRIVER=local`

### Vercel

1. Import the repository in the Vercel dashboard.
2. Framework preset: **Vite**.
3. Build command: `npm run build`; output directory: `dist`.
4. Add `VITE_STORAGE_DRIVER=local` and deploy.
5. `vercel.json` rewrites unmatched routes to `/index.html`.

### Netlify

1. Import the repository in the Netlify dashboard.
2. Build command: `npm run build`; publish directory: `dist`.
3. Add `VITE_STORAGE_DRIVER=local` and deploy.
4. `public/_redirects` is copied to `dist/_redirects` for the SPA fallback.

### Cloudflare Pages

1. Create a Pages project from the repository.
2. Framework preset: **Vite**; build command: `npm run build`; output directory: `dist`.
3. Add `VITE_STORAGE_DRIVER=local` and deploy.
4. `public/_redirects` is copied to `dist/_redirects` for the SPA fallback.

No hosting CLI is required; configure the build in each provider's dashboard.

## Optional API for cross-device sync

Static-only hosting stores attendance per device. To share attendance:

1. Host `server/index.js` separately (`npm start` or the Docker image) with a persistent data file/volume.
2. Set `CORS_ORIGIN` on the API to the exact static site origin(s), for example:
   `https://smartattend.vercel.app,https://smartattend.netlify.app`.
3. Build the frontend with:
   - `VITE_STORAGE_DRIVER=api`
   - `VITE_API_BASE_URL=https://your-api-host/api`
4. Redeploy the static frontend.

API environment:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (default `8787`) |
| `SMARTATTEND_DATA_FILE` | Persistent JSON data path (for example `/data/attendance.json`) |
| `CORS_ORIGIN` | Comma-separated frontend origins allowed to call `/api` |
| `SMARTATTEND_BASIC_USER` / `SMARTATTEND_BASIC_PASSWORD` | Optional HTTP Basic Auth gate |

The API writes JSON to disk, so use a single instance and a persistent volume. Demo accounts and role checks are client-side; add real authentication before handling sensitive data. Use HTTPS for any public deployment.
