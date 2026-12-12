import api, { type ApiResponse } from './api'

export type GooglePurpose = 'drive' | 'email' | 'calendar'

export async function getGoogleConnectUrl(projectId: string, purpose: GooglePurpose, accessToken: string): Promise<string> {
  const response = await api.get<ApiResponse<{ url: string }>>(
    `/integrations/google/projects/${encodeURIComponent(projectId)}/${purpose}/connect`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  const url = response.data.data?.url
  if (!url) throw new Error(response.data.message || 'Could not start Google authorization.')
  return url
}

export interface DriveFolder {
  id: string
  folderId: string
  name: string | null
  addedBy: string | null
  addedByName?: string | null
  addedByEmail?: string | null
  addedAt: string
}

export interface GoogleAccountConnection {
  id: string
  connectedBy: string | null
  googleAccountId: string
  email: string | null
  purposes: GooglePurpose[]
  status: 'connected' | 'reconnect_required' | 'disconnected'
  createdAt: string
  updatedAt: string
}

export interface GmailLabel {
  id: string | null
  name: string | null
  type: string | null
}

export interface GoogleCalendarSummary {
  id: string | null
  name: string | null
  description: string | null
  primary: boolean
  accessRole: string | null
  timeZone: string | null
}

export interface GmailMessageSummary {
  id: string | null
  threadId: string | null
  snippet: string | null
  from: string | null
  to: string | null
  subject: string | null
  date: string | null
}

export interface CalendarEventSummary {
  id: string | null
  summary: string | null
  description: string | null
  start: { dateTime?: string | null; date?: string | null } | null
  end: { dateTime?: string | null; date?: string | null } | null
  htmlLink: string | null
}

export async function getGmailLabels(projectId: string, accessToken: string): Promise<GmailLabel[]> {
  const response = await api.get<ApiResponse<GmailLabel[]>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/gmail/labels`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  return response.data.data ?? []
}

export async function getGoogleCalendars(projectId: string, accessToken: string): Promise<GoogleCalendarSummary[]> {
  const response = await api.get<ApiResponse<GoogleCalendarSummary[]>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/calendar/calendars`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  return response.data.data ?? []
}

export async function getGmailMessages(projectId: string, labelId: string, accessToken: string): Promise<GmailMessageSummary[]> {
  const response = await api.get<ApiResponse<GmailMessageSummary[]>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/gmail/messages`,
    { params: { labelId }, headers: { Authorization: `Bearer ${accessToken}` } },
  )
  return response.data.data ?? []
}

export async function sendGmailMessage(projectId: string, input: { to: string; subject: string; text: string }, accessToken: string): Promise<void> {
  await api.post(`/projects/${encodeURIComponent(projectId)}/integrations/google/gmail/messages`, { ...input, confirmed: true }, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export async function getCalendarEvents(projectId: string, calendarId: string, accessToken: string): Promise<CalendarEventSummary[]> {
  const response = await api.get<ApiResponse<CalendarEventSummary[]>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/calendar/events`,
    { params: { calendarId }, headers: { Authorization: `Bearer ${accessToken}` } },
  )
  return response.data.data ?? []
}

export async function createCalendarEvent(projectId: string, input: {
  calendarId: string
  summary: string
  description: string
  start: string
  end: string
  timeZone: string
}, accessToken: string): Promise<void> {
  await api.post(`/projects/${encodeURIComponent(projectId)}/integrations/google/calendar/events`, { ...input, confirmed: true }, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export async function getGoogleAccounts(projectId: string, accessToken: string): Promise<GoogleAccountConnection[]> {
  const response = await api.get<ApiResponse<GoogleAccountConnection[]>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/accounts`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  return response.data.data ?? []
}

export async function getDrivePickerToken(projectId: string, accessToken: string): Promise<string> {
  const response = await api.post<ApiResponse<{ accessToken: string }>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/drive/picker-token`,
    {},
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  const token = response.data.data?.accessToken ?? (response.data as unknown as { accessToken?: string }).accessToken
  if (!token) throw new Error(response.data.message || 'Could not prepare Google Drive folder selection.')
  return token
}

export async function getDriveFolders(projectId: string, accessToken: string): Promise<DriveFolder[]> {
  const response = await api.get<ApiResponse<DriveFolder[]> | DriveFolder[]>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/drive/folders`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  const payload = response.data
  return Array.isArray(payload) ? payload : payload.data ?? []
}

export async function attachDriveFolder(projectId: string, folderId: string, accessToken: string): Promise<DriveFolder> {
  const response = await api.post<ApiResponse<DriveFolder>>(
    `/projects/${encodeURIComponent(projectId)}/integrations/google/drive/folders`,
    { folderId },
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )
  if (!response.data.data) throw new Error(response.data.message || 'Could not attach this Drive folder.')
  return response.data.data
}

export async function removeDriveFolder(projectId: string, resourceId: string, accessToken: string): Promise<void> {
  await api.delete(`/projects/${encodeURIComponent(projectId)}/integrations/google/drive/folders/${encodeURIComponent(resourceId)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}
