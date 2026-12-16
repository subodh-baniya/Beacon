import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

interface BrandProps {
  showWordmark?: boolean
  className?: string
  wordmarkClassName?: string
}

function Brand({ showWordmark = true, className = '', wordmarkClassName = '' }: BrandProps) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 ${className}`} aria-label="Beacon home">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-sm">
        <Sparkles size={18} strokeWidth={2} />
      </span>
      {showWordmark && (
        <span className={`text-[17px] font-semibold tracking-tight text-slate-900 ${wordmarkClassName}`}>Beacon</span>
      )}
    </Link>
  )
}

export default Brand
