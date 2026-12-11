import { and, arrayContains, eq, or } from "drizzle-orm";
import db from "../../config/db.connect.js";
import { projectGoogleConnections, projectGoogleResources } from "../../db/schema/google-integration.schema.js";
import { users } from "../../db/schema/users.js";

export const listProjectDriveFolders = (projectId: string) => db.select({
  id: projectGoogleResources.id,
  folderId: projectGoogleResources.providerResourceId,
  name: projectGoogleResources.resourceName,
  addedBy: projectGoogleResources.addedBy,
  addedByName: users.username,
  addedByEmail: users.email,
  addedAt: projectGoogleResources.createdAt,
}).from(projectGoogleResources)
  .leftJoin(users, eq(users.id, projectGoogleResources.addedBy))
  .where(and(
    eq(projectGoogleResources.projectId, projectId),
    eq(projectGoogleResources.resourceType, "drive_folder"),
  ));

export const findAttachedDriveFolder = async (projectId: string, folderId: string) => {
  const [resource] = await db.select({ id: projectGoogleResources.id })
    .from(projectGoogleResources)
    .where(and(
      eq(projectGoogleResources.projectId, projectId),
      eq(projectGoogleResources.resourceType, "drive_folder"),
      eq(projectGoogleResources.providerResourceId, folderId),
    ));
  return resource;
};

export const findDriveConnection = async (projectId: string) => {
  const [connection] = await db.select({ id: projectGoogleConnections.id })
    .from(projectGoogleConnections)
    .where(and(
      eq(projectGoogleConnections.projectId, projectId),
      eq(projectGoogleConnections.status, "connected"),
      or(
        arrayContains(projectGoogleConnections.purpose, ["drive"]),
        arrayContains(projectGoogleConnections.purpose, ["all"]),
      )!,
    ));
  return connection;
};

export const addProjectDriveFolder = (input: {
  projectId: string;
  connectionId: string;
  folderId: string;
  folderName: string;
  userId: string;
}) => db.insert(projectGoogleResources).values({
  projectId: input.projectId,
  googleConnectionId: input.connectionId,
  resourceType: "drive_folder",
  providerResourceId: input.folderId,
  resourceName: input.folderName,
  addedBy: input.userId,
}).returning({
  id: projectGoogleResources.id,
  folderId: projectGoogleResources.providerResourceId,
  name: projectGoogleResources.resourceName,
  addedBy: projectGoogleResources.addedBy,
  addedAt: projectGoogleResources.createdAt,
});

export const deleteProjectDriveFolder = async (projectId: string, resourceId: string) => {
  const [removed] = await db.delete(projectGoogleResources).where(and(
    eq(projectGoogleResources.id, resourceId),
    eq(projectGoogleResources.projectId, projectId),
    eq(projectGoogleResources.resourceType, "drive_folder"),
  )).returning({ id: projectGoogleResources.id });
  return removed;
};
