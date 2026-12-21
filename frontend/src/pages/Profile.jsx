
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState(null)
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [cached, setCached] = useState(false)

  useEffect(() => {
    let controller

    async function loadProfile() {
      controller?.abort()
      const request = new AbortController()
      controller = request
      setOnline(navigator.onLine)
      setLoading(true)
      setError('')
      try {
        const [profileResponse, statsResponse] = await Promise.all([
          api.get('/users/me', {
            signal: request.signal,
          }),
          api.get('/users/me/stats', {
            signal: request.signal,
          }),
        ])

        if (request.signal.aborted) return
        setCached(Boolean(profileResponse.fromCache || statsResponse.fromCache))
        const user = profileResponse.data.user

        setProfile(user)
        setStats(statsResponse.data.stats)
        setFullName(user.full_name || '')
        setPhoneNumber(user.phone_number || '')
      } catch (err) {
        if (request.signal.aborted) return

        setProfile(null)
        setStats(null)
        setError(
          err.response?.data?.message ||
          'Could not load your profile.'
        )
      } finally {
        if (!request.signal.aborted) {
          setLoading(false)
        }
      }
    }

    function handleOffline() {
      controller?.abort()
      setOnline(false)
      setCached(true)
      setLoading(false)
    }

    loadProfile()
    window.addEventListener('online', loadProfile)
    window.addEventListener('offline', handleOffline)
    return () => {
      controller?.abort()
      window.removeEventListener('online', loadProfile)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  async function saveProfile(event) {
    event.preventDefault()

    if (saving || !navigator.onLine || cached || loading) return

    setError('')
    setMessage('')

    const name = fullName.trim()
    const phone = phoneNumber.trim()

    if (name.length === 0 || name.length > 100) {
      setError('Full name must contain 1 to 100 characters.')
      return
    }

    if (phone.length > 30) {
      setError('Phone number cannot exceed 30 characters.')
      return
    }

    setSaving(true)

    try {
      const { data } = await api.patch('/users/me', {
        full_name: name,
        phone_number: phone || null,
      })

      setProfile(data.user)
      setFullName(data.user.full_name || '')
      setPhoneNumber(data.user.phone_number || '')

      setMessage('Profile updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  function resetForm() {
    setFullName(profile.full_name || '')
    setPhoneNumber(profile.phone_number || '')
    setError('')
    setMessage('')
  }

  function formatDate(value) {
    return value
      ? new Date(value).toLocaleDateString()
      : 'Unavailable'
  }

  function formatNumber(value, decimals = 2) {
    return Number(value ?? 0).toFixed(decimals)
  }

  const card = {
    border: '1px solid #dedbd3',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '16px',
    background: 'white',
  }

  const grid = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '16px',
  }

  const inputStyle = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px',
    marginTop: '8px',
    marginBottom: '16px',
    border: '1px solid #94a3b8',
    borderRadius: '8px',
  }

  const linkStyle = {
    display: 'inline-block',
    background: '#B8812A',
    color: '#111111',
    padding: '12px 18px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontWeight: '600',
  }

  return (
    <main
      style={{
        maxWidth: '1000px',
        margin: 'auto',
        padding: '24px',
      }}
    >
      <nav
        style={{
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <Link to="/stations" style={linkStyle}>
          ← Back to Stations
        </Link>

        <Link to="/history" style={linkStyle}>
          Ride History & Billing
        </Link>
      </nav>

      <h1>My Profile</h1>
      <p>Manage your personal information and view your ride statistics.</p>

      {(!online || cached) && <p role="status">Showing saved profile information when available. Editing requires a live connection.</p>}

      {loading && (
        <p role="status">Loading profile...</p>
      )}

      {error && (
        <p role="alert" style={{ color: '#dc2626' }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ color: '#16a34a' }}>
          {message}
        </p>
      )}

      {profile && (
        <>
          <section style={card}>
            <h2>Personal Information</h2>

            <div style={grid}>
              <div>
                <p>Full name</p>
                <strong>{profile.full_name}</strong>
              </div>

              <div>
                <p>Email address</p>
                <strong>{profile.email}</strong>
              </div>

              <div>
                <p>Phone number</p>
                <strong>
                  {profile.phone_number || 'Not provided'}
                </strong>
              </div>

              <div>
                <p>User ID</p>
                <strong>#{profile.user_id}</strong>
              </div>
            </div>
          </section>

          <section style={card}>
            <h2>Edit Profile</h2>

            <form onSubmit={saveProfile}>
              <label htmlFor="fullName">Full name</label>

              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(event) =>
                  setFullName(event.target.value)
                }
                maxLength={100}
                required
                disabled={saving || !online || cached || loading}
                style={inputStyle}
              />

              <label htmlFor="phoneNumber">
                Phone number
              </label>

              <input
                id="phoneNumber"
                type="tel"
                value={phoneNumber}
                onChange={(event) =>
                  setPhoneNumber(event.target.value)
                }
                maxLength={30}
                disabled={saving || !online || cached || loading}
                style={inputStyle}
              />

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <button type="submit" disabled={saving || !online || cached || loading}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving || !online || cached || loading}
                >
                  Reset
                </button>
              </div>
            </form>
          </section>

          <section style={card}>
            <h2>Account Information</h2>

            <div style={grid}>
              <div>
                <p>Account role</p>
                <strong>{profile.role}</strong>
              </div>

              <div>
                <p>GIU affiliation</p>
                <strong>
                  {profile.giu_affiliation || 'Not specified'}
                </strong>
              </div>

              <div>
                <p>Student discount verification</p>

                <strong
                  style={{
                    color: profile.student_discount_verified
                      ? '#16a34a'
                      : '#dc2626',
                  }}
                >
                  {profile.student_discount_verified
                    ? 'Verified'
                    : 'Not verified'}
                </strong>
              </div>

              <div>
                <p>Member since</p>
                <strong>
                  {formatDate(profile.created_at)}
                </strong>
              </div>
            </div>

            {profile.giu_affiliation === 'student' &&
              profile.student_discount_verified && (
                <p style={{ color: '#16a34a' }}>
                  You are eligible for the 10% student rental discount.
                </p>
              )}

            <p>
              <small>
                Email, role, affiliation and discount verification
                cannot be edited from this page.
              </small>
            </p>
          </section>
        </>
      )}

      {stats && (
        <section style={card}>
          <h2>My Ride Statistics</h2>

          <div style={grid}>
            <div>
              <p>Completed rides</p>
              <h2>{stats.completed_rentals}</h2>
            </div>

            <div>
              <p>Total distance</p>
              <h2>
                {formatNumber(stats.distance_km, 3)} km
              </h2>
            </div>

            <div>
              <p>Estimated CO₂ saved</p>
              <h2 style={{ color: '#16a34a' }}>
                {formatNumber(stats.co2_saved_g)} g
              </h2>
            </div>

            <div>
              <p>Estimated calories burned</p>
              <h2>
                {formatNumber(stats.calories_burned)} kcal
              </h2>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
