import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate } from '../../lib/utils'
import { Download, Users, Mail, Phone } from 'lucide-react'

export default function OrgaAudience() {
  const { user } = useAuth()
  const [orga, setOrga] = useState(null)
  const [audience, setAudience] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, withEmail: 0, withPhone: 0, returning: 0 })

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: orgaData } = await supabase.from('orgas').select('*').eq('owner_id', user.id).single()
    if (!orgaData) { setLoading(false); return }
    setOrga(orgaData)

    const { data } = await supabase
      .from('orga_audience')
      .select('*')
      .eq('orga_id', orgaData.id)
      .order('last_seen_at', { ascending: false })
    setAudience(data || [])
    setStats({
      total: data?.length || 0,
      withEmail: data?.filter(a => a.email).length || 0,
      withPhone: data?.filter(a => a.phone).length || 0,
      returning: data?.filter(a => (a.events_attended || 0) > 1).length || 0,
    })
    setLoading(false)
  }

  function exportCSV() {
    const rows = [
      ['Email', 'Téléphone', 'Events', 'Première visite', 'Dernière visite'],
      ...audience.map(a => [
        a.email || '',
        a.phone || '',
        a.events_attended || 0,
        a.first_seen_at ? formatDate(a.first_seen_at) : '',
        a.last_seen_at ? formatDate(a.last_seen_at) : '',
      ]),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'audience.csv'; a.click()
  }

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Audience</h1>
          <p className="text-white/40 text-sm">Base de données collectée</p>
        </div>
        <button onClick={exportCSV} className="btn-ghost flex items-center gap-2 py-2 px-3 text-xs">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="px-4 mb-6 grid grid-cols-2 gap-3">
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Total audience</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.total}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Mail size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Avec email</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.withEmail}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Phone size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Avec téléphone</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.withPhone}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-accent text-sm">🔁</span>
            <p className="text-white/50 text-xs">Récurrents</p>
          </div>
          <p className="font-bold text-white text-2xl">{stats.returning}</p>
          <p className="text-white/30 text-xs mt-0.5">2+ events</p>
        </div>
      </div>

      {/* Audience list */}
      <div className="px-4">
        {loading ? (
          <div className="space-y-2">
            {[...Array(8)].map((_, i) => <div key={i} className="h-14 rounded-card bg-white/05 animate-pulse" />)}
          </div>
        ) : audience.length === 0 ? (
          <div className="text-center py-12 glass rounded-card">
            <p className="text-3xl mb-3">👥</p>
            <p className="text-white/40 text-sm">Aucune donnée d'audience</p>
            <p className="text-white/25 text-xs mt-1">Les contacts sont collectés automatiquement lors des achats de billets.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {audience.map(a => (
              <div key={a.id} className="glass p-3 rounded-card flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent/15 to-purple-800/30 flex items-center justify-center text-sm font-bold text-white/60 flex-shrink-0">
                  {(a.email || a.phone || '?').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm truncate">{a.email || a.phone || 'Anonyme'}</p>
                  <div className="flex items-center gap-3 text-xs text-white/30">
                    {a.events_attended > 0 && <span>{a.events_attended} event{a.events_attended > 1 ? 's' : ''}</span>}
                    {a.last_seen_at && <span>Vu : {formatDate(a.last_seen_at)}</span>}
                  </div>
                </div>
                {(a.events_attended || 0) > 1 && (
                  <span className="badge bg-accent/15 text-accent border-accent/25 text-[10px]">Régulier</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
