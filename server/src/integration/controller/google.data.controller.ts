import { google } from "googleapis";
import {
  requireProjectRole,
  googleClientForProject,
} from "../services/google.services.access.js";

function boundedInteger(
  value: unknown,
  fallback: number,
  maximum: number,
) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed >= 1
    ? Math.min(parsed, maximum)
    : fallback;
}

export async function listDriveFiles(req: any, res: any) {
  const { projectId } = req.params;
  const userId = req.user.userId;

  await requireProjectRole(projectId, userId, [
    "owner",
    "supervisor",
    "member",
  ]);

  const auth = await googleClientForProject(
    projectId,
    "drive",
  );

  const drive = google.drive({
    version: "v3",
    auth,
  });

  const result = await drive.files.list({
    q: "trashed = false",
    corpora: "user",
    pageSize: boundedInteger(req.query.pageSize, 100, 1000),

    ...(typeof req.query.pageToken === "string"
      ? { pageToken: req.query.pageToken }
      : {}),

    includeItemsFromAllDrives: true,
    supportsAllDrives: true,

    fields:
      "nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,parents)",
  });

  return res.json(result.data);
}


export async function listGoogleCalendars(req: any, res: any) {
  const { projectId } = req.params;
  const userId = req.user.userId;

  await requireProjectRole(projectId, userId, [
    "owner",
    "supervisor",
    "member",
  ]);

  const auth = await googleClientForProject(
    projectId,
    "calendar",
    userId,
  );

  const calendar = google.calendar({
    version: "v3",
    auth,
  });

  const result = await calendar.calendarList.list({
    maxResults: boundedInteger(req.query.maxResults, 250, 250),

    ...(typeof req.query.pageToken === "string"
      ? { pageToken: req.query.pageToken }
      : {}),

    showHidden: false,
  });

  return res.json(result.data);
}


export async function listCalendarEvents(req: any, res: any) {
  const { projectId } = req.params;
  const userId = req.user.userId;

  await requireProjectRole(projectId, userId, [
    "owner",
    "supervisor",
    "member",
  ]);

  const calendarId = String(req.query.calendarId ?? "primary");

  if (calendarId.length > 512) {
    return res.status(400).json({
      message: "Invalid calendar ID",
    });
  }

  const auth = await googleClientForProject(
    projectId,
    "calendar",
    userId,
  );

  const calendar = google.calendar({
    version: "v3",
    auth,
  });

  const result = await calendar.events.list({
    calendarId,

    maxResults: boundedInteger(req.query.maxResults, 250, 2500),

    ...(typeof req.query.pageToken === "string"
      ? { pageToken: req.query.pageToken }
      : {}),

    singleEvents: true,
    orderBy: "startTime",

    ...(typeof req.query.timeMin === "string"
      ? { timeMin: req.query.timeMin }
      : {}),

    ...(typeof req.query.timeMax === "string"
      ? { timeMax: req.query.timeMax }
      : {}),
  });

  return res.json(result.data);
}