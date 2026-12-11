import { useEffect, useState, type FormEvent } from 'react'
import { createCalendarEvent, getCalendarEvents, type CalendarEventSummary, type GoogleCalendarSummary } from '../../services/integration.service'
import { getErrorMessage } from '../../services/error.service'
import { useToast } from '../../context/useToast'

interface CalendarProjectToolsProps {
  projectId: string
  accessToken: string
  calendars: GoogleCalendarSummary[]
  canManage: boolean
}

function CalendarProjectTools({ projectId, accessToken, calendars, canManage }: CalendarProjectToolsProps) {
  const [selectedCalendarId, setSelectedCalendarId] = useState('')
  const [events, setEvents] = useState<CalendarEventSummary[]>([])
  const [loadedCalendarId, setLoadedCalendarId] = useState<string | null>(null)
  const [summary, setSummary] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const activeCalendarId = selectedCalendarId || calendars.find((calendar) => calendar.id)?.id || ''

  useEffect(() => {
    if (!activeCalendarId) return
    let cancelled = false
    void getCalendarEvents(projectId, activeCalendarId, accessToken)
      .then((items) => { if (!cancelled) { setEvents(items); setError(null) } })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load Calendar events.')) })
      .finally(() => { if (!cancelled) setLoadedCalendarId(activeCalendarId) })
    return () => { cancelled = true }
  }, [projectId, accessToken, activeCalendarId])

  async function handleCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!activeCalendarId || !window.confirm(`Create “${summary}” in the selected calendar?`)) return
    setIsCreating(true)
    setError(null)
    try {
      await createCalendarEvent(projectId, {
        calendarId: activeCalendarId,
        summary: summary.trim(),
        description: '',
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }, accessToken)
      setSummary('')
      setStart('')
      setEnd('')
      setEvents(await getCalendarEvents(projectId, activeCalendarId, accessToken))
      toast('Calendar event created.')
    } catch (createError: unknown) {
      const message = getErrorMessage(createError, 'Could not create this event.')
      setError(message)
      toast(message, 'error')
    } finally {
      setIsCreating(false)
    }
  }

  const isLoading = Boolean(activeCalendarId && loadedCalendarId !== activeCalendarId)

  return <div className="mt-4 space-y-4">
    {calendars.length > 0 && <label className="block text-xs font-medium text-slate-600">Calendar<select value={activeCalendarId} onChange={(event) => setSelectedCalendarId(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">{calendars.filter((calendar) => calendar.id).map((calendar) => <option key={calendar.id} value={calendar.id!}>{calendar.name || calendar.id}{calendar.primary ? ' · Primary' : ''}</option>)}</select></label>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <div><h5 className="text-sm font-semibold text-slate-800">Upcoming events</h5>{isLoading ? <p role="status" className="mt-2 text-sm text-slate-500">Loading events…</p> : events.length === 0 ? <p className="mt-2 text-sm text-slate-500">No upcoming events found.</p> : <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-100">{events.map((item) => <li key={item.id} className="px-3 py-3"><p className="text-sm font-medium text-slate-800">{item.summary || '(Untitled event)'}</p><p className="mt-1 text-xs text-slate-500">{item.start?.dateTime ? new Date(item.start.dateTime).toLocaleString() : item.start?.date || 'Time unavailable'}</p></li>)}</ul>}</div>
    {canManage && <form onSubmit={(event) => void handleCreate(event)} className="space-y-3 border-t border-slate-100 pt-4"><h5 className="text-sm font-semibold text-slate-800">Create an event</h5><input required maxLength={200} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Event title" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Starts<input required type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/></label><label className="text-xs font-medium text-slate-600">Ends<input required type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/></label></div><button type="submit" disabled={isCreating || !activeCalendarId} className="rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">{isCreating ? 'Creating…' : 'Review and create event'}</button></form>}
  </div>
}

export default CalendarProjectTools
