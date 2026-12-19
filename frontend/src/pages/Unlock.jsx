import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api/client'
import QrScanner from '../components/QrScanner'

export default function Unlock() {
  const { bikeId } = useParams()
  const [qrPayload, setQrPayload] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rental, setRental] = useState(null)
  const submitting = useRef(false)

  const validBikeId = /^[1-9]\d*$/.test(bikeId || '')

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

  async function handleUnlock(event) {
    event.preventDefault()

    if (submitting.current || rental) return

    setError('')

    if (!navigator.onLine) {
      setError('You need an internet connection to unlock a bike.')
      return
    }

    if (!validBikeId || !qrPayload.trim()) {
      setError('Select a valid bike and enter its QR code.')
      return
    }

    submitting.current = true
    setLoading(true)

    try {
      const { data } = await api.post(`/bikes/${bikeId}/unlock`, {
        qr_payload: qrPayload.trim(),
      })

      if (!data.rental?.rental_id) {
        throw new Error('Unexpected unlock response')
      }

      setRental(data.rental)
    } catch (err) {
      const message =
        err.response?.data?.error?.message ||
        err.response?.data?.message

      setError(
        typeof message === 'string'
          ? message
          : err.response
            ? 'The bike could not be unlocked.'
            : 'Could not confirm the unlock. Check your rental history before trying again.',
      )
    } finally {
      submitting.current = false
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/bikes">← Back to bikes</Link>
        <h1>Unlock bike {bikeId}</h1>

        {!validBikeId ? (
          <p role="alert">
            Invalid bike ID. Choose a bike from the list.
          </p>
        ) : rental ? (
          <div role="status">
            <h2>Rental started</h2>
            <p>Rental number: {rental.rental_id}</p>
            <p>Bike: {bikeId}</p>
            <p>The backend has started your rental.</p>
            <Link to="/ride">Go to your ride</Link>
          </div>
        ) : (
          <form onSubmit={handleUnlock}>
            {!online && (
              <p role="alert">
                You are offline. Connect to the internet to unlock.
              </p>
            )}

            {online && !loading && (
              <QrScanner onScan={setQrPayload} />
            )}

            <label htmlFor="qr-payload">Bike QR code</label>
            <input
              id="qr-payload"
              value={qrPayload}
              onChange={(event) => setQrPayload(event.target.value)}
              placeholder="Enter the code printed on the bike"
              autoComplete="off"
              maxLength={500}
              disabled={loading}
              required
            />

            {error && <p role="alert">{error}</p>}

            <button
              type="submit"
              disabled={loading || !online}
            >
              {loading ? 'Unlocking…' : 'Unlock bike'}
            </button>
          </form>
        )}
      </section>
    </main>
  )
}