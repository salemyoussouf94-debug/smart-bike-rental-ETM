
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

const emptyForm = {
  name: '',
  latitude: '',
  longitude: '',
  capacity: '',
  station_type: 'campus',
}

export default function AdminStations() {
  const [stations, setStations] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadStations() {
    setLoading(true)
    setError('')

    try {
      const { data } = await api.get('/stations')

      if (!Array.isArray(data.stations)) {
        throw new Error('Invalid stations response')
      }

      setStations(data.stations)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not load stations.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStations()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting) return

    setError('')
    setSuccess('')

    const name = form.name.trim()
    const latitude = Number(form.latitude)
    const longitude = Number(form.longitude)
    const capacity = Number(form.capacity)

    if (!name || name.length > 100) {
      setError('Station name must contain 1 to 100 characters.')
      return
    }

    if (
      !form.latitude.trim() ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90
    ) {
      setError('Latitude must be between -90 and 90.')
      return
    }

    if (
      !form.longitude.trim() ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      setError('Longitude must be between -180 and 180.')
      return
    }

    if (
      !Number.isInteger(capacity) ||
      capacity <= 0 ||
      capacity > 2147483647
    ) {
      setError('Capacity must be a valid positive integer.')
      return
    }

    if (!['campus', 'monorail'].includes(form.station_type)) {
      setError('Please select a valid station type.')
      return
    }

    setSubmitting(true)

    try {
      const { data } = await api.post('/stations', {
        name,
        latitude,
        longitude,
        capacity,
        station_type: form.station_type,
      })

      setSuccess(
        `Station #${data.station.station_id} created successfully.`
      )

      setForm({ ...emptyForm })

      await loadStations()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not create station.'
      )
    } finally {
      setSubmitting(false)
    }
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
    marginBottom: '16px',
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

  const totalCapacity = stations.reduce(
    (sum, station) => sum + Number(station.capacity),
    0
  )

  const totalAvailable = stations.reduce(
    (sum, station) => sum + Number(station.available_bikes),
    0
  )

  const totalFreeSlots = stations.reduce(
    (sum, station) => sum + Number(station.free_slots),
    0
  )

  return (
    <main>
      <header>
        <h1>Manage Stations</h1>

        <Link to="/stations" style={buttonStyle}>
          Back to Stations
        </Link>
      </header>

      <section
        style={{
          ...cardStyle,
          marginTop: '24px',
        }}
      >
        <h2>Station Overview</h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '16px',
          }}
        >
          {[
            ['Total Stations', stations.length],
            ['Total Capacity', totalCapacity],
            ['Available Bikes', totalAvailable],
            ['Free Return Spaces', totalFreeSlots],
          ].map(([label, value]) => (
            <div
              key={label}
              style={{
                background: '#f5f3ed',
                padding: '20px',
                borderRadius: '10px',
              }}
            >
              <p>{label}</p>

              <h2 style={{ color: '#B8812A' }}>
                {loading ? '...' : value}
              </h2>
            </div>
          ))}
        </div>
      </section>

      <section style={cardStyle}>
        <h2>Create New Station</h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="name">Station name</label>

          <input
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter station name"
            maxLength={100}
            required
            style={inputStyle}
          />

          <label htmlFor="station_type">
            Station type
          </label>

          <select
            id="station_type"
            name="station_type"
            value={form.station_type}
            onChange={handleChange}
            style={inputStyle}
          >
            <option value="campus">Campus</option>
            <option value="monorail">Monorail</option>
          </select>

          <label htmlFor="latitude">Latitude</label>

          <input
            id="latitude"
            name="latitude"
            type="number"
            step="any"
            min="-90"
            max="90"
            value={form.latitude}
            onChange={handleChange}
            placeholder="30.001"
            required
            style={inputStyle}
          />

          <label htmlFor="longitude">Longitude</label>

          <input
            id="longitude"
            name="longitude"
            type="number"
            step="any"
            min="-180"
            max="180"
            value={form.longitude}
            onChange={handleChange}
            placeholder="31.701"
            required
            style={inputStyle}
          />

          <label htmlFor="capacity">
            Station capacity
          </label>

          <input
            id="capacity"
            name="capacity"
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={form.capacity}
            onChange={handleChange}
            placeholder="10"
            required
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={submitting}
            style={{
              ...buttonStyle,
              width: '100%',
              opacity: submitting ? 0.6 : 1,
            }}
          >
            {submitting
              ? 'Creating Station...'
              : 'Create Station'}
          </button>
        </form>

        {success && (
          <p role="status" style={{ color: '#166534' }}>
            {success}
          </p>
        )}

        {error && (
          <p role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </p>
        )}
      </section>

      <section aria-label="Existing stations">
        <header>
          <h2>Existing Stations ({stations.length})</h2>

          <button
            type="button"
            onClick={loadStations}
            disabled={loading || submitting}
            style={buttonStyle}
          >
            Refresh Stations
          </button>
        </header>

        {loading && (
          <p role="status">Loading stations...</p>
        )}

        {!loading && !error && stations.length === 0 && (
          <p>No stations found.</p>
        )}

        {!loading &&
          stations.map((station) => (
            <article
              key={station.station_id}
              style={{
                ...cardStyle,
                marginTop: '16px',
              }}
            >
              <h2>{station.name}</h2>

              <p>Station ID: {station.station_id}</p>
              <p>Type: {station.station_type}</p>
              <p>Latitude: {station.latitude}</p>
              <p>Longitude: {station.longitude}</p>
              <p>Capacity: {station.capacity}</p>
              <p>Parked bikes: {station.parked_bikes}</p>
              <p>Available bikes: {station.available_bikes}</p>
              <p>Free return spaces: {station.free_slots}</p>

              <p>
                Occupancy:{' '}
                {station.capacity > 0
                  ? Math.round(
                      (station.parked_bikes /
                        station.capacity) * 100
                    )
                  : 0}
                %
              </p>

              <progress
                value={station.parked_bikes}
                max={station.capacity || 1}
                style={{
                  width: '100%',
                  accentColor: '#B8812A',
                  height: '16px',
                }}
              />
            </article>
          ))}
      </section>
    </main>
  )
}
