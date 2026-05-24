import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { getReliabilityBadge, GUEST_TYPES } from '../../lib/utils'
import Modal from '../../components/Modal'
import { Plus, Search, Archive, UserPlus, Phone } from 'lucide-react'

export default function PromoContacts() {
  const { user } = useAuth()
  const [promoteur, setPromoteur] = useState(null)
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState('')
  const [search, setSearch] = useState('')
  const [addModal, setAddModal] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', instagram: '', type: 'fille' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: promo } = await supabase.from('promoteurs').select('*').eq('user_id', user.id).single()
    if (!promo) { setLoading(false); return }
    setPromoteur(promo)

    const { data } = await supabase
      .from('promoteur_contacts')
      .select('*')
      .eq('promoteur_id', promo.id)
      .eq('archived', false)
      .order('name')
    setContacts(data || [])
    setLoading(false)
  }

  async function handleAdd() {
    if (!form.name || !promoteur) return
    setSaving(true)
    await supabase.from('promoteur_contacts').insert({
      promoteur_id: promoteur.id,
      ...form,
      total_events: 0,
      attended_events: 0,
      reliability_score: 0,
      archived: false,
    })
    setSaving(false)
    setForm({ name: '', phone: '', instagram: '', type: 'fille' })
    setAddModal(false)
    fetchData()
  }

  async function handleArchive(id) {
    await supabase.from('promoteur_contacts').update({ archived: true }).eq('id', id)
    setContacts(prev => prev.filter(c => c.id !== id))
  }

  const filtered = contacts.filter(c => {
    if (filterType && c.type !== filterType) return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Contacts</h1>
          <p className="text-white/40 text-sm">{contacts.length} contacts</p>
        </div>
        <button onClick={() => setAddModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Ajouter
        </button>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className="input-base pl-10"
          />
        </div>
      </div>

      {/* Type filter */}
      <div className="px-4 mb-4 flex gap-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setFilterType('')}
          className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            !filterType ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/60 border-white/10'
          }`}
        >
          Tous
        </button>
        {GUEST_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setFilterType(prev => prev === t.value ? '' : t.value)}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              filterType === t.value ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/60 border-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Contacts list */}
      <div className="px-4 space-y-2">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="h-16 rounded-card bg-white/05 animate-pulse" />
          ))
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">👥</p>
            <p className="text-white/40 text-sm">Aucun contact</p>
          </div>
        ) : (
          filtered.map(contact => {
            const badge = getReliabilityBadge(contact.reliability_score)
            const score = contact.total_events > 0
              ? Math.round((contact.attended_events / contact.total_events) * 100)
              : null

            return (
              <div key={contact.id} className="glass p-4 rounded-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent/20 to-purple-800/40 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                  {contact.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-semibold text-white text-sm truncate">{contact.name}</p>
                    <span className="badge bg-white/08 text-white/50 border-white/10 text-[10px] capitalize">{contact.type}</span>
                    {badge && (
                      <span className={`badge text-[10px] border ${badge.color}`}>{badge.label}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-white/30 text-xs">
                    {contact.phone && <span className="flex items-center gap-1"><Phone size={10} />{contact.phone}</span>}
                    {contact.instagram && <span>@{contact.instagram}</span>}
                    {score !== null && <span>{score}% présence</span>}
                  </div>
                </div>
                <button
                  onClick={() => handleArchive(contact.id)}
                  className="p-1.5 text-white/20 hover:text-white/60 transition-colors"
                  title="Archiver"
                >
                  <Archive size={15} />
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Add modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Nouveau contact">
        <div className="space-y-4">
          <div>
            <label className="label">Nom *</label>
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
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
                  onClick={() => setForm(f => ({ ...f, type: t.value }))}
                  className={`py-2 rounded-btn text-xs font-semibold border transition-colors ${
                    form.type === t.value ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/60 border-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Téléphone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="+33 6 xx xx xx xx"
              className="input-base"
            />
          </div>
          <div>
            <label className="label">Instagram</label>
            <input
              value={form.instagram}
              onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))}
              placeholder="@handle"
              className="input-base"
            />
          </div>
          <button onClick={handleAdd} disabled={!form.name || saving} className="btn-primary w-full">
            {saving ? 'Ajout...' : 'Ajouter le contact'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
