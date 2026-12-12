# Beacon API documentation

Base path: `/api/v1`. Existing success responses commonly use `{ "status": number, "message": string, "data": ... }`; Google resource routes sometimes return raw provider data. Existing error responses are not yet fully consistent. `Bearer <access-token>` is required wherever marked authenticated. Refresh credentials are HTTP-only cookies.

This document describes the implemented routes in this development pass. Some legacy routes retain their existing request shapes.

## Authentication

| Method and URL | Auth | Role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `GET /auth/` | No | — | None | HTML login link. |
| `GET /auth/google` | No | — | Passport OAuth redirect | Redirect to Google. |
| `GET /auth/google/callback` | Google callback | — | OAuth callback query | Sets refresh cookie, redirects to client. OAuth errors redirect/fail. |
| `GET /auth/exchange-access-token?accessToken=…&userId=…` | No | — | One-time callback code and user ID query parameters | `{status,message,data:{accessToken}}`; 400 missing input, 404 code absent/expired. |
| `POST /auth/refresh-token` | Cookie | — | No body | `{status,message,data:{accessToken}}`, rotates 15-day refresh cookie; 401 invalid/expired session and clears the cookie. |
| `POST /auth/logout` | Yes | Any authenticated user | No body | `{status,message}`; clears refresh cookie and invalidates session. |
| `DELETE /auth/delete` | Yes | Account owner | No body | `{status,message}`; deletes user and clears cookie. |
| `GET /users/me` | Yes | Any authenticated user | None | Safe profile `{id,name,email,image,createdAt}`; 401 unauthenticated, 404 missing user. Image is `null` until the database stores one. |

## Dashboard

| Method and URL | Auth | Required role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `GET /dashboard` | Yes | Authenticated user | None | `{status:200,message,data:{totalProjects,recentProjects,pendingInvitationCount,connectedIntegrationCount}}`; recent projects are the five newest memberships. 401 unauthenticated. |

## Projects

| Method and URL | Auth | Required role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `GET /projects` | Yes | Project member | None | `{status:200,message,data:[{id,name,description,ownerId,ownerName,ownerEmail,createdAt,role,memberCount}]}`. Returns projects where the caller is a member, newest first; empty list when none. |
| `GET /projects/:projectId/overview` | Yes | Project member | Path `projectId` | `{status:200,message,data:{id,name,description,ownerId,ownerName,ownerEmail,createdAt,currentUserRole,memberCount,integrationCount}}`; 404 if caller is not a member or project is missing. |
| `POST /projects/create-project` | Yes | Any authenticated user | `{name,description}` | 201 with project. 400 invalid input. |
| `GET /projects/get-project-by-id` | Yes | Project member | Body `{id}` (legacy) | Project data; 403 non-member, 404 missing. Use path-based project GET when available. |
| `PUT /projects/update-project` | Yes | Intended owner | `{id,name?,description?}` | Updated project; 400/404. Backend must enforce owner. |
| `DELETE /projects/delete-project` | Yes | Intended owner | `{id}` | Deleted project; 404 if absent. |
| `POST /projects/get-projects-by-owner-id` | Yes | Authenticated caller | Legacy `{userId}` is ignored; caller ID comes from JWT | Array of caller-owned projects; empty array when none. |
| `POST /projects/add-member-to-project` | Yes | No verified check | `{projectId,memberUserId,role}` | Added member; 400/500. Avoid direct member creation; use invitations. |
| `POST /projects/get-project-members` | Yes | Project member | `{projectId}` | Array of membership IDs and roles; 403 non-member. Use path-based profile GET when available. |
| `DELETE /projects/remove-member-from-project` | Yes | No verified check | `{projectId,memberUserId}` | Removed member; 400/404. Backend must protect owner and enforce role. |
| `PUT /projects/update-project-member-role` | Yes | Owner | `{projectId,memberUserId,newRole}` where role is `member` or `supervisor` | Updated membership; 400/403/404. Owner reassignment is rejected. |
| `GET /projects/:projectId/members` | Yes | Project member | Path `projectId` | Safe member profile fields `{projectId,memberUserId,role,name,email,joinedAt}`; 403 for non-members. |

## Invitations

| Method and URL | Auth | Required role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `POST /invitations/create-invitation` | Yes | Owner; supervisor may invite members only | `{projectId,email,role}` | Invitation and one-time raw token; 400/403/409. Email is validated; token hash is never returned. |
| `GET /invitations/by-id/:id` | Yes | Invitee, owner or supervisor | Path `id` | Safe invitation fields; 403/404. Never returns token hash. |
| `GET /invitations/by-token/:token` | Yes | Invited email only | Path token | Safe invitation validation data; checks invited email and never returns hash. |
| `GET /invitations/project/:projectId` | Yes | Owner or supervisor | Path `projectId`; optional query `status=pending|accepted|revoked|expired` | Invitation rows without token hashes; expired is derived from pending plus expiry time; 400/403. |
| `GET /invitations` | Yes | Current user (invited email) | Optional query `status=pending|accepted|revoked|expired` | Caller invitations `{id,projectId,projectName,email,role,invitedBy,inviterName,status,expiresAt,acceptedAt,createdAt}`; no token hashes; 400 invalid filter. |
| `POST /invitations/pending` | Yes | Current user (invited email) | `{projectId,email?}`; supplied email must match JWT email | User's pending invitations without token hashes; 403 email mismatch. |
| `PUT /invitations/:id/status` | Yes | Owner or supervisor | `{status:"revoked"}` | Revokes a pending invitation; 400/403/404. Acceptance status is set only by acceptance workflow. |
| `POST /invitations/:id/accept` | Yes | Invited email only | No body expected | Adds membership and accepts invitation; 400/403/404/410. |
| `DELETE /invitations/:id` | Yes | Owner or supervisor | Path `id` | Revokes pending invitation; 403/404. |

## Google integrations

| Method and URL | Auth | Required role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `GET /integrations/google/projects/:projectId/:purpose/connect` | Yes | Owner for Drive; project member for Gmail/Calendar | Path purpose (`drive`, `email`, `calendar`) | `{status,message,data:{url}}`; purpose-specific OAuth scopes and one-time state. |
| `GET /integrations/google/callback` | Google OAuth state | Bound user must still be project member; owner for Drive | `code`, `state` query | Stores encrypted refresh token and redirects to `/projects/:projectId?google=connected`; invalid state returns 400. |
| `GET /integrations/google/projects/:projectId/:googleAccountId/status` | Yes | Project member | Path IDs | Connection status; 403/404. |
| `GET /projects/:projectId/integrations/google/accounts` | Yes | Project member; Gmail/Calendar rows scoped to connecting user | Path ID | Account email, purpose, status and dates; no tokens. |
| `POST /projects/:projectId/integrations/google/drive/picker-token` | Yes | Project owner | Path ID | `{status,message,data:{accessToken}}`; no refresh token or encrypted credentials. |
| `GET /projects/:projectId/integrations/google/drive/folders` | Yes | Project member | Path ID | `{status,message,data:[{id,folderId,name,addedBy,addedByName,addedByEmail,addedAt}]}`. |
| `POST /projects/:projectId/integrations/google/drive/folders` | Yes | Project owner | `{folderId}` | Verifies folder through Drive API and attaches once; 400/403/409. |
| `DELETE /projects/:projectId/integrations/google/drive/folders/:resourceId` | Yes | Project owner | Path IDs | Removes attachment; 403/404. |
| `GET /projects/:projectId/integrations/google/gmail/labels` | Yes | Project member; uses caller's connected Gmail account | Path ID | `{status,message,data:[{id,name,type}]}`; 409 when the caller has no Gmail connection. |
| `GET /projects/:projectId/integrations/google/gmail/messages?labelId=…` | Yes | Project member; caller's Gmail account | Query label ID | Up to 20 message summaries with headers/snippets; 400/409. |
| `POST /projects/:projectId/integrations/google/gmail/messages` | Yes | Owner or supervisor; caller's Gmail account | `{to,subject,text,confirmed:true}` | `{status:202,message,data:{id,threadId}}`; validates recipient/headers and requires confirmation. |
| `GET /projects/:projectId/integrations/google/calendar/calendars` | Yes | Project member; uses caller's connected Calendar account | Path ID | `{status,message,data:[{id,name,description,primary,accessRole,timeZone}]}`; 409 when the caller has no Calendar connection. |
| `GET /projects/:projectId/integrations/google/calendar/events?calendarId=…` | Yes | Project member; caller's Calendar account | Query calendar ID | Up to 50 upcoming events; 400/409. |
| `POST /projects/:projectId/integrations/google/calendar/events` | Yes | Owner or supervisor; caller's Calendar account | `{calendarId,summary,description?,start,end,timeZone,confirmed:true}` | `{status:201,message,data:{id,summary,start,end,htmlLink}}`; validates date range and requires confirmation. |

