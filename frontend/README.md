# Frontend

React 19 + TypeScript + Vite + Tailwind CSS 4 + Recharts.

```bash
npm ci
npm run dev      # http://localhost:5173, proxies /api to http://localhost:8000 (override: API_PROXY_TARGET)
npm run lint
npm run build    # outputs dist/
```

Structure: `src/pages/` (top-level routes), `src/pages/analysis/` (analysis tabs), `src/components/ui.tsx`
(shared UI), `src/api.ts` (typed API client), `src/types.ts`, `src/format.ts`.
