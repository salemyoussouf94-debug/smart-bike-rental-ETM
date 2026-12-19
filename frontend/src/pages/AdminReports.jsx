
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [status, setStatus] = useState('')
  const [bikeId, setBikeId] = useState('')
  const [filters, setFilters] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadReports() {
      setLoading(true)
      setError('')

      try {
        const { data } = await api.get('/reports', {
          params: filters,
          signal: controller.signal,
        })

        if (!Array.isArray(data.reports)) {
          throw new Error('Invalid reports response')
        }

        setReports(data.reports)
      } catch (err) {
        if (controller.signal.aborted) return

        setError(
          err.response?.data?.message ||
          'Could not load reports. Please try again.'
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadReports()

    return () => controller.abort()
  }, [filters])

  function applyFilters(event) {
    event.preventDefault()

    const trimmedBikeId = bikeId.trim()

    if (
      trimmedBikeId &&
      (
        !/^[1-9]\d*$/.test(trimmedBikeId) ||
        Number(trimmedBikeId) > 2147483647
      )
    ) {
      setError('Please enter a valid positive bike ID.')
      return
    }

    const params = {}

    if (status) params.status = status
    if (trimmedBikeId) params.bike_id = trimmedBikeId

    setFilters(params)
  }

  function resetFilters() {
    setStatus('')
    setBikeId('')
    setFilters({})
  }

  const cardStyle = {
    background: 'white',
    padding: '24px',
    border: '1px solid #dedbd3',
    borderRadius: '12px',
    marginBottom: '20px',
  }

  const inputStyle = {
    padding: '12px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    font: 'inherit',
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '8px',
  }

  const buttonStyle = {
    background: '#B8812A',
    color: '#111111',
    padding: '12px 18px',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    cursor: 'pointer',
    textDecoration: 'none',
  }

  const statusColors = {
    submitted: '#92400e',
    reviewed: '#1d4ed8',
    resolved: '#166534',
  }

  return (
    <main>
      <header>
        <h1>Manage Reports</h1>

        <Link to="/stations" style={buttonStyle}>
          Back to Stations
        </Link>
      </header>

      <section style={{ ...cardStyle, marginTop: '24px' }}>
        <h2>Filter Reports</h2>

        <form onSubmit={applyFilters}>
          <div
            style={{
              display: 'flex',
              gap: '16px',
              flexWrap: 'wrap',
              marginBottom: '16px',
            }}
          >
            <div style={{ flex: '1 1 200px' }}>
              <label htmlFor="reportStatus">
                Report status
              </label>

              <select
                id="reportStatus"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value)
                }
                style={inputStyle}
              >
                <option value="">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="reviewed">Reviewed</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div style={{ flex: '1 1 200px' }}>
              <label htmlFor="filterBikeId">
                Bike ID
              </label>

              <input
                id="filterBikeId"
                type="text"
                inputMode="numeric"
                value={bikeId}
                onChange={(event) =>
                  setBikeId(event.target.value)
                }
                placeholder="All bikes"
                style={inputStyle}
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <button type="submit" style={buttonStyle}>
              Apply Filters
            </button>

            <button
              type="button"
              onClick={resetFilters}
              style={buttonStyle}
            >
              Reset Filters
            </button>

            <button
              type="button"
              onClick={() => setFilters({ ...filters })}
              style={buttonStyle}
            >
              Refresh
            </button>
          </div>
        </form>
      </section>

      {loading && (
        <p role="status">Loading reports...</p>
      )}

      {error && (
        <p role="alert" style={{ color: '#b91c1c' }}>
          {error}
        </p>
      )}

      {!loading && !error && (
        <section aria-label="Submitted reports">
          <h2>Reports ({reports.length})</h2>

          {reports.length === 0 && (
            <p>No reports found.</p>
          )}

          {reports.map((report) => (
            <article
              key={report.report_id}
              style={cardStyle}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <h3>Report #{report.report_id}</h3>

                <strong
                  style={{
                    color:
                      statusColors[report.status] ||
                      '#333',
                    textTransform: 'capitalize',
                  }}
                >
                  {report.status}
                </strong>
              </div>

              <p>Reporter: {report.reporter_email}</p>
              <p>User ID: {report.user_id}</p>
              <p>
                Bike ID: {report.bike_id ?? 'General report'}
              </p>

              <p>
                Submitted:{' '}
                {new Date(report.created_at).toLocaleString()}
              </p>

              <p>
                Reviewed by: {report.reviewed_by ?? 'Not reviewed'}
              </p>

              <h4>Problem description</h4>

              <p
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {report.description}
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}
