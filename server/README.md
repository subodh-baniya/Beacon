# Beacon Server

Beacon's backend is an Express API built with TypeScript. It uses PostgreSQL with Drizzle ORM, Redis for OAuth state, and Google OAuth for authentication and workspace integrations.

## Requirements

- Node.js 24 or compatible
- npm
- PostgreSQL
- Redis
- Google OAuth credentials for sign-in and Google integrations

## Getting started

From the `server/` directory, install dependencies and create a local environment file:

```sh
npm install
cp .env.example .env
```

Set the values in `.env`, then start PostgreSQL and Redis. To start the API in development mode:

```sh
npm run db:migrate
npm run dev
```

The server listens on `PORT` (8000 by default). API routes are mounted under `/api/v1`.

## Configuration

The available environment variables are documented in `.env.example`:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port for the API. |
| `CLIENT_URL` | Frontend origin allowed by the server. |
| `DATABASE_URL` | PostgreSQL connection string. |
| `REDIS_URL` | Redis connection string used for OAuth state. |
| `JWT_SECRET` | Secret used to sign authentication tokens. |
| `TOKEN_ENC_KEY` | 64-character hexadecimal key for encrypting stored tokens. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth application credentials. |
| `GOOGLE_CALLBACK_URL` | Google sign-in callback URL. |
| `GOOGLE_INTEGRATION_CALLBACK_URL` | Google integration callback URL. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, `EMAIL_FROM` | SMTP settings for project invitation emails. |

Keep real credentials in a local `.env` file and never commit them.

## Available commands

```sh
npm run dev          # Run the API with nodemon
npm run build        # Compile TypeScript into dist/
npm start            # Run the compiled server
npm run db:generate  # Generate Drizzle migrations from schema changes
npm run db:migrate   # Apply migrations
npm run db:push      # Push schema changes directly to the database
npm run db:studio    # Open Drizzle Studio
```

## Project layout

- `src/api/` — HTTP controllers and API routes
- `src/modules/` — authentication, project, invitation, and dashboard logic
- `src/integration/` — Google OAuth and Google service integrations
- `src/db/schema/` — Drizzle database schemas
- `src/db/migrations/` — database migrations
- `src/config/` — database and Redis connections
- `src/services/` — shared token and email services
