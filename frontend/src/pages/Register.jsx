import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [affiliation, setAffiliation] = useState('student')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    return <Navigate to="/stations" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (
      password.length < 8 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setError('Use at least 8 characters and no more than 72 bytes.')
      return
    }

    setLoading(true)

    try {
      await api.post('/auth/register', {
        email: email.trim(),
        password,
        giu_affiliation: affiliation,
        ...(phone.trim() ? { phone_number: phone.trim() } : {}),
      })

      navigate('/login', {
        replace: true,
        state: { registered: true },
      })
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to the server. Check your connection.')
      } else if (err.response.status === 409) {
        setError('This email is already registered.')
      } else {
        const message = err.response.data?.message
        setError(
          typeof message === 'string'
            ? message
            : 'Registration failed. Check your details and try again.',
        )
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Smart Bike Rental</h1>
        <h2>Create an account</h2>

        <form onSubmit={handleSubmit}>
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <label htmlFor="register-phone">Phone number (optional)</label>
          <input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />

          <label htmlFor="affiliation">GIU affiliation</label>
          <select
            id="affiliation"
            value={affiliation}
            onChange={(event) => setAffiliation(event.target.value)}
          >
            <option value="student">Student</option>
            <option value="staff">Staff</option>
          </select>

          {error && <p role="alert">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p>
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </section>
    </main>
  )
}