
import { useEffect, useState } from 'react'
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

export default function Stations() {
  const { user, logout } = useAuth()
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadStations() {
      try {
        const { data } = await api.get('/stations', {
          signal: controller.signal,
        })

        if (!Array.isArray(data.stations)) {
          throw new Error('Invalid stations response')
        }

        setStations(data.stations)
      } catch (err) {
        if (controller.signal.aborted) return

        setError(
          err.response?.status === 403
            ? 'You do not have permission to view stations.'
            : 'Could not load stations. Please try refreshing the page.',
        )
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadStations()

    return () => controller.abort()
  }, [])

  const mappedStations = stations.filter(
    (station) =>
      station.latitude !== null &&
      station.longitude !== null &&
      Number.isFinite(Number(station.latitude)) &&
      Number.isFinite(Number(station.longitude)) &&
      Math.abs(Number(station.latitude)) <= 90 &&
      Math.abs(Number(station.longitude)) <= 180,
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

            </>
          )}

        </div>
      </header>

      {loading && <p role="status">Loading stations…</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && stations.length === 0 && (
        <p>No stations are available yet.</p>
      )}

      {!loading && positions.length > 0 && (
        <MapContainer
          bounds={positions}
          boundsOptions={{ padding: [30, 30], maxZoom: 15 }}
          style={{ height: '360px', width: '100%', margin: '24px 0' }}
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
                <Link to={`/bikes?station_id=${station.station_id}`}>
                  View available bikes
                </Link>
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
            <p>Available bikes: {station.available_bikes}</p>
            <p>Free return spaces: {station.free_slots}</p>

            <Link to={`/bikes?station_id=${station.station_id}`}>
              View available bikes
            </Link>
          </article>
        ))}
      </section>
    </main>
  )
}
