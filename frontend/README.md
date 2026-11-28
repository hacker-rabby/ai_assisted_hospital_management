# Hospital & Patient Management Frontend

React + TypeScript + Tailwind CSS v4 + shadcn/ui frontend for the Spring Boot Hospital Management API.

## Development

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8080`.
Set `VITE_API_BASE_URL` if deploying the frontend separately from the backend origin.

## Deploying to Vercel

1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Framework preset: `Vite` (`npm run build`, output directory `dist`).
3. [vercel.json](./vercel.json) handles SPA client-side route rewrites to `/index.html`.
4. To connect your deployed Spring Boot backend without CORS changes, add an `/api/:path*` rewrite before the catch-all rule in `vercel.json`:

```json
{
  "source": "/api/:path*",
  "destination": "https://your-backend-domain.example.com/api/:path*"
}
```

## Scripts

- `npm run dev` — start local Vite dev server
- `npm run build` — run TypeScript check (`tsc -b`) and production Vite build
- `npm run lint` — run oxlint checks
