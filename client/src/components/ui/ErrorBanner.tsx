import { CircleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'

interface ErrorBannerProps {
  message: string
  onDismiss?: () => void
  action?: ReactNode
}

function ErrorBanner({ message, onDismiss, action }: ErrorBannerProps) {
  return (
    <div role="alert" className="flex items-start justify-between gap-4 rounded-lg border border-red-200 bg-error-bg px-4 py-3 text-sm text-error">
      <span className="flex min-w-0 items-start gap-2.5">
        <CircleAlert size={17} className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {action}
        {onDismiss && (
          <button type="button" onClick={onDismiss} aria-label="Dismiss error" className="rounded p-0.5 hover:bg-red-100">
            <X size={16} />
          </button>
        )}
      </span>
    </div>
  )
}

export default ErrorBanner
