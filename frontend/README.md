# Robecruit frontend

The Robecruit dashboard is a React and TypeScript application built with Vite
and Tailwind CSS. The Opportunities section uses the backend API. The other
dashboard metrics are example data, and the remaining navigation sections are
not implemented yet.

From this directory, install dependencies and start the development server:

```fish
npm install
npm run dev
```

By default, Vite serves the application at http://localhost:5173.
Start the backend on `127.0.0.1:8000` as described in the backend README;
Vite proxies `/api` requests to it in development. Production deployments
must route `/api` to the backend separately.

Run `npm run build` to type-check and create a production build in `dist/`.
Run `npm run lint` to check the source with Oxlint.
