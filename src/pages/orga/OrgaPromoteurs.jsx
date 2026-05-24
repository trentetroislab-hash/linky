import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate, formatPrice, getReliabilityBadge } from '../../lib/utils'
import Modal from '../../components/Modal'
import { Plus, TrendingUp, Users } from 'lucide-react'

export default function OrgaPromoteurs() {
  const { user } = useAuth()
  const [orga, setOrga] = useState(null)
  const [promoteurs, setPromoteurs] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [addPromoModal, setAddPromoModal] = useState(false)
  const [missionModal, setMissionModal] = useState(false)
  const [selectedPromo, setSelectedPromo] = useState(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [missionForm, setMissionForm] = useState({
    event_id: '',
    quota_gratos: '',
    quota_reduit: '',
    deal_description: '',
    deal_amount_per_head: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: orgaData } = await supabase.from('orgas').select('*').eq('owner_id', user.id).single()
    if (!orgaData) { setLoading(false); return }
    setOrga(orgaData)

    const [{ data: promoData }, { data: eventsData }] = await Promise.all([
      supabase
        .from('promoteurs')
        .select(`
          *,
          users(name, email, phone),
          missions(
            id, status,
            guestlist_entries(id, status)
          )
        `)
        .eq('orga_id', orgaData.id),
      supabase
        .from('events')
        .select('id, name, date')
        .eq('orga_id', orgaData.id)
        .eq('status', 'published')
        .gte('date', new Date().toISOString()),
    ])

    setPromoteurs(promoData || [])
    setEvents(eventsData || [])
    setLoading(false)
  }

  async function handleInvite() {
    if (!inviteEmail || !orga) return
    setSaving(true)

    // Find or create user
    let { data: targetUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', inviteEmail)
      .single()

    if (targetUser) {
      await supabase.from('promoteurs').insert({
        orga_id: orga.id,
        user_id: targetUser.id,
        score: 0,
        total_guests_placed: 0,
        total_events: 0,
      })
    }

    setSaving(false)
    setInviteEmail('')
    setAddPromoModal(false)
    fetchData()
  }

  async function handleCreateMission() {
    if (!selectedPromo || !missionForm.event_id) return
    setSaving(true)

    await supabase.from('missions').insert({
      event_id: missionForm.event_id,
      promoteur_id: selectedPromo.id,
      quota_gratos: Number(missionForm.quota_gratos) || 0,
      quota_reduit: Number(missionForm.quota_reduit) || 0,
      deal_description: missionForm.deal_description,
      deal_amount_per_head: missionForm.deal_amount_per_head ? Number(missionForm.deal_amount_per_head) : null,
      status: 'accepted',
    })

    setSaving(false)
    setMissionModal(false)
    setMissionForm({ event_id: '', quota_gratos: '', quota_reduit: '', deal_description: '', deal_amount_per_head: '' })
    fetchData()
  }

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Promoteurs</h1>
          <p className="text-white/40 text-sm">{promoteurs.length} promoteurs</p>
        </div>
        <button onClick={() => setAddPromoModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Inviter
        </button>
      </div>

      {/* Promoteurs list */}
      <div className="px-4 space-y-4">
        {loading ? (
          [...Array(3)].map((_, i) => <div key={i} className="h-40 rounded-card bg-white/05 animate-pulse" />)
        ) : promoteurs.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">🤝</p>
            <p className="text-white/40 text-sm mb-4">Aucun promoteur</p>
            <button onClick={() => setAddPromoModal(true)} className="btn-primary">
              Inviter un promoteur
            </button>
          </div>
        ) : (
          promoteurs.map(promo => {
            const allGuests = promo.missions?.flatMap(m => m.guestlist_entries || []) || []
            const present = allGuests.filter(g => g.status === 'checked_in').length
            const placed = allGuests.length
            const rate = placed > 0 ? Math.round((present / placed) * 100) : 0
            const badge = getReliabilityBadge(rate)

            return (
              <div key={promo.id} className="glass rounded-card overflow-hidden">
                <div className="p-4 flex items-start gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent/20 to-purple-800/40 flex items-center justify-center font-bold text-white flex-shrink-0">
                    {promo.users?.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="font-bold text-white">{promo.users?.name || promo.users?.email || 'Sans nom'}</h3>
                      {badge && (
                        <span className={`badge text-[10px] border ${badge.color}`}>{badge.label}</span>
                      )}
                    </div>
                    <p className="text-white/40 text-xs">{promo.users?.email}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs">
                      <span className="text-white/50">{promo.missions?.length || 0} missions</span>
                      <span className="text-white/50">{placed} guests</span>
                      <span className="text-white/50">{rate}% présence</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-accent">
                      <TrendingUp size={14} />
                      <span className="font-bold text-lg">{promo.score || 0}%</span>
                    </div>
                    <p className="text-white/30 text-xs">score</p>
                  </div>
                </div>

                {/* Missions recap */}
                {promo.missions?.length > 0 && (
                  <div className="px-4 pb-3">
                    <div className="flex gap-2 flex-wrap">
                      {promo.missions.slice(0, 3).map(m => (
                        <span key={m.id} className={`badge text-[10px] ${
                          m.status === 'accepted' ? 'bg-accent/15 text-accent border-accent/25' :
                          m.status === 'completed' ? 'bg-white/10 text-white/50 border-white/10' :
                          'bg-yellow-500/15 text-yellow-400 border-yellow-500/25'
                        }`}>
                          {m.status === 'accepted' ? '● Active' : m.status === 'completed' ? '✓ Terminée' : '○ Pending'}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-white/06 px-4 py-2.5">
                  <button
                    onClick={() => { setSelectedPromo(promo); setMissionModal(true) }}
                    className="text-xs text-accent font-semibold flex items-center gap-1.5"
                  >
                    <Plus size={12} /> Créer une mission
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Invite modal */}
      <Modal open={addPromoModal} onClose={() => setAddPromoModal(false)} title="Inviter un promoteur">
        <p className="text-white/50 text-sm mb-4">
          Entrez l'email du promoteur. S'il a un compte linky, il sera automatiquement ajouté à votre équipe.
        </p>
        <div className="mb-4">
          <label className="label">Email</label>
          <input
            type="email"
            value={inviteEmail}
            onChange={e => setInviteEmail(e.target.value)}
            placeholder="promo@example.com"
            className="input-base"
          />
        </div>
        <button onClick={handleInvite} disabled={!inviteEmail || saving} className="btn-primary w-full">
          {saving ? 'Invitation...' : 'Inviter'}
        </button>
      </Modal>

      {/* Mission modal */}
      <Modal open={missionModal} onClose={() => setMissionModal(false)} title={`Mission pour ${selectedPromo?.users?.name || 'le promoteur'}`}>
        <div className="space-y-4">
          <div>
            <label className="label">Event *</label>
            <select
              value={missionForm.event_id}
              onChange={e => setMissionForm(f => ({ ...f, event_id: e.target.value }))}
              className="input-base"
            >
              <option value="">Sélectionner un event...</option>
              {events.map(e => (
                <option key={e.id} value={e.id}>{e.name} — {formatDate(e.date)}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Quota gratos</label>
              <input
                type="number"
                value={missionForm.quota_gratos}
                onChange={e => setMissionForm(f => ({ ...f, quota_gratos: e.target.value }))}
                placeholder="10"
                className="input-base"
              />
            </div>
            <div>
              <label className="label">Quota réduit</label>
              <input
                type="number"
                value={missionForm.quota_reduit}
                onChange={e => setMissionForm(f => ({ ...f, quota_reduit: e.target.value }))}
                placeholder="20"
                className="input-base"
              />
            </div>
          </div>
          <div>
            <label className="label">Deal description</label>
            <input
              value={missionForm.deal_description}
              onChange={e => setMissionForm(f => ({ ...f, deal_description: e.target.value }))}
              placeholder="5€ par présence confirmée"
              className="input-base"
            />
          </div>
          <div>
            <label className="label">Montant par présence (€)</label>
            <input
              type="number"
              value={missionForm.deal_amount_per_head}
              onChange={e => setMissionForm(f => ({ ...f, deal_amount_per_head: e.target.value }))}
              placeholder="5"
              className="input-base"
            />
          </div>
          <button
            onClick={handleCreateMission}
            disabled={!missionForm.event_id || saving}
            className="btn-primary w-full"
          >
            {saving ? 'Création...' : 'Créer la mission'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
