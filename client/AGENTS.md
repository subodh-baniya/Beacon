# Repository Guidelines

## Project Structure & Module Organization

This directory is Beacon’s React and TypeScript frontend, built with Vite and Tailwind CSS. Application entry points are `src/main.tsx` and `src/App.tsx`; global styles live in `src/index.css`. Keep reusable UI in `src/components/`, route-level screens in `src/pages/`, navigation in `src/routes/`, API access in `src/services/`, shared state in `src/context/`, and reusable logic in `src/hooks/`. Static assets belong in `src/assets/` or `public/`. No frontend test suite is currently configured.

## Build, Test, and Development Commands

- `npm run dev` starts the Vite development server with hot reload.
- `npm run build` runs TypeScript project checks and creates the production bundle in `dist/`.
- `npm run lint` runs ESLint across the client.
- `npm run preview` serves the production build locally; run it after `npm run build`.

Run build and lint before submitting frontend changes. There is no `npm test` script at present.

## Coding Style & Naming Conventions

Use TypeScript and React function components. Follow the existing two-space indentation and single-quoted TypeScript style. Use `PascalCase` for component files and component names, `camelCase` for functions and variables, and descriptive names for types. Keep UI components focused; place network requests in `src/services/` rather than inside presentation components. Define explicit types for props and API data, and avoid `any`. ESLint enforces TypeScript, React Hooks, and Vite React Refresh rules; fix warnings and errors before submitting.

## Testing Guidelines

No testing framework, test files, or coverage threshold is configured yet. For now, run `npm run build` and `npm run lint`, then manually check changed screens in the development server at desktop and mobile widths. Add tests when a test framework is introduced, colocating them with the feature or in a dedicated test directory and using descriptive `*.test.ts` or `*.test.tsx` names.

## Commit & Pull Request Guidelines

Recent history uses Conventional Commit prefixes, such as `feat:`. Follow that pattern with a concise, imperative summary (for example, `fix: correct mobile navigation spacing`). Pull requests should explain the user-visible change, mention relevant issues, list validation commands and results, and include screenshots for visual changes. Keep frontend changes within this `client/` directory unless the task explicitly requires otherwise.

## Configuration & Scope

Do not commit secrets or local environment files. Coordinate before changing root-level or backend configuration; frontend work should remain within this client directory.


## Progressive Development Workflow

Beacon must be developed incrementally, one feature at a time.

- Never attempt to implement the entire application at once.
- Only work on the feature explicitly requested by the user.
- Do not implement future features without explicit instructions.
- Do not assume requirements for features that have not been discussed.
- Inspect existing code before implementing changes.
- For major changes, explain the implementation plan and wait for approval.
- Preserve existing architecture and avoid unnecessary refactoring.
- Do not create mock API responses unless explicitly requested.
- Do not modify backend files.
- Keep all implementation work inside the `client/` directory.

### Feature Development Process

For every new feature:

1. Understand the requirements.
2. Inspect relevant existing files.
3. Explain the proposed implementation.
4. Implement only the requested feature.
5. Run build and lint checks.
6. Explain the files modified and functionality implemented.

### Current Development Stage

The first feature to implement is the Login Page.

Do not implement the registration page, dashboard, project management, or other features until explicitly requested.