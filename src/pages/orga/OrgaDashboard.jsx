import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate, formatCurrency } from '../../lib/utils'
import { TrendingUp, Users, Ticket, Calendar } from 'lucide-react'

export default function OrgaDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orga, setOrga] = useState(null)
  const [events, setEvents] = useState([])
  const [stats, setStats] = useState({ revenue: 0, tickets: 0, audience: 0, events: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: orgaData } = await supabase
      .from('orgas')
      .select('*')
      .eq('owner_id', user.id)
      .single()

    if (!orgaData) { setLoading(false); return }
    setOrga(orgaData)

    const { data: eventsData } = await supabase
      .from('events')
      .select(`*, ticket_phases(*), tickets(id, status)`)
      .eq('orga_id', orgaData.id)
      .order('date', { ascending: false })
      .limit(5)
    setEvents(eventsData || [])

    const { data: ticketsData } = await supabase
      .from('tickets')
      .select('id, events(orga_id), ticket_phases(price)')
      .eq('events.orga_id', orgaData.id)
      .eq('status', 'valid')

    const totalTickets = ticketsData?.length || 0
    const totalRevenue = ticketsData?.reduce((sum, t) => sum + (t.ticket_phases?.price || 0), 0) || 0

    const { count: audienceCount } = await supabase
      .from('orga_audience')
      .select('id', { count: 'exact' })
      .eq('orga_id', orgaData.id)

    setStats({
      revenue: totalRevenue,
      tickets: totalTickets,
      audience: audienceCount || 0,
      events: eventsData?.length || 0,
    })
    setLoading(false)
  }

  const upcomingEvent = events.find(e => e.status === 'published' && new Date(e.date) >= new Date())

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4">
        <p className="text-white/40 text-sm">{orga?.name || 'Mon espace'}</p>
        <h1 className="text-2xl font-bold text-white">Vue globale</h1>
      </div>

      {/* Stats grid */}
      <div className="px-4 mb-6 grid grid-cols-2 gap-3">
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Revenus</p>
          </div>
          <p className="font-bold text-white text-2xl">{formatCurrency(stats.revenue)}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Ticket size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Billets vendus</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.tickets}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Audience</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.audience}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Events</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.events}</p>
        </div>
      </div>

      {/* Active event gauge */}
      {upcomingEvent && (
        <div className="px-4 mb-6">
          <div className="glass p-5 rounded-card">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-14 h-14 rounded-[8px] bg-white/10 overflow-hidden flex-shrink-0">
                {upcomingEvent.flyer_url ? (
                  <img src={upcomingEvent.flyer_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl">🎉</div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-white">{upcomingEvent.name}</h3>
                <p className="text-white/40 text-xs">{formatDate(upcomingEvent.date)}</p>
              </div>
              <span className="badge bg-accent/20 text-accent border-accent/30 text-xs">Live</span>
            </div>

            {/* Capacity gauge */}
            {upcomingEvent.capacity_tickets && (
              <>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-white/50">Billets vendus</span>
                  <span className="text-white font-bold">
                    {upcomingEvent.tickets?.length || 0} / {upcomingEvent.capacity_tickets}
                  </span>
                </div>
                <div className="h-2 bg-white/08 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-accent to-accent/70 rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, ((upcomingEvent.tickets?.length || 0) / upcomingEvent.capacity_tickets) * 100)}%`
                    }}
                  />
                </div>
                <p className="text-white/30 text-xs mt-1.5">
                  {upcomingEvent.capacity_tickets - (upcomingEvent.tickets?.length || 0)} places restantes
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Recent events */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-white">Events récents</h2>
          <button onClick={() => navigate('/orga/events')} className="text-accent text-xs font-medium">
            Gérer →
          </button>
        </div>
        <div className="space-y-2">
          {events.slice(0, 4).map(event => {
            const sold = event.tickets?.length || 0
            const capacity = event.capacity_tickets || event.capacity_total || 0
            const pct = capacity ? Math.round((sold / capacity) * 100) : 0

            return (
              <div
                key={event.id}
                onClick={() => navigate(`/orga/events`)}
                className="glass p-3 rounded-card flex items-center gap-3 cursor-pointer hover:bg-white/08 transition-colors"
              >
                <div className="w-10 h-10 rounded-[8px] bg-white/10 overflow-hidden flex-shrink-0">
                  {event.flyer_url ? (
                    <img src={event.flyer_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg">🎉</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm truncate">{event.name}</p>
                  <p className="text-white/40 text-xs">{formatDate(event.date)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-white text-sm">{sold} billets</p>
                  <p className="text-white/30 text-xs">{pct}% rempli</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
