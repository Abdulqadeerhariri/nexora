import { useEffect, useState } from 'react'

function getInitial(name) {
  const trimmed = typeof name === 'string' ? name.trim() : ''
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?'
}

function Avatar({ src, name, alt = '', className = '', ...props }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFailed(false)
  }, [src])

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        className={className}
        onError={() => setFailed(true)}
        {...props}
      />
    )
  }

  return (
    <div
      className={`${className} avatar-initial`.trim()}
      aria-label={alt || name || 'User avatar'}
      role="img"
      {...props}
    >
      <span aria-hidden="true">{getInitial(name)}</span>
    </div>
  )
}

export default Avatar
