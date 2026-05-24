import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  const sizeClass = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
  }[size]

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${sizeClass} glass rounded-t-[20px] sm:rounded-card overflow-hidden shadow-card animate-slide-up`}>
        {title && (
          <div className="flex items-center justify-between p-5 border-b border-white/08">
            <h3 className="font-bold text-white text-base">{title}</h3>
            <button onClick={onClose} className="text-white/40 hover:text-white transition-colors p-1">
              <X size={18} />
            </button>
          </div>
        )}
        <div className="p-5 overflow-y-auto max-h-[80vh]">
          {children}
        </div>
      </div>
    </div>
  )
}
