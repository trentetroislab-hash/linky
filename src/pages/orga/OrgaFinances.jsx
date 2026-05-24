import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { formatCurrency, formatDate } from '../../lib/utils'
import { TrendingUp, DollarSign, Users, Percent } from 'lucide-react'

const PLATFORM_COMMISSION = 0.05 // 5%

export default function OrgaFinances() {
  const { user } = useAuth()
  const [orga, setOrga] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchData()
  }, [user])

  async function fetchData() {
    const { data: orgaData } = await supabase.from('orgas').select('*').eq('owner_id', user.id).single()
    if (!orgaData) { setLoading(false); return }
    setOrga(orgaData)

    const { data: eventsData } = await supabase
      .from('events')
      .select(`
        *,
        ticket_phases(id, name, price, sold_count),
        missions(
          id, deal_amount_per_head,
          promoteurs(users(name)),
          guestlist_entries(id, status)
        )
      `)
      .eq('orga_id', orgaData.id)
      .order('date', { ascending: false })
    setEvents(eventsData || [])
    setLoading(false)
  }

  const totals = events.reduce((acc, event) => {
    const revenue = event.ticket_phases?.reduce((s, p) => s + p.price * (p.sold_count || 0), 0) || 0
    const commission = revenue * PLATFORM_COMMISSION
    const promoDeals = event.missions?.reduce((s, m) => {
      const present = m.guestlist_entries?.filter(g => g.status === 'checked_in').length || 0
      return s + present * (m.deal_amount_per_head || 0)
    }, 0) || 0
    return {
      revenue: acc.revenue + revenue,
      commission: acc.commission + commission,
      promoDeals: acc.promoDeals + promoDeals,
      net: acc.net + revenue - commission - promoDeals,
    }
  }, { revenue: 0, commission: 0, promoDeals: 0, net: 0 })

  return (
    <div className="md:ml-56 pb-10">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-2xl font-bold text-white">Finances</h1>
        <p className="text-white/40 text-sm">Vue d'ensemble de tes revenus</p>
      </div>

      {/* Global summary */}
      <div className="px-4 mb-6 grid grid-cols-2 gap-3">
        <div className="glass p-4 rounded-card col-span-2">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Revenus bruts totaux</p>
          </div>
          <p className="font-bold text-white text-3xl">{formatCurrency(totals.revenue)}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Percent size={14} className="text-red-400" />
            <p className="text-white/50 text-xs">Commission plateforme (5%)</p>
          </div>
          <p className="font-bold text-red-400 text-xl">-{formatCurrency(totals.commission)}</p>
        </div>
        <div className="glass p-4 rounded-card">
          <div className="flex items-center gap-2 mb-2">
            <Users size={14} className="text-yellow-400" />
            <p className="text-white/50 text-xs">Deals promoteurs</p>
          </div>
          <p className="font-bold text-yellow-400 text-xl">-{formatCurrency(totals.promoDeals)}</p>
        </div>
        <div className="glass p-4 rounded-card col-span-2 border border-accent/20">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign size={16} className="text-accent" />
            <p className="text-white/50 text-xs">Net à percevoir</p>
          </div>
          <p className="font-bold text-accent text-3xl">{formatCurrency(totals.net)}</p>
        </div>
      </div>

      {/* Per event */}
      <div className="px-4">
        <h2 className="font-bold text-white mb-4">Par event</h2>
        <div className="space-y-3">
          {loading ? (
            [...Array(3)].map((_, i) => <div key={i} className="h-32 rounded-card bg-white/05 animate-pulse" />)
          ) : events.length === 0 ? (
            <div className="text-center py-12 glass rounded-card">
              <p className="text-3xl mb-3">💰</p>
              <p className="text-white/40 text-sm">Aucun event</p>
            </div>
          ) : (
            events.map(event => {
              const revenue = event.ticket_phases?.reduce((s, p) => s + p.price * (p.sold_count || 0), 0) || 0
              const commission = revenue * PLATFORM_COMMISSION
              const promoDeals = event.missions?.reduce((s, m) => {
                const present = m.guestlist_entries?.filter(g => g.status === 'checked_in').length || 0
                return s + present * (m.deal_amount_per_head || 0)
              }, 0) || 0
              const net = revenue - commission - promoDeals

              return (
                <div key={event.id} className="glass rounded-card overflow-hidden">
                  <div className="p-4 flex items-center gap-3 border-b border-white/06">
                    <div className="flex-1">
                      <h3 className="font-bold text-white text-sm">{event.name}</h3>
                      <p className="text-white/40 text-xs">{formatDate(event.date)}</p>
                    </div>
                    <p className="font-bold text-accent">{formatCurrency(net)}</p>
                  </div>
                  <div className="p-4 grid grid-cols-3 gap-3 text-center text-xs">
                    <div>
                      <p className="font-bold text-white">{formatCurrency(revenue)}</p>
                      <p className="text-white/30">Brut</p>
                    </div>
                    <div>
                      <p className="font-bold text-red-400">-{formatCurrency(commission)}</p>
                      <p className="text-white/30">Commission</p>
                    </div>
                    <div>
                      <p className="font-bold text-yellow-400">-{formatCurrency(promoDeals)}</p>
                      <p className="text-white/30">Promos</p>
                    </div>
                  </div>

                  {/* Phases */}
                  {event.ticket_phases?.length > 0 && (
                    <div className="px-4 pb-3 space-y-1">
                      {event.ticket_phases.map(p => (
                        <div key={p.id} className="flex items-center justify-between text-xs">
                          <span className="text-white/40">{p.name}</span>
                          <span className="text-white/60">{p.sold_count || 0} × {formatCurrency(p.price)} = <span className="text-white font-semibold">{formatCurrency((p.sold_count || 0) * p.price)}</span></span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
