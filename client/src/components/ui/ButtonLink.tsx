import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getButtonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles'

interface ButtonLinkProps {
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
}

function ButtonLink({ to, variant = 'primary', size = 'md', className = '', children }: ButtonLinkProps) {
  return (
    <Link to={to} className={getButtonClasses(variant, size, className)}>
      {children}
    </Link>
  )
}

export default ButtonLink
