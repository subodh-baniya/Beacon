import { google } from "googleapis";
import { IntegrationAccessError, googleClientForProject } from "../services/google.services.access.js";
import {
  addProjectDriveFolder,
  findAttachedDriveFolder,
  findDriveConnection,
  listProjectDriveFolders,
  deleteProjectDriveFolder,
} from "../repositary/googleDriveResource.repositary.js";

export async function getDrivePickerAccessToken(projectId: string) {
  const auth = await googleClientForProject(projectId, "drive");
  const result = await auth.getAccessToken();
  const accessToken = typeof result === "string" ? result : result.token;
  if (!accessToken) throw new IntegrationAccessError(409, "Google Drive access must be reconnected");
  return accessToken;
}

export async function getDriveFolders(projectId: string) {
  return listProjectDriveFolders(projectId);
}

export async function attachDriveFolder(projectId: string, folderId: string, userId: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(folderId)) {
    throw new IntegrationAccessError(400, "A valid Google Drive folder ID is required");
  }
  if (await findAttachedDriveFolder(projectId, folderId)) {
    throw new IntegrationAccessError(409, "This folder is already attached");
  }

  const auth = await googleClientForProject(projectId, "drive");
  const drive = google.drive({ version: "v3", auth });
  const { data: folder } = await drive.files.get({
    fileId: folderId,
    fields: "id,name,mimeType,trashed",
    supportsAllDrives: true,
  });
  if (folder.mimeType !== "application/vnd.google-apps.folder" || folder.trashed) {
    throw new IntegrationAccessError(400, "The selected Drive item is not an available folder");
  }

  const connection = await findDriveConnection(projectId);
  if (!connection) throw new IntegrationAccessError(409, "Google Drive is not connected");
  const [resource] = await addProjectDriveFolder({
    projectId,
    connectionId: connection.id,
    folderId,
    folderName: folder.name ?? folderId,
    userId,
  });
  return resource;
}

export async function removeDriveFolder(projectId: string, resourceId: string) {
  const removed = await deleteProjectDriveFolder(projectId, resourceId);
  if (!removed) throw new IntegrationAccessError(404, "Attached folder not found");
  return removed;
}
