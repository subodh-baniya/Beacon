import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import db from "../config/db.connect.js";
import { githubOAuthStates, projectGithubConnections } from "../db/schema/github-integration.schema.js";
import { getGitHubOAuthApp } from "./github.oauth.js";

const GITHUB_API = "https://api.github.com";
const API_VERSION = "2022-11-28";


export class GitHubIntegrationError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function encryptionKey() {
  const key = process.env.TOKEN_ENC_KEY;
  if (!key || !/^[\da-f]{64}$/i.test(key)) {
    throw new Error("TOKEN_ENC_KEY must be a 64-character hexadecimal key");
  }
  return Buffer.from(key, "hex");
}

export function encryptGitHubToken(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return `v1:${Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64")}`;
}

export function decryptGitHubToken(value: string) {
  if (!value.startsWith("v1:")) throw new Error("Stored GitHub token has an unsupported format");
  const payload = Buffer.from(value.slice(3), "base64");
  if (payload.length < 29) throw new Error("Stored GitHub token has an invalid encrypted format");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), payload.subarray(0, 12));
  decipher.setAuthTag(payload.subarray(12, 28));
  return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8");
}

async function refreshGitHubConnection(projectId: string, connection: typeof projectGithubConnections.$inferSelect) {
  if (connection.refreshTokenExpiresAt <= new Date()) {
    throw new GitHubIntegrationError(409, "GitHub authorization expired; reconnect this project");
  }

  const { authentication } = await getGitHubOAuthApp().refreshToken({
    refreshToken: decryptGitHubToken(connection.encryptedRefreshToken),
  });
  if (!authentication.token || !authentication.refreshToken || !authentication.expiresAt || !authentication.refreshTokenExpiresAt) {
    throw new GitHubIntegrationError(502, "GitHub did not return refreshed expiring tokens");
  }
  await db.update(projectGithubConnections).set({
    encryptedAccessToken: encryptGitHubToken(authentication.token),
    encryptedRefreshToken: encryptGitHubToken(authentication.refreshToken),
    accessTokenExpiresAt: new Date(authentication.expiresAt),
    refreshTokenExpiresAt: new Date(authentication.refreshTokenExpiresAt),
    updatedAt: new Date(),
  }).where(eq(projectGithubConnections.projectId, projectId));
  return authentication.token;
}

export async function githubAccessTokenForProject(projectId: string) {
  const [connection] = await db.select().from(projectGithubConnections)
    .where(eq(projectGithubConnections.projectId, projectId));
  if (!connection) throw new GitHubIntegrationError(409, "GitHub is not connected for this project");
  if (connection.accessTokenExpiresAt.getTime() - Date.now() < 60_000) {
    return refreshGitHubConnection(projectId, connection);
  }
  return decryptGitHubToken(connection.encryptedAccessToken);
}

export async function githubApi<T>(projectId: string, path: string): Promise<T> {
  const accessToken = await githubAccessTokenForProject(projectId);
  const response = await fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": API_VERSION,
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { message?: string };
    const status = response.status === 401 ? 409 : response.status;
    const message = response.status === 401
      ? "GitHub authorization is no longer valid; reconnect this project"
      : payload.message ?? "GitHub API request failed";
    throw new GitHubIntegrationError(status, message);
  }
  return response.json() as Promise<T>;
}

export async function deletePendingGitHubState(state: string) {
  const [pending] = await db.delete(githubOAuthStates)
    .where(eq(githubOAuthStates.state, state))
    .returning();
  return pending;
}
