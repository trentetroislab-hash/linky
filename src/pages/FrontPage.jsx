import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { EventCardLarge } from '../components/EventCard'
import { Search, ChevronRight } from 'lucide-react'
import { GENRES, FORMATS } from '../lib/utils'

export default function FrontPage() {
  const navigate = useNavigate()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ genre: '', format: '' })

  useEffect(() => {
    fetchEvents()
  }, [filter])

  async function fetchEvents() {
    setLoading(true)
    let query = supabase
      .from('events')
      .select(`*, ticket_phases(*), orgas(name, logo_url)`)
      .eq('status', 'published')
      .order('date', { ascending: true })
      .limit(20)

    if (filter.genre) query = query.contains('genre', [filter.genre])
    if (filter.format) query = query.eq('format', filter.format)

    const { data } = await query
    setEvents(data || [])
    setLoading(false)
  }

  const upcoming = events.filter(e => {
    const d = new Date(e.date)
    const now = new Date()
    const endOfWeek = new Date(now)
    endOfWeek.setDate(now.getDate() + (7 - now.getDay()))
    return d <= endOfWeek
  })

  const rest = events.filter(e => !upcoming.find(u => u.id === e.id))

  return (
    <div className="min-h-screen" style={{ background: '#0A0A0A' }}>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/06 backdrop-blur-glass" style={{ background: 'rgba(10,10,10,0.85)' }}>
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gradient">linky</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/app/search')}
              className="p-2 rounded-btn bg-white/06 hover:bg-white/10 transition-colors"
            >
              <Search size={18} className="text-white/70" />
            </button>
            <button onClick={() => navigate('/login')} className="btn-primary py-2 px-4 text-xs">
              Connexion
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl sm:text-5xl font-bold text-white leading-tight mb-3">
            La scène<br /><span className="text-gradient">urbaine</span> t'attend.
          </h2>
          <p className="text-white/40 text-sm sm:text-base max-w-md">
            Afro, Amapiano, Rap, Dancehall, Shatta — découvre les events de ta scène et prends tes billets en 30 secondes.
          </p>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
            <button
              onClick={() => setFilter({ genre: '', format: '' })}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors border ${
                !filter.genre && !filter.format
                  ? 'bg-accent text-black border-accent'
                  : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
              }`}
            >
              Tout
            </button>
            {FORMATS.map(f => (
              <button
                key={f.value}
                onClick={() => setFilter(prev => ({ ...prev, format: prev.format === f.value ? '' : f.value }))}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors border ${
                  filter.format === f.value
                    ? 'bg-accent text-black border-accent'
                    : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
            <div className="h-8 w-px bg-white/10 flex-shrink-0 self-center" />
            {GENRES.slice(0, 5).map(g => (
              <button
                key={g}
                onClick={() => setFilter(prev => ({ ...prev, genre: prev.genre === g ? '' : g }))}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-colors border ${
                  filter.genre === g
                    ? 'bg-white text-black border-white'
                    : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded-card bg-white/05 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-4xl mb-4">🎯</p>
            <p className="text-white/40">Aucun event pour cette sélection</p>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <section className="mb-10">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">Ce weekend 🔥</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {upcoming.map(event => (
                    <EventCardLarge key={event.id} event={event} />
                  ))}
                </div>
              </section>
            )}

            {rest.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white">À venir</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {rest.map(event => (
                    <EventCardLarge key={event.id} event={event} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Footer CTA */}
      <div className="border-t border-white/06 mt-16">
        <div className="max-w-6xl mx-auto px-4 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="font-bold text-white text-lg">Tu organises des events ?</p>
            <p className="text-white/40 text-sm">Gère ta billetterie, tes promoteurs et ton audience sur linky.</p>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="flex items-center gap-2 btn-primary whitespace-nowrap"
          >
            Créer mon espace <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
