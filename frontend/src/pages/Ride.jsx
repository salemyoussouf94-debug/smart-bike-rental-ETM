import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import RideMap from '../components/RideMap'

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remaining = seconds % 60

  return [hours, minutes, remaining]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

export default function Ride() {
  const [rental, setRental] = useState(null)
  const [stations, setStations] = useState([])
  const [stationId, setStationId] = useState('')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [ending, setEnding] = useState(false)
  const [error, setError] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(() => Date.now())
  const [uncertain, setUncertain] = useState(false)
  const submitting = useRef(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadRide() {
      try {
        const historyResponse = await api.get('/rentals/history', {
          signal: controller.signal,
        })

        if (!Array.isArray(historyResponse.data.rentals)) {
          throw new Error('Invalid rental history')
        }

        const active = historyResponse.data.rentals.find(
          (item) => item.status === 'active',
        )

        setRental(active || null)

        if (active) {
          const stationsResponse = await api.get('/stations', {
            signal: controller.signal,
          })

          if (!Array.isArray(stationsResponse.data.stations)) {
            throw new Error('Invalid stations response')
          }

          setStations(stationsResponse.data.stations)
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Could not load your ride. Check your connection and refresh.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadRide()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    function updateConnection() {
      setOnline(navigator.onLine)
    }

    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)

    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  async function handleEndRide(event) {
    event.preventDefault()

    if (submitting.current || !rental || uncertain) return

    setError('')

    if (!navigator.onLine) {
      setError('Connect to the internet to end your ride.')
      return
    }

    const selectedStation = stations.find(
      (station) => String(station.station_id) === stationId,
    )

    if (!selectedStation || Number(selectedStation.free_slots) <= 0) {
      setError('Choose a return station with free space.')
      return
    }

    submitting.current = true
    setEnding(true)

    try {
      const { data } = await api.post(
        `/rentals/${rental.rental_id}/end`,
        { end_station_id: Number(stationId) },
      )

      if (data.rental?.status !== 'completed') {
        throw new Error('Unexpected completion response')
      }

      setSummary(data)
      setRental(null)
    } catch (err) {
      if (!err.response) {
        setUncertain(true)
        setError(
          'Could not confirm the return. Reconnect and refresh to check whether the ride ended before trying again.',
        )
      } else {
        const message =
          err.response.data?.error?.message ||
          err.response.data?.message

        setError(
          typeof message === 'string'
            ? message
            : 'Could not end the ride. Please try again.',
        )
      }
    } finally {
      submitting.current = false
      setEnding(false)
    }
  }

  const startedAt = rental ? Date.parse(rental.started_at) : NaN
  const elapsedSeconds = Number.isFinite(startedAt)
    ? Math.max(0, Math.floor((now - startedAt) / 1000))
    : 0

  return (
    <main>
      <Link to="/stations">← Back to stations</Link>
      <h1>Your ride</h1>

      {loading && <p role="status">Loading your ride…</p>}
      {error && <p role="alert">{error}</p>}

      {!online && (
        <p role="alert">
          You are offline. Connect to the internet to return your bike.
        </p>
      )}

      {!loading && !rental && !summary && !error && (
        <p>
          You have no active ride. <Link to="/bikes">Find a bike</Link>
        </p>
      )}

      {rental && (
        <section>
          <h2>Bike {rental.bike_id}</h2>
          <p>Rental number: {rental.rental_id}</p>
          <p>Started at: {new Date(rental.started_at).toLocaleString()}</p>
          <p>From: {rental.start_station_name}</p>
          <p>
            Elapsed time: <strong>{formatDuration(elapsedSeconds)}</strong>
          </p>

          <RideMap
            key={rental.rental_id}
            bikeId={rental.bike_id}
            tracking={online && !ending && !uncertain}
          />

          <form
            onSubmit={handleEndRide}
            style={{ maxWidth: '440px' }}
          >
            <label htmlFor="return-station">Return station</label>
            <select
              id="return-station"
              value={stationId}
              onChange={(event) => setStationId(event.target.value)}
              disabled={ending || uncertain}
              required
            >
              <option value="">Choose a station</option>
              {stations.map((station) => (
                <option
                  key={station.station_id}
                  value={station.station_id}
                  disabled={Number(station.free_slots) <= 0}
                >
                  {station.name} — {station.free_slots} free spaces
                </option>
              ))}
            </select>

            <p>Place the bike at your selected station before ending the ride.</p>

            <button
              type="submit"
              disabled={ending || !online || !stationId || uncertain}
            >
              {ending ? 'Ending ride…' : 'End ride'}
            </button>
          </form>
        </section>
      )}

      {summary && (
        <section role="status">
          <h2>Ride completed</h2>
          <p>Rental number: {summary.rental.rental_id}</p>
          <p>Distance: {summary.rental.distance_km} km</p>
          <p>Estimated CO₂ saved: {summary.rental.co2_saved_g} g</p>
          <p>Estimated calories burned: {summary.rental.calories_burned}</p>
          <p>
            Charge: {summary.billing?.charge?.total_amount ?? 'Not provided'}
          </p>
          <p>Payment status: {summary.billing?.payment_status}</p>
          <p>Wallet balance: {summary.billing?.wallet_balance}</p>
          {summary.billing?.reason && <p>{summary.billing.reason}</p>}
          <Link to="/stations">View stations</Link>
        </section>
      )}
    </main>
  )
}
