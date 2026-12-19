
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function History() {
  const [rentals, setRentals] = useState([])
  const [wallet, setWallet] = useState(null)
  const [amount, setAmount] = useState('10.00')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadData() {
    const [historyResponse, walletResponse] = await Promise.all([
      api.get('/rentals/history'),
      api.get('/wallets/me'),
    ])

    const history = historyResponse.data
    const walletData = walletResponse.data

    setRentals(
      Array.isArray(history) ? history : history.rentals
    )
    setWallet(walletData.wallet ?? walletData)
  }

  useEffect(() => {
    loadData()
      .catch((err) => {
        setError(
          err.response?.data?.message ||
          'Could not load ride history and wallet.'
        )
      })
      .finally(() => setLoading(false))
  }, [])

  async function topUp(event) {
    event.preventDefault()
    if (busy) return

    setError('')
    setMessage('')

    if (
      !/^(0|[1-9]\d{0,3})(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0 ||
      Number(amount) > 1000
    ) {
      setError('Enter a valid amount between 0.01 and 1000.')
      return
    }

    setBusy(true)

    try {
      await api.post('/wallets/me/demo-top-up', {
        amount,
      })

      setMessage('Demo wallet recharge successful.')
      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not recharge or refresh the wallet.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function payCharge(chargeId) {
    if (busy) return

    setBusy(true)
    setError('')
    setMessage('')

    try {
      await api.post(`/wallets/me/charges/${chargeId}/pay`)

      setMessage('Payment successful.')
      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not complete or refresh the payment.'
      )
    } finally {
      setBusy(false)
    }
  }

  function money(value) {
    return Number(value ?? 0).toFixed(2)
  }

  function formatDate(value) {
    return value
      ? new Date(value).toLocaleString()
      : 'Not completed'
  }

  const outstanding = wallet?.outstanding_charges ?? []
  const completed = rentals.filter(
    (rental) => rental.status === 'completed'
  )

  const totalDistance = completed.reduce(
    (sum, rental) => sum + Number(rental.distance_km || 0),
    0
  )

  const totalCO2 = completed.reduce(
    (sum, rental) => sum + Number(rental.co2_saved_g || 0),
    0
  )

  const totalCalories = completed.reduce(
    (sum, rental) => sum + Number(rental.calories_burned || 0),
    0
  )

  const totalOutstanding = outstanding.reduce(
    (sum, charge) => sum + Number(charge.total_amount),
    0
  )

  const card = {
    border: '1px solid #94a3b8',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '16px',
  }

  const grid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: '12px',
  }

  if (loading) {
    return <p>Loading ride history...</p>
  }

  return (
    <main style={{ maxWidth: '1000px', margin: 'auto', padding: '24px' }}>
      <Link
  to="/stations"
  style={{
    display: 'inline-block',
    background: '#B8812A',
    color: '#111111',
    padding: '12px 18px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontWeight: '600',
    marginBottom: '16px',
  }}
>
  ← Back to Stations
</Link>

<h1>Ride History & Billing</h1>
      <p>Manage your rides, wallet and outstanding payments.</p>

      {error && (
        <p role="alert" style={{ color: '#dc2626' }}>{error}</p>
      )}

      {message && (
        <p role="status" style={{ color: '#16a34a' }}>{message}</p>
      )}

      <section style={card}>
        <h2>My Wallet</h2>

        <div style={grid}>
          <div>
            <p>Available balance</p>
            <h2>{wallet ? `${money(wallet.balance)} EGP` : 'Unavailable'}</h2>
          </div>

          <div>
            <p>Outstanding payments</p>
            <h2>{wallet ? `${money(totalOutstanding)} EGP` : 'Unavailable'}</h2>
          </div>
        </div>

        <form onSubmit={topUp}>
          <h3>Demo Recharge</h3>

          <input
            type="number"
            min="0.01"
            max="1000"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={busy}
            required
            aria-label="Recharge amount"
            style={{ padding: '10px', marginRight: '10px', width: '130px' }}
          />

          <button type="submit" disabled={busy || !wallet}>
            {busy ? 'Processing...' : 'Recharge Wallet'}
          </button>

          <p>
            <small>Demo funds only. No real money is charged.</small>
          </p>
        </form>
      </section>

      <section style={card}>
        <h2>Outstanding Charges</h2>

        {!wallet ? (
          <p>Wallet information is unavailable.</p>
        ) : outstanding.length === 0 ? (
          <p>No outstanding charges.</p>
        ) : (
          outstanding.map((charge) => (
            <div key={charge.rental_charge_id} style={card}>
              <h3>Rental #{charge.rental_id}</h3>

              <p>Amount: {money(charge.total_amount)} EGP</p>
              <p>Created: {formatDate(charge.calculated_at)}</p>
              <p style={{ color: '#dc2626' }}>Status: Unpaid</p>

              <button
                disabled={
                  busy ||
                  Number(wallet.balance) < Number(charge.total_amount)
                }
                onClick={() => payCharge(charge.rental_charge_id)}
              >
                Pay Now
              </button>

              {Number(wallet.balance) < Number(charge.total_amount) && (
                <p>Recharge your wallet to pay this charge.</p>
              )}
            </div>
          ))
        )}
      </section>

      <section style={card}>
        <h2>Ride Statistics</h2>

        <div style={grid}>
          <div>
            <p>Completed rides</p>
            <h2>{completed.length}</h2>
          </div>

          <div>
            <p>Total distance</p>
            <h2>{totalDistance.toFixed(3)} km</h2>
          </div>

          <div>
            <p>Estimated CO₂ saved</p>
            <h2>{totalCO2.toFixed(2)} g</h2>
          </div>

          <div>
            <p>Estimated calories burned</p>
            <h2>{totalCalories.toFixed(2)} kcal</h2>
          </div>
        </div>
      </section>

      <section>
        <h2>Previous Rides</h2>

        {rentals.length === 0 ? (
          <p>No rides found.</p>
        ) : (
          rentals.map((rental) => {
            const charge = outstanding.find(
              (item) => item.rental_id === rental.rental_id
            )

            return (
              <article key={rental.rental_id} style={card}>
                <h3>Rental #{rental.rental_id}</h3>

                <p><strong>Bike:</strong> #{rental.bike_id}</p>
                <p><strong>From:</strong> {rental.start_station_name}</p>
                <p><strong>To:</strong> {rental.end_station_name || 'In progress'}</p>
                <p><strong>Started:</strong> {formatDate(rental.started_at)}</p>
                <p><strong>Ended:</strong> {formatDate(rental.ended_at)}</p>
                <p><strong>Status:</strong> {rental.status}</p>
                <p><strong>Distance:</strong> {Number(rental.distance_km || 0).toFixed(3)} km</p>
                <p><strong>CO₂ saved:</strong> {money(rental.co2_saved_g)} g</p>
                <p><strong>Calories:</strong> {money(rental.calories_burned)} kcal</p>

                {charge && (
                  <p style={{ color: '#dc2626' }}>
                    Outstanding payment: {money(charge.total_amount)} EGP
                  </p>
                )}
              </article>
            )
          })
        )}
      </section>
    </main>
  )
}
