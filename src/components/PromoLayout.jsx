import { useEffect } from 'react'
import { useNavigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { PromoSideNav } from './SideNav'
import BottomNav from './BottomNav'

const PROMO_TABS = [
  { to: '/promo/dashboard', icon: '🎯', label: 'Missions' },
  { to: '/promo/contacts', icon: '📱', label: 'Contacts' },
  { to: '/promo/missions', icon: '📋', label: 'Historique' },
]

export default function PromoLayout() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && !user) navigate('/login')
  }, [user, loading])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen">
      <PromoSideNav />
      <div className="max-w-lg mx-auto md:ml-56">
        <Outlet />
      </div>
    </div>
  )
}
