import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { formatDate, formatTime, formatPrice } from '../lib/utils'
import { ArrowLeft, MapPin, Calendar, Clock, Users, ChevronDown, ChevronUp, Share2 } from 'lucide-react'
import { loadStripe } from '@stripe/stripe-js'

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '')

export default function EventPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [event, setEvent] = useState(null)
  const [phases, setPhases] = useState([])
  const [quantities, setQuantities] = useState({})
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [showWaitlist, setShowWaitlist] = useState(false)
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [waitlistDone, setWaitlistDone] = useState(false)

  useEffect(() => {
    fetchEvent()
  }, [id])

  async function fetchEvent() {
    const { data: ev } = await supabase
      .from('events')
      .select(`*, orgas(name, logo_url), ticket_phases(*)`)
      .eq('id', id)
      .single()

    if (!ev) { navigate('/'); return }
    setEvent(ev)
    const activePhases = ev.ticket_phases?.filter(p => p.status === 'active') || []
    setPhases(ev.ticket_phases || [])
    const init = {}
    activePhases.forEach(p => { init[p.id] = 0 })
    setQuantities(init)
    setLoading(false)
  }

  const totalTickets = Object.values(quantities).reduce((a, b) => a + b, 0)
  const totalPrice = phases.reduce((sum, p) => sum + (quantities[p.id] || 0) * p.price, 0)
  const isSoldOut = event?.status === 'sold_out'
  const availablePhases = phases.filter(p => p.status === 'active')

  async function handleBuy() {
    if (!user) { navigate('/login'); return }
    if (totalTickets === 0) return
    setPurchasing(true)

    try {
      const items = phases
        .filter(p => (quantities[p.id] || 0) > 0)
        .map(p => ({ phase_id: p.id, quantity: quantities[p.id], price: p.price, name: p.name }))

      const res = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: id, items, user_id: user.id }),
      })

      if (res.ok) {
        const { sessionId } = await res.json()
        const stripe = await stripePromise
        await stripe.redirectToCheckout({ sessionId })
      } else {
        alert('Erreur lors du paiement. Réessaie.')
      }
    } catch {
      alert('Erreur réseau.')
    } finally {
      setPurchasing(false)
    }
  }

  async function handleWaitlist() {
    const email = waitlistEmail || user?.email
    if (!email) return
    await supabase.from('waitlist').insert({
      event_id: id,
      user_id: user?.id,
      email,
      phone: null,
      position: 999,
    })
    setWaitlistDone(true)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0A0A0A' }}>
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!event) return null

  return (
    <div className="min-h-screen pb-32" style={{ background: '#0A0A0A' }}>
      {/* Flyer */}
      <div className="relative">
        {event.flyer_url ? (
          <img
            src={event.flyer_url}
            alt={event.name}
            className="w-full max-h-[60vh] object-cover"
          />
        ) : (
          <div className="w-full h-72 bg-gradient-to-br from-accent/20 via-purple-900/40 to-black flex items-center justify-center">
            <span className="text-7xl">🎉</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-transparent" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-safe top-4 left-4 p-2.5 glass rounded-full"
        >
          <ArrowLeft size={18} />
        </button>
        <button className="absolute top-4 right-4 p-2.5 glass rounded-full">
          <Share2 size={18} />
        </button>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-8 relative z-10">
        {/* Event info */}
        <div className="mb-6">
          <div className="flex gap-2 mb-3 flex-wrap">
            {event.genre?.map(g => (
              <span key={g} className="badge bg-white/10 text-white/70 border-white/10 text-xs">{g}</span>
            ))}
            {event.format && (
              <span className="badge bg-accent/20 text-accent border-accent/30 text-xs capitalize">{event.format}</span>
            )}
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">{event.name}</h1>
          {event.orgas && (
            <p className="text-white/50 text-sm">par <span className="text-white/80 font-medium">{event.orgas.name}</span></p>
          )}
        </div>

        {/* Details */}
        <div className="glass p-4 rounded-card mb-6 space-y-3">
          <div className="flex items-center gap-3 text-white/70 text-sm">
            <Calendar size={16} className="text-accent flex-shrink-0" />
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="flex items-center gap-3 text-white/70 text-sm">
            <Clock size={16} className="text-accent flex-shrink-0" />
            <span>{formatTime(event.date)}{event.end_date ? ` – ${formatTime(event.end_date)}` : ''}</span>
          </div>
          <div className="flex items-center gap-3 text-white/70 text-sm">
            <MapPin size={16} className="text-accent flex-shrink-0" />
            <span>{event.venue}{event.city ? `, ${event.city}` : ''}</span>
          </div>
          {event.capacity_total && (
            <div className="flex items-center gap-3 text-white/70 text-sm">
              <Users size={16} className="text-accent flex-shrink-0" />
              <span>Capacité : {event.capacity_total} personnes</span>
            </div>
          )}
        </div>

        {/* Description */}
        {event.description && (
          <div className="glass p-4 rounded-card mb-6">
            <p className="text-white/60 text-sm leading-relaxed">{event.description}</p>
          </div>
        )}

        {/* Artists */}
        {event.artists?.length > 0 && (
          <div className="mb-6">
            <h3 className="font-bold text-white mb-3">Line-up</h3>
            <div className="flex flex-wrap gap-2">
              {event.artists.map(a => (
                <span key={a} className="badge bg-white/08 text-white/70 border-white/10 text-sm px-3 py-1.5">🎤 {a}</span>
              ))}
            </div>
          </div>
        )}

        {/* Phases / Tickets */}
        {!isSoldOut ? (
          <div className="mb-6">
            <h3 className="font-bold text-white mb-3">Billets</h3>
            {availablePhases.length === 0 ? (
              <div className="glass p-4 rounded-card text-center text-white/40 text-sm">
                Vente non démarrée
              </div>
            ) : (
              <div className="space-y-3">
                {phases.map(phase => {
                  const isActive = phase.status === 'active'
                  const remaining = phase.capacity - (phase.sold_count || 0)
                  const qty = quantities[phase.id] || 0

                  return (
                    <div key={phase.id} className={`glass p-4 rounded-card ${!isActive ? 'opacity-50' : ''}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-white text-sm">{phase.name}</h4>
                            {phase.status === 'sold_out' && (
                              <span className="badge bg-red-500/20 text-red-400 border-red-500/30 text-[10px]">Épuisé</span>
                            )}
                            {isActive && remaining <= 10 && (
                              <span className="badge bg-orange-500/20 text-orange-400 border-orange-500/30 text-[10px]">
                                Plus que {remaining} !
                              </span>
                            )}
                          </div>
                          <p className="text-accent font-bold text-lg">{formatPrice(phase.price)}</p>
                          {isActive && remaining > 0 && (
                            <p className="text-white/30 text-xs mt-0.5">{remaining} places restantes</p>
                          )}
                        </div>

                        {isActive && phase.status !== 'sold_out' && (
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => setQuantities(q => ({ ...q, [phase.id]: Math.max(0, qty - 1) }))}
                              className="w-8 h-8 rounded-full bg-white/08 flex items-center justify-center text-white hover:bg-white/15 transition-colors text-lg font-bold"
                            >
                              −
                            </button>
                            <span className="text-white font-bold text-lg w-5 text-center">{qty}</span>
                            <button
                              onClick={() => setQuantities(q => ({
                                ...q,
                                [phase.id]: Math.min(qty + 1, Math.min(remaining, 4))
                              }))}
                              className="w-8 h-8 rounded-full bg-white/08 flex items-center justify-center text-white hover:bg-white/15 transition-colors text-lg font-bold"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="glass p-6 rounded-card mb-6 text-center">
            <p className="text-2xl mb-2">😔</p>
            <p className="font-bold text-white mb-1">Event Sold Out</p>
            <p className="text-white/40 text-sm mb-4">Toutes les places sont parties. Inscris-toi en liste d'attente.</p>
            {!waitlistDone ? (
              <div>
                {!user && (
                  <input
                    type="email"
                    value={waitlistEmail}
                    onChange={e => setWaitlistEmail(e.target.value)}
                    placeholder="ton@email.com"
                    className="input-base mb-3"
                  />
                )}
                <button onClick={handleWaitlist} className="btn-primary w-full">
                  Rejoindre la liste d'attente
                </button>
              </div>
            ) : (
              <p className="text-accent font-semibold">✓ Tu es sur la liste ! On te prévient si une place se libère.</p>
            )}
          </div>
        )}
      </div>

      {/* Sticky buy bar */}
      {!isSoldOut && availablePhases.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
          <div className="max-w-lg mx-auto px-4 pb-4">
            <div className="glass-dark p-4 rounded-card border border-white/10 shadow-card flex items-center gap-4">
              <div className="flex-1">
                {totalTickets > 0 ? (
                  <>
                    <p className="text-white/50 text-xs">{totalTickets} billet{totalTickets > 1 ? 's' : ''}</p>
                    <p className="text-white font-bold text-lg">{formatPrice(totalPrice)}</p>
                  </>
                ) : (
                  <p className="text-white/40 text-sm">Sélectionne tes billets</p>
                )}
              </div>
              <button
                onClick={handleBuy}
                disabled={totalTickets === 0 || purchasing}
                className="btn-primary py-3.5 px-6 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {purchasing ? 'Redirection...' : 'Acheter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
