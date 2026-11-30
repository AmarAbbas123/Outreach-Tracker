import { useState } from 'react'
import { Globe } from 'lucide-react'

interface DomainFaviconProps {
  domain: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export default function DomainFavicon({ domain, className = '', size = 'md' }: DomainFaviconProps) {
  const [hasError, setHasError] = useState(false)
  const cleanDomain = domain ? domain.replace(/^https?:\/\//i, '').split('/')[0].trim() : ''

  const dimensions = {
    sm: { container: 'w-4 h-4', icon: 10, img: 'w-3 h-3' },
    md: { container: 'w-5 h-5', icon: 11, img: 'w-3.5 h-3.5' },
    lg: { container: 'w-6 h-6', icon: 13, img: 'w-4 h-4' },
  }[size]

  if (hasError || !cleanDomain) {
    return (
      <div
        className={`${dimensions.container} rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 text-indigo-500 ${className}`}
        title={domain}
      >
        <Globe size={dimensions.icon} />
      </div>
    )
  }

  return (
    <div
      className={`${dimensions.container} rounded-md bg-white border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs ${className}`}
      title={domain}
    >
      <img
        src={`https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=32`}
        alt=""
        className={`${dimensions.img} object-contain`}
        onError={() => setHasError(true)}
      />
    </div>
  )
}
