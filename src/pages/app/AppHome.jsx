import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { EventCardLarge, EventCardRow } from '../../components/EventCard'
import { Bell } from 'lucide-react'

export default function AppHome() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [upcoming, setUpcoming] = useState([])
  const [followed, setFollowed] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeed()
  }, [user])

  async function fetchFeed() {
    const now = new Date().toISOString()

    const [{ data: upcomingData }, { data: followedData }] = await Promise.all([
      supabase
        .from('events')
        .select('*, ticket_phases(*), orgas(name, logo_url)')
        .eq('status', 'published')
        .gte('date', now)
        .order('date', { ascending: true })
        .limit(12),
      user
        ? supabase
            .from('orga_follows')
            .select('orgas(id, name, logo_url, events(*, ticket_phases(*)))')
            .eq('user_id', user.id)
        : Promise.resolve({ data: [] }),
    ])

    setUpcoming(upcomingData || [])
    setFollowed(followedData || [])
    setLoading(false)
  }

  const thisWeekend = upcoming.filter(e => {
    const d = new Date(e.date)
    const now = new Date()
    const daysUntil = Math.ceil((d - now) / 86400000)
    return daysUntil <= 7
  })

  const laterEvents = upcoming.filter(e => !thisWeekend.find(w => w.id === e.id))

  const followedEvents = followed
    .flatMap(f => f.orgas?.events || [])
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 6)

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="px-4 pt-12 pb-4 flex items-center justify-between">
        <div>
          <p className="text-white/40 text-xs">Bonjour {profile?.name?.split(' ')[0] || 'toi'} 👋</p>
          <h1 className="text-xl font-bold text-white">Quoi de neuf ?</h1>
        </div>
        <button className="p-2.5 glass rounded-full relative">
          <Bell size={18} className="text-white/70" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full" />
        </button>
      </div>

      {loading ? (
        <div className="px-4 grid grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-card bg-white/05 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* This weekend */}
          {thisWeekend.length > 0 && (
            <section className="mb-8">
              <div className="px-4 mb-3 flex items-center justify-between">
                <h2 className="font-bold text-white">Ce weekend 🔥</h2>
                <button onClick={() => navigate('/app/search')} className="text-accent text-xs font-medium">
                  Tout voir
                </button>
              </div>
              <div className="px-4 grid grid-cols-2 gap-3">
                {thisWeekend.slice(0, 4).map(event => (
                  <EventCardLarge key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {/* Followed orgas */}
          {followedEvents.length > 0 && (
            <section className="mb-8">
              <div className="px-4 mb-3">
                <h2 className="font-bold text-white">Orgas que tu suis ❤️</h2>
              </div>
              <div className="px-4 space-y-2">
                {followedEvents.slice(0, 4).map(event => (
                  <EventCardRow key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {/* More events */}
          {laterEvents.length > 0 && (
            <section className="mb-8">
              <div className="px-4 mb-3">
                <h2 className="font-bold text-white">À venir</h2>
              </div>
              <div className="px-4 grid grid-cols-2 gap-3">
                {laterEvents.slice(0, 6).map(event => (
                  <EventCardLarge key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {upcoming.length === 0 && (
            <div className="text-center py-20 px-4">
              <p className="text-4xl mb-4">🎯</p>
              <p className="text-white/40 text-sm">Aucun event à venir pour le moment.</p>
              <p className="text-white/25 text-xs mt-1">Reviens bientôt !</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
