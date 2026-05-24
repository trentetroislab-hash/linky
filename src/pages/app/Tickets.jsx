import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import QRTicket from '../../components/QRTicket'
import Modal from '../../components/Modal'
import { formatDate } from '../../lib/utils'
import { Send } from 'lucide-react'

export default function Tickets() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('upcoming')
  const [selected, setSelected] = useState(null)
  const [transferModal, setTransferModal] = useState(false)
  const [transferPhone, setTransferPhone] = useState('')
  const [transferring, setTransferring] = useState(false)
  const [transferDone, setTransferDone] = useState(false)

  useEffect(() => {
    if (user) fetchTickets()
  }, [user])

  async function fetchTickets() {
    const { data } = await supabase
      .from('tickets')
      .select('*, events(*, ticket_phases(*)), ticket_phases(name, price)')
      .eq('buyer_id', user.id)
      .order('created_at', { ascending: false })
    setTickets(data || [])
    setLoading(false)
  }

  const now = new Date()
  const upcoming = tickets.filter(t => t.events && new Date(t.events.date) >= now && t.status !== 'used')
  const past = tickets.filter(t => t.events && (new Date(t.events.date) < now || t.status === 'used'))

  async function handleTransfer() {
    if (!selected || !transferPhone) return
    setTransferring(true)
    await supabase
      .from('tickets')
      .update({ status: 'transferred', transferred_to: null })
      .eq('id', selected.id)
    setTransferDone(true)
    setTransferring(false)
    fetchTickets()
  }

  const displayed = tab === 'upcoming' ? upcoming : past

  return (
    <div className="pb-24">
      <div className="px-4 pt-12 pb-4">
        <h1 className="text-xl font-bold text-white mb-4">Mes billets</h1>

        <div className="flex gap-2 mb-6 p-1 glass rounded-btn">
          <button
            onClick={() => setTab('upcoming')}
            className={`flex-1 py-2 rounded-[6px] text-sm font-semibold transition-colors ${
              tab === 'upcoming' ? 'bg-accent text-black' : 'text-white/50 hover:text-white'
            }`}
          >
            À venir {upcoming.length > 0 && <span className="ml-1 text-xs opacity-70">({upcoming.length})</span>}
          </button>
          <button
            onClick={() => setTab('past')}
            className={`flex-1 py-2 rounded-[6px] text-sm font-semibold transition-colors ${
              tab === 'past' ? 'bg-accent text-black' : 'text-white/50 hover:text-white'
            }`}
          >
            Passés
          </button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-44 rounded-card bg-white/05 animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">🎟️</p>
            <p className="text-white/40 text-sm">
              {tab === 'upcoming' ? 'Aucun billet à venir' : 'Aucun event passé'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayed.map(ticket => (
              <div key={ticket.id}>
                <div onClick={() => setSelected(selected?.id === ticket.id ? null : ticket)}>
                  <QRTicket ticket={ticket} event={ticket.events} />
                </div>
                {ticket.status === 'valid' && tab === 'upcoming' && (
                  <button
                    onClick={() => { setSelected(ticket); setTransferModal(true); setTransferDone(false); setTransferPhone('') }}
                    className="mt-2 w-full flex items-center justify-center gap-2 text-xs text-white/40 hover:text-accent transition-colors py-2"
                  >
                    <Send size={12} /> Transférer ce billet
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transfer modal */}
      <Modal open={transferModal} onClose={() => setTransferModal(false)} title="Transférer un billet">
        {transferDone ? (
          <div className="text-center py-4">
            <p className="text-3xl mb-3">✅</p>
            <p className="font-bold text-white mb-1">Billet transféré !</p>
            <p className="text-white/40 text-sm">Le destinataire recevra son billet par SMS.</p>
          </div>
        ) : (
          <>
            <p className="text-white/50 text-sm mb-5">
              Le billet sera invalide pour toi et un nouveau QR sera généré pour le receveur. Cette action est irréversible.
            </p>
            <div className="mb-4">
              <label className="label">Numéro de téléphone du receveur</label>
              <input
                type="tel"
                value={transferPhone}
                onChange={e => setTransferPhone(e.target.value)}
                placeholder="+33 6 xx xx xx xx"
                className="input-base"
              />
            </div>
            <button
              onClick={handleTransfer}
              disabled={!transferPhone || transferring}
              className="btn-primary w-full"
            >
              {transferring ? 'Transfert...' : 'Confirmer le transfert'}
            </button>
          </>
        )}
      </Modal>
    </div>
  )
}
