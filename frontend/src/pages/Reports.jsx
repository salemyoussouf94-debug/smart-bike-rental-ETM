
import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'

export default function Reports() {
  const [bikeId, setBikeId] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting) return

    setError('')
    setReport(null)

    const trimmedDescription = description.trim()
    const trimmedBikeId = bikeId.trim()

    if (
      trimmedDescription.length === 0 ||
      trimmedDescription.length > 5000
    ) {
      setError('Description must contain 1 to 5000 characters.')
      return
    }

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

    setSubmitting(true)

    try {
      const { data } = await api.post('/reports', {
        description: trimmedDescription,
        bike_id: trimmedBikeId
          ? Number(trimmedBikeId)
          : null,
      })

      setReport(data.report)
      setBikeId('')
      setDescription('')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (
          err.response?.status === 404
            ? 'Bike not found.'
            : 'Could not submit report. Please try again.'
        )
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
    width: '100%',
    boxSizing: 'border-box',
    padding: '12px',
    border: '1px solid #ccc',
    borderRadius: '8px',
    marginTop: '8px',
    marginBottom: '16px',
    font: 'inherit',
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

  return (
    <main>
      <header>
        <h1>Report a Problem</h1>

        <Link to="/stations" style={buttonStyle}>
          Back to Stations
        </Link>
      </header>

      <section style={{ ...cardStyle, marginTop: '24px' }}>
        <h2>Submit a Report</h2>

        <p>
          Report a damaged bike, technical problem,
          or another issue with the bike rental service.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="bikeId">
            Bike ID (optional)
          </label>

          <input
            id="bikeId"
            type="text"
            inputMode="numeric"
            value={bikeId}
            onChange={(event) =>
              setBikeId(event.target.value)
            }
            placeholder="Example: 5"
            disabled={submitting}
            style={inputStyle}
          />

          <label htmlFor="description">
            Problem description
          </label>

          <textarea
            id="description"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            placeholder="Describe the problem here..."
            rows={6}
            maxLength={5000}
            required
            disabled={submitting}
            style={inputStyle}
          />

          <p style={{ color: '#666', textAlign: 'right' }}>
            {description.length} / 5000 characters
          </p>

          <button
            type="submit"
            disabled={submitting}
            style={{
              ...buttonStyle,
              opacity: submitting ? 0.6 : 1,
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>

        {error && (
          <p role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </p>
        )}
      </section>

      {report && (
        <section
          role="status"
          style={{
            ...cardStyle,
            background: '#f0fdf4',
            borderColor: '#86efac',
          }}
        >
          <h2 style={{ color: '#166534' }}>
            Report submitted successfully
          </h2>

          <p>Report ID: #{report.report_id}</p>
          <p>Bike ID: {report.bike_id ?? 'General report'}</p>
          <p>Status: {report.status}</p>
          <p>Description: {report.description}</p>
          <p>
            Thank you for helping us improve the bike
            rental service.
          </p>
        </section>
      )}
    </main>
  )
}
