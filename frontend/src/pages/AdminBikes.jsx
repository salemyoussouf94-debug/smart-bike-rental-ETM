
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

const buttonStyle = {
  background: '#B8812A',
  color: '#111',
  padding: '12px 20px',
  border: 'none',
  borderRadius: '8px',
  fontWeight: 'bold',
  cursor: 'pointer',
  textDecoration: 'none',
}

const cardStyle = {
  background: '#fff',
  border: '1px solid #ddd',
  borderRadius: '12px',
  padding: '24px',
  marginBottom: '20px',
}

const inputStyle = {
  width: '100%',
  padding: '12px',
  border: '1px solid #ccc',
  borderRadius: '8px',
  boxSizing: 'border-box',
  marginTop: '8px',
  marginBottom: '18px',
}

const statusColors = {
  available: '#198754',
  in_use: '#2563eb',
  maintenance: '#dc2626',
}

export default function AdminBikes() {
  const [bikes, setBikes] = useState([])
  const [stations, setStations] = useState([])
  const [stationId, setStationId] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [stationFilter, setStationFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updating, setUpdating] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [createdBike, setCreatedBike] = useState(null)

  function getError(err) {
    return (
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      'Something went wrong.'
    )
  }

  async function loadData() {
    setLoading(true)
    setError('')

    try {
      const [bikesResponse, stationsResponse] =
        await Promise.all([
          api.get('/bikes'),
          api.get('/stations'),
        ])

      setBikes(bikesResponse.data.bikes || [])
      setStations(stationsResponse.data.stations || [])
    } catch (err) {
      setError(getError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  async function createBike(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setCreatedBike(null)

    if (!stationId) {
      setError('Please select a station.')
      return
    }

    setSaving(true)

    try {
      const response = await api.post('/bikes', {
        station_id: Number(stationId),
      })

      setCreatedBike(response.data.bike)
      setSuccess('Bike created successfully.')
      setStationId('')
      await loadData()
    } catch (err) {
      setError(getError(err))
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(bikeId, status) {
    setError('')
    setSuccess('')
    setUpdating(bikeId)

    try {
      await api.patch(`/bikes/${bikeId}/status`, {
        status,
      })

      setSuccess(
        `Bike #${bikeId} status updated successfully.`
      )

      await loadData()
    } catch (err) {
      setError(getError(err))
    } finally {
      setUpdating(null)
    }
  }

  const filteredBikes = bikes.filter((bike) => {
    const matchesStatus =
      !statusFilter || bike.status === statusFilter

    const matchesStation =
      !stationFilter ||
      String(bike.station_id) === stationFilter

    return matchesStatus && matchesStation
  })

  const totalBikes = bikes.length

  const availableBikes = bikes.filter(
    (bike) => bike.status === 'available'
  ).length

  const inUseBikes = bikes.filter(
    (bike) => bike.status === 'in_use'
  ).length

  const maintenanceBikes = bikes.filter(
    (bike) => bike.status === 'maintenance'
  ).length

  const statistics = [
    {
      label: 'Total Bikes',
      value: totalBikes,
      color: '#B8812A',
    },
    {
      label: 'Available Bikes',
      value: availableBikes,
      color: '#198754',
    },
    {
      label: 'Bikes in Use',
      value: inUseBikes,
      color: '#2563eb',
    },
    {
      label: 'Under Maintenance',
      value: maintenanceBikes,
      color: '#dc2626',
    },
  ]

  return (
    <main
      style={{
        padding: '24px',
        minHeight: '100vh',
        background: '#f5f4ee',
        color: '#111',
      }}
    >
      <h1>Manage Bikes</h1>

      <Link to="/stations" style={buttonStyle}>
        Back to Stations
      </Link>

      <div style={{ marginTop: '24px' }}>
        {error && (
          <p
            role="alert"
            style={{
              background: '#f8d7da',
              color: '#842029',
              padding: '14px',
              borderRadius: '8px',
            }}
          >
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            style={{
              background: '#d1e7dd',
              color: '#146c43',
              padding: '14px',
              borderRadius: '8px',
            }}
          >
            {success}
          </p>
        )}

        {loading && <p>Loading bikes...</p>}
      </div>

      <section style={cardStyle}>
        <h2>Bike Overview</h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
          }}
        >
          {statistics.map((item) => (
            <div
              key={item.label}
              style={{
                background: '#f5f4ee',
                padding: '24px',
                borderRadius: '12px',
              }}
            >
              <p>{item.label}</p>

              <h2 style={{ color: item.color }}>
                {item.value}
              </h2>
            </div>
          ))}
        </div>
      </section>

      <section style={cardStyle}>
        <h2>Create New Bike</h2>

        <form onSubmit={createBike}>
          <label htmlFor="station">
            <strong>Select Station</strong>
          </label>

          <select
            id="station"
            value={stationId}
            onChange={(event) =>
              setStationId(event.target.value)
            }
            style={inputStyle}
            required
          >
            <option value="">
              Choose a station
            </option>

            {stations.map((station) => (
              <option
                key={station.station_id}
                value={station.station_id}
                disabled={Number(station.free_slots) <= 0}
              >
                {station.name} — {station.free_slots}{' '}
                free spaces
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={saving || loading}
            style={{
              ...buttonStyle,
              width: '100%',
            }}
          >
            {saving ? 'Creating Bike...' : 'Create Bike'}
          </button>
        </form>

        {createdBike && (
          <div
            style={{
              marginTop: '24px',
              padding: '24px',
              background: '#f5f4ee',
              borderRadius: '12px',
              textAlign: 'center',
            }}
          >
            <h2>Bike Created Successfully</h2>

            <p>Bike ID: {createdBike.bike_id}</p>

            <p>Status: {createdBike.status}</p>

            <p>Station ID: {createdBike.station_id}</p>

            {createdBike.qr_image && (
              <>
                <img
                  src={createdBike.qr_image}
                  alt={`QR code for bike ${createdBike.bike_id}`}
                  style={{
                    width: '200px',
                    maxWidth: '100%',
                    display: 'block',
                    margin: '20px auto',
                  }}
                />

                <a
                  href={createdBike.qr_image}
                  download={`bike-${createdBike.bike_id}-qr.png`}
                  style={{
                    ...buttonStyle,
                    display: 'inline-block',
                  }}
                >
                  Download QR Code
                </a>
              </>
            )}

            <p style={{ overflowWrap: 'anywhere' }}>
              QR Payload: {createdBike.qr_payload}
            </p>
          </div>
        )}
      </section>

      <section style={cardStyle}>
        <h2>Filter Bikes</h2>

        <label htmlFor="statusFilter">
          <strong>Bike Status</strong>
        </label>

        <select
          id="statusFilter"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
          style={inputStyle}
        >
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="in_use">In Use</option>
          <option value="maintenance">Maintenance</option>
        </select>

        <label htmlFor="stationFilter">
          <strong>Station</strong>
        </label>

        <select
          id="stationFilter"
          value={stationFilter}
          onChange={(event) =>
            setStationFilter(event.target.value)
          }
          style={inputStyle}
        >
          <option value="">All Stations</option>

          {stations.map((station) => (
            <option
              key={station.station_id}
              value={station.station_id}
            >
              {station.name}
            </option>
          ))}
        </select>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            style={buttonStyle}
            onClick={() => {
              setStatusFilter('')
              setStationFilter('')
            }}
          >
            Reset Filters
          </button>

          <button
            type="button"
            style={buttonStyle}
            onClick={loadData}
            disabled={loading || saving || updating !== null}
          >
            Refresh Bikes
          </button>
        </div>
      </section>

      <h2>Existing Bikes ({filteredBikes.length})</h2>

      {!loading && filteredBikes.length === 0 && (
        <p>No bikes match the selected filters.</p>
      )}

      {filteredBikes.map((bike) => (
        <article key={bike.bike_id} style={cardStyle}>
          <h2>Bike #{bike.bike_id}</h2>

          <p>
            Status:{' '}
            <strong
              style={{
                color: statusColors[bike.status],
              }}
            >
              {bike.status.replaceAll('_', ' ').toUpperCase()}
            </strong>
          </p>

          <p>
            Lock Status:{' '}
            <strong>
              {bike.is_locked ? 'Locked' : 'Unlocked'}
            </strong>
          </p>

          <p>
            Station: {bike.station_name || 'Not assigned'}
          </p>

          <p>
            Station ID: {bike.station_id ?? 'N/A'}
          </p>

          <p>
            Latitude: {bike.latitude ?? 'N/A'}
          </p>

          <p>
            Longitude: {bike.longitude ?? 'N/A'}
          </p>

          <p>
            Last Location Update:{' '}
            {bike.location_updated_at
              ? new Date(
                  bike.location_updated_at
                ).toLocaleString()
              : 'Not available'}
          </p>

          {bike.status === 'in_use' ? (
            <p
              style={{
                color: '#2563eb',
                fontWeight: 'bold',
              }}
            >
              Active rental — status cannot be changed.
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                marginTop: '20px',
              }}
            >
              {bike.status !== 'maintenance' && (
                <button
                  type="button"
                  disabled={updating !== null || loading || saving}
                  onClick={() =>
                    updateStatus(
                      bike.bike_id,
                      'maintenance'
                    )
                  }
                  style={{
                    ...buttonStyle,
                    background: '#dc2626',
                    color: '#fff',
                  }}
                >
                  {updating === bike.bike_id
                    ? 'Updating...'
                    : 'Set Maintenance'}
                </button>
              )}

              {bike.status !== 'available' && (
                <button
                  type="button"
                  disabled={
                    updating !== null ||
                    loading ||
                    saving ||
                    bike.station_id === null
                  }
                  onClick={() =>
                    updateStatus(
                      bike.bike_id,
                      'available'
                    )
                  }
                  style={{
                    ...buttonStyle,
                    background: '#198754',
                    color: '#fff',
                  }}
                >
                  {updating === bike.bike_id
                    ? 'Updating...'
                    : 'Set Available'}
                </button>
              )}
            </div>
          )}
        </article>
      ))}
    </main>
  )
}
