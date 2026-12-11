# Beacon Client

Beacon's web client is built with React, TypeScript, Vite, and Tailwind CSS. It provides sign-in and the authenticated workspace for projects, invitations, integrations, and account activity.

## Requirements

- Node.js and npm
- A Beacon API for authenticated features

## Getting started

Install dependencies and start the development server:

```sh
npm install
npm run dev
```

Vite prints the local URL in the terminal.

## Configuration

The API client uses the following optional Vite environment variables:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL. Defaults to `/api/v1`. |
| `VITE_GOOGLE_OAUTH_URL` | Google OAuth URL; when `VITE_API_BASE_URL` is unset, its origin is used with `/api/v1`. |

Create a local `.env` file for development values. Do not commit secrets or local environment files.

## Available commands

```sh
npm run dev      # Start Vite with hot reload
npm run build    # Type-check and create the production bundle in dist/
npm run lint     # Run ESLint
npm run preview  # Serve the production bundle locally
```

## Project layout

- `src/pages/` — route-level screens
- `src/components/` — reusable interface components
- `src/routes/` — application routes
- `src/services/` — API access
- `src/context/` — shared authentication and notification state
- `src/types/` — shared TypeScript types
- `src/assets/` — bundled static assets
