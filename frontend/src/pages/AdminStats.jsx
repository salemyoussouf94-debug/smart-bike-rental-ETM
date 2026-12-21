import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

const groups = [
  {
    title: 'Service overview',
    metrics: [
      ['total_riders', 'Registered riders'],
      ['total_stations', 'Stations'],
      ['total_bikes', 'Total bikes'],
    ],
  },
  {
    title: 'Bike availability',
    metrics: [
      ['available_bikes', 'Available bikes'],
      ['bikes_in_use', 'Bikes in use'],
      ['maintenance_bikes', 'Bikes in maintenance'],
    ],
  },
  {
    title: 'Rentals and ride metrics',
    metrics: [
      ['active_rentals', 'Active rentals'],
      ['completed_rentals', 'Completed rentals'],
      ['distance_km', 'Total ride distance', 'km', 3],
      ['co2_saved_g', 'Estimated CO₂ saved', 'g', 2],
      ['calories_burned', 'Estimated calories burned', 'kcal', 2],
    ],
  },
  {
    title: 'Problem reports',
    metrics: [
      ['total_reports', 'Total reports'],
      ['submitted_reports', 'Submitted reports'],
    ],
  },
  {
    title: 'Demonstration billing',
    metrics: [
      ['collected_rental_payments', 'Collected rental payments', 'EGP', 2],
      ['outstanding_rental_amount', 'Outstanding rental charges', 'EGP', 2],
    ],
  },
]

const metrics = groups.flatMap(group => group.metrics)

function parseStats(stats) {
  if (!stats || typeof stats !== 'object') {
    throw new Error('Invalid statistics response')
  }

  return Object.fromEntries(metrics.map(([key]) => {
    const value = stats[key]
    if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && !value.trim()) ||
      !Number.isFinite(Number(value)) || Number(value) < 0) {
      throw new Error('Invalid statistic: ' + key)
    }
    return [key, Number(value)]
  }))
}

const linkStyle = {
  display: 'inline-block',
  background: '#B8812A',
  color: '#111',
  padding: '12px 18px',
  borderRadius: '8px',
  fontWeight: '600',
  textDecoration: 'none',
}

export default function AdminStats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [online, setOnline] = useState(navigator.onLine)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let controller

    function unavailable() {
      controller?.abort()
      setOnline(false)
      setStats(null)
      setLastUpdated(null)
      setLoading(false)
      setError('Statistics require an active connection.')
    }

    async function load() {
      controller?.abort()
      if (!navigator.onLine) {
        unavailable()
        return
      }
      setOnline(true)
      const request = new AbortController()
      controller = request
      setLoading(true)
      setError('')
      setStats(null)
      setLastUpdated(null)

      try {
        const { data, fromCache } = await api.get('/admin/stats', {
          signal: request.signal,
        })
        if (request.signal.aborted) return
        if (fromCache) throw new Error('Live statistics required')
        setStats(parseStats(data.stats))
        setLastUpdated(new Date().toLocaleString())
      } catch (err) {
        if (request.signal.aborted) return
        setStats(null)
        setError(err.response?.status === 403
          ? 'Only administrators can view these statistics.'
          : 'Could not load statistics. Check your connection and retry.')
      } finally {
        if (!request.signal.aborted) setLoading(false)
      }
    }

    window.addEventListener('online', load)
    window.addEventListener('offline', unavailable)
    load()

    return () => {
      controller?.abort()
      window.removeEventListener('online', load)
      window.removeEventListener('offline', unavailable)
    }
  }, [refresh])

  return (
    <main style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <header>
        <Link to="/stations" style={linkStyle}>← Back to Stations</Link>
        <h1 style={{ marginTop: '20px' }}>Admin Statistics</h1>
        <p>Live service totals from the rental database.</p>
      </header>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '24px',
      }}>
        <button
          type="button"
          disabled={loading || !online}
          onClick={() => setRefresh(value => value + 1)}
        >
          {loading ? 'Refreshing…' : 'Refresh Statistics'}
        </button>
        {lastUpdated && <small role="status">Last updated: {lastUpdated}</small>}
      </div>

      {loading && <p role="status">Loading statistics…</p>}
      {error && <p role="alert">{error}</p>}

      {stats && groups.map(group => (
        <section key={group.title} style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '12px' }}>{group.title}</h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
          }}>
            {group.metrics.map(([key, label, unit, decimals = 0]) => (
              <article key={key} style={{
                background: '#fff',
                padding: '18px',
                border: '1px solid #dedbd3',
                borderRadius: '12px',
                overflowWrap: 'anywhere',
              }}>
                <p style={{ margin: '0 0 8px' }}>{label}</p>
                <strong style={{ fontSize: '22px' }}>
                  {stats[key].toLocaleString('en-US', {
                    minimumFractionDigits: decimals,
                    maximumFractionDigits: decimals,
                  })}{unit ? ' ' + unit : ''}
                </strong>
              </article>
            ))}
          </div>
        </section>
      ))}

      <p style={{ fontSize: '13px' }}>
        Ride impact values are estimates. Billing totals are demonstration
        amounts, not real-money payment results.
      </p>
    </main>
  )
}
