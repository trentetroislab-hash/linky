import { useNavigate } from 'react-router-dom'
import { formatDateShort, formatPrice } from '../lib/utils'

export function EventCardLarge({ event }) {
  const navigate = useNavigate()
  const lowestPrice = event.ticket_phases?.reduce((min, p) => Math.min(min, p.price), Infinity) ?? 0
  const isSoldOut = event.status === 'sold_out'

  return (
    <div
      onClick={() => navigate(`/event/${event.id}`)}
      className="cursor-pointer group relative rounded-card overflow-hidden shadow-card bg-white/5 border border-white/08 hover:border-white/15 transition-all duration-300"
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        {event.flyer_url ? (
          <img
            src={event.flyer_url}
            alt={event.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/20 to-purple-900/40 flex items-center justify-center">
            <span className="text-4xl">🎉</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {isSoldOut && (
          <div className="absolute top-3 left-3">
            <span className="badge bg-red-500/90 text-white border-0 text-xs font-bold uppercase tracking-wider">
              Sold Out
            </span>
          </div>
        )}

        {!isSoldOut && event.ticket_phases?.some(p => p.status === 'active') && (
          <div className="absolute top-3 left-3">
            <span className="badge bg-accent text-black border-0 text-xs font-bold">
              Disponible
            </span>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-3">
          <p className="text-xs text-white/60 mb-1">{formatDateShort(event.date)} · {event.city}</p>
          <h3 className="font-bold text-white text-base leading-tight">{event.name}</h3>
          <div className="flex items-center justify-between mt-2">
            <div className="flex gap-1 flex-wrap">
              {event.genre?.slice(0, 2).map(g => (
                <span key={g} className="badge bg-white/10 text-white/70 border-white/10 text-[10px]">{g}</span>
              ))}
            </div>
            <span className="text-accent font-bold text-sm">
              {isSoldOut ? 'Complet' : (lowestPrice === Infinity ? '' : lowestPrice === 0 ? 'Gratuit' : `${lowestPrice}€`)}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function EventCardRow({ event }) {
  const navigate = useNavigate()
  const lowestPrice = event.ticket_phases?.reduce((min, p) => Math.min(min, p.price), Infinity) ?? 0
  const isSoldOut = event.status === 'sold_out'

  return (
    <div
      onClick={() => navigate(`/event/${event.id}`)}
      className="cursor-pointer flex gap-3 p-3 glass hover:bg-white/8 transition-colors rounded-card"
    >
      <div className="w-16 h-16 rounded-[8px] overflow-hidden flex-shrink-0 bg-white/10">
        {event.flyer_url ? (
          <img src={event.flyer_url} alt={event.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/20 to-purple-900/40 flex items-center justify-center text-2xl">🎉</div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white/50 mb-0.5">{formatDateShort(event.date)} · {event.city}</p>
        <h3 className="font-bold text-white text-sm truncate">{event.name}</h3>
        <div className="flex items-center gap-2 mt-1">
          <div className="flex gap-1">
            {event.genre?.slice(0, 2).map(g => (
              <span key={g} className="badge bg-white/8 text-white/50 border-white/10 text-[10px] px-2 py-0.5">{g}</span>
            ))}
          </div>
          {isSoldOut ? (
            <span className="text-red-400 text-xs font-semibold">Complet</span>
          ) : (
            <span className="text-accent text-xs font-bold ml-auto">
              {lowestPrice === Infinity ? '' : lowestPrice === 0 ? 'Gratuit' : `${lowestPrice}€`}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
