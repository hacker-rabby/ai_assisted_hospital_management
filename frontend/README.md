# Hospital & Patient Management Frontend

React + TypeScript + Tailwind CSS v4 + shadcn/ui frontend for the Spring Boot Hospital Management API.

## Development

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8080`.
Set `VITE_API_BASE_URL` if deploying the frontend separately from the backend origin.

## Scripts

- `npm run dev` — start local Vite dev server
- `npm run build` — run TypeScript check (`tsc -b`) and production Vite build
- `npm run lint` — run oxlint checks
