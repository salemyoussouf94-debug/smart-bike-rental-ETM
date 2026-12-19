import { memo, useEffect, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import api from '../api/client'

const POLL_MS = 5000

function coordinate(value, limit) {
  // PostgreSQL may return decimal coordinates as strings.
  if (typeof value !== 'number' && typeof value !== 'string') return null
  if (typeof value === 'string' && !value.trim()) return null

  const number = Number(value)
  return Number.isFinite(number) && Math.abs(number) <= limit ? number : null
}

function FollowBike({ latitude, longitude }) {
  const map = useMap()

  useEffect(() => {
    map.panTo([latitude, longitude], { animate: false })
  }, [map, latitude, longitude])

  return null
}

function RideMap({ bikeId, tracking }) {
  const [location, setLocation] = useState(null)
  const [message, setMessage] = useState('Getting the bike’s location…')

  useEffect(() => {
    if (!tracking) return

    const controller = new AbortController()
    const { signal } = controller
    let timer

    async function readLocation() {
      try {
        const { data } = await api.get(`/bikes/${bikeId}/location`, { signal })
        if (signal.aborted) return

        const bike = data?.bike
        if (!bike || String(bike.bike_id) !== String(bikeId)) {
          throw new Error('Unexpected bike location response')
        }

        const latitude = coordinate(bike.latitude, 90)
        const longitude = coordinate(bike.longitude, 180)
        if (latitude === null || longitude === null) {
          setMessage('Waiting for valid GPS coordinates from the bike.')
          return
        }

        const timestamp = Date.parse(bike.location_updated_at)
        setLocation({
          position: [latitude, longitude],
          reportedAt: Number.isFinite(timestamp)
            ? new Date(timestamp).toLocaleString()
            : null,
        })
        setMessage('')
      } catch {
        if (!signal.aborted) {
          setMessage('Could not refresh the bike location. Retrying in 5 seconds.')
        }
      } finally {
        // Only one request runs at a time, even on a slow connection.
        if (!signal.aborted) timer = window.setTimeout(readLocation, POLL_MS)
      }
    }

    readLocation()

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [bikeId, tracking])

  const status = tracking ? message : 'Location updates paused.'

  return (
    <section
      aria-label="Bike location"
      style={{
        maxWidth: '680px',
        margin: '20px 0',
        background: 'white',
        border: '1px solid #dedbd3',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '14px 16px' }}>
        <h3 style={{ margin: 0, fontSize: '18px' }}>Bike location</h3>
        {status && <p role="status" style={{ margin: '6px 0 0' }}>{status}</p>}
        {location && (
          <p style={{ margin: '6px 0 0', fontSize: '14px' }}>
            Last known position · {location.position[0].toFixed(6)},{' '}
            {location.position[1].toFixed(6)}
            {location.reportedAt && (
              <><br />Reported at {location.reportedAt}</>
            )}
          </p>
        )}
      </div>

      {location && (
        <MapContainer
          center={location.position}
          zoom={17}
          scrollWheelZoom={false}
          style={{ height: 'clamp(220px, 32vh, 340px)', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FollowBike latitude={location.position[0]} longitude={location.position[1]} />
          <CircleMarker
            center={location.position}
            radius={10}
            pathOptions={{ color: '#111111', fillColor: '#B8812A', fillOpacity: 1 }}
          >
            <Popup>Bike {bikeId} · Last known position</Popup>
          </CircleMarker>
        </MapContainer>
      )}
    </section>
  )
}

// The parent updates its timer every second. The map only needs its own updates.
export default memo(RideMap)
