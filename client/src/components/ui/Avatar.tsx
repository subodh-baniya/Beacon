interface AvatarProps {
  name?: string | null
  email?: string | null
  image?: string | null
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-12 text-base',
}

function getInitials(name?: string | null, email?: string | null): string {
  const label = name?.trim() || email?.trim() || 'Beacon'
  const words = label.split(/[\s@.]+/).filter(Boolean)

  if (words.length === 0) return 'B'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

function Avatar({ name, email, image, size = 'md' }: AvatarProps) {
  const classes = `${sizeClasses[size]} shrink-0 rounded-full ${size === 'lg' ? 'ring-4 ring-white' : ''}`

  if (image) {
    return <img src={image} alt="" className={`${classes} object-cover`} />
  }

  return (
    <span className={`${classes} grid place-items-center bg-brand-100 font-semibold text-brand-700`}>
      {getInitials(name, email)}
    </span>
  )
}

export default Avatar
