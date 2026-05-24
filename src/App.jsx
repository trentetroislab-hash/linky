import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'

// Public pages
import FrontPage from './pages/FrontPage'
import EventPage from './pages/EventPage'
import Login from './pages/Login'

// App (guest)
import AppLayout from './components/AppLayout'
import AppHome from './pages/app/AppHome'
import Search from './pages/app/Search'
import Tickets from './pages/app/Tickets'
import Profile from './pages/app/Profile'

// Promo
import PromoLayout from './components/PromoLayout'
import PromoDashboard from './pages/promo/PromoDashboard'
import PromoContacts from './pages/promo/PromoContacts'
import PromoMissions from './pages/promo/PromoMissions'

// Orga
import OrgaLayout from './components/OrgaLayout'
import OrgaDashboard from './pages/orga/OrgaDashboard'
import OrgaEvents from './pages/orga/OrgaEvents'
import OrgaPromoteurs from './pages/orga/OrgaPromoteurs'
import OrgaAudience from './pages/orga/OrgaAudience'
import OrgaFinances from './pages/orga/OrgaFinances'

// Door
import DoorCheckIn from './pages/DoorCheckIn'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<FrontPage />} />
          <Route path="/event/:id" element={<EventPage />} />
          <Route path="/login" element={<Login />} />

          {/* App (guest) */}
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Navigate to="/app/home" replace />} />
            <Route path="home" element={<AppHome />} />
            <Route path="search" element={<Search />} />
            <Route path="tickets" element={<Tickets />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          {/* Promo */}
          <Route path="/promo" element={<PromoLayout />}>
            <Route index element={<Navigate to="/promo/dashboard" replace />} />
            <Route path="dashboard" element={<PromoDashboard />} />
            <Route path="contacts" element={<PromoContacts />} />
            <Route path="missions" element={<PromoMissions />} />
          </Route>

          {/* Orga */}
          <Route path="/orga" element={<OrgaLayout />}>
            <Route index element={<Navigate to="/orga/dashboard" replace />} />
            <Route path="dashboard" element={<OrgaDashboard />} />
            <Route path="events" element={<OrgaEvents />} />
            <Route path="promoteurs" element={<OrgaPromoteurs />} />
            <Route path="audience" element={<OrgaAudience />} />
            <Route path="finances" element={<OrgaFinances />} />
          </Route>

          {/* Door check-in */}
          <Route path="/door/:eventId" element={<DoorCheckIn />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
