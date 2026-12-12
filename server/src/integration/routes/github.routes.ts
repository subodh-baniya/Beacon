import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import db from "../../config/db.connect.js";
import { githubOAuthStates, projectGithubConnections } from "../../db/schema/github-integration.schema.js";
import authenticate from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { getGitHubOAuthApp } from "../github.oauth.js";
import { IntegrationAccessError, requireProjectRole } from "../services/google.services.access.js";
import {
  deletePendingGitHubState,
  exchangeGitHubCode,
  encryptGitHubToken,
  githubApi,
  GitHubIntegrationError,
} from "../github.client.js";

export const githubRouter = Router();

function pageNumber(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, 1000) : fallback;
}

function pageSize(value: unknown) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, 100) : 100;
}

function safeSegment(value: string) {
  if (!/^[A-Za-z0-9_.-]+$/.test(value) || value === "." || value === "..") {
    throw new GitHubIntegrationError(400, "Invalid repository owner or name");
  }
  return encodeURIComponent(value);
}

githubRouter.get(
  "/projects/:projectId/connect",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    await requireProjectRole(req.user.userId, projectId, ["owner", "supervisor"]);

    const githubOAuthApp = getGitHubOAuthApp();
    const callbackUrl = process.env.GITHUB_CALLBACK_URL!;

    const state = randomBytes(32).toString("hex");
    const codeVerifier = randomBytes(32).toString("base64url");
    const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
    await db.delete(githubOAuthStates).where(lt(githubOAuthStates.expiresAt, new Date()));
    await db.insert(githubOAuthStates).values({
      state,
      userId: req.user.userId,
      projectId,
      codeVerifier,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const { url } = githubOAuthApp.getWebFlowAuthorizationUrl({ state, redirectUrl: callbackUrl });
    const authorizationUrl = new URL(url);
    authorizationUrl.searchParams.set("scope", "offline_access");
    authorizationUrl.searchParams.set("code_challenge", codeChallenge);
    authorizationUrl.searchParams.set("code_challenge_method", "S256");
    res.json({ url: authorizationUrl.toString() });
  }),
);

githubRouter.get(
  "/callback",
  asyncHandler(async (req: any, res: any) => {
    const state = String(req.query.state ?? "");
    const pending = await deletePendingGitHubState(state);
    const clientUrl = process.env.CLIENT_URL ?? "http://localhost:5173";
    const finish = (result: string, projectId?: string) => {
      const url = new URL(projectId ? `/projects/${encodeURIComponent(projectId)}` : "/projects", clientUrl);
      url.searchParams.set("github", result);
      return res.redirect(url.toString());
    };

    if (!pending || pending.expiresAt <= new Date() || !pending.codeVerifier) return finish("invalid_state");
    if (req.query.error) return finish("cancelled", pending.projectId);
    const code = String(req.query.code ?? "");
    if (!code) return finish("error", pending.projectId);
    await requireProjectRole(pending.userId, pending.projectId, ["owner", "supervisor"]);

    const tokens = await exchangeGitHubCode(code, pending.codeVerifier);

    // Validate the identity returned by this authorization before saving the connection
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${tokens.accessToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
    if (!profileResponse.ok) throw new GitHubIntegrationError(502, "Could not read the authorized GitHub profile");
    const profile = await profileResponse.json() as { id?: number; login?: string; name?: string | null };
    if (profile.id === undefined || !profile.login) {
      throw new GitHubIntegrationError(502, "GitHub did not return the authorized account profile");
    }

    const now = new Date();
    const encryptedAccessToken = encryptGitHubToken(tokens.accessToken);
    const encryptedRefreshToken = encryptGitHubToken(tokens.refreshToken);
    const accessTokenExpiresAt = tokens.accessTokenExpiresAt;
    const refreshTokenExpiresAt = tokens.refreshTokenExpiresAt;
    await db.insert(projectGithubConnections).values({
      projectId: pending.projectId,
      connectedBy: pending.userId,
      githubAccountId: String(profile.id),
      githubLogin: profile.login,
      githubName: profile.name ?? null,
      encryptedAccessToken,
      encryptedRefreshToken,
      accessTokenExpiresAt,
      refreshTokenExpiresAt,
      updatedAt: now,
    }).onConflictDoUpdate({
      target: projectGithubConnections.projectId,
      set: {
        connectedBy: pending.userId,
        githubAccountId: String(profile.id),
        githubLogin: profile.login,
        githubName: profile.name ?? null,
        encryptedAccessToken,
        encryptedRefreshToken,
        accessTokenExpiresAt,
        refreshTokenExpiresAt,
        updatedAt: now,
      },
    });
    return finish("connected", pending.projectId);
  }),
);

githubRouter.get(
  "/projects/:projectId/status",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.params;
    await requireProjectRole(req.user.userId, projectId, ["owner", "supervisor", "member"]);
    const [connection] = await db.select({
      login: projectGithubConnections.githubLogin,
      name: projectGithubConnections.githubName,
    }).from(projectGithubConnections).where(eq(projectGithubConnections.projectId, projectId));
    res.json(connection ? { status: "connected", ...connection } : { status: "not_connected" });
  }),
);

githubRouter.get(
  "/projects/:projectId/repos",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const query = new URLSearchParams({
      visibility: "all",
      affiliation: "owner,collaborator,organization_member",
      sort: "updated",
      per_page: String(pageSize(req.query.per_page)),
      page: String(pageNumber(req.query.page, 1)),
    });
    res.json(await githubApi(req.params.projectId, `/user/repos?${query}`));
  }),
);

githubRouter.get(
  "/projects/:projectId/repos/:owner/:repo/commits",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const query = new URLSearchParams({ per_page: String(pageSize(req.query.per_page)), page: String(pageNumber(req.query.page, 1)) });
    if (typeof req.query.sha === "string") query.set("sha", req.query.sha);
    const path = `/repos/${safeSegment(req.params.owner)}/${safeSegment(req.params.repo)}/commits?${query}`;
    res.json(await githubApi(req.params.projectId, path));
  }),
);

githubRouter.get(
  "/projects/:projectId/repos/:owner/:repo/pulls",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const state = ["open", "closed", "all"].includes(String(req.query.state)) ? String(req.query.state) : "all";
    const query = new URLSearchParams({ state, sort: "updated", direction: "desc", per_page: String(pageSize(req.query.per_page)), page: String(pageNumber(req.query.page, 1)) });
    const path = `/repos/${safeSegment(req.params.owner)}/${safeSegment(req.params.repo)}/pulls?${query}`;
    res.json(await githubApi(req.params.projectId, path));
  }),
);

githubRouter.use((error: any, _req: any, res: any, next: any) => {
  if (error instanceof GitHubIntegrationError || error instanceof IntegrationAccessError) {
    return res.status(error.status).json({ message: error.message });
  }
  return next(error);
});
