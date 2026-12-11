import { and, eq, or, arrayContains } from "drizzle-orm";
import db from "../config/db.connect.js";
import { projectMembers } from "../db/schema/projects.schema.js";
import {
  projectGoogleConnections,
  projectGoogleResources,
} from "../db/schema/google-integration.schema.js";
import {
  createGoogleOAuthClient,
  decryptGoogleToken,
  encryptGoogleToken,
} from "./google.client.js";

type ProjectRole = "owner" | "supervisor" | "member";
type ResourceType = "drive_folder" | "gmail_label" | "calendar";

export class IntegrationAccessError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}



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



export async function googleClientForProject(
  projectId: string,
  purpose?: "drive" | "email" | "calendar",
  connectedByUserId?: string,
) {
  const connectionFilters = [
    eq(projectGoogleConnections.projectId, projectId),
    eq(projectGoogleConnections.status, "connected"),
  ];
  if (purpose) {
    if ((purpose === "email" || purpose === "calendar") && !connectedByUserId) {
      throw new IntegrationAccessError(401, "The connected user is required for this Google integration");
    }
    if ((purpose === "email" || purpose === "calendar") && connectedByUserId) {
      connectionFilters.push(eq(projectGoogleConnections.connectedBy, connectedByUserId));
    }
    connectionFilters.push(or(
      arrayContains(projectGoogleConnections.purpose, [purpose]),
      arrayContains(projectGoogleConnections.purpose, ["all"]),
    )!);
  }
  const [connection] = await db
    .select()
    .from(projectGoogleConnections)
    .where(and(...connectionFilters));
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
      .where(eq(projectGoogleConnections.id, connection.id));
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
        .where(eq(projectGoogleConnections.id, connection.id));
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
        .where(eq(projectGoogleConnections.id, connection.id));
      throw new IntegrationAccessError(409, "Google access expired or was revoked; reconnect this project");
    }
    throw error;
  }
  return client;
}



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
