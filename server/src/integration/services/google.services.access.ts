import { and, eq } from "drizzle-orm";
import db from "../../config/db.connect.js";
import { projectMembers } from "../../db/schema/projects.schema.js";
import { getGoogleConnectionsForProjects, getProjectGoogleConnections, getProjectConnectionStatus } from "../repositary/projectconnections.repositary.js";
import {
  projectGoogleConnections,
  projectGoogleResources,
} from "../../db/schema/google-integration.schema.js";
import {
  createGoogleOAuthClient,
  decryptGoogleToken,
  encryptGoogleToken,
} from ".././google.client.js";

type ProjectRole = "owner" | "supervisor" | "member";
type ResourceType = "drive_folder" | "gmail_label" | "calendar";

export class IntegrationAccessError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}


// function to check if a user has the required role in a project
export async function requireProjectRole(
  userId: string,
  projectId: string,
  allowedRoles: ProjectRole[],
) {
  const [membership] = await db
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(and(
      eq(projectMembers.projectId, projectId),
      eq(projectMembers.memberUserId, userId),
    ));

  if (!membership || !allowedRoles.includes(membership.role)) {
    throw new IntegrationAccessError(403, "You do not have access to this project");
  }
  return membership.role;
}


// function to check if a resource is attached to a project
export async function requireAttachedResource(
  projectId: string,
  resourceType: ResourceType,
  providerResourceId: string,
) {
  const [resource] = await db
    .select()
    .from(projectGoogleResources)
    .where(and(
      eq(projectGoogleResources.projectId, projectId),
      eq(projectGoogleResources.resourceType, resourceType),
      eq(projectGoogleResources.providerResourceId, providerResourceId),
    ));
  if (!resource) throw new IntegrationAccessError(404, "Resource is not attached to this project");
  return resource;
}


// function to get a Google OAuth client for a project
export async function googleClientForProject(projectId: string) {
  const [connection] = await db
    .select()
    .from(projectGoogleConnections)
    .where(and(
      eq(projectGoogleConnections.projectId, projectId),
      eq(projectGoogleConnections.status, "connected"),
    ));
  if (!connection?.encryptedRefreshToken) {
    throw new IntegrationAccessError(409, "Google must be connected for this project");
  }

  let encryptedRefreshToken = connection.encryptedRefreshToken;
  if (!encryptedRefreshToken.startsWith("v1:")) {
    encryptedRefreshToken = encryptGoogleToken(encryptedRefreshToken);
    await db.update(projectGoogleConnections)
      .set({
        encryptedRefreshToken,
        accessToken: null,
        tokenExpiry: null,
        updatedAt: new Date(),
      })
      .where(eq(projectGoogleConnections.projectId, projectId));
  }

  const client = createGoogleOAuthClient();
  client.setCredentials({
    refresh_token: decryptGoogleToken(encryptedRefreshToken),
  });
  let tokenUpdate: Promise<unknown> = Promise.resolve();
  client.on("tokens", (tokens) => {
    if (tokens.refresh_token) {
      tokenUpdate = db.update(projectGoogleConnections)
        .set({
          encryptedRefreshToken: encryptGoogleToken(tokens.refresh_token),
          updatedAt: new Date(),
        })
        .where(eq(projectGoogleConnections.projectId, projectId));
    }
  });
  try {
    await client.getAccessToken();
    await tokenUpdate;
  } catch (error: any) {
    const reason = error?.response?.data?.error ?? error?.message;
    if (reason === "invalid_grant") {
      await db.update(projectGoogleConnections)
        .set({ status: "reconnect_required", updatedAt: new Date() })
        .where(eq(projectGoogleConnections.projectId, projectId));
      throw new IntegrationAccessError(409, "Google access expired or was revoked; reconnect this project");
    }
    throw error;
  }
  return client;
}


// function to check if a file is inside an attached folder for a project
export async function fileIsInsideAttachedFolder(
  projectId: string,
  fileId: string,
  drive: any,
) {
  const folders = await db.select({ id: projectGoogleResources.providerResourceId })
    .from(projectGoogleResources)
    .where(and(
      eq(projectGoogleResources.projectId, projectId),
      eq(projectGoogleResources.resourceType, "drive_folder"),
    ));
  const allowed = new Set(folders.map((folder) => folder.id));
  const pending = [fileId];
  const visited = new Set<string>();

  while (pending.length && visited.size < 100) {
    const currentId = pending.shift()!;
    if (allowed.has(currentId)) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    if (!/^[A-Za-z0-9_-]+$/.test(currentId)) return false;
    const { data } = await drive.files.get({
      fileId: currentId,
      fields: "id,parents,mimeType",
      supportsAllDrives: true,
    });
    for (const parentId of data.parents ?? []) {
      if (allowed.has(parentId)) return true;
      pending.push(parentId);
    }
  }
  return false;
}



function filterVisibleGoogleConnections(connections: Awaited<ReturnType<typeof getProjectGoogleConnections>>, userId: string) {
  return connections.flatMap((connection) => {
    const purposes = connection.purposes.flatMap((purpose) => {
      if (purpose === "drive") return [purpose];
      if ((purpose === "email" || purpose === "calendar") && connection.connectedBy === userId) return [purpose];
      if (purpose === "all" && connection.scopes.some((scope) => scope.includes("/drive"))) return ["drive"];
      return [];
    });
    if (purposes.length === 0) return [];
    return [{
      id: connection.id,
      connectedBy: connection.connectedBy,
      googleAccountId: connection.googleAccountId,
      email: connection.email,
      purposes,
      status: connection.status,
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
    }];
  });
}

export async function listVisibleGoogleConnections(projectId: string, userId: string) {
  const connections = await getProjectGoogleConnections(projectId);
  return filterVisibleGoogleConnections(connections, userId);
}

export async function getGoogleConnectionStatus(projectId: string, accountId: string) {
  const [connection] = await getProjectConnectionStatus(projectId, accountId);
  return connection ?? null;
}

export async function listVisibleGoogleConnectionsForProjects(projectIds: string[], userId: string) {
  const connections = await getGoogleConnectionsForProjects(projectIds);
  return filterVisibleGoogleConnections(connections, userId);
}
