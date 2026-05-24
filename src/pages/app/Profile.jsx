import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { LogOut, Settings, X } from 'lucide-react'

export default function Profile() {
  const { user, profile, signOut, refetchProfile } = useAuth()
  const navigate = useNavigate()
  const [follows, setFollows] = useState([])
  const [tickets, setTickets] = useState([])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', username: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      fetchFollows()
      fetchTickets()
      setForm({ name: profile?.name || '', username: profile?.username || '' })
    }
  }, [user, profile])

  async function fetchFollows() {
    const { data } = await supabase
      .from('orga_follows')
      .select('*, orgas(name, logo_url)')
      .eq('user_id', user.id)
    setFollows(data || [])
  }

  async function fetchTickets() {
    const { data } = await supabase
      .from('tickets')
      .select('*, events(flyer_url, name, date)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false })
      .limit(9)
    setTickets(data || [])
  }

  async function handleSave() {
    setSaving(true)
    await supabase.from('users').upsert({ id: user.id, ...form, email: user.email })
    await refetchProfile()
    setSaving(false)
    setEditing(false)
  }

  async function handleUnfollow(followId) {
    await supabase.from('orga_follows').delete().eq('id', followId)
    setFollows(prev => prev.filter(f => f.id !== followId))
  }

  const pastEvents = tickets.filter(t => t.events && new Date(t.events.date) < new Date())
  const uniqueVenues = [...new Set(tickets.map(t => t.events?.venue).filter(Boolean))]

  return (
    <div className="pb-24">
      <div className="px-4 pt-12 pb-4 flex items-start justify-between">
        <h1 className="text-xl font-bold text-white">Profil</h1>
        <div className="flex gap-2">
          <button onClick={() => setEditing(!editing)} className="p-2.5 glass rounded-full">
            <Settings size={16} className="text-white/60" />
          </button>
          <button
            onClick={async () => { await signOut(); navigate('/') }}
            className="p-2.5 glass rounded-full"
          >
            <LogOut size={16} className="text-white/60" />
          </button>
        </div>
      </div>

      {/* Avatar + info */}
      <div className="px-4 mb-6 flex items-center gap-4">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent/40 to-purple-800/60 flex items-center justify-center text-3xl font-bold text-white">
          {profile?.name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
        </div>
        <div>
          {editing ? (
            <div className="space-y-2">
              <input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="Ton nom"
                className="input-base text-sm py-2"
              />
              <input
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                placeholder="@username"
                className="input-base text-sm py-2"
              />
              <div className="flex gap-2">
                <button onClick={handleSave} disabled={saving} className="btn-primary py-1.5 px-3 text-xs">
                  {saving ? '...' : 'Sauvegarder'}
                </button>
                <button onClick={() => setEditing(false)} className="btn-ghost py-1.5 px-3 text-xs">
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="font-bold text-white text-lg leading-tight">
                {profile?.name || 'Anonyme'}
              </h2>
              {profile?.username && (
                <p className="text-white/40 text-sm">@{profile.username}</p>
              )}
              <p className="text-white/30 text-xs mt-1">{user?.email || user?.phone}</p>
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="px-4 mb-8">
        <div className="glass rounded-card p-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-bold text-white text-xl">{tickets.length}</p>
            <p className="text-white/40 text-xs">Events</p>
          </div>
          <div>
            <p className="font-bold text-white text-xl">{follows.length}</p>
            <p className="text-white/40 text-xs">Abonnements</p>
          </div>
          <div>
            <p className="font-bold text-white text-xl">{uniqueVenues.length}</p>
            <p className="text-white/40 text-xs">Lieux</p>
          </div>
        </div>
      </div>

      {/* Mes scènes */}
      {uniqueVenues.length > 0 && (
        <div className="px-4 mb-8">
          <h3 className="font-bold text-white mb-3">Mes Scènes 📍</h3>
          <div className="flex flex-wrap gap-2">
            {uniqueVenues.map(v => (
              <span key={v} className="badge bg-white/08 text-white/60 border-white/10 text-xs px-3 py-1.5">{v}</span>
            ))}
          </div>
        </div>
      )}

      {/* Flyers passés */}
      {pastEvents.length > 0 && (
        <div className="px-4 mb-8">
          <h3 className="font-bold text-white mb-3">Mon historique 🎉</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {pastEvents.slice(0, 9).map(t => (
              <div key={t.id} className="aspect-square rounded-[8px] overflow-hidden bg-white/08">
                {t.events?.flyer_url ? (
                  <img src={t.events.flyer_url} alt={t.events.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-accent/20 to-purple-900/40 flex items-center justify-center text-xl">🎉</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orgas suivies */}
      {follows.length > 0 && (
        <div className="px-4 mb-8">
          <h3 className="font-bold text-white mb-3">Orgas suivies</h3>
          <div className="space-y-2">
            {follows.map(f => (
              <div key={f.id} className="glass p-3 rounded-card flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10 overflow-hidden flex-shrink-0">
                  {f.orgas?.logo_url ? (
                    <img src={f.orgas.logo_url} alt={f.orgas.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg">🎭</div>
                  )}
                </div>
                <p className="flex-1 font-medium text-white text-sm">{f.orgas?.name}</p>
                <button
                  onClick={() => handleUnfollow(f.id)}
                  className="text-white/30 hover:text-red-400 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
