import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../../lib/supabase'
import { EventCardLarge } from '../../components/EventCard'
import { SearchIcon, X } from 'lucide-react'
import { GENRES, FORMATS, CITIES } from '../../lib/utils'

export default function Search() {
  const [query, setQuery] = useState('')
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ genre: '', format: '', city: '' })

  const search = useCallback(async () => {
    setLoading(true)
    let q = supabase
      .from('events')
      .select('*, ticket_phases(*), orgas(name)')
      .eq('status', 'published')
      .order('date', { ascending: true })
      .limit(30)

    if (query) q = q.ilike('name', `%${query}%`)
    if (filters.genre) q = q.contains('genre', [filters.genre])
    if (filters.format) q = q.eq('format', filters.format)
    if (filters.city) q = q.ilike('city', `%${filters.city}%`)

    const { data } = await q
    setEvents(data || [])
    setLoading(false)
  }, [query, filters])

  useEffect(() => {
    const timer = setTimeout(search, 300)
    return () => clearTimeout(timer)
  }, [search])

  function toggleFilter(key, val) {
    setFilters(prev => ({ ...prev, [key]: prev[key] === val ? '' : val }))
  }

  const hasFilters = filters.genre || filters.format || filters.city

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="px-4 pt-12 pb-4 sticky top-0 z-10 backdrop-blur-glass" style={{ background: 'rgba(10,10,10,0.9)' }}>
        <h1 className="text-xl font-bold text-white mb-3">Explorer</h1>
        <div className="relative">
          <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Cherche un event, artiste, lieu..."
            className="input-base pl-10 pr-10"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 mb-5">
        {/* Format */}
        <p className="text-xs text-white/30 font-medium uppercase tracking-wider mb-2">Vibe</p>
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4">
          {FORMATS.map(f => (
            <button
              key={f.value}
              onClick={() => toggleFilter('format', f.value)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filters.format === f.value
                  ? 'bg-accent text-black border-accent'
                  : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Genre */}
        <p className="text-xs text-white/30 font-medium uppercase tracking-wider mb-2">Genre</p>
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-4">
          {GENRES.map(g => (
            <button
              key={g}
              onClick={() => toggleFilter('genre', g)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filters.genre === g
                  ? 'bg-white text-black border-white'
                  : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* City */}
        <p className="text-xs text-white/30 font-medium uppercase tracking-wider mb-2">Ville</p>
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-2">
          {CITIES.map(c => (
            <button
              key={c}
              onClick={() => toggleFilter('city', c)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filters.city === c
                  ? 'bg-white/80 text-black border-white/80'
                  : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {hasFilters && (
          <button
            onClick={() => setFilters({ genre: '', format: '', city: '' })}
            className="text-xs text-accent font-medium mt-1"
          >
            ✕ Effacer les filtres
          </button>
        )}
      </div>

      {/* Results */}
      <div className="px-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-card bg-white/05 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">🔍</p>
            <p className="text-white/40 text-sm">Aucun résultat</p>
          </div>
        ) : (
          <>
            <p className="text-white/30 text-xs mb-3">{events.length} event{events.length > 1 ? 's' : ''} trouvé{events.length > 1 ? 's' : ''}</p>
            <div className="grid grid-cols-2 gap-3">
              {events.map(event => (
                <EventCardLarge key={event.id} event={event} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
