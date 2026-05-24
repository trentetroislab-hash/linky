import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { formatDate } from '../lib/utils'
import { Search, CheckCircle, XCircle, Scan, Users } from 'lucide-react'

export default function DoorCheckIn() {
  const { eventId } = useParams()
  const [event, setEvent] = useState(null)
  const [entries, setEntries] = useState([]) // tickets + guestlist combined
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [scanMode, setScanMode] = useState(false)
  const [lastScan, setLastScan] = useState(null)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [pendingSync, setPendingSync] = useState([])
  const searchRef = useRef(null)
  const [tab, setTab] = useState('all') // 'all' | 'tickets' | 'guestlist'

  useEffect(() => {
    fetchData()

    // Online/offline detection
    const handleOnline = () => { setOffline(false); syncPending() }
    const handleOffline = () => setOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Realtime subscription
    const sub = supabase
      .channel(`door-${eventId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'guestlist_entries' }, () => fetchData())
      .subscribe()

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      supabase.removeChannel(sub)
    }
  }, [eventId])

  async function fetchData() {
    const [{ data: ev }, { data: tickets }, { data: guestlist }] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).single(),
      supabase.from('tickets').select('*, users(name, email, phone)').eq('event_id', eventId),
      supabase.from('guestlist_entries').select('*, missions(promoteurs(users(name)))').eq('event_id', eventId),
    ])

    setEvent(ev)
    const combined = [
      ...(tickets || []).map(t => ({
        id: t.id,
        name: t.users?.name || t.users?.email || 'Anonyme',
        phone: t.users?.phone,
        qr_code: t.qr_code,
        status: t.status,
        type: 'ticket',
        source: 'Billet',
        checked_in: t.status === 'used',
        raw: t,
      })),
      ...(guestlist || []).map(g => ({
        id: g.id,
        name: g.guest_name,
        phone: g.guest_phone,
        qr_code: g.qr_code,
        status: g.status,
        type: 'guestlist',
        source: `Guestlist · ${g.type}`,
        promoteur: g.missions?.promoteurs?.users?.name,
        checked_in: g.status === 'checked_in',
        raw: g,
      })),
    ].sort((a, b) => a.name.localeCompare(b.name))
    setEntries(combined)
    setLoading(false)
  }

  async function checkIn(entry) {
    const action = { id: entry.id, type: entry.type, timestamp: Date.now() }

    if (offline) {
      setPendingSync(prev => [...prev, action])
      setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, checked_in: true, status: entry.type === 'ticket' ? 'used' : 'checked_in' } : e))
      setLastScan({ entry, success: true })
      return
    }

    await performCheckIn(entry)
  }

  async function performCheckIn(entry) {
    if (entry.checked_in) {
      setLastScan({ entry, success: false, message: 'Déjà scanné !' })
      return
    }

    if (entry.type === 'ticket') {
      await supabase.from('tickets').update({ status: 'used' }).eq('id', entry.id)
    } else {
      await supabase.from('guestlist_entries').update({ status: 'checked_in', checked_in_at: new Date().toISOString() }).eq('id', entry.id)
    }

    setEntries(prev => prev.map(e => e.id === entry.id ? { ...e, checked_in: true } : e))
    setLastScan({ entry, success: true })
    setTimeout(() => setLastScan(null), 3000)
  }

  async function syncPending() {
    for (const action of pendingSync) {
      const entry = entries.find(e => e.id === action.id)
      if (entry) await performCheckIn(entry)
    }
    setPendingSync([])
  }

  async function handleQRScan(qrCode) {
    const entry = entries.find(e => e.qr_code === qrCode.trim())
    if (entry) {
      await checkIn(entry)
    } else {
      setLastScan({ success: false, message: 'QR code invalide ou non reconnu' })
      setTimeout(() => setLastScan(null), 3000)
    }
  }

  const filtered = entries.filter(e => {
    if (tab === 'tickets' && e.type !== 'ticket') return false
    if (tab === 'guestlist' && e.type !== 'guestlist') return false
    if (search) {
      const q = search.toLowerCase()
      return e.name.toLowerCase().includes(q) || e.qr_code?.includes(q) || e.phone?.includes(q)
    }
    return true
  })

  const checkedInCount = entries.filter(e => e.checked_in).length
  const totalCount = entries.length

  return (
    <div className="min-h-screen" style={{ background: '#0A0A0A' }}>
      {/* Header */}
      <div className="sticky top-0 z-20 border-b border-white/06" style={{ background: 'rgba(10,10,10,0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">🚪</span>
                <h1 className="font-bold text-white text-lg">{event?.name || 'Check-in'}</h1>
              </div>
              <p className="text-white/40 text-xs">{event ? formatDate(event.date) : ''}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-accent text-2xl">{checkedInCount}</p>
              <p className="text-white/30 text-xs">/ {totalCount} entrées</p>
            </div>
          </div>

          {/* Progress */}
          <div className="h-1.5 bg-white/08 rounded-full overflow-hidden mb-3">
            <div
              className="h-full bg-gradient-to-r from-accent to-accent/60 rounded-full transition-all duration-500"
              style={{ width: totalCount ? `${(checkedInCount / totalCount) * 100}%` : '0%' }}
            />
          </div>

          {/* Offline indicator */}
          {offline && (
            <div className="flex items-center gap-2 px-3 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-btn mb-3">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              <p className="text-yellow-400 text-xs font-medium">
                Mode offline · {pendingSync.length} en attente de sync
              </p>
            </div>
          )}

          {/* QR scan input */}
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              ref={searchRef}
              value={search}
              onChange={e => {
                const val = e.target.value
                setSearch(val)
                // Auto-detect QR paste (UUID format)
                if (val.length === 36 && val.includes('-')) {
                  handleQRScan(val)
                  setTimeout(() => setSearch(''), 100)
                }
              }}
              placeholder="Recherche par nom / QR / téléphone..."
              className="input-base pl-10"
              autoFocus
            />
          </div>

          {/* Tabs */}
          <div className="flex gap-2">
            {[
              { key: 'all', label: `Tous (${entries.length})` },
              { key: 'tickets', label: `Billets (${entries.filter(e => e.type === 'ticket').length})` },
              { key: 'guestlist', label: `Guestlist (${entries.filter(e => e.type === 'guestlist').length})` },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  tab === t.key ? 'bg-accent text-black border-accent' : 'bg-white/05 text-white/50 border-white/08'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Flash result */}
      {lastScan && (
        <div className={`fixed top-32 left-4 right-4 z-50 p-4 rounded-card flex items-center gap-3 shadow-card ${
          lastScan.success ? 'bg-accent text-black' : 'bg-red-500/90 text-white'
        }`}>
          {lastScan.success ? <CheckCircle size={24} /> : <XCircle size={24} />}
          <div>
            <p className="font-bold">{lastScan.success ? '✓ Entrée validée' : 'Refusé'}</p>
            {lastScan.entry && <p className="text-sm opacity-80">{lastScan.entry.name}</p>}
            {lastScan.message && <p className="text-sm opacity-80">{lastScan.message}</p>}
          </div>
        </div>
      )}

      {/* Entries list */}
      <div className="px-4 py-3 space-y-2">
        {loading ? (
          [...Array(8)].map((_, i) => (
            <div key={i} className="h-16 rounded-card bg-white/05 animate-pulse" />
          ))
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-white/30 text-sm">Aucun résultat pour "{search}"</p>
          </div>
        ) : (
          filtered.map(entry => (
            <button
              key={entry.id}
              onClick={() => checkIn(entry)}
              disabled={entry.checked_in}
              className={`w-full text-left p-4 rounded-card flex items-center gap-3 transition-all duration-200 border ${
                entry.checked_in
                  ? 'bg-accent/10 border-accent/20 opacity-60'
                  : 'bg-white/05 border-white/08 hover:bg-white/10 hover:border-white/15 active:scale-98'
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                entry.checked_in ? 'bg-accent/20 text-accent' : 'bg-white/10 text-white'
              }`}>
                {entry.checked_in ? '✓' : entry.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-sm ${entry.checked_in ? 'text-white/50 line-through' : 'text-white'}`}>
                  {entry.name}
                </p>
                <div className="flex items-center gap-2 text-xs text-white/30">
                  <span>{entry.source}</span>
                  {entry.promoteur && <span>· {entry.promoteur}</span>}
                  {entry.phone && <span>· {entry.phone}</span>}
                </div>
              </div>
              {entry.checked_in ? (
                <CheckCircle size={20} className="text-accent flex-shrink-0" />
              ) : (
                <div className="w-6 h-6 rounded-full border-2 border-white/20 flex-shrink-0" />
              )}
            </button>
          ))
        )}
      </div>

      {/* Floating check-in count */}
      <div className="fixed bottom-6 right-4 glass px-4 py-2.5 rounded-full flex items-center gap-2 shadow-card">
        <Users size={14} className="text-accent" />
        <span className="font-bold text-white text-sm">{checkedInCount} / {totalCount}</span>
      </div>
    </div>
  )
}