The older mixed `google.resources.routes.ts` remains unmounted because it uses project-wide credential selection for Gmail/Calendar operations. Separate user-scoped routes are mounted for Gmail messages and Calendar events.

## GitHub integration

All GitHub endpoints are mounted at `/integrations/github`. They use the existing JWT bearer token and project membership checks. The OAuth callback is provider-facing and consumes a one-time server-side state value; GitHub access and refresh tokens are encrypted in the database and never returned to the client.

| Method and URL | Auth | Required role | Parameters/body | Success / errors |
| --- | --- | --- | --- | --- |
| `GET /projects/:projectId/connect` | Yes | Owner | Path `projectId` | `{url}` authorization URL; OAuth state and PKCE verifier are stored server-side. |
| `GET /callback` | GitHub OAuth state | — | `code`, `state`, or provider `error` | Redirects to `/projects/:projectId?github=connected|cancelled|invalid_state|error`; does not modify the Beacon login session. |
| `GET /projects/:projectId/status` | Yes | Project member | Path `projectId` | `{status:"connected",login,name}` or `{status:"not_connected"}`; no credentials. |
| `DELETE /projects/:projectId` | Yes | Owner | Path `projectId` | Disconnects and cascades selected repository records. |
| `GET /projects/:projectId/repos` | Yes | Project member | Optional `page`, `per_page` | Accessible account repositories from GitHub. |
| `GET /projects/:projectId/repositories` | Yes | Project member | Path `projectId` | `{repositories:[...]}` repositories selected for this project. |
| `POST /projects/:projectId/repositories` | Yes | Owner | `{repositoryId,fullName}` | Verifies the repository against the connected account and stores it once. |
| `DELETE /projects/:projectId/repositories/:repositoryId` | Yes | Owner | Numeric GitHub repository ID | Removes the project selection. |
| `GET /projects/:projectId/repos/:owner/:repo` | Yes | Project member | Selected repository only | Repository details, default branch, and language byte counts. |
| `GET /projects/:projectId/repos/:owner/:repo/commits` | Yes | Project member | Optional `page`, `per_page`, `sha` | Selected repository commit history. |
| `GET /projects/:projectId/repos/:owner/:repo/branches` | Yes | Project member | Optional `page`, `per_page` | Selected repository branches. |
| `GET /projects/:projectId/repos/:owner/:repo/contributors` | Yes | Project member | Optional `page`, `per_page` | Selected repository contributors. |
| `GET /projects/:projectId/repos/:owner/:repo/readme` | Yes | Project member | Selected repository only | GitHub README metadata and base64 content. |
| `GET /projects/:projectId/repos/:owner/:repo/pulls` | Yes | Project member | Optional `state`, `page`, `per_page` | Selected repository pull requests. |

## Response conventions

New endpoints should use the existing `apiResponse` helper and avoid returning raw database rows. Success envelope: `{ "status": 200, "message": "...", "data": {} }`. The Express error handler returns `{ "status": 4xx/5xx, "message": "...", "data": null }` for thrown errors and hides internal 500 details. Never return password hashes, JWTs other than the deliberate access-token/refresh flows, encrypted credentials, OAuth secrets, or invitation token hashes.
