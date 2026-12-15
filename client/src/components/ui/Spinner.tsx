interface SpinnerProps {
  size?: 'sm' | 'md'
  className?: string
}

function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  const sizeClass = size === 'sm' ? 'size-4' : 'size-5'

  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${sizeClass} ${className}`}
    />
  )
}

export default Spinner
