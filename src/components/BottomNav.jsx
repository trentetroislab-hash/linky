import { NavLink } from 'react-router-dom'
import { Home, Search, Ticket, User } from 'lucide-react'

const tabs = [
  { to: '/app/home', icon: Home, label: 'Accueil' },
  { to: '/app/search', icon: Search, label: 'Explorer' },
  { to: '/app/tickets', icon: Ticket, label: 'Billets' },
  { to: '/app/profile', icon: User, label: 'Profil' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
      <div className="glass-dark border-t border-white/06 mx-auto max-w-lg">
        <div className="flex">
          {tabs.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center gap-1 py-3 text-[10px] font-medium transition-colors ${
                  isActive ? 'text-accent' : 'text-white/40 hover:text-white/70'
                }`
              }
            >
              <Icon size={22} strokeWidth={isActive => (isActive ? 2.5 : 1.5)} />
              {label}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}
