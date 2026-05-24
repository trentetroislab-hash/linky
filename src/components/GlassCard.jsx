export default function GlassCard({ children, className = '', onClick, hover = false }) {
  return (
    <div
      onClick={onClick}
      className={`glass ${hover ? 'cursor-pointer hover:bg-white/8 transition-colors duration-200' : ''} ${className}`}
    >
      {children}
    </div>
  )
}
