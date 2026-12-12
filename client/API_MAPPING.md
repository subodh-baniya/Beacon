# Beacon frontend API mapping and implementation plan

This document maps frontend data requirements to the routes currently implemented in `../server/src` and notes remaining API gaps.

## Page-to-API mapping

| Page | Information displayed | Current API | Gap / required work | Authorization and response |
| --- | --- | --- | --- | --- |
| Landing | Beacon introduction and product features | None | Static marketing content. Describe only supported integrations. | Public. |
| Login | Google sign-in and callback session | `GET /auth/google`, `GET /auth/google/callback`, `GET /auth/exchange-access-token`, `POST /auth/refresh-token`, `POST /auth/logout` | Callback currently puts a one-time code and user ID in the query. Refresh implementation needs backend session validation review. | Refresh/logout use HTTP-only cookie plus access token as applicable; exchange code currently public. |
| Dashboard | Project count/list, pending invitations, connected integrations, user identity | `GET /dashboard`; `GET /users/me` | Implemented one authenticated aggregate endpoint, with memberships, recent five projects, pending invite count and visible integration count. Recent activity is not tracked. | Authenticated; data scoped to caller. Response uses `{status,message,data}`. |
| Projects | Searchable project list with role, owner, member count and created date | `GET /projects` | Implemented membership-scoped read with owner profile, caller role, member count and newest-first ordering. Add pagination for large lists. | Authenticated; only project members. |
| Invitations | Current-user invitations, status filters and email-link acceptance | `GET /invitations`; `/invitations/accept/:invitationId?token=…` | Current-user list and acceptance screens are implemented. The email link return path is restored after Google sign-in; server validates invitation token and authenticated email. | Authenticated acceptance; invited email only. |
| Project details | Project metadata, owner, counts, members, invitations, integrations | `GET /projects/:projectId/overview`; `GET /projects/:projectId/members`; invitation and integration reads | Overview now returns owner, caller role, member count, connected integration count and creation date in one scoped query. Legacy project/member reads are also authenticated and membership-checked. | Membership required; owner/supervisor role for administration. |
| Members section | Name/email/avatar, role and membership date; role edits/removals | `GET /projects/:projectId/members`; `PUT /projects/update-project-member-role`; `DELETE /projects/remove-member-from-project` | Protected GET joins safe profile fields and returns `joinedAt`. Backend mutations limit role assignment to member/supervisor and protect the owner. | Member GET for members; role/removal owner-only. |
| Invitations section | Invitee, role, status, inviter, dates; create/revoke | `GET /invitations/project/:projectId`, `GET /invitations`, create and revoke routes | Creation/list/revoke check roles, validate email, filter statuses and suppress token hashes. Inviter name is returned for current-user invitations; project-level list has inviter ID. | Owner/supervisor for project management; current-user list is scoped to invited email. |
| Integrations section | Google account state, Drive folders, Gmail labels/messages, Calendar/events, and GitHub repositories | Google account, Drive folder, Gmail and Calendar APIs; `/integrations/github/projects/:projectId/*` | Google OAuth, Picker, verified folder management, user-scoped Gmail/Calendar access, GitHub OAuth, repository selection, and repository information APIs are implemented. | Project membership is required for reads; owners manage GitHub connection and repository selection. Google data follows its existing project and connecting-user scope. |

## Existing API inventory (inspection)

Authentication routes are mounted at `/api/v1/auth`: `GET /`, `GET /google`, `GET /google/callback`, `GET /exchange-access-token`, `POST /refresh-token`, `POST /logout`, and `DELETE /delete`.

Project routes are mounted at `/api/v1/projects`: `POST /create-project`, `GET /get-project-by-id`, `PUT /update-project`, `DELETE /delete-project`, `POST /get-projects-by-owner-id`, `POST /add-member-to-project`, `POST /get-project-members`, `DELETE /remove-member-from-project`, and `PUT /update-project-member-role`.

Invitation routes are mounted at `/api/v1/invitations`: `GET /`, `POST /create-invitation`, `GET /by-id/:id`, `GET /by-token/:token`, `GET /project/:projectId`, `POST /pending`, `PUT /:id/status`, `POST /:id/accept`, and `DELETE /:id`.

OAuth routes are mounted at `/api/v1/integrations/google`: `GET /projects/:projectId/:purpose/connect`, `GET /callback`, and `GET /projects/:projectId/:googleAccountId/status`. The older mixed `google.resources.routes.ts` remains unmounted; supported Drive and user-scoped Gmail/Calendar APIs are registered through their dedicated route modules.

Responses mostly use `{ status, message, data }` via `apiResponse`; some Google resource handlers return raw Google API data. Avoid changing all existing response formats at once. New endpoints should use the established helper and consistently return safe data.

## Remaining work

1. Add shared project Gmail-label configuration and integration disconnect/reconnect controls.
2. Consider pagination for project and invitation lists as data volume grows.
3. Add activity tracking only when the application has a defined activity-log model.
4. Run database migrations and live OAuth/provider checks in a configured environment.
