import db from "../../config/db.connect.js"
import { projectGoogleConnections } from "../../db/schema/google-integration.schema.js";
import { eq ,and} from "drizzle-orm";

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
      tokenExpiry: null,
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
        tokenExpiry: null,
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

export const getProjectConnectionsStatus = async (projectId: string) => {
  return db.select({
    googleAccountId: projectGoogleConnections.googleAccountId,
    email: projectGoogleConnections.googleEmail,
    status: projectGoogleConnections.status,
    scopes: projectGoogleConnections.scopes,
    updatedAt: projectGoogleConnections.updatedAt,
  }).from(projectGoogleConnections)
    .where(eq(projectGoogleConnections.projectId, projectId));
};
