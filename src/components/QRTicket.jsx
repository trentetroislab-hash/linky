import { useEffect, useRef } from 'react'
import QRCode from 'qrcode'
import { formatDate, formatTime } from '../lib/utils'

export default function QRTicket({ ticket, event }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (canvasRef.current && ticket?.qr_code) {
      QRCode.toCanvas(canvasRef.current, ticket.qr_code, {
        width: 200,
        margin: 1,
        color: { dark: '#000000', light: '#FFFFFF' },
      })
    }
  }, [ticket?.qr_code])

  if (!ticket || !event) return null

  return (
    <div className="glass rounded-card overflow-hidden shadow-card">
      <div className="relative h-28 overflow-hidden">
        {event.flyer_url ? (
          <img src={event.flyer_url} alt={event.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/30 to-purple-900/60" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />
        <div className="absolute bottom-3 left-4">
          <h3 className="font-bold text-white text-lg leading-tight">{event.name}</h3>
          <p className="text-white/70 text-xs">{event.venue} · {event.city}</p>
        </div>
        <div className="absolute top-3 right-3">
          <span className={`badge text-xs font-bold ${
            ticket.status === 'valid' ? 'bg-accent text-black' :
            ticket.status === 'used' ? 'bg-white/20 text-white/50' :
            'bg-red-500/80 text-white'
          }`}>
            {ticket.status === 'valid' ? 'Valide' : ticket.status === 'used' ? 'Scanné' : ticket.status}
          </span>
        </div>
      </div>

      <div className="border-t border-white/08 border-dashed mx-4" />

      <div className="p-4 flex gap-4 items-center">
        <div className="bg-white rounded-[8px] p-1.5 flex-shrink-0">
          <canvas ref={canvasRef} className="block" style={{ width: 80, height: 80 }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white/50 text-xs mb-1">📅 {formatDate(event.date)}</p>
          <p className="text-white/50 text-xs mb-1">🕐 {formatTime(event.date)}</p>
          <p className="text-white/50 text-xs truncate">📍 {event.address || event.venue}</p>
          <p className="text-white/30 text-[10px] mt-2 font-mono truncate">{ticket.qr_code?.slice(0, 16)}...</p>
        </div>
      </div>
    </div>
  )
}
