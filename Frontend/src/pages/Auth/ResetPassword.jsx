import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import axios from 'axios'

function LockIllustration() {
  return (
    <div className="auth-step-icon auth-verify-icon" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <rect x="9" y="21" width="30" height="22" rx="5" />
        <path d="M15 21v-7a9 9 0 0 1 18 0v7" />
        <circle cx="24" cy="31" r="2" />
        <path d="M24 33v4" />
      </svg>
    </div>
  )
}

function ResetPassword() {
  const { state } = useLocation()
  const email = state?.email
  const resetToken = state?.resetToken
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isLoading) return

    if (password.length < 8) {
      setErrorMessage('Your password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage('The passwords do not match.')
      return
    }

    setErrorMessage('')
    setIsLoading(true)

    try {
      await axios.post(
        'http://localhost:3000/api/auth/reset-password',
        { email, resetToken, newPassword: password },
        { withCredentials: true }
      )
      setIsComplete(true)
    } catch (error) {
      console.error('Password reset error:', error.response?.data || error.message)
      setErrorMessage(
        error.response?.data?.message || 'Unable to reset your password. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  if (!email || !resetToken) {
    return (
      <div className="auth-form-screen auth-flow-screen">
        <div className="auth-heading">
          <span className="auth-heading-kicker">ACCOUNT RECOVERY</span>
          <h2>Reset session expired</h2>
          <p>Verify your reset code again to choose a new password.</p>
        </div>
        <Link className="auth-submit" to="/forgot-password">Request a new reset code</Link>
      </div>
    )
  }

  if (isComplete) {
    return (
      <div className="auth-form-screen auth-flow-screen">
        <LockIllustration />
        <div className="auth-heading">
          <span className="auth-heading-kicker">PASSWORD UPDATED</span>
          <h2>You’re all set</h2>
          <p>Your password has been changed. Sign in with your new password.</p>
        </div>
        <Link className="auth-back-link" to="/login">Back to sign in</Link>
      </div>
    )
  }

  return (
    <div className="auth-form-screen auth-flow-screen">
      <LockIllustration />
      <div className="auth-heading">
        <span className="auth-heading-kicker">CHOOSE A NEW PASSWORD</span>
        <h2>Reset your password</h2>
        <p>Choose a password with at least 8 characters.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>New password</span>
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label className="auth-field">
          <span>Confirm new password</span>
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </label>
        {errorMessage && <p className="text-red-600 font-bold" role="alert">{errorMessage}</p>}
        <button className="auth-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <span className="auth-submit-loader" /> : 'Save new password'}
        </button>
      </form>
    </div>
  )
}

export default ResetPassword
