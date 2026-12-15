import { useEffect, useState } from 'react'
import { CalendarDays, Cloud, Mail, PlugZap } from 'lucide-react'
import { getErrorMessage } from '../../services/error.service'
import { attachDriveFolder, getDriveFolders, getGoogleAccounts, getGoogleCalendars, getGmailLabels, getGoogleConnectUrl, removeDriveFolder, type DriveFolder, type GoogleAccountConnection, type GoogleCalendarSummary, type GmailLabel, type GooglePurpose } from '../../services/integration.service'
import { useToast } from '../../context/useToast'
import GoogleDrivePickerButton from './GoogleDrivePickerButton'
import GmailProjectTools from './GmailProjectTools'
import CalendarProjectTools from './CalendarProjectTools'
import GitHubProjectTools from './GitHubProjectTools'

interface ProjectIntegrationsSectionProps {
  projectId: string
  accessToken: string
  canManage: boolean
  canSend: boolean
}

const integrations: Array<{ id: string; title: string; description: string; purpose?: GooglePurpose; icon: typeof Cloud }> = [
  { id: 'drive', title: 'Google Drive', description: 'Connect shared Drive folders to this project.', purpose: 'drive', icon: Cloud },
  { id: 'gmail', title: 'Gmail', description: 'Connect Gmail access for project context.', purpose: 'email', icon: Mail },
  { id: 'calendar', title: 'Google Calendar', description: 'Connect calendars related to this project.', purpose: 'calendar', icon: CalendarDays },
  { id: 'github', title: 'GitHub', description: 'Connect repositories and explore project code activity.', icon: PlugZap },
]

function ProjectIntegrationsSection({ projectId, accessToken, canManage, canSend }: ProjectIntegrationsSectionProps) {
  const { toast } = useToast()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [folders, setFolders] = useState<DriveFolder[]>([])
  const [accounts, setAccounts] = useState<GoogleAccountConnection[]>([])
  const [gmailLabels, setGmailLabels] = useState<GmailLabel[]>([])
  const [calendars, setCalendars] = useState<GoogleCalendarSummary[]>([])
  const [integrationError, setIntegrationError] = useState<string | null>(null)
  const [folderError, setFolderError] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    let cancelled = false
    async function loadIntegrations(): Promise<void> {
      try {
        const [items, connections] = await Promise.all([
          getDriveFolders(projectId, accessToken),
          getGoogleAccounts(projectId, accessToken),
        ])
        if (cancelled) return
        setFolders(items)
        setAccounts(connections)

        const hasGmailConnection = connections.some((item) => item.status === 'connected' && item.purposes.includes('email'))
        const hasCalendarConnection = connections.some((item) => item.status === 'connected' && item.purposes.includes('calendar'))
        if (hasGmailConnection) {
          try { setGmailLabels(await getGmailLabels(projectId, accessToken)) }
          catch (error: unknown) { if (!cancelled) setIntegrationError(getErrorMessage(error, 'Could not load Gmail labels.')) }
        }
        if (hasCalendarConnection) {
          try { setCalendars(await getGoogleCalendars(projectId, accessToken)) }
          catch (error: unknown) { if (!cancelled) setIntegrationError(getErrorMessage(error, 'Could not load calendars.')) }
        }
      } catch (error: unknown) {
        if (!cancelled) setFolderError(getErrorMessage(error, 'Could not load project integrations.'))
      }
    }
    void loadIntegrations()
    return () => { cancelled = true }
  }, [projectId, accessToken])

  async function addFolder(folder: { id: string; name: string }): Promise<void> {
    setBusyId('drive-folder')
    setFolderError(null)
    try {
      const attached = await attachDriveFolder(projectId, folder.id, accessToken)
      setFolders((current) => current.some((item) => item.folderId === attached.folderId) ? current : [attached, ...current])
      toast('Drive folder attached to the project.')
    } catch (error: unknown) {
      const message = getErrorMessage(error, `Could not attach ${folder.name}.`)
      setFolderError(message)
      toast(message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function removeFolder(folder: DriveFolder): Promise<void> {
    if (!window.confirm(`Remove “${folder.name || folder.folderId}” from this project?`)) return
    setBusyId(folder.id)
    try {
      await removeDriveFolder(projectId, folder.id, accessToken)
      setFolders((current) => current.filter((item) => item.id !== folder.id))
      toast('Drive folder removed from the project.')
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Could not remove this Drive folder.')
      setFolderError(message)
      toast(message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function connect(id: string, purpose: GooglePurpose): Promise<void> {
    setBusyId(id)
    try {
      const url = await getGoogleConnectUrl(projectId, purpose, accessToken)
      window.location.assign(url)
    } catch (error: unknown) {
      toast(getErrorMessage(error, `Could not connect ${id}.`), 'error')
      setBusyId(null)
    }
  }

  return <section aria-label="Project integrations" className="space-y-4">
    <div className="grid gap-4 lg:grid-cols-2">
      {integrations.map(({ id, title, description, purpose, icon: Icon }) => {
        const connection = purpose ? accounts.find((item) => item.purposes.includes(purpose) && item.status === 'connected') ?? accounts.find((item) => item.purposes.includes(purpose)) : undefined
        const statusLabel = purpose ? connection?.status === 'connected' ? 'Connected' : connection?.status === 'reconnect_required' ? 'Reconnect required' : 'Not connected' : id === 'github' ? 'Manage below' : 'Unavailable'
        return <article key={id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><Icon size={19} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h4 className="font-semibold text-slate-800">{title}</h4><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${connection?.status === 'connected' ? 'bg-brand-50 text-brand-600' : connection?.status === 'reconnect_required' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>{statusLabel}</span></div><p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>{connection?.email && <p className="mt-2 truncate text-xs text-slate-500">{connection.email}</p>}</div></div>
        {purpose && <button type="button" disabled={busyId === id || !accessToken || (purpose === 'drive' && !canManage)} title={purpose === 'drive' && !canManage ? 'Only the project owner can connect Google Drive.' : undefined} onClick={() => void connect(id, purpose)} className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-wait disabled:opacity-60"><PlugZap size={16} />{busyId === id ? 'Opening Google…' : connection?.status === 'connected' ? 'Reconnect Google account' : 'Connect Google account'}</button>}
        {integrationError && (id === 'gmail' || id === 'calendar') && <p role="alert" className="mt-3 text-sm text-error">{integrationError}</p>}
        {id === 'gmail' && connection?.status === 'connected' && <GmailProjectTools projectId={projectId} accessToken={accessToken} labels={gmailLabels} canSend={canSend} />}
        {id === 'calendar' && connection?.status === 'connected' && <CalendarProjectTools projectId={projectId} accessToken={accessToken} calendars={calendars} canManage={canSend} />}
        {id === 'github' && <GitHubProjectTools projectId={projectId} accessToken={accessToken} canManage={canManage} />}
        {id === 'drive' && <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h5 className="text-sm font-semibold text-slate-800">Attached folders</h5><p className="mt-1 text-xs text-slate-500">Shared folders available to project members.</p></div>{canManage && <GoogleDrivePickerButton projectId={projectId} accessToken={accessToken} onFolderSelected={(folder) => void addFolder(folder)} onError={(message) => { setFolderError(message); toast(message, 'error') }} />}</div>
          {folderError && <p role="alert" className="mt-3 text-sm text-error">{folderError}</p>}
          {folders.length === 0 ? <p className="mt-4 text-sm text-slate-500">No Drive folders are attached yet.</p> : <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100">
            {folders.map((folder) => <li key={folder.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{folder.name || folder.folderId}</p><p className="mt-0.5 truncate text-xs text-slate-400">Folder ID: {folder.folderId} · Added by {folder.addedByName || folder.addedByEmail || folder.addedBy || 'a project owner'}</p></div>{canManage && <button type="button" disabled={busyId === folder.id} onClick={() => void removeFolder(folder)} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-50">Remove</button>}</li>)}
          </ul>}
        </div>}
      </article>})}
    </div>
  </section>
}

export default ProjectIntegrationsSection
