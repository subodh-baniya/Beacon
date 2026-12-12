import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import { getProjectGoogleAccounts } from "../controller/google.oauth.controller.js";
import {
  attachProjectDriveFolder,
  getProjectDriveFolders,
  getProjectDrivePickerToken,
  removeProjectDriveFolder,
} from "../controller/google.drive.controller.js";

const router = Router();

router.get("/projects/:projectId/integrations/google/accounts", authenticate, getProjectGoogleAccounts);

router.post("/projects/:projectId/integrations/google/drive/picker-token", authenticate, getProjectDrivePickerToken);
router.get("/projects/:projectId/integrations/google/drive/folders", authenticate, getProjectDriveFolders);
router.post("/projects/:projectId/integrations/google/drive/folders", authenticate, attachProjectDriveFolder);
router.delete("/projects/:projectId/integrations/google/drive/folders/:resourceId", authenticate, removeProjectDriveFolder);

export default router;
