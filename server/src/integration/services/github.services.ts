import { createHash, randomBytes } from "node:crypto";
import { getGitHubOAuthApp } from "../github.oauth.js";
import {
  consumeOAuthState,
  createOAuthState,
  deleteConnection,
  deleteExpiredOAuthStates,
  deleteSelectedRepository,
  getConnectionForToken,
  getConnectionStatus,
  getSelectedRepositories,
  getSelectedRepository,
  markConnectionReconnectRequired,
  saveConnection,
  saveSelectedRepository,
  updateConnectionTokens,
} from "../repositary/github.repository.js";
import { requireProjectRole } from "./google.services.access.js";
import {
  decryptGitHubToken,
  encryptGitHubToken,
  exchangeGitHubCode,
  githubApi,
  GitHubIntegrationError,
} from "../github.client.js";

// OAuth connection flow
export async function startGitHubConnection(userId: string, projectId: string) {
  await requireProjectRole(userId, projectId, ["owner"]);
  const state = randomBytes(32).toString("hex");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  const redirectUrl = process.env.GITHUB_CALLBACK_URL;
  if (!redirectUrl) throw new Error("GitHub App OAuth settings are incomplete");

  await deleteExpiredOAuthStates();
  await createOAuthState({ state, userId, projectId, codeVerifier, expiresAt: new Date(Date.now() + 10 * 60 * 1000) });
  const { url } = getGitHubOAuthApp().getWebFlowAuthorizationUrl({ state, redirectUrl });
  const authorizationUrl = new URL(url);
  authorizationUrl.searchParams.set("scope", "offline_access");
  authorizationUrl.searchParams.set("code_challenge", codeChallenge);
  authorizationUrl.searchParams.set("code_challenge_method", "S256");
  authorizationUrl.searchParams.set("prompt", "select_account");
  return authorizationUrl.toString();
}

