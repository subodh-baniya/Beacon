import { Router } from "express";

import authenticate from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";

import {
  listDriveFiles,
  listGoogleCalendars,
  listCalendarEvents,
} from "../controller/google.data.controller.js";

export const googleDataRouter = Router();

googleDataRouter.get(
  "/projects/:projectId/drive/files",
  authenticate,
  asyncHandler(listDriveFiles),
);

googleDataRouter.get(
  "/projects/:projectId/calendar/calendars",
  authenticate,
  asyncHandler(listGoogleCalendars),
);

googleDataRouter.get(
  "/projects/:projectId/calendar/events",
  authenticate,
  asyncHandler(listCalendarEvents),
);