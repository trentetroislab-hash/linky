import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export function OrgaSideNav() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const links = [
    { to: '/orga/dashboard', label: 'Vue globale', emoji: '📊' },
    { to: '/orga/events', label: 'Mes events', emoji: '🎉' },
    { to: '/orga/promoteurs', label: 'Promoteurs', emoji: '🤝' },
    { to: '/orga/audience', label: 'Audience', emoji: '👥' },
    { to: '/orga/finances', label: 'Finances', emoji: '💰' },
  ]

  return (
    <aside className="hidden md:flex flex-col w-56 glass border-r border-white/08 rounded-none min-h-screen fixed left-0 top-0">
      <div className="p-5 border-b border-white/08">
        <span className="text-xl font-bold text-gradient">linky</span>
        <p className="text-xs text-white/40 mt-1">Espace Organisateur</p>
      </div>
      <nav className="flex-1 p-3 flex flex-col gap-1">
        {links.map(({ to, label, emoji }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent text-black'
                  : 'text-white/60 hover:text-white hover:bg-white/06'
              }`
            }
          >
            <span>{emoji}</span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/08">
        <button
          onClick={async () => { await signOut(); navigate('/') }}
          className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm text-white/40 hover:text-white hover:bg-white/06 transition-colors"
        >
          <span>👋</span> Déconnexion
        </button>
      </div>
    </aside>
  )
}

export function PromoSideNav() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const links = [
    { to: '/promo/dashboard', label: 'Missions', emoji: '🎯' },
    { to: '/promo/contacts', label: 'Contacts', emoji: '📱' },
    { to: '/promo/missions', label: 'Historique', emoji: '📋' },
  ]

  return (
    <aside className="hidden md:flex flex-col w-56 glass border-r border-white/08 rounded-none min-h-screen fixed left-0 top-0">
      <div className="p-5 border-b border-white/08">
        <span className="text-xl font-bold text-gradient">linky</span>
        <p className="text-xs text-white/40 mt-1">Espace Promoteur</p>
      </div>
      <nav className="flex-1 p-3 flex flex-col gap-1">
        {links.map(({ to, label, emoji }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent text-black'
                  : 'text-white/60 hover:text-white hover:bg-white/06'
              }`
            }
          >
            <span>{emoji}</span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/08">
        <button
          onClick={async () => { await signOut(); navigate('/') }}
          className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm text-white/40 hover:text-white hover:bg-white/06 transition-colors"
        >
          <span>👋</span> Déconnexion
        </button>
      </div>
    </aside>
  )
}
