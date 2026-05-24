import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate, formatPrice, GENRES, FORMATS, slugify } from '../../lib/utils'
import Modal from '../../components/Modal'
import { Plus, ExternalLink, Edit2, Copy } from 'lucide-react'

const EMPTY_FORM = {
  name: '',
  date: '',
  end_date: '',
  venue: '',
  city: '',
  address: '',
  capacity_total: '',
  capacity_tickets: '',
  capacity_guestlist: '',
  description: '',
  genre: [],
  format: 'night',
  artists: '',
  status: 'draft',
  flyer_url: '',
  phases: [{ name: 'Early Bird', price: '', capacity: '' }],
}

export default function OrgaEvents() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orga, setOrga] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [createModal, setCreateModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('active')

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: orgaData } = await supabase.from('orgas').select('*').eq('owner_id', user.id).single()
    if (!orgaData) {
      // Create orga if none
      const { data: newOrga } = await supabase.from('orgas').insert({
        name: 'Mon Orga',
        slug: `orga-${user.id.slice(0, 8)}`,
        owner_id: user.id,
      }).select().single()
      setOrga(newOrga)
    } else {
      setOrga(orgaData)
    }

    const { data: eventsData } = await supabase
      .from('events')
      .select('*, ticket_phases(*), tickets(id)')
      .eq('orga_id', orgaData?.id || orga?.id)
      .order('date', { ascending: false })
    setEvents(eventsData || [])
    setLoading(false)
  }

  function setField(key, val) { setForm(f => ({ ...f, [key]: val })) }

  function toggleGenre(g) {
    setForm(f => ({
      ...f,
      genre: f.genre.includes(g) ? f.genre.filter(x => x !== g) : [...f.genre, g],
    }))
  }

  function setPhase(idx, key, val) {
    setForm(f => {
      const phases = [...f.phases]
      phases[idx] = { ...phases[idx], [key]: val }
      return { ...f, phases }
    })
  }

  function addPhase() {
    setForm(f => ({
      ...f,
      phases: [...f.phases, { name: `Phase ${f.phases.length + 1}`, price: '', capacity: '' }],
    }))
  }

  async function handleCreate() {
    if (!form.name || !form.date || !form.venue || !orga) return
    setSaving(true)

    const { data: newEvent, error } = await supabase.from('events').insert({
      orga_id: orga.id,
      name: form.name,
      slug: slugify(form.name),
      date: form.date,
      end_date: form.end_date || null,
      venue: form.venue,
      city: form.city,
      address: form.address,
      capacity_total: Number(form.capacity_total) || null,
      capacity_tickets: Number(form.capacity_tickets) || null,
      capacity_guestlist: Number(form.capacity_guestlist) || null,
      description: form.description,
      genre: form.genre,
      format: form.format,
      artists: form.artists ? form.artists.split(',').map(a => a.trim()).filter(Boolean) : [],
      status: form.status,
      flyer_url: form.flyer_url || null,
    }).select().single()

    if (newEvent && form.phases.length > 0) {
      const validPhases = form.phases.filter(p => p.name && p.price !== '')
      if (validPhases.length > 0) {
        await supabase.from('ticket_phases').insert(
          validPhases.map(p => ({
            event_id: newEvent.id,
            name: p.name,
            price: Number(p.price),
            capacity: Number(p.capacity) || null,
            sold_count: 0,
            status: 'active',
          }))
        )
      }
    }

    setSaving(false)
    setCreateModal(false)
    setForm(EMPTY_FORM)
    fetchData()
  }

  async function handlePublish(eventId, currentStatus) {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published'
    await supabase.from('events').update({ status: newStatus }).eq('id', eventId)
    fetchData()
  }

  async function handleDuplicate(event) {
    const { data: newEvent } = await supabase.from('events').insert({
      ...event,
      id: undefined,
      name: `${event.name} (copie)`,
      slug: slugify(`${event.name} copie`),
      status: 'draft',
      created_at: undefined,
    }).select().single()

    if (newEvent && event.ticket_phases) {
      await supabase.from('ticket_phases').insert(
        event.ticket_phases.map(p => ({
          ...p,
          id: undefined,
          event_id: newEvent.id,
          sold_count: 0,
          status: 'upcoming',
        }))
      )
    }
    fetchData()
  }

  const activeEvents = events.filter(e => ['published', 'sold_out'].includes(e.status))
  const draftEvents = events.filter(e => e.status === 'draft')
  const pastEvents = events.filter(e => e.status === 'past' || (new Date(e.date) < new Date() && e.status !== 'draft'))

  const displayed = tab === 'active' ? activeEvents : tab === 'draft' ? draftEvents : pastEvents

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Mes Events</h1>
        <button onClick={() => setCreateModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Créer
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 mb-5 flex gap-2">
        {[
          { key: 'active', label: `Actifs (${activeEvents.length})` },
          { key: 'draft', label: `Brouillons (${draftEvents.length})` },
          { key: 'past', label: `Passés (${pastEvents.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              tab === t.key ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/60 border-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Events */}
      <div className="px-4 space-y-3">
        {loading ? (
          [...Array(3)].map((_, i) => <div key={i} className="h-28 rounded-card bg-white/05 animate-pulse" />)
        ) : displayed.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">🎉</p>
            <p className="text-white/40 text-sm">Aucun event ici</p>
            {tab === 'active' && (
              <button onClick={() => setCreateModal(true)} className="btn-primary mt-4">
                Créer un event
              </button>
            )}
          </div>
        ) : (
          displayed.map(event => {
            const sold = event.tickets?.length || 0
            const capacity = event.capacity_tickets || event.capacity_total || 0
            const pct = capacity ? Math.round((sold / capacity) * 100) : 0
            const revenue = event.ticket_phases?.reduce((sum, p) => sum + p.price * (p.sold_count || 0), 0) || 0

            return (
              <div key={event.id} className="glass rounded-card overflow-hidden">
                <div className="flex gap-3 p-4">
                  <div className="w-16 h-16 rounded-[8px] bg-white/10 overflow-hidden flex-shrink-0">
                    {event.flyer_url ? (
                      <img src={event.flyer_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl">🎉</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white truncate">{event.name}</h3>
                    <p className="text-white/40 text-xs">{formatDate(event.date)}</p>
                    <p className="text-white/30 text-xs">{event.venue}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`badge text-[10px] ${
                        event.status === 'published' ? 'bg-accent/20 text-accent border-accent/30' :
                        event.status === 'sold_out' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                        'bg-white/10 text-white/50 border-white/10'
                      }`}>
                        {event.status === 'published' ? 'Publié' : event.status === 'sold_out' ? 'Sold Out' : 'Brouillon'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-white">{sold}</p>
                    <p className="text-white/30 text-xs">billets</p>
                    <p className="font-bold text-accent text-sm mt-1">{formatPrice(revenue)}</p>
                  </div>
                </div>

                {capacity > 0 && (
                  <div className="px-4 pb-3">
                    <div className="h-1.5 bg-white/06 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-accent to-accent/60 rounded-full"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    <p className="text-white/25 text-xs mt-1">{pct}% · {capacity - sold} places restantes</p>
                  </div>
                )}

                {/* Actions */}
                <div className="border-t border-white/06 px-4 py-2.5 flex items-center gap-3">
                  <button
                    onClick={() => handlePublish(event.id, event.status)}
                    className={`text-xs font-semibold ${
                      event.status === 'published' ? 'text-yellow-400 hover:text-yellow-300' : 'text-accent hover:text-accent/80'
                    } transition-colors`}
                  >
                    {event.status === 'published' ? '⏸ Dépublier' : '▶ Publier'}
                  </button>
                  <button
                    onClick={() => window.open(`/event/${event.id}`, '_blank')}
                    className="text-xs text-white/40 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <ExternalLink size={12} /> Voir
                  </button>
                  <button
                    onClick={() => window.open(`/door/${event.id}`, '_blank')}
                    className="text-xs text-white/40 hover:text-white transition-colors"
                  >
                    🚪 Entrée
                  </button>
                  <button
                    onClick={() => handleDuplicate(event)}
                    className="ml-auto text-xs text-white/40 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <Copy size={12} /> Dupliquer
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Create event modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Créer un event" size="xl">
        <div className="space-y-5">
          {/* Basic info */}
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="label">Nom de l'event *</label>
              <input
                value={form.name}
                onChange={e => setField('name', e.target.value)}
                placeholder="AfroBeats Night Vol. 4"
                className="input-base"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date & heure *</label>
                <input
                  type="datetime-local"
                  value={form.date}
                  onChange={e => setField('date', e.target.value)}
                  className="input-base"
                />
              </div>
              <div>
                <label className="label">Fin (optionnel)</label>
                <input
                  type="datetime-local"
                  value={form.end_date}
                  onChange={e => setField('end_date', e.target.value)}
                  className="input-base"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Lieu *</label>
                <input
                  value={form.venue}
                  onChange={e => setField('venue', e.target.value)}
                  placeholder="La Machine du Moulin Rouge"
                  className="input-base"
                />
              </div>
              <div>
                <label className="label">Ville</label>
                <input
                  value={form.city}
                  onChange={e => setField('city', e.target.value)}
                  placeholder="Paris"
                  className="input-base"
                />
              </div>
            </div>
            <div>
              <label className="label">Adresse</label>
              <input
                value={form.address}
                onChange={e => setField('address', e.target.value)}
                placeholder="90 Bd de Clichy, 75018 Paris"
                className="input-base"
              />
            </div>
          </div>

          {/* Capacités */}
          <div>
            <p className="label">Capacités</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <input
                  type="number"
                  value={form.capacity_total}
                  onChange={e => setField('capacity_total', e.target.value)}
                  placeholder="Total"
                  className="input-base"
                />
                <p className="text-white/25 text-xs mt-1">Total</p>
              </div>
              <div>
                <input
                  type="number"
                  value={form.capacity_tickets}
                  onChange={e => setField('capacity_tickets', e.target.value)}
                  placeholder="Billets"
                  className="input-base"
                />
                <p className="text-white/25 text-xs mt-1">Billets</p>
              </div>
              <div>
                <input
                  type="number"
                  value={form.capacity_guestlist}
                  onChange={e => setField('capacity_guestlist', e.target.value)}
                  placeholder="Guestlist"
                  className="input-base"
                />
                <p className="text-white/25 text-xs mt-1">Guestlist</p>
              </div>
            </div>
          </div>

          {/* Format */}
          <div>
            <label className="label">Format</label>
            <div className="flex gap-2 flex-wrap">
              {FORMATS.map(f => (
                <button
                  key={f.value}
                  onClick={() => setField('format', f.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    form.format === f.value ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/60 border-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Genres */}
          <div>
            <label className="label">Genres musicaux</label>
            <div className="flex gap-2 flex-wrap">
              {GENRES.map(g => (
                <button
                  key={g}
                  onClick={() => toggleGenre(g)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    form.genre.includes(g) ? 'bg-white text-black border-white' : 'bg-white/05 text-white/60 border-white/10'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Artists */}
          <div>
            <label className="label">Artistes (séparés par virgule)</label>
            <input
              value={form.artists}
              onChange={e => setField('artists', e.target.value)}
              placeholder="Afro B, Wizkid, Burna Boy"
              className="input-base"
            />
          </div>

          {/* Flyer */}
          <div>
            <label className="label">URL du flyer</label>
            <input
              value={form.flyer_url}
              onChange={e => setField('flyer_url', e.target.value)}
              placeholder="https://..."
              className="input-base"
            />
          </div>

          {/* Description */}
          <div>
            <label className="label">Description</label>
            <textarea
              value={form.description}
              onChange={e => setField('description', e.target.value)}
              placeholder="Décris l'event en quelques lignes..."
              rows={3}
              className="input-base resize-none"
            />
          </div>

          {/* Phases de vente */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="label mb-0">Phases de vente</label>
              <button onClick={addPhase} className="text-xs text-accent font-semibold">+ Ajouter une phase</button>
            </div>
            <div className="space-y-3">
              {form.phases.map((phase, idx) => (
                <div key={idx} className="glass-dark p-3 rounded-[8px]">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="label">Nom</label>
                      <input
                        value={phase.name}
                        onChange={e => setPhase(idx, 'name', e.target.value)}
                        placeholder="Early Bird"
                        className="input-base text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="label">Prix (€) *</label>
                      <input
                        type="number"
                        value={phase.price}
                        onChange={e => setPhase(idx, 'price', e.target.value)}
                        placeholder="15"
                        className="input-base text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="label">Capacité</label>
                      <input
                        type="number"
                        value={phase.capacity}
                        onChange={e => setPhase(idx, 'capacity', e.target.value)}
                        placeholder="100"
                        className="input-base text-sm py-2"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="label">Statut</label>
            <div className="flex gap-2">
              <button
                onClick={() => setField('status', 'draft')}
                className={`flex-1 py-2.5 rounded-btn text-sm font-semibold border transition-colors ${
                  form.status === 'draft' ? 'bg-white/15 text-white border-white/30' : 'bg-white/05 text-white/50 border-white/10'
                }`}
              >
                Brouillon
              </button>
              <button
                onClick={() => setField('status', 'published')}
                className={`flex-1 py-2.5 rounded-btn text-sm font-semibold border transition-colors ${
                  form.status === 'published' ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/50 border-white/10'
                }`}
              >
                Publier maintenant
              </button>
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!form.name || !form.date || !form.venue || saving}
            className="btn-primary w-full py-4 text-base"
          >
            {saving ? 'Création...' : 'Créer l\'event'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
