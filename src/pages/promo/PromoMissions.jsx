import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate, formatPrice } from '../../lib/utils'

export default function PromoMissions() {
  const { user } = useAuth()
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchMissions()
  }, [user])

  async function fetchMissions() {
    const { data: promo } = await supabase.from('promoteurs').select('id').eq('user_id', user.id).single()
    if (!promo) { setLoading(false); return }

    const { data } = await supabase
      .from('missions')
      .select(`
        *,
        events(name, date, venue, city, flyer_url),
        guestlist_entries(id, status, type)
      `)
      .eq('promoteur_id', promo.id)
      .order('created_at', { ascending: false })
    setMissions(data || [])
    setLoading(false)
  }

  const totalEarned = missions.reduce((sum, m) => {
    const checkedIn = m.guestlist_entries?.filter(g => g.status === 'checked_in').length || 0
    return sum + checkedIn * (m.deal_amount_per_head || 0)
  }, 0)

  const totalGuests = missions.reduce((sum, m) => sum + (m.guestlist_entries?.length || 0), 0)
  const totalPresent = missions.reduce((sum, m) => sum + (m.guestlist_entries?.filter(g => g.status === 'checked_in').length || 0), 0)

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-2xl font-bold text-white mb-1">Historique</h1>
        <p className="text-white/40 text-sm">{missions.length} missions</p>
      </div>

      {/* Global stats */}
      <div className="px-4 mb-6">
        <div className="glass p-5 rounded-card grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-bold text-white text-2xl">{totalGuests}</p>
            <p className="text-white/40 text-xs">Guests placés</p>
          </div>
          <div>
            <p className="font-bold text-white text-2xl">
              {totalGuests > 0 ? Math.round((totalPresent / totalGuests) * 100) : 0}%
            </p>
            <p className="text-white/40 text-xs">Taux présence</p>
          </div>
          <div>
            <p className="font-bold text-accent text-2xl">{formatPrice(totalEarned)}</p>
            <p className="text-white/40 text-xs">Total gagné</p>
          </div>
        </div>
      </div>

      {/* Missions list */}
      <div className="px-4 space-y-3">
        {loading ? (
          [...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-card bg-white/05 animate-pulse" />
          ))
        ) : missions.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">📋</p>
            <p className="text-white/40 text-sm">Aucune mission</p>
          </div>
        ) : (
          missions.map(mission => {
            const guests = mission.guestlist_entries || []
            const placed = guests.length
            const checkedIn = guests.filter(g => g.status === 'checked_in').length
            const earned = checkedIn * (mission.deal_amount_per_head || 0)
            const rate = placed > 0 ? Math.round((checkedIn / placed) * 100) : 0

            return (
              <div key={mission.id} className="glass p-4 rounded-card">
                <div className="flex gap-3 mb-3">
                  <div className="w-12 h-12 rounded-[8px] bg-white/10 overflow-hidden flex-shrink-0">
                    {mission.events?.flyer_url ? (
                      <img src={mission.events.flyer_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🎉</div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-white text-sm">{mission.events?.name}</h3>
                    <p className="text-white/40 text-xs">{formatDate(mission.events?.date)}</p>
                  </div>
                  <span className={`badge text-xs self-start ${
                    mission.status === 'completed' ? 'bg-accent/20 text-accent border-accent/30' :
                    mission.status === 'accepted' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                    mission.status === 'declined' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                    'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                  }`}>
                    {mission.status === 'completed' ? 'Terminée' :
                     mission.status === 'accepted' ? 'Active' :
                     mission.status === 'declined' ? 'Refusée' : 'En attente'}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="glass-dark p-2 rounded-[8px]">
                    <p className="font-bold text-white">{placed}</p>
                    <p className="text-white/40">Placés</p>
                  </div>
                  <div className="glass-dark p-2 rounded-[8px]">
                    <p className="font-bold text-white">{checkedIn}</p>
                    <p className="text-white/40">Présents</p>
                  </div>
                  <div className="glass-dark p-2 rounded-[8px]">
                    <p className="font-bold text-white">{rate}%</p>
                    <p className="text-white/40">Taux</p>
                  </div>
                  <div className="glass-dark p-2 rounded-[8px]">
                    <p className="font-bold text-accent">{mission.deal_amount_per_head ? formatPrice(earned) : '—'}</p>
                    <p className="text-white/40">Gagné</p>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
