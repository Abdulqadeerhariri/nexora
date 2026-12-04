import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { saveAccount } from '../../utils/account.js'
import axios from 'axios'
import { useAuth } from '../../context/useAuth.js'

function Login() {
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (isLoading) return

    setIsLoading(true)
    setErrorMessage('')

    const email = e.target.email.value
    const password = e.target.password.value

    try {
      const response = await axios.post(
        'http://localhost:3000/api/auth/login',
        {
          email,
          password,
        },
        {
          withCredentials: true,
        }
      )

      saveAccount({
        email: response.data.user.email,
        name: response.data.user.fullName,
      })
      setUser(response.data.user)
      navigate('/')
    } catch (error) {
      console.error('Login error:', error.response?.data || error.message)
      setErrorMessage(error.response?.data?.message || 'Unable to login. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const continueWithGoogle = () => {
    const apiUrl = import.meta.env.VITE_API_URL?.trim()

    if (import.meta.env.PROD && !apiUrl) {
      setErrorMessage('Google sign-in is not configured. Please contact the site administrator.')
      return
    }

    const backendUrl = (apiUrl || 'http://localhost:3000').replace(/\/+$/, '')
    window.location.href = `${backendUrl}/api/auth/google`
  }

  return (
    <div className="auth-form-screen">
      <div className="auth-heading">
        <span className="auth-heading-kicker">WELCOME BACK</span>
        <h2>Sign in to NEXORA</h2>
        <p>Pick up right where you left off.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Email address</span>
          <input type="email" name="email" placeholder="you@example.com" autoComplete="email" />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </label>
        <div className="auth-form-options">
          <label className="auth-checkbox">
            <input type="checkbox" name="remember" />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        {errorMessage && (
          <p role="alert" className="text-red-600 font-bold">
            {errorMessage}
          </p>
        )}
        <button className="auth-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <span className="auth-submit-loader" /> : 'Sign in'}
        </button>
      </form>

      <div className="auth-divider" aria-hidden="true">
        <span>or continue with</span>
      </div>
      <button className="auth-google-button" type="button" onClick={continueWithGoogle}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.05 46.98 31.9 46.98 24.55Z" />
          <path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z" transform="translate(1 0)" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.45-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -3)" />
        </svg>
        Continue with Google
      </button>

      <p className="auth-switch">
        New to NEXORA? <Link to="/signup">Create an account</Link>
      </p>
      <p className="auth-legal">
        By continuing, you agree to our <a href="#terms">Terms of Service</a> and{' '}
        <a href="#privacy">Privacy Policy</a>.
      </p>
    </div>
  )
}

export default Login
