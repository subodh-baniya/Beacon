import { asyncHandler } from "../../utils/asynchandler.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { requireProjectRole } from "../services/google.services.access.js";
import {
  attachDriveFolder,
  getDriveFolders,
  getDrivePickerAccessToken,
  removeDriveFolder,
} from "../services/google.drive.service.js";

export const getProjectDrivePickerToken = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  await requireProjectRole(req.user.userId, projectId, ["owner"]);
  const accessToken = await getDrivePickerAccessToken(projectId);
  return apiResponse(res, 200, "Picker token retrieved successfully", { accessToken });
});

export const getProjectDriveFolders = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  await requireProjectRole(req.user.userId, projectId, ["owner", "supervisor", "member"]);
  const folders = await getDriveFolders(projectId);
  return apiResponse(res, 200, "Drive folders retrieved successfully", folders);
});

export const attachProjectDriveFolder = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  await requireProjectRole(req.user.userId, projectId, ["owner"]);
  const folderId = req.body?.folderId;
  if (typeof folderId !== "string") return apiResponse(res, 400, "A Drive folder ID is required");
  const folder = await attachDriveFolder(projectId, folderId, req.user.userId);
  return apiResponse(res, 201, "Drive folder attached successfully", folder);
});

export const removeProjectDriveFolder = asyncHandler(async (req: any, res: any) => {
  const { projectId, resourceId } = req.params;
  await requireProjectRole(req.user.userId, projectId, ["owner"]);
  const result = await removeDriveFolder(projectId, resourceId);
  return apiResponse(res, 200, "Drive folder removed successfully", result);
});