export async function finishGitHubConnection(state: string, code: string, cancelled: boolean): Promise<{ result: string; projectId?: string }> {
  const pending = await consumeOAuthState(state);
  if (!pending || pending.expiresAt <= new Date() || !pending.codeVerifier) return { result: "invalid_state" };
  if (cancelled) return { result: "cancelled", projectId: pending.projectId };
  if (!code) return { result: "error", projectId: pending.projectId };

  try {
    await requireProjectRole(pending.userId, pending.projectId, ["owner"]);
    const tokens = await exchangeGitHubCode(code, pending.codeVerifier);
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${tokens.accessToken}`, "X-GitHub-Api-Version": "2022-11-28" },
    });
    if (!profileResponse.ok) throw new GitHubIntegrationError(502, "Could not read the authorized GitHub profile");
    const profile = await profileResponse.json() as { id?: number; login?: string; name?: string | null };
    if (profile.id === undefined || !profile.login) throw new GitHubIntegrationError(502, "GitHub did not return the authorized account profile");

    await saveConnection({
      projectId: pending.projectId,
      connectedBy: pending.userId,
      githubAccountId: String(profile.id),
      githubLogin: profile.login,
      githubName: profile.name ?? null,
      status: "connected",
      encryptedAccessToken: encryptGitHubToken(tokens.accessToken),
      encryptedRefreshToken: encryptGitHubToken(tokens.refreshToken),
      accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
      updatedAt: new Date(),
    });
    return { result: "connected", projectId: pending.projectId };
  } catch (error) {
    console.error("GitHub OAuth callback failed", error);
    return { result: "error", projectId: pending.projectId };
  }
}

// Project connection operations
export async function getGitHubConnectionStatus(userId: string, projectId: string) {
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  return (await getConnectionStatus(projectId)) ?? { status: "not_connected" };
}

export async function disconnectGitHub(userId: string, projectId: string) {
  await requireProjectRole(userId, projectId, ["owner"]);
  await deleteConnection(projectId);
  return { status: 200, message: "GitHub disconnected from this project", data: null };
}

// Project repository operations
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
function repositoryPath(owner: string, repo: string) {
  return `/repos/${safeSegment(owner)}/${safeSegment(repo)}`;
}
async function requireSelectedRepository(projectId: string, owner: string, repo: string) {
  if (!await getSelectedRepository(projectId, `${owner}/${repo}`)) {
    throw new GitHubIntegrationError(404, "Repository is not selected for this project");
  }
}

type GitHubRepository = {
  id: number; name: string; full_name: string; description: string | null;
  html_url: string; private: boolean; default_branch: string; language: string | null;
};

export async function listGitHubRepositories(userId: string, projectId: string, queryParams: { page?: unknown; perPage?: unknown }) {
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const query = new URLSearchParams({
    visibility: "all", affiliation: "owner,collaborator,organization_member", sort: "updated",
    per_page: String(pageSize(queryParams.perPage)), page: String(pageNumber(queryParams.page, 1)),
  });
  return githubApi(projectId, `/user/repos?${query}`);
}

export async function listSelectedGitHubRepositories(userId: string, projectId: string) {
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const rows = await getSelectedRepositories(projectId);
  return { repositories: rows.map((row) => ({
    id: Number(row.repositoryId), name: row.name, full_name: row.fullName,
    description: row.description, html_url: row.htmlUrl, private: row.isPrivate,
    default_branch: row.defaultBranch, language: row.language,
  })) };
}

export async function selectGitHubRepository(userId: string, projectId: string, input: { repositoryId: unknown; fullName: unknown }) {
  await requireProjectRole(userId, projectId, ["owner"]);
  const repositoryId = typeof input.repositoryId === "string" ? input.repositoryId : "";
  const fullName = typeof input.fullName === "string" ? input.fullName : "";
  const [owner, repo, extra] = fullName.split("/");
  if (!/^\d+$/.test(repositoryId) || !owner || !repo || extra) {
    throw new GitHubIntegrationError(400, "A valid repository ID and owner/name are required");
  }
  const remote = await githubApi<GitHubRepository>(projectId, repositoryPath(owner, repo));
  if (String(remote.id) !== repositoryId || remote.full_name.toLowerCase() !== fullName.toLowerCase()) {
    throw new GitHubIntegrationError(400, "Repository does not match the connected GitHub account");
  }
  await saveSelectedRepository({
    projectId, repositoryId, fullName: remote.full_name, name: remote.name,
    description: remote.description, htmlUrl: remote.html_url, isPrivate: remote.private,
    defaultBranch: remote.default_branch, language: remote.language, selectedBy: userId,
  });
  return { status: 201, message: "Repository added to project", data: { repositoryId, fullName: remote.full_name } };
}

export async function removeGitHubRepository(userId: string, projectId: string, repositoryId: string) {
  await requireProjectRole(userId, projectId, ["owner"]);
  if (!/^\d+$/.test(repositoryId)) throw new GitHubIntegrationError(400, "Invalid repository ID");
  const removed = await deleteSelectedRepository(projectId, repositoryId);
  if (!removed.length) throw new GitHubIntegrationError(404, "Selected repository was not found");
  return { status: 200, message: "Repository removed from project", data: null };
}

export type RepositoryResource = "details" | "branches" | "contributors" | "readme" | "commits" | "pulls";

export async function getGitHubRepositoryResource(
  userId: string, projectId: string, owner: string, repo: string, resource: RepositoryResource,
  queryParams: { page?: unknown; perPage?: unknown; sha?: unknown; state?: unknown } = {},
) {
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  await requireSelectedRepository(projectId, owner, repo);
  const path = repositoryPath(owner, repo);
  if (resource === "details") {
    const [details, languages] = await Promise.all([
      githubApi<Record<string, unknown>>(projectId, path),
      githubApi<Record<string, number>>(projectId, `${path}/languages`),
    ]);
    return { ...details, languages };
  }
  if (resource === "readme") return githubApi(projectId, `${path}/readme`);

  const query = new URLSearchParams({ per_page: String(pageSize(queryParams.perPage)), page: String(pageNumber(queryParams.page, 1)) });
  let endpoint: string;
  if (resource === "branches" || resource === "contributors") endpoint = resource;
  else if (resource === "commits") {
    endpoint = "commits";
    if (typeof queryParams.sha === "string") query.set("sha", queryParams.sha);
  } else {
    const state = ["open", "closed", "all"].includes(String(queryParams.state)) ? String(queryParams.state) : "all";
    query.set("state", state);
    query.set("sort", "updated");
    query.set("direction", "desc");
    endpoint = "pulls";
  }
  return githubApi(projectId, `${path}/${endpoint}?${query}`);
}
