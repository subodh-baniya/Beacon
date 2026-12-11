# Beacon implementation status

Last inspected: 2026-12-11.

## Completed in this work

- Inspected client routes, auth provider and Axios refresh behavior.
- Inspected backend route mounting, auth controllers/middleware, project/invitation controllers and repositories, Drizzle schemas, Google OAuth and Google resource handlers.
- Created `API_MAPPING.md` with page data requirements, observed endpoints, gaps, authorization notes and phased plan.
- Created `API_DOCUMENTATION.md` documenting existing and planned endpoints, request shape, auth/role expectations and response caveats.
- Aligned login, refresh, and logout on one Redis session key; Redis stores a SHA-256 hash of the refresh token.
- Made refresh rotation an atomic Redis compare-and-replace, preventing two concurrent requests from rotating the same token successfully.
- Awaited refresh-session storage at login, aligned the 15-day HTTP-only cookie with refresh-token lifetime, and clear invalid cookies on refresh failure.
- Aligned `.env.example` with `JWT_SECRET`; runtime still accepts the previous `AUTH_TOKEN_SECRET` name.
- Added authenticated `GET /api/v1/users/me`, returning a safe profile projection, and connected the frontend sidebar/topbar to that real response.
- Added authenticated `GET /api/v1/projects`, scoped to the caller's memberships, with owner name/email, caller role and member count; dashboard/project list now call this route with a bearer token.
- Added authenticated `GET /api/v1/projects/:projectId/members`, which checks membership and returns member names/emails with roles; project details now use it.
- Added authenticated `GET /api/v1/projects/:projectId/overview` with caller role and project aggregates; project details use the overview and member GETs.
- Restricted direct member addition, role changes and removals to the project owner, disallowed assigning the owner role, and prevented removing the owner.
- Secured legacy project, owner-list and member-list read routes with authentication and caller-membership checks; the legacy owner list now uses the JWT identity rather than its request body.
- Secured invitation creation, project listing, ID/token lookup and revocation; supervisors may invite members only, emails are validated, and token hashes are omitted from invitation responses.
- Restricted invitation status mutation to authorized revocation; accepted status can only be set by the acceptance transaction.
- Added authenticated `GET /api/v1/invitations` scoped to the JWT email and status filters for current-user and project invitation lists; expiry is derived without modifying stored rows.
- Added current-user invitation and acceptance pages, preserved same-origin acceptance return paths through Google sign-in, aligned email links to the acceptance route, and displayed expired project invitations.
- Bound Google OAuth purpose to one-time state, used purpose-specific scopes, enforced owner-only Drive authorization, and redirected successful OAuth callbacks back to project details.
- Added layered Drive APIs for Picker access tokens, attached-folder listing, Drive-verified folder attachment, and owner-only removal; only Drive routes are mounted.
- Added a safe Google account status endpoint that scopes Gmail/Calendar purposes to the connecting user. Frontend now displays connection state and account email.
- Added user-scoped Gmail-label and Calendar-list GETs; frontend displays labels and calendar names for the connecting account.
- Added user-scoped Gmail message read/send and Calendar event read/create endpoints; frontend displays messages/events and asks for confirmation before sending or creating.
- Implemented the dynamic Google Picker loader and folder-selection UI; added frontend Google Picker environment variable examples.
- Added a consistent Express error response handler for known status errors and safe generic 500 responses.
- Added a non-destructive Drizzle migration for project `created_at` and membership `joined_at`, and surfaced those dates in project/member views.
- Added authenticated `GET /api/v1/dashboard` with five newest projects, project count, pending invitation count and connected integration count; dashboard now uses this aggregate response.

## Existing functionality found

- React/Vite frontend has landing, login, dashboard, project list and project details screens.
- Backend has Google OAuth login, access-token exchange, refresh/logout handlers, project CRUD/member handlers, invitation handlers, and Google connection/resource schema.
- Google Drive/Gmail/Calendar provider calls are present in a separate resource router file.

## Incomplete features and known issues

- Backend changes were made through approved escalated commands and kept in the existing routes/controllers/services/repositories structure.
- The older `server/src/integration/google.resources.routes.ts` remains unmounted; its Gmail-message and Calendar-event handlers use project-wide connection lookup and need user-specific credential selection before exposure.
- Legacy project endpoints remain for compatibility, use a body-based project ID shape and return less detail than the new routes. Their reads now require authentication and membership checks.
- Dashboard activity tracking is not implemented; the current schema has no activity log.
- Refresh/logout key consistency, hashed refresh-token storage, and atomic refresh rotation are corrected. Users with sessions created under the old Redis key format will need to sign in again after deployment. The current design keeps one active refresh session per user.
- OAuth state/purpose binding, Drive authorization and token encryption config documentation are in place. OAuth state carries purpose as a suffix on a cryptographically random state value.
- Frontend dashboard and project pages use protected aggregate/member reads. A dedicated `GET /projects/:projectId` and `GET /projects/:projectId/members/:memberId` route are not provided; use the overview and members list endpoints.
- Invitation email delivery requires SMTP configuration; resend/retry UX and invitation acceptance email delivery were not integration-tested.
- Shared project Gmail-label configuration and integration disconnection remain incomplete. Gmail/Calendar reads and writes use the authenticated user's own Google connection.
- Migrations `0007_woozy_scalphunter.sql` and `0008_clever_king_bedlam.sql` were generated but have not been applied. No live credentials were changed.

## Requires external configuration

- Google OAuth client ID/secret, correct callback URL, Drive Picker API key and app ID are required.
- `GOOGLE_INTEGRATION_CALLBACK_URL` and a 64-character hexadecimal `TOKEN_ENC_KEY` are documented in `server/.env.example`; Google Cloud must enable Drive and Picker APIs and configure consent/scopes.
- PostgreSQL and Redis services/configuration.
- SMTP host, port, user, password and sender address for invitation emails are documented in `server/.env.example`.
- Google token encryption key and appropriate OAuth scopes after backend requirements are aligned.

## Verification

- `npm run build` (client): passed.
- `npm run lint` (client): passed.
- `npm --prefix ../server run build` (server TypeScript): passed after authentication changes.
- `npm run build` and `npm run lint` passed again after profile wiring.
- Client build/lint and backend build passed after Picker, Gmail/Calendar tools, and invitation updates.
- Redis/PostgreSQL and Google OAuth integration checks were not run; configured services and credentials are required.
