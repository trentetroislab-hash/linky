import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate, formatPrice, GUEST_TYPES } from '../../lib/utils'
import Modal from '../../components/Modal'
import { Plus, ChevronRight, TrendingUp } from 'lucide-react'

export default function PromoDashboard() {
  const { user } = useAuth()
  const [promoteur, setPromoteur] = useState(null)
  const [missions, setMissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [addGuestModal, setAddGuestModal] = useState(false)
  const [selectedMission, setSelectedMission] = useState(null)
  const [guestForm, setGuestForm] = useState({ guest_name: '', type: 'fille', guest_phone: '', guest_instagram: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: promo } = await supabase
      .from('promoteurs')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (!promo) { setLoading(false); return }
    setPromoteur(promo)

    const { data: missionsData } = await supabase
      .from('missions')
      .select(`
        *,
        events(name, date, venue, city, flyer_url, ticket_phases(price)),
        guestlist_entries(id, status, type)
      `)
      .eq('promoteur_id', promo.id)
      .in('status', ['accepted', 'pending'])
      .order('created_at', { ascending: false })

    setMissions(missionsData || [])
    setLoading(false)
  }

  async function handleAddGuest() {
    if (!selectedMission || !guestForm.guest_name) return
    setSaving(true)
    const qr = crypto.randomUUID()
    await supabase.from('guestlist_entries').insert({
      mission_id: selectedMission.id,
      event_id: selectedMission.event_id,
      guest_name: guestForm.guest_name,
      guest_phone: guestForm.guest_phone || null,
      guest_instagram: guestForm.guest_instagram || null,
      type: guestForm.type,
      qr_code: qr,
      status: 'registered',
    })
    setSaving(false)
    setGuestForm({ guest_name: '', type: 'fille', guest_phone: '', guest_instagram: '' })
    setAddGuestModal(false)
    fetchData()
  }

  const totalEarned = missions.reduce((sum, m) => {
    const present = m.guestlist_entries?.filter(g => g.status === 'checked_in').length || 0
    return sum + (present * (m.deal_amount_per_head || 0))
  }, 0)

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-2xl font-bold text-white mb-1">Mes Missions</h1>
        <p className="text-white/40 text-sm">Bienvenue, {user?.email}</p>
      </div>

      {/* Score card */}
      {promoteur && (
        <div className="px-4 mb-6">
          <div className="glass p-5 rounded-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-white">Mon Score</h3>
              <div className="flex items-center gap-1.5 text-accent">
                <TrendingUp size={16} />
                <span className="font-bold text-lg">{promoteur.score || 0}%</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="font-bold text-white text-xl">{promoteur.total_events || 0}</p>
                <p className="text-white/40 text-xs">Events</p>
              </div>
              <div>
                <p className="font-bold text-white text-xl">{promoteur.total_guests_placed || 0}</p>
                <p className="text-white/40 text-xs">Guests placés</p>
              </div>
              <div>
                <p className="font-bold text-accent text-xl">{formatPrice(totalEarned)}</p>
                <p className="text-white/40 text-xs">Gagné</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active missions */}
      <div className="px-4">
        <h2 className="font-bold text-white mb-4">Missions actives</h2>

        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 rounded-card bg-white/05 animate-pulse" />
            ))}
          </div>
        ) : missions.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">🎯</p>
            <p className="text-white/40 text-sm">Aucune mission active</p>
          </div>
        ) : (
          <div className="space-y-3">
            {missions.map(mission => {
              const guests = mission.guestlist_entries || []
              const placed = guests.length
              const checkedIn = guests.filter(g => g.status === 'checked_in').length
              const quota = (mission.quota_gratos || 0) + (mission.quota_reduit || 0)
              const remaining = quota - placed
              const earned = checkedIn * (mission.deal_amount_per_head || 0)

              return (
                <div key={mission.id} className="glass rounded-card overflow-hidden">
                  {/* Event header */}
                  <div className="flex gap-3 p-4 border-b border-white/06">
                    <div className="w-14 h-14 rounded-[8px] bg-white/10 overflow-hidden flex-shrink-0">
                      {mission.events?.flyer_url ? (
                        <img src={mission.events.flyer_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl">🎉</div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-white text-sm">{mission.events?.name}</h3>
                      <p className="text-white/50 text-xs">{formatDate(mission.events?.date)}</p>
                      <p className="text-white/40 text-xs">{mission.events?.venue}, {mission.events?.city}</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge text-xs ${
                        mission.status === 'accepted' ? 'bg-accent/20 text-accent border-accent/30' :
                        'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                      }`}>
                        {mission.status === 'accepted' ? 'Active' : 'En attente'}
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="p-4 grid grid-cols-3 gap-3 text-center border-b border-white/06">
                    <div>
                      <p className="font-bold text-white">{placed}/{quota}</p>
                      <p className="text-white/40 text-xs">Placés</p>
                    </div>
                    <div>
                      <p className="font-bold text-white">{checkedIn}</p>
                      <p className="text-white/40 text-xs">Présents</p>
                    </div>
                    <div>
                      <p className="font-bold text-accent">{mission.deal_amount_per_head ? formatPrice(earned) : '—'}</p>
                      <p className="text-white/40 text-xs">Gagné</p>
                    </div>
                  </div>

                  {/* Deal */}
                  {mission.deal_description && (
                    <div className="px-4 py-2.5 border-b border-white/06">
                      <p className="text-white/40 text-xs">Deal : <span className="text-white/70">{mission.deal_description}</span></p>
                    </div>
                  )}

                  {/* Guests list preview */}
                  {guests.length > 0 && (
                    <div className="px-4 py-3 border-b border-white/06">
                      <div className="flex gap-2 flex-wrap">
                        {guests.slice(0, 5).map(g => (
                          <span key={g.id} className={`badge text-xs ${
                            g.status === 'checked_in'
                              ? 'bg-accent/20 text-accent border-accent/30'
                              : 'bg-white/08 text-white/60 border-white/10'
                          }`}>
                            {g.status === 'checked_in' ? '✓' : '○'} {g.type}
                          </span>
                        ))}
                        {guests.length > 5 && (
                          <span className="badge bg-white/05 text-white/30 border-white/08 text-xs">+{guests.length - 5}</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  {mission.status === 'accepted' && remaining > 0 && (
                    <div className="px-4 py-3">
                      <button
                        onClick={() => { setSelectedMission(mission); setAddGuestModal(true) }}
                        className="flex items-center gap-2 text-accent text-sm font-semibold"
                      >
                        <Plus size={14} /> Ajouter un guest ({remaining} place{remaining > 1 ? 's' : ''} restante{remaining > 1 ? 's' : ''})
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add guest modal */}
      <Modal open={addGuestModal} onClose={() => setAddGuestModal(false)} title="Ajouter un guest">
        <div className="space-y-4">
          <div>
            <label className="label">Nom du guest</label>
            <input
              value={guestForm.guest_name}
              onChange={e => setGuestForm(f => ({ ...f, guest_name: e.target.value }))}
              placeholder="Prénom Nom"
              className="input-base"
            />
          </div>
          <div>
            <label className="label">Type</label>
            <div className="grid grid-cols-4 gap-2">
              {GUEST_TYPES.map(t => (
                <button
                  key={t.value}
                  onClick={() => setGuestForm(f => ({ ...f, type: t.value }))}
                  className={`py-2 rounded-btn text-xs font-semibold border transition-colors ${
                    guestForm.type === t.value
                      ? 'bg-accent text-black border-accent'
                      : 'bg-white/05 text-white/60 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Téléphone (optionnel)</label>
            <input
              type="tel"
              value={guestForm.guest_phone}
              onChange={e => setGuestForm(f => ({ ...f, guest_phone: e.target.value }))}
              placeholder="+33 6 xx xx xx xx"
              className="input-base"
            />
          </div>
          <div>
            <label className="label">Instagram (optionnel)</label>
            <input
              value={guestForm.guest_instagram}
              onChange={e => setGuestForm(f => ({ ...f, guest_instagram: e.target.value }))}
              placeholder="@handle"
              className="input-base"
            />
          </div>
          <button
            onClick={handleAddGuest}
            disabled={!guestForm.guest_name || saving}
            className="btn-primary w-full"
          >
            {saving ? 'Ajout...' : 'Ajouter le guest'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
