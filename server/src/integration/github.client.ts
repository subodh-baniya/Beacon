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

type GitHubCodeExchangeResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
};

export async function exchangeGitHubCode(code: string, codeVerifier: string) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const redirectUrl = process.env.GITHUB_CALLBACK_URL;
  if (!clientId || !clientSecret || !redirectUrl) {
    throw new Error("GitHub App OAuth settings are incomplete");
  }

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUrl,
      code_verifier: codeVerifier,
    }),
  });
  const result = await response.json() as GitHubCodeExchangeResponse;
  if (!response.ok || result.error) {
    throw new GitHubIntegrationError(502, result.error_description ?? "GitHub token exchange failed");
  }
  if (
    !result.access_token || !result.refresh_token ||
    !Number.isFinite(result.expires_in) || !result.expires_in ||
    !Number.isFinite(result.refresh_token_expires_in) || !result.refresh_token_expires_in
  ) {
    throw new GitHubIntegrationError(502, "GitHub did not return expiring access and refresh tokens");
  }

  const responseDate = response.headers.get("date");
  const now = responseDate ? Date.parse(responseDate) : Date.now();
  return {
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
    accessTokenExpiresAt: new Date(now + result.expires_in * 1000),
    refreshTokenExpiresAt: new Date(now + result.refresh_token_expires_in * 1000),
  };
}

async function refreshGitHubConnection(projectId: string, connection: typeof projectGithubConnections.$inferSelect) {
  if (connection.refreshTokenExpiresAt <= new Date()) {
    await db.update(projectGithubConnections).set({ status: "reconnect_required", updatedAt: new Date() })
      .where(eq(projectGithubConnections.projectId, projectId));
    throw new GitHubIntegrationError(409, "GitHub authorization expired; reconnect this project");
  }

  let authentication;
  try {
    ({ authentication } = await getGitHubOAuthApp().refreshToken({
      refreshToken: decryptGitHubToken(connection.encryptedRefreshToken),
    }));
  } catch (error: any) {
    if (error?.status === 401 || error?.response?.data?.error === "invalid_grant") {
      await db.update(projectGithubConnections).set({ status: "reconnect_required", updatedAt: new Date() })
        .where(eq(projectGithubConnections.projectId, projectId));
      throw new GitHubIntegrationError(409, "GitHub authorization was revoked; reconnect this project");
    }
    throw error;
  }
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
  if (connection.status !== "connected") throw new GitHubIntegrationError(409, "GitHub authorization expired; reconnect this project");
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
    if (response.status === 401) {
      await db.update(projectGithubConnections).set({ status: "reconnect_required", updatedAt: new Date() })
        .where(eq(projectGithubConnections.projectId, projectId));
    }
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
