import { Router } from "express";
import authenticate from "../../middleware/auth.middleware.js";
import {
  createProjectCalendarEvent,
  getProjectCalendarEvents,
  getProjectCalendars,
  getProjectGmailLabels,
  getProjectGmailMessages,
  sendProjectGmailMessage,
} from "../controller/google.user-integration.controller.js";

const router = Router();
router.get("/projects/:projectId/integrations/google/gmail/labels", authenticate, getProjectGmailLabels);
router.get("/projects/:projectId/integrations/google/gmail/messages", authenticate, getProjectGmailMessages);
router.post("/projects/:projectId/integrations/google/gmail/messages", authenticate, sendProjectGmailMessage);
router.get("/projects/:projectId/integrations/google/calendar/calendars", authenticate, getProjectCalendars);
router.get("/projects/:projectId/integrations/google/calendar/events", authenticate, getProjectCalendarEvents);
router.post("/projects/:projectId/integrations/google/calendar/events", authenticate, createProjectCalendarEvent);

export default router;
