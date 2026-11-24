import { Router } from "express";
import { Readable } from "node:stream";
import { google } from "googleapis";
import authenticate from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asynchandler.js";
import {
  googleClientForProject,
  requireAttachedResource,
  requireProjectRole,
} from "./google.access.js";

const router = Router();

router.get(
  "/google/projects/:projectId/drive/folders/:folderId/files",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor", "member",
    ]);
    await requireAttachedResource(
      req.params.projectId, "drive_folder", req.params.folderId,
    );

    const auth = await googleClientForProject(req.params.projectId);
    const drive = google.drive({ version: "v3", auth });

    const result = await drive.files.list({
      q: `'${req.params.folderId}' in parents and trashed = false`,
      fields: "files(id,name,mimeType,size,modifiedTime,webViewLink)",
      pageSize: 100,
    });

    res.json(result.data.files ?? []);
  }),
);

router.post(
  "/google/projects/:projectId/drive/folders/:folderId/files",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor",
    ]);
    await requireAttachedResource(
      req.params.projectId, "drive_folder", req.params.folderId,
    );
    if (!/^[A-Za-z0-9_-]+$/.test(req.params.folderId)) {
      return res.status(400).json({ message: "Invalid Drive folder ID" });
    }

    const { name, mimeType, base64 } = req.body ?? {};
    if (
      typeof name !== "string" ||
      typeof mimeType !== "string" ||
      typeof base64 !== "string" ||
      !name ||
      !mimeType ||
      !base64 ||
      base64.length > 10_000_000 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)
    ) {
      return res.status(400).json({ message: "Invalid file or file too large" });
    }

    const auth = await googleClientForProject(req.params.projectId);
    const drive = google.drive({ version: "v3", auth });
    const bytes = Buffer.from(base64, "base64");

    const result = await drive.files.create({
      requestBody: {
        name: String(name).slice(0, 200),
        mimeType,
        parents: [req.params.folderId],
      },
      media: {
        mimeType,
        body: Readable.from(bytes),
      },
      fields: "id,name,mimeType,size,webViewLink",
    });

    res.status(201).json(result.data);
  }),
);

router.get(
  "/google/projects/:projectId/gmail/messages",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor", "member",
    ]);

    const labelId = String(req.query.labelId ?? "");
    await requireAttachedResource(req.params.projectId, "gmail_label", labelId);

    const auth = await googleClientForProject(req.params.projectId);
    const gmail = google.gmail({ version: "v1", auth });
    const result = await gmail.users.messages.list({
      userId: "me",
      labelIds: [labelId],
      maxResults: 30,
    });

    res.json(result.data.messages ?? []);
  }),
);

router.post(
  "/google/projects/:projectId/gmail/send",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor",
    ]);

    // Require a deliberate user action in the UI before this endpoint is called.
    const body = req.body ?? {};
    if (body.confirmed !== true) {
      return res.status(400).json({ message: "User confirmation is required" });
    }

    const { to, subject, text } = body;
    if (
      typeof to !== "string" || /[\r\n]/.test(to) ||
      typeof subject !== "string" || /[\r\n]/.test(subject) ||
      typeof text !== "string"
    ) {
      return res.status(400).json({ message: "Invalid email fields" });
    }

    const raw = Buffer.from([
      `To: ${to}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
    ].join("\r\n")).toString("base64url");

    const auth = await googleClientForProject(req.params.projectId);
    const gmail = google.gmail({ version: "v1", auth });
    const result = await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });

    res.status(202).json({ id: result.data.id, threadId: result.data.threadId });
  }),
);

router.get(
  "/google/projects/:projectId/calendar/events",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor", "member",
    ]);

    const calendarId = String(req.query.calendarId ?? "");
    await requireAttachedResource(req.params.projectId, "calendar", calendarId);

    const auth = await googleClientForProject(req.params.projectId);
    const calendar = google.calendar({ version: "v3", auth });
    const result = await calendar.events.list({
      calendarId,
      timeMin: new Date().toISOString(),
      maxResults: 100,
      singleEvents: true,
      orderBy: "startTime",
    });

    res.json(result.data.items ?? []);
  }),
);

router.post(
  "/google/projects/:projectId/calendar/events",
  authenticate,
  asyncHandler(async (req: any, res: any) => {
    await requireProjectRole(req.user.userId, req.params.projectId, [
      "owner", "supervisor",
    ]);

    const { calendarId, summary, start, end, timeZone, confirmed } = req.body ?? {};
    await requireAttachedResource(req.params.projectId, "calendar", calendarId);

    if (
      confirmed !== true ||
      typeof summary !== "string" ||
      !summary.trim() ||
      !Number.isFinite(Date.parse(start)) ||
      !Number.isFinite(Date.parse(end)) ||
      Date.parse(end) <= Date.parse(start)
    ) {
      return res.status(400).json({ message: "Invalid event or confirmation missing" });
    }

    const auth = await googleClientForProject(req.params.projectId);
    const calendar = google.calendar({ version: "v3", auth });
    const result = await calendar.events.insert({
      calendarId,
      requestBody: {
        summary: summary.trim(),
        start: { dateTime: start, timeZone },
        end: { dateTime: end, timeZone },
      },
    });

    res.status(201).json(result.data);
  }),
);

export default router;
