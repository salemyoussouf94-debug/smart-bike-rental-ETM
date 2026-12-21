import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

const CACHE_KEY = 'smartbike_stations_cache'

function readCache() {
  try {
    const cached = JSON.parse(
      localStorage.getItem(CACHE_KEY)
    )

    if (Array.isArray(cached?.stations)) {
      return cached
    }
  } catch {
    // Ignore unavailable or invalid cache.
  }

  return null
}

export default function Stations() {
  const { user, logout } = useAuth()

  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [cached, setCached] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  const loadStations = useCallback(async (signal) => {
    setLoading(true)
    setError('')

    try {
      const { data, fromCache, cachedAt } = await api.get('/stations', {
        signal,
      })

      if (signal?.aborted) return

      if (!Array.isArray(data.stations)) {
        throw new Error('Invalid stations response')
      }

      const updatedAt = new Date(cachedAt ?? Date.now()).toISOString()

      setStations(data.stations)
      setLastUpdated(updatedAt)
      setCached(Boolean(fromCache))

      if (fromCache) {
        setError('Live station data is unavailable. Showing previously saved information.')
        return
      }

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            stations: data.stations,
            updatedAt,
          })
        )
      } catch {
        // Live data remains usable if caching fails.
      }
    } catch (err) {
      if (signal?.aborted) return

      if (
        err.response?.status === 401 ||
        err.response?.status === 403
      ) {
        setStations([])
        setCached(false)
        setLastUpdated(null)

        setError(
          'You do not have permission to view stations.'
        )

        return
      }

      const saved = readCache()

      if (saved && !err.response) {
        setStations(saved.stations)
        setLastUpdated(saved.updatedAt)
        setCached(true)

        setError(
          'Live station data is unavailable. Showing previously saved information.'
        )
      } else {
        setStations([])
        setCached(false)
        setLastUpdated(null)

        setError(
          'Could not load stations. Please try refreshing the page.'
        )
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    let controller

    function refresh() {
      controller?.abort()
      controller = new AbortController()

      loadStations(controller.signal)
    }

    function handleOnline() {
      setOnline(true)
      refresh()
    }

    function handleOffline() {
      controller?.abort()
      setOnline(false)
      setLoading(false)

      const saved = readCache()

      if (saved) {
        setStations(saved.stations)
        setLastUpdated(saved.updatedAt)
        setCached(true)
      }
    }

    refresh()

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('smartbike-refresh-stations', refresh)

    return () => {
      controller?.abort()

      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener(
        'smartbike-refresh-stations',
        refresh
      )
    }
  }, [loadStations])

  const liveAvailability =
    online && !cached && !loading && !error

  const mappedStations = stations.filter(
    (station) =>
      station.latitude != null &&
      station.longitude != null &&
      Number.isFinite(Number(station.latitude)) &&
      Number.isFinite(Number(station.longitude)) &&
      Math.abs(Number(station.latitude)) <= 90 &&
      Math.abs(Number(station.longitude)) <= 180
  )

  const positions = mappedStations.map((station) => [
    Number(station.latitude),
    Number(station.longitude),
  ])

  const navigationStyle = {
    background: '#B8812A',
    color: '#111111',
    padding: '12px 18px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontWeight: '600',
  }

  function bikeLink(stationId) {
    if (!liveAvailability) {
      return (
        <span style={{ color: '#92400e' }}>
          Live bike availability unavailable.
        </span>
      )
    }

    return (
      <Link to={`/bikes?station_id=${stationId}`}>
        View available bikes
      </Link>
    )
  }

  return (
    <main>
      <header>
        <h1>Bike stations</h1>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <button type="button" onClick={logout}>
            Log out
          </button>

          {user?.role === 'rider' && (
            <>
              <Link
                to="/history"
                style={navigationStyle}
              >
                Ride History & Billing
              </Link>

              <Link
                to="/profile"
                style={navigationStyle}
              >
                My Profile
              </Link>

              <Link
                to="/reports"
                style={navigationStyle}
              >
                Report a Problem
              </Link>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <Link
                to="/admin/reports"
                style={navigationStyle}
              >
                Manage Reports
              </Link>

              <Link
                to="/admin/stations"
                style={navigationStyle}
              >
                Manage Stations
              </Link>

              <Link
                to="/admin/bikes"
                style={navigationStyle}
              >
                Manage Bikes
              </Link>

              <Link
                to="/admin/stats"
                style={navigationStyle}
              >
                Admin Statistics
              </Link>
            </>
          )}
        </div>
      </header>

      <section
        style={{
          marginTop: '20px',
          padding: '16px',
          background: '#ffffff',
          border: '1px solid #dedbd3',
          borderRadius: '12px',
        }}
      >
        <p
          role="status"
          style={{
            fontWeight: '600',
            color: liveAvailability
              ? '#15803d'
              : '#b45309',
          }}
        >
          {!online
            ? 'Offline'
            : loading
              ? 'Connecting...'
              : cached || error
                ? 'Live data unavailable'
                : 'Online — Live data'}
        </p>

        {lastUpdated && (
          <p style={{ fontSize: '13px' }}>
            Last updated:{' '}
            {new Date(lastUpdated).toLocaleString()}
          </p>
        )}

        <button
          type="button"
          disabled={loading || !online}
          onClick={() =>
            window.dispatchEvent(
              new Event('smartbike-refresh-stations')
            )
          }
        >
          {loading ? 'Refreshing...' : 'Refresh Stations'}
        </button>
      </section>

      {(!online || cached) && (
        <div
          role="alert"
          style={{
            background: '#fef3c7',
            border: '1px solid #f59e0b',
            color: '#92400e',
            padding: '16px',
            borderRadius: '10px',
            marginTop: '16px',
          }}
        >
          <strong>Live availability unavailable</strong>

          <p>
            Saved station information may be outdated.
            Bike availability and return spaces are not
            guaranteed until live data is restored.
          </p>

          <p>
            An active connection is required to start
            or complete a rental.
          </p>
        </div>
      )}

      {loading && (
        <p role="status">Loading stations...</p>
      )}

      {error && (
        <p
          role="alert"
          style={{ color: '#dc2626' }}
        >
          {error}
        </p>
      )}

      {!loading && !error && stations.length === 0 && (
        <p>No stations are available yet.</p>
      )}

      {positions.length > 0 && (
        <MapContainer
          bounds={positions}
          boundsOptions={{
            padding: [30, 30],
            maxZoom: 15,
          }}
          style={{
            height: '360px',
            width: '100%',
            margin: '24px 0',
          }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {mappedStations.map((station) => (
            <CircleMarker
              key={station.station_id}
              center={[
                Number(station.latitude),
                Number(station.longitude),
              ]}
              radius={10}
              pathOptions={{
                color: '#111111',
                fillColor: '#B8812A',
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>{station.name}</strong>

                <br />

                Available bikes: {station.available_bikes}

                <br />

                Free return spaces: {station.free_slots}

                <br />

                {!liveAvailability && (
                  <>
                    <strong>Not verified live</strong>
                    <br />
                  </>
                )}

                {bikeLink(station.station_id)}
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      )}

      <section aria-label="Station list">
        {stations.map((station) => (
          <article
            key={station.station_id}
            style={{
              background: 'white',
              padding: '20px',
              marginBottom: '16px',
              border: '1px solid #dedbd3',
              borderRadius: '12px',
            }}
          >
            <h2>{station.name}</h2>

            <p>Type: {station.station_type}</p>

            <p>Capacity: {station.capacity}</p>

            <p>
              Available bikes: {station.available_bikes}
            </p>

            <p>
              Free return spaces: {station.free_slots}
            </p>

            {!liveAvailability && (
              <p style={{ color: '#b45309' }}>
                Availability is not verified live.
              </p>
            )}

            {bikeLink(station.station_id)}
          </article>
        ))}
      </section>
    </main>
  )
}