import Spinner from './Spinner'

interface LoadingStateProps {
  label?: string
  className?: string
}

function LoadingState({ label = 'Loading…', className = '' }: LoadingStateProps) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-500 ${className}`}>
      <Spinner className="text-brand-600" />
      {label}
    </div>
  )
}

export default LoadingState
