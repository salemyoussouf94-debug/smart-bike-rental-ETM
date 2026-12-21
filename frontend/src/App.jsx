
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, Link } from 'react-router-dom'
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
import AdminStats from './pages/AdminStats'

function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState(null)

  useEffect(() => {
    function handlePrompt(event) {
      event.preventDefault()
      setPromptEvent(event)
    }
    function handleInstalled() {
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  if (!promptEvent) return null

  async function install() {
    const event = promptEvent
    setPromptEvent(null)
    try {
      await event.prompt()
      await event.userChoice
    } catch {
      // The browser may dismiss or invalidate the one-time prompt.
    }
  }

  return (
    <div style={{ padding: '12px 24px', textAlign: 'right' }}>
      <button type="button" onClick={install}>Install App</button>
    </div>
  )
}

function OfflineBanner({ online }) {
  if (online) return null

  return (
    <div
      role="status"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 9999,
        backgroundColor: '#B8812A',
        color: '#000',
        padding: '12px 16px',
        textAlign: 'center',
        fontWeight: 'bold',
        fontSize: '14px',
      }}
    >
      You are offline. Some features are unavailable.
      {' '}
      <Link
        to="/offline"
        style={{
          color: '#000',
          textDecoration: 'underline',
        }}
      >
        Learn more
      </Link>
    </div>
  )
}

function OfflinePage({ online }) {
  return (
    <main
      style={{
        minHeight: '80vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          background: '#fff',
          padding: '24px',
          borderRadius: '12px',
          maxWidth: '420px',
          width: '100%',
          textAlign: 'center',
          border: '1px solid #ddd',
        }}
      >
        <h1>
          {online ? 'Connection restored' : 'You are offline'}
        </h1>

        <p>
          {online
            ? 'Your network connection is available again.'
            : 'Smart Bike Rental is currently running without a network connection.'}
        </p>

        <p>
          Starting and ending rentals, payments,
          submitting reports and live updates require
          a connection to the server.
        </p>

        <p>
          Please check your connection and try again.
        </p>

        <button
          onClick={() => window.location.reload()}
          style={{
            background: '#B8812A',
            color: '#000',
            border: 'none',
            borderRadius: '6px',
            padding: '12px 20px',
            fontWeight: 'bold',
            cursor: 'pointer',
            width: '100%',
            marginBottom: '15px',
          }}
        >
          Retry Connection
        </button>

        <Link
          to="/stations"
          style={{ color: '#8A611F' }}
        >
          Back to Stations
        </Link>
      </div>
    </main>
  )
}

export default function App() {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <>
      <OfflineBanner online={online} />
      <InstallAppButton />

      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/offline"
          element={<OfflinePage online={online} />}
        />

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
          <Route path="/report" element={<Reports />} />
        </Route>

        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/stations" element={<AdminStations />} />
          <Route path="/admin/bikes" element={<AdminBikes />} />
          <Route path="/admin/stats" element={<AdminStats />} />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/stations" replace />}
        />
      </Routes>
    </>
  )
}
