import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

function MailIllustration() {
  return (
    <div className="auth-step-icon" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <rect x="7" y="11" width="34" height="26" rx="6" />
        <path d="m9 15 15 11 15-11" />
        <path d="m16 22-7 8m23-8 7 8" />
      </svg>
    </div>
  )
}

function ForgotPassword() {
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState(location.state?.email || '')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isLoading) return

    const normalizedEmail = email.trim()
    if (!normalizedEmail) {
      setErrorMessage('Enter the email address linked to your account.')
      return
    }

    setErrorMessage('')
    setIsLoading(true)

    try {
      await axios.post(
        'http://localhost:3000/api/auth/forgot-password',
        { email: normalizedEmail },
        { withCredentials: true }
      )
      navigate('/verify-reset-otp', { state: { email: normalizedEmail } })
    } catch (error) {
      console.error('Forgot password request error:', error.response?.data || error.message)
      setErrorMessage(
        error.response?.data?.message || 'Unable to send a reset code. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-form-screen auth-flow-screen">
      <MailIllustration />
      <div className="auth-heading">
        <span className="auth-heading-kicker">ACCOUNT RECOVERY</span>
        <h2>Forgot your password?</h2>
        <p>No worries. Enter the email linked to your account and we’ll help you reset it.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Email address</span>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {errorMessage && <p className="text-red-600 font-bold" role="alert">{errorMessage}</p>}
        <button className="auth-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <span className="auth-submit-loader" /> : 'Send reset OTP'}
        </button>
      </form>

      <Link className="auth-back-link" to="/login"><span aria-hidden="true">←</span> Back to sign in</Link>
    </div>
  )
}

export default ForgotPassword
