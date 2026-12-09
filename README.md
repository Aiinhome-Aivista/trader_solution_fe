# TradersSolution Frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 client for TradersSolution.
This is a standalone repo, built and deployed separately from the Python API (`traderssolution-api`).

> **Status:** UI preview. All market data is **demo data** (labelled in the UI) and sign-in is simulated in the browser.
> The backend API is not connected yet.

## Requirements

- Node.js LTS (v20 or newer) and npm. Node is used for frontend tooling only.
- Git

Check your versions:

```
node --version
npm --version
```

## Setup

```
git clone <repo-url> traderssolution-frontend
cd traderssolution-frontend
npm install
```

Works the same on Windows (PowerShell or cmd), Linux and macOS.

## Run in development

```
npm run dev
```

Open http://localhost:5173. Sign in with any email and password (simulated), or use Register.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server on port 5173 with hot reload |
| `npm run build` | Typecheck (`tsc -b`) and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |

## Configuration

No environment variables are needed yet. When the API is connected, the base URL will be set
in a `.env.local` file (not committed):

```
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Never put secrets or provider API keys in frontend env files. Anything prefixed `VITE_` is public in the built bundle.

## Production build and hosting

```
npm run build
```

Upload the contents of `dist/` to any static host (Vercel, Cloudflare Pages, Netlify, Nginx, Caddy).
The app uses client-side routing, so configure the host to serve `index.html` for unknown paths
(SPA fallback).

## Project structure

```
src/
  App.tsx                 Routes and providers
  main.tsx                Entry point
  index.css               Tailwind import and design tokens (colors, fonts)
  store/                  Redux Toolkit: auth (placeholder) and UI state
  components/
    layout/AppShell.tsx   Sidebar, top bar, route guard, navigation list
    ui/primitives.tsx     Button, Input, Card, DataBadge (live/delayed/historical/demo)
    charts/PriceChart.tsx Lightweight Charts wrapper (the chart-engine seam)
    QuotesTable.tsx       TanStack Table quotes grid
  pages/                  Dashboard, Markets, Screener, Charts, Auth, Placeholder
  data/demo.ts            Sample data. Replaced by API calls later
  lib/utils.ts            Class merging and number formatting helpers
```

## Conventions

- Every data surface shows a `DataBadge` stating whether the data is live, delayed, historical or demo.
- Prices show their currency; timestamps and sources are shown where available.
- Use the `@/` alias for imports from `src/`.
- Dark theme tokens live in `src/index.css` (`bg-bg`, `bg-card`, `text-up`, `text-down`, `bg-accent`).

## Troubleshooting

- **Port 5173 in use:** stop the other process, or run `npx vite --port 5174`.
- **Blank page after build on a static host:** add the SPA fallback described above.
- **Type errors about `baseUrl`:** this project uses TypeScript 7, which removed `baseUrl`. Use `paths` only.
