import { Router } from "express";
import { google } from "googleapis";
import authenticate from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../utils/asynchandler.js";
import { IntegrationAccessError, requireProjectRole, googleClientForProject } from "../services/google.services.access.js";

export const googleDataRouter = Router();

function boundedInteger(value: unknown, fallback: number, maximum: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? Math.min(parsed, maximum) : fallback;
}

googleDataRouter.get(
  "/projects/:projectId/drive/files",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const auth = await googleClientForProject(req.params.projectId);
    const drive = google.drive({ version: "v3", auth });
    const result = await drive.files.list({
      q: "trashed = false",
      corpora: "user",
      pageSize: boundedInteger(req.query.pageSize, 100, 1000),
      ...(typeof req.query.pageToken === "string" ? { pageToken: req.query.pageToken } : {}),
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
      fields: "nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,parents)",
    });
    res.json(result.data);
  }),
);

googleDataRouter.get(
  "/projects/:projectId/calendar/calendars",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const auth = await googleClientForProject(req.params.projectId);
    const calendar = google.calendar({ version: "v3", auth });
    const result = await calendar.calendarList.list({
      maxResults: boundedInteger(req.query.maxResults, 250, 250),
      ...(typeof req.query.pageToken === "string" ? { pageToken: req.query.pageToken } : {}),
      showHidden: false,
    });
    res.json(result.data);
  }),
);

googleDataRouter.get(
  "/projects/:projectId/calendar/events",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, ["owner", "supervisor", "member"]);
    const calendarId = String(req.query.calendarId ?? "primary");
    if (calendarId.length > 512) return res.status(400).json({ message: "Invalid calendar ID" });
    const auth = await googleClientForProject(req.params.projectId);
    const calendar = google.calendar({ version: "v3", auth });
    const result = await calendar.events.list({
      calendarId,
      maxResults: boundedInteger(req.query.maxResults, 250, 2500),
      ...(typeof req.query.pageToken === "string" ? { pageToken: req.query.pageToken } : {}),
      singleEvents: true,
      orderBy: "startTime",
      ...(typeof req.query.timeMin === "string" ? { timeMin: req.query.timeMin } : {}),
      ...(typeof req.query.timeMax === "string" ? { timeMax: req.query.timeMax } : {}),
    });
    res.json(result.data);
  }),
);

googleDataRouter.use((error: any, _req: any, res: any, next: any) => {
  if (error instanceof IntegrationAccessError) return res.status(error.status).json({ message: error.message });
  return next(error);
});
