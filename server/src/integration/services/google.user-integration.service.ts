import { google } from "googleapis";
import { googleClientForProject } from "../services/google.services.access.js";

export async function listGmailLabels(projectId: string, userId: string) {
  const auth = await googleClientForProject(projectId, "email", userId);
  const gmail = google.gmail({ version: "v1", auth });
  const result = await gmail.users.labels.list({ userId: "me" });
  return (result.data.labels ?? []).map((label) => ({
    id: label.id,
    name: label.name,
    type: label.type,
  }));
}

export async function listGoogleCalendars(projectId: string, userId: string) {
  const auth = await googleClientForProject(projectId, "calendar", userId);
  const calendar = google.calendar({ version: "v3", auth });
  const result = await calendar.calendarList.list({ maxResults: 100 });
  return (result.data.items ?? []).map((item) => ({
    id: item.id,
    name: item.summary,
    description: item.description,
    primary: item.primary ?? false,
    accessRole: item.accessRole,
    timeZone: item.timeZone,
  }));
}

export async function listGmailMessages(projectId: string, userId: string, labelId: string) {
  const auth = await googleClientForProject(projectId, "email", userId);
  const gmail = google.gmail({ version: "v1", auth });
  const listedMessages = await gmail.users.messages.list({
    userId: "me",
    labelIds: [labelId],
    maxResults: 20,
  });
  const messages = await Promise.all((listedMessages.data.messages ?? []).map(async (message) => {
    if (!message.id) return null;
    const result = await gmail.users.messages.get({
      userId: "me",
      id: message.id,
      format: "metadata",
      metadataHeaders: ["From", "To", "Subject", "Date"],
    });
    const headers = result.data.payload?.headers ?? [];
    const headerValue = (name: string) => headers.find((header) => header.name?.toLowerCase() === name.toLowerCase())?.value ?? null;
    return {
      id: result.data.id,
      threadId: result.data.threadId,
      snippet: result.data.snippet,
      from: headerValue("From"),
      to: headerValue("To"),
      subject: headerValue("Subject"),
      date: headerValue("Date"),
    };
  }));
  return messages.filter((message) => message !== null);
}

export async function sendGmailMessage(projectId: string, userId: string, input: { to: string; subject: string; text: string }) {
  const auth = await googleClientForProject(projectId, "email", userId);
  const gmail = google.gmail({ version: "v1", auth });
  const raw = Buffer.from([
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.text,
  ].join("\r\n")).toString("base64url");
  const result = await gmail.users.messages.send({ userId: "me", requestBody: { raw } });
  return { id: result.data.id, threadId: result.data.threadId };
}

export async function listCalendarEvents(projectId: string, userId: string, calendarId: string) {
  const auth = await googleClientForProject(projectId, "calendar", userId);
  const calendar = google.calendar({ version: "v3", auth });
  const result = await calendar.events.list({
    calendarId,
    timeMin: new Date().toISOString(),
    maxResults: 50,
    singleEvents: true,
    orderBy: "startTime",
  });
  return (result.data.items ?? []).map((event) => ({
    id: event.id,
    summary: event.summary,
    description: event.description,
    start: event.start,
    end: event.end,
    htmlLink: event.htmlLink,
  }));
}

export async function createCalendarEvent(projectId: string, userId: string, input: {
  calendarId: string;
  summary: string;
  description?: string;
  start: string;
  end: string;
  timeZone: string;
}) {
  const auth = await googleClientForProject(projectId, "calendar", userId);
  const calendar = google.calendar({ version: "v3", auth });
  const result = await calendar.events.insert({
    calendarId: input.calendarId,
    requestBody: {
      summary: input.summary,
      ...(input.description ? { description: input.description } : {}),
      start: { dateTime: input.start, timeZone: input.timeZone },
      end: { dateTime: input.end, timeZone: input.timeZone },
    },
  });
  return {
    id: result.data.id,
    summary: result.data.summary,
    start: result.data.start,
    end: result.data.end,
    htmlLink: result.data.htmlLink,
  };
}
