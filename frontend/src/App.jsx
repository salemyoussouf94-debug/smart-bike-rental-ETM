
import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import Stations from './pages/Stations'
import Bikes from './pages/Bikes'
import Unlock from './pages/Unlock'
import Ride from './pages/Ride'
import History from './pages/History'
import Profile from './pages/Profile'
import Reports from './pages/Reports'
import AdminReports from './pages/AdminReports'
import AdminStations from './pages/AdminStations'
import AdminBikes from './pages/AdminBikes'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/stations" element={<Stations />} />
        <Route path="/bikes" element={<Bikes />} />
      </Route>

      <Route element={<ProtectedRoute role="rider" />}>
        <Route path="/unlock/:bikeId" element={<Unlock />} />
        <Route path="/ride" element={<Ride />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/reports" element={<Reports />} />
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin/reports" element={<AdminReports />} />
        <Route path="/admin/stations" element={<AdminStations />} />
        <Route path="/admin/bikes" element={<AdminBikes />} />
      </Route>

      <Route path="*" element={<Navigate to="/stations" replace />} />
    </Routes>
  )
}
