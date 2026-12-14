import { and, eq, lt } from "drizzle-orm";
import db from "../../config/db.connect.js";
import {
  githubOAuthStates,
  projectGithubConnections,
  projectGithubRepositories,
} from "../../db/schema/github-integration.schema.js";

export async function deleteExpiredOAuthStates() {
  return db.delete(githubOAuthStates)
    .where(lt(githubOAuthStates.expiresAt, new Date()));
}

export async function createOAuthState(input: {
  state: string;
  userId: string;
  projectId: string;
  codeVerifier: string;
  expiresAt: Date;
}) {
  return db.insert(githubOAuthStates).values(input);
}

export async function consumeOAuthState(state: string) {
  const [pending] = await db.delete(githubOAuthStates)
    .where(eq(githubOAuthStates.state, state))
    .returning();

  return pending;
}

export async function saveConnection(input: {
  projectId: string;
  connectedBy: string;
  githubAccountId: string;
  githubLogin: string;
  githubName: string | null;
  status: "connected";
  encryptedAccessToken: string;
  encryptedRefreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
  updatedAt: Date;
}) {
  return db.insert(projectGithubConnections)
    .values(input)
    .onConflictDoUpdate({
      target: projectGithubConnections.projectId,
      set: {
        connectedBy: input.connectedBy,
        githubAccountId: input.githubAccountId,
        githubLogin: input.githubLogin,
        githubName: input.githubName,
        status: input.status,
        encryptedAccessToken: input.encryptedAccessToken,
        encryptedRefreshToken: input.encryptedRefreshToken,
        accessTokenExpiresAt: input.accessTokenExpiresAt,
        refreshTokenExpiresAt: input.refreshTokenExpiresAt,
        updatedAt: input.updatedAt,
      },
    });
}

export async function getConnectionStatus(projectId: string) {
  const [connection] = await db.select({
    login: projectGithubConnections.githubLogin,
    name: projectGithubConnections.githubName,
    status: projectGithubConnections.status,
  })
    .from(projectGithubConnections)
    .where(eq(projectGithubConnections.projectId, projectId));

  return connection;
}

export async function deleteConnection(projectId: string) {
  return db.delete(projectGithubConnections)
    .where(eq(projectGithubConnections.projectId, projectId));
}

export async function getConnectionForToken(projectId: string) {
  const [connection] = await db.select()
    .from(projectGithubConnections)
    .where(eq(projectGithubConnections.projectId, projectId));

  return connection;
}

export async function updateConnectionTokens(projectId: string, input: {
  encryptedAccessToken: string;
  encryptedRefreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}) {
  return db.update(projectGithubConnections)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(projectGithubConnections.projectId, projectId));
}

export async function markConnectionReconnectRequired(projectId: string) {
  return db.update(projectGithubConnections)
    .set({ status: "reconnect_required", updatedAt: new Date() })
    .where(eq(projectGithubConnections.projectId, projectId));
}

export async function getSelectedRepositories(projectId: string) {
  return db.select()
    .from(projectGithubRepositories)
    .where(eq(projectGithubRepositories.projectId, projectId));
}

export async function getSelectedRepository(projectId: string, fullName: string) {
  const [repository] = await db.select()
    .from(projectGithubRepositories)
    .where(and(
      eq(projectGithubRepositories.projectId, projectId),
      eq(projectGithubRepositories.fullName, fullName),
    ));

  return repository;
}

export async function saveSelectedRepository(input: {
  projectId: string;
  repositoryId: string;
  fullName: string;
  name: string;
  description: string | null;
  htmlUrl: string;
  isPrivate: boolean;
  defaultBranch: string;
  language: string | null;
  selectedBy: string;
}) {
  return db.insert(projectGithubRepositories)
    .values(input)
    .onConflictDoNothing();
}

export async function deleteSelectedRepository(projectId: string, repositoryId: string) {
  return db.delete(projectGithubRepositories)
    .where(and(
      eq(projectGithubRepositories.projectId, projectId),
      eq(projectGithubRepositories.repositoryId, repositoryId),
    ))
    .returning({ repositoryId: projectGithubRepositories.repositoryId });
}