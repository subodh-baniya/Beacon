import { useEffect, useState, type FormEvent } from 'react'
import { getErrorMessage } from '../../services/error.service'
import { getGmailMessages, sendGmailMessage, type GmailLabel, type GmailMessageSummary } from '../../services/integration.service'
import { useToast } from '../../context/useToast'

interface GmailProjectToolsProps {
  projectId: string
  accessToken: string
  labels: GmailLabel[]
  canSend: boolean
}

function GmailProjectTools({ projectId, accessToken, labels, canSend }: GmailProjectToolsProps) {
  const [selectedLabelId, setSelectedLabelId] = useState('')
  const [messages, setMessages] = useState<GmailMessageSummary[]>([])
  const [loadedLabelId, setLoadedLabelId] = useState<string | null>(null)
  const [recipient, setRecipient] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const activeLabelId = selectedLabelId || labels.find((label) => label.id)?.id || ''

  useEffect(() => {
    if (!activeLabelId) return
    let cancelled = false
    void getGmailMessages(projectId, activeLabelId, accessToken)
      .then((items) => { if (!cancelled) { setMessages(items); setError(null) } })
      .catch((loadError: unknown) => { if (!cancelled) setError(getErrorMessage(loadError, 'Could not load Gmail messages.')) })
      .finally(() => { if (!cancelled) setLoadedLabelId(activeLabelId) })
    return () => { cancelled = true }
  }, [projectId, accessToken, activeLabelId])

  async function handleSend(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!window.confirm(`Send this email to ${recipient}?`)) return
    setIsSending(true)
    setError(null)
    try {
      await sendGmailMessage(projectId, { to: recipient.trim(), subject: subject.trim(), text: body }, accessToken)
      setRecipient('')
      setSubject('')
      setBody('')
      toast('Email sent from your connected Gmail account.')
    } catch (sendError: unknown) {
      const message = getErrorMessage(sendError, 'Could not send this email.')
      setError(message)
      toast(message, 'error')
    } finally {
      setIsSending(false)
    }
  }

  const isLoading = Boolean(activeLabelId && loadedLabelId !== activeLabelId)

  return <div className="mt-4 space-y-4">
    {labels.length > 0 && <label className="block text-xs font-medium text-slate-600">Gmail label<select value={activeLabelId} onChange={(event) => setSelectedLabelId(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="" disabled>Select a label</option>{labels.filter((label) => label.id).map((label) => <option key={label.id} value={label.id!}>{label.name || label.id}</option>)}</select></label>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <div><h5 className="text-sm font-semibold text-slate-800">Messages</h5>{isLoading ? <p role="status" className="mt-2 text-sm text-slate-500">Loading Gmail messages…</p> : messages.length === 0 ? <p className="mt-2 text-sm text-slate-500">No messages found for this label.</p> : <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-100">{messages.map((message) => <li key={message.id ?? message.threadId} className="px-3 py-3"><p className="truncate text-sm font-medium text-slate-800">{message.subject || '(No subject)'}</p><p className="mt-1 truncate text-xs text-slate-500">{message.from || 'Unknown sender'}{message.date ? ` · ${new Date(message.date).toLocaleDateString()}` : ''}</p><p className="mt-1 line-clamp-2 text-xs text-slate-500">{message.snippet}</p></li>)}</ul>}</div>
    {canSend && <form onSubmit={(event) => void handleSend(event)} className="space-y-3 border-t border-slate-100 pt-4"><h5 className="text-sm font-semibold text-slate-800">Send an email</h5><input required type="email" value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="Recipient email" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/><input required maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"/><textarea required maxLength={100000} rows={3} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write your message" className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm"/><button type="submit" disabled={isSending} className="rounded-lg bg-emerald-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">{isSending ? 'Sending…' : 'Review and send'}</button></form>}
  </div>
}

export default GmailProjectTools
