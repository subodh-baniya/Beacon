import axios from 'axios'
import api, { type ApiResponse } from './api'

export type GooglePurpose = 'drive' | 'email' | 'calendar'

export interface GitHubRepository {
  id: number
  name: string
  full_name: string
  description: string | null
  html_url: string
  private: boolean
  language: string | null
  default_branch: string
  updated_at: string
  stargazers_count: number
}

export interface GitHubConnection {
  status: 'connected' | 'reconnect_required' | 'not_connected'
  login?: string
  name?: string | null
}

export interface GitHubRepositoryDetails extends GitHubRepository {
  forks_count: number
  open_issues_count: number
  license: { name: string } | null
  topics?: string[]
  languages?: Record<string, number>
}

export interface GitHubCommit {
  sha: string
  html_url: string
  commit: { message: string; author?: { name?: string; date?: string } }
}

export interface GitHubBranch { name: string; commit: { sha: string } }
export interface GitHubContributor { login: string; avatar_url: string; html_url: string; contributions: number }
export interface GitHubReadme { name: string; html_url: string; content: string; encoding: string }

function githubPath(projectId: string): string {
  return `/integrations/github/projects/${encodeURIComponent(projectId)}`
}

export async function getGitHubStatus(projectId: string, accessToken: string): Promise<GitHubConnection> {
  const response = await api.get<GitHubConnection>(`${githubPath(projectId)}/status`, { headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data
}

export async function getGitHubConnectUrl(projectId: string, accessToken: string): Promise<string> {
  const response = await api.get<{ url: string }>(`${githubPath(projectId)}/connect`, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!response.data.url) throw new Error('Could not start GitHub authorization.')
  return response.data.url
}

export async function disconnectGitHub(projectId: string, accessToken: string): Promise<void> {
  await api.delete(githubPath(projectId), { headers: { Authorization: `Bearer ${accessToken}` } })
}

export async function getGitHubRepositories(projectId: string, accessToken: string): Promise<GitHubRepository[]> {
  const response = await api.get<GitHubRepository[] | { repositories: GitHubRepository[] }>(`${githubPath(projectId)}/repos`, { headers: { Authorization: `Bearer ${accessToken}` } })
  return Array.isArray(response.data) ? response.data : response.data.repositories
}

export async function getSelectedGitHubRepositories(projectId: string, accessToken: string): Promise<GitHubRepository[]> {
  const response = await api.get<{ repositories: GitHubRepository[] }>(`${githubPath(projectId)}/repositories`, { headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data.repositories
}

export async function selectGitHubRepository(projectId: string, repository: GitHubRepository, accessToken: string): Promise<void> {
  await api.post(`${githubPath(projectId)}/repositories`, { repositoryId: String(repository.id), fullName: repository.full_name }, { headers: { Authorization: `Bearer ${accessToken}` } })
}

export async function removeGitHubRepository(projectId: string, repositoryId: string, accessToken: string): Promise<void> {
  await api.delete(`${githubPath(projectId)}/repositories/${encodeURIComponent(repositoryId)}`, { headers: { Authorization: `Bearer ${accessToken}` } })
}

export async function getGitHubRepositoryDetails(projectId: string, fullName: string, accessToken: string): Promise<GitHubRepositoryDetails> {
  const [owner, repo] = fullName.split('/')
  const response = await api.get<GitHubRepositoryDetails>(`${githubPath(projectId)}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data
}

export async function getGitHubCommits(projectId: string, fullName: string, accessToken: string): Promise<GitHubCommit[]> {
  const [owner, repo] = fullName.split('/')
  const response = await api.get<GitHubCommit[]>(`${githubPath(projectId)}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits`, { params: { per_page: 10 }, headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data
}

export async function getGitHubBranches(projectId: string, fullName: string, accessToken: string): Promise<GitHubBranch[]> {
  const [owner, repo] = fullName.split('/')
  const response = await api.get<GitHubBranch[]>(`${githubPath(projectId)}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`, { params: { per_page: 100 }, headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data
}

export async function getGitHubContributors(projectId: string, fullName: string, accessToken: string): Promise<GitHubContributor[]> {
  const [owner, repo] = fullName.split('/')
  const response = await api.get<GitHubContributor[]>(`${githubPath(projectId)}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contributors`, { params: { per_page: 20 }, headers: { Authorization: `Bearer ${accessToken}` } })
  return response.data
}

export async function getGitHubReadme(projectId: string, fullName: string, accessToken: string): Promise<GitHubReadme | null> {
  const [owner, repo] = fullName.split('/')
  try {
    const response = await api.get<GitHubReadme>(`${githubPath(projectId)}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`, { headers: { Authorization: `Bearer ${accessToken}` } })
    return response.data
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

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
