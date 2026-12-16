import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import Badge from '../ui/Badge'
import Card from '../ui/Card'

export type IntegrationStatus = 'connected' | 'reconnect_required' | 'not_connected'

interface IntegrationCardProps {
  name: string
  description: string
  icon: LucideIcon
  status: IntegrationStatus
  accountLabel?: string | null
  note?: string | null
  actions: ReactNode
}

const statusDetails: Record<IntegrationStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  connected: { label: 'Connected', tone: 'success' },
  reconnect_required: { label: 'Reconnect required', tone: 'warning' },
  not_connected: { label: 'Not connected', tone: 'neutral' },
}

function IntegrationCard({ name, description, icon: Icon, status, accountLabel, note, actions }: IntegrationCardProps) {
  const statusInfo = statusDetails[status]

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
          <Icon size={20} strokeWidth={1.8} />
        </span>
        <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
      </div>

      <h2 className="mt-4 text-sm font-semibold text-slate-800">{name}</h2>
      <p className="mt-1.5 text-sm leading-6 text-slate-500">{description}</p>

      {accountLabel && (
        <p className="mt-3 truncate text-xs text-slate-500" title={accountLabel}>
          {accountLabel}
        </p>
      )}
      {note && <p className="mt-3 text-xs leading-5 text-slate-400">{note}</p>}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">{actions}</div>
    </Card>
  )
}

export default IntegrationCard
