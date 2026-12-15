import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'

function StationsPlaceholder() {
  const { user, logout } = useAuth()

  return (
    <main>
      <h1>Smart Bike Rental</h1>
      <p>You are logged in as {user.role}.</p>
      <p>The stations page will be added next.</p>
      <button onClick={logout}>Log out</button>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/stations" element={<StationsPlaceholder />} />
      </Route>

      <Route path="*" element={<Navigate to="/stations" replace />} />
    </Routes>
  )
}