import type { ReactNode } from 'react'

interface CardProps {
  className?: string
  children: ReactNode
}

/** A white surface with the standard Beacon border, radius, and shadow. */
function Card({ className = '', children }: CardProps) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-card ${className}`}>
      {children}
    </div>
  )
}

export default Card
