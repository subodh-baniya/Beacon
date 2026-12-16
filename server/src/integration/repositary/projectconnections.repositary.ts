import db from "../../config/db.connect.js"
import { projectGoogleConnections } from "../../db/schema/google-integration.schema.js";
import { eq, and, inArray } from "drizzle-orm";
import { GOOGLE_SCOPES } from "../services/google.services.client.js";

export const getUniqueProjectConnections = async (projectId: string,accountId: string) => {
  return await db
  .select()
  .from(projectGoogleConnections)
  .where(
    and(
      eq(projectGoogleConnections.projectId, projectId),
      eq(projectGoogleConnections.googleAccountId, accountId),
    ),
  );
}

export const insertOrUpdateProjectConnection = async (connectionData: any) => {
    return await db.insert(projectGoogleConnections).values({
      projectId: connectionData.projectId,
      connectedBy: connectionData.connectedBy,
      googleAccountId: connectionData.googleAccountId,
      googleEmail: connectionData.googleEmail ?? null,
      accessToken: null,
      encryptedRefreshToken:connectionData.encryptedRefreshToken,
      tokenExpiry: connectionData.tokenExpiry ?? null,
      purpose: connectionData.purpose,
      scopes: connectionData.scopes,
      status: "connected",
      updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: [projectGoogleConnections.projectId,projectGoogleConnections.googleAccountId],
      set: {
        connectedBy: connectionData.connectedBy,
        googleAccountId: connectionData.googleAccountId,
        googleEmail: connectionData.googleEmail ?? null,
        accessToken: null,
        encryptedRefreshToken: connectionData.encryptedRefreshToken,
        tokenExpiry: connectionData.tokenExpiry ?? null,
        purpose: connectionData.purpose,
        scopes: connectionData.scopes,
        status: "connected",
        updatedAt: new Date(),
      },
    }).returning();
}
  
export const getProjectConnectionStatus = async (projectId: string, accountId: string) => {
  return await db.select({
       email: projectGoogleConnections.googleEmail,
      status: projectGoogleConnections.status,
      scopes: projectGoogleConnections.scopes,
      updatedAt: projectGoogleConnections.updatedAt,
    })
    .from(projectGoogleConnections)
    .where(
      and(
        eq(projectGoogleConnections.projectId, projectId),
        eq(projectGoogleConnections.googleAccountId, accountId),
      ),
    );
}

export const getProjectGoogleConnections = async (projectId: string) => {
  return db.select({
    id: projectGoogleConnections.id,
    connectedBy: projectGoogleConnections.connectedBy,
    googleAccountId: projectGoogleConnections.googleAccountId,
    email: projectGoogleConnections.googleEmail,
    purposes: projectGoogleConnections.purpose,
    scopes: projectGoogleConnections.scopes,
    status: projectGoogleConnections.status,
    createdAt: projectGoogleConnections.createdAt,
    updatedAt: projectGoogleConnections.updatedAt,
  }).from(projectGoogleConnections)
    .where(eq(projectGoogleConnections.projectId, projectId));
};


export const getGoogleConnectionsForProjects = async (projectIds: string[]) => {
  if (projectIds.length === 0) return [];
  return db.select({
    id: projectGoogleConnections.id,
    projectId: projectGoogleConnections.projectId,
    connectedBy: projectGoogleConnections.connectedBy,
    googleAccountId: projectGoogleConnections.googleAccountId,
    email: projectGoogleConnections.googleEmail,
    purposes: projectGoogleConnections.purpose,
    scopes: projectGoogleConnections.scopes,
    status: projectGoogleConnections.status,
    createdAt: projectGoogleConnections.createdAt,
    updatedAt: projectGoogleConnections.updatedAt,
  }).from(projectGoogleConnections)
    .where(inArray(projectGoogleConnections.projectId, projectIds));
};
