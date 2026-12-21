import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/client'

export default function Bikes() {
  const [searchParams] = useSearchParams()
  const stationId = searchParams.get('station_id')
  const [bikes, setBikes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [cached, setCached] = useState(false)
  const [cachedAt, setCachedAt] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let controller

    async function loadBikes() {
      controller?.abort()
      const request = new AbortController()
      controller = request
      setOnline(navigator.onLine)
      setLoading(true)
      setBikes([])
      setCached(false)
      setCachedAt(null)
      setError('')
      try {
        const { data, fromCache, cachedAt } = await api.get('/bikes', {
          params: {
            status: 'available',
            ...(stationId ? { station_id: stationId } : {}),
          },
          signal: request.signal,
        })

        if (request.signal.aborted) return
        if (!Array.isArray(data.bikes)) {
          throw new Error('Invalid bikes response')
        }

        setBikes(data.bikes)
        setCached(Boolean(fromCache))
        setCachedAt(cachedAt ?? null)
        setError('')
      } catch {
        if (request.signal.aborted) return
        setError('Could not load bikes. Check your connection and try again.')
      } finally {
        if (!request.signal.aborted) setLoading(false)
      }
    }

    function handleOffline() {
      controller?.abort()
      setOnline(false)
      setLoading(false)
      setCached(true)
    }

    loadBikes()
    window.addEventListener('online', loadBikes)
    window.addEventListener('offline', handleOffline)
    return () => {
      controller?.abort()
      window.removeEventListener('online', loadBikes)
      window.removeEventListener('offline', handleOffline)
    }
  }, [stationId, refresh])

  const live = online && !loading && !cached && !error

  return (
    <main>
      <Link to="/stations">← Back to stations</Link>
      <h1>Available bikes</h1>

      {stationId && <p>Showing bikes at station {stationId}.</p>}
      <button type="button" disabled={loading} onClick={() => setRefresh(value => value + 1)}>
        Refresh Bikes
      </button>
      {(!online || cached) && (
        <p role="status">
          Showing saved information when available. Availability may be outdated;
          reconnect before unlocking a bike.
          {cachedAt && ' Last updated: ' + new Date(cachedAt).toLocaleString()}
        </p>
      )}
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
            {live ? (
              <Link to={`/unlock/${bike.bike_id}`}>Unlock this bike</Link>
            ) : <p>Unlocking requires verified live availability.</p>}
          </article>
        ))}
      </section>
    </main>
  )
}