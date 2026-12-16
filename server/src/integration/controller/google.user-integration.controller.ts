import { asyncHandler } from "../../utils/asynchandler.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { requireProjectRole } from "../services/google.services.access.js";
import { createCalendarEvent, listCalendarEvents, listGmailLabels, listGmailMessages, listGoogleCalendars, sendGmailMessage } from "../services/google.user-integration.service.js";

export const getProjectGmailLabels = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const labels = await listGmailLabels(projectId, userId);
  return apiResponse(res, 200, "Gmail labels retrieved successfully", labels);
});

export const getProjectCalendars = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const calendars = await listGoogleCalendars(projectId, userId);
  return apiResponse(res, 200, "Calendars retrieved successfully", calendars);
});


export const getProjectGmailMessages = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const labelId = String(req.query.labelId ?? "");
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  if (!labelId || labelId.length > 200) return apiResponse(res, 400, "A Gmail label ID is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const messages = await listGmailMessages(projectId, userId, labelId);
  return apiResponse(res, 200, "Gmail messages retrieved successfully", messages);
});

export const sendProjectGmailMessage = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const { to, subject, text, confirmed } = req.body ?? {};
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor"]);
  if (
    confirmed !== true ||
    typeof to !== "string" || /[\r\n]/.test(to) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) ||
    typeof subject !== "string" || !subject.trim() || /[\r\n]/.test(subject) ||
    typeof text !== "string" || !text.trim() || text.length > 100_000
  ) {
    return apiResponse(res, 400, "Valid recipient, subject, message and explicit confirmation are required");
  }
  const result = await sendGmailMessage(projectId, userId, { to, subject: subject.trim(), text });
  return apiResponse(res, 202, "Email sent successfully", result);
});

export const getProjectCalendarEvents = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const calendarId = String(req.query.calendarId ?? "");
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  if (!calendarId || calendarId.length > 255) return apiResponse(res, 400, "A calendar ID is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor", "member"]);
  const events = await listCalendarEvents(projectId, userId, calendarId);
  return apiResponse(res, 200, "Calendar events retrieved successfully", events);
});

export const createProjectCalendarEvent = asyncHandler(async (req: any, res: any) => {
  const { projectId } = req.params;
  const userId = req.user?.userId;
  const { calendarId, summary, description, start, end, timeZone, confirmed } = req.body ?? {};
  if (!userId) return apiResponse(res, 401, "Authentication is required");
  await requireProjectRole(userId, projectId, ["owner", "supervisor"]);
  if (
    confirmed !== true ||
    typeof calendarId !== "string" || !calendarId || calendarId.length > 255 ||
    typeof summary !== "string" || !summary.trim() || summary.length > 200 ||
    typeof start !== "string" || !Number.isFinite(Date.parse(start)) ||
    typeof end !== "string" || !Number.isFinite(Date.parse(end)) || Date.parse(end) <= Date.parse(start) ||
    typeof timeZone !== "string" || !timeZone || timeZone.length > 100 ||
    (description !== undefined && (typeof description !== "string" || description.length > 5000))
  ) {
    return apiResponse(res, 400, "Valid event fields and explicit confirmation are required");
  }
  const event = await createCalendarEvent(projectId, userId, { calendarId, summary: summary.trim(), description, start, end, timeZone });
  return apiResponse(res, 201, "Calendar event created successfully", event);
});
