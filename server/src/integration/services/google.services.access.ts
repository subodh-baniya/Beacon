import { and, desc, eq } from "drizzle-orm";
import db from "../../config/db.connect.js";
import { projectMembers } from "../../db/schema/projects.schema.js";
import { projectGoogleConnections } from "../../db/schema/google-integration.schema.js";
import {
  createGoogleOAuthClient,
  decryptGoogleToken,
  encryptGoogleToken,
} from "../google.client.js";

type ProjectRole = "owner" | "supervisor" | "member";

export class IntegrationAccessError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireProjectRole(userId: string, projectId: string, allowedRoles: ProjectRole[]) {
  const [membership] = await db.select({ role: projectMembers.role })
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

export async function googleClientForProject(projectId: string) {
  const [connection] = await db.select().from(projectGoogleConnections)
    .where(and(
      eq(projectGoogleConnections.projectId, projectId),
      eq(projectGoogleConnections.status, "connected"),
    ))
    .orderBy(desc(projectGoogleConnections.updatedAt))
    .limit(1);

  if (!connection?.encryptedRefreshToken) {
    throw new IntegrationAccessError(409, "Google must be connected for this project");
  }

  let encryptedRefreshToken = connection.encryptedRefreshToken;
  if (!encryptedRefreshToken.startsWith("v1:")) {
    encryptedRefreshToken = encryptGoogleToken(encryptedRefreshToken);
    await db.update(projectGoogleConnections).set({
      encryptedRefreshToken,
      accessToken: null,
      tokenExpiry: null,
      updatedAt: new Date(),
    }).where(eq(projectGoogleConnections.id, connection.id));
  }

  const client = createGoogleOAuthClient();
  client.setCredentials({ refresh_token: decryptGoogleToken(encryptedRefreshToken) });
  let tokenUpdate: Promise<unknown> = Promise.resolve();
  client.on("tokens", (tokens) => {
    if (tokens.refresh_token) {
      tokenUpdate = db.update(projectGoogleConnections).set({
        encryptedRefreshToken: encryptGoogleToken(tokens.refresh_token),
        updatedAt: new Date(),
      }).where(eq(projectGoogleConnections.id, connection.id));
    }
  });

  try {
    await client.getAccessToken();
    await tokenUpdate;
  } catch (error: any) {
    const reason = error?.response?.data?.error ?? error?.message;
    if (reason === "invalid_grant") {
      await db.update(projectGoogleConnections).set({
        status: "reconnect_required",
        updatedAt: new Date(),
      }).where(eq(projectGoogleConnections.id, connection.id));
      throw new IntegrationAccessError(409, "Google access expired or was revoked; reconnect this project");
    }
    throw error;
  }
  return client;
}
