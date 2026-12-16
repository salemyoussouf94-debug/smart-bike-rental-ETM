import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'

export default function Bikes() {
  const [searchParams] = useSearchParams()
  const stationId = searchParams.get('station_id')
  const [bikes, setBikes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadBikes() {
      try {
        const { data } = await api.get('/bikes', {
          params: {
            status: 'available',
            ...(stationId ? { station_id: stationId } : {}),
          },
          signal: controller.signal,
        })

        if (!Array.isArray(data.bikes)) {
          throw new Error('Invalid bikes response')
        }

        setBikes(data.bikes)
        setError('')
      } catch {
        if (controller.signal.aborted) return
        setError('Could not load bikes. Check your connection and try again.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadBikes()
    return () => controller.abort()
  }, [stationId])

  return (
    <main>
      <Link to="/stations">← Back to stations</Link>
      <h1>Available bikes</h1>

      {stationId && <p>Showing bikes at station {stationId}.</p>}
      {loading && <p role="status">Loading bikes…</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && bikes.length === 0 && (
        <p>No available bikes were found.</p>
      )}

      <section aria-label="Available bikes">
        {bikes.map((bike) => (
          <article
            key={bike.bike_id}
            style={{
              background: 'white',
              padding: '20px',
              margin: '16px 0',
              border: '1px solid #dedbd3',
              borderRadius: '12px',
            }}
          >
            <h2>Bike {bike.bike_id}</h2>
            <p>Station: {bike.station_name || bike.station_id}</p>
            <p>Status: {bike.status}</p>
            <Link to={`/unlock/${bike.bike_id}`}>
  Unlock this bike
</Link>
          </article>
        ))}
      </section>
    </main>
  )
}