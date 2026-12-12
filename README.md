# Beacon

Beacon is a project collaboration workspace. This repository contains the web client, the main API server, and a Python agent service.

## Repository layout

- [`client/`](client/README.md) — React, TypeScript, Vite, and Tailwind CSS web application
- [`server/`](server/README.md) — Express and TypeScript API, backed by PostgreSQL and Redis
- [`agent-service/`](agent-service/README.md) — Python service for agent capabilities
- [`docker-compose.yml`](docker-compose.yml) — Docker Compose configuration for the API, PostgreSQL, and Redis

See each component's README for its setup details and commands.

## Requirements

Install the tools and services needed by the components you plan to run. The API requires Node.js, PostgreSQL, Redis, and Google OAuth credentials; the web client requires Node.js and npm. The agent service uses Python 3.14 or later and its Python dependencies.

## Local development

1. Configure the API by copying `server/.env.example` to `server/.env` and filling in the required values. Keep credentials private.
2. Start PostgreSQL and Redis, either locally or with Docker Compose. The compose configuration expects `server/.env` and uses its database settings for the PostgreSQL container.
3. Install and start the API from `server/`; see [server setup](server/README.md).
4. Install and start the web client from `client/`; see [client setup](client/README.md). Set `VITE_API_BASE_URL` if the API is not available at the client's default `/api/v1` path.
5. Set up the agent service separately using its [README](agent-service/README.md).

The API defaults to port `8000`, and the client development server defaults to port `5173`.

## Docker Compose

From the repository root, create and configure `server/.env` first, then start the services:

```sh
docker compose up --build
```

Compose starts the backend, PostgreSQL, and Redis. The agent service and frontend are run separately using their component instructions.

## Security

Do not commit `.env` files, OAuth credentials, database passwords, JWT secrets, or encryption keys. Use the checked-in `server/.env.example` as a template for local configuration.
