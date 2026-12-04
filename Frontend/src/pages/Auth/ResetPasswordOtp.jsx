import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

const OTP_LENGTH = 6

function ResetPasswordOtp() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const email = state?.email
  const [code, setCode] = useState(Array(OTP_LENGTH).fill(''))
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const inputRefs = useRef([])

  const handleChange = (index, value) => {
    const digits = value.replace(/\D/g, '').slice(0, OTP_LENGTH - index)
    setCode((currentCode) => currentCode.map((currentDigit, currentIndex) => {
      if (currentIndex === index && digits.length === 0) return ''

      const digitIndex = currentIndex - index
      return digitIndex >= 0 && digitIndex < digits.length ? digits[digitIndex] : currentDigit
    }))

    if (digits.length > 0) {
      inputRefs.current[Math.min(index + digits.length, OTP_LENGTH - 1)]?.focus()
    }
  }

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      event.preventDefault()
      setCode((currentCode) => currentCode.map((digit, currentIndex) => (
        currentIndex === index - 1 ? '' : digit
      )))
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (event) => {
    event.preventDefault()
    const pastedCode = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH)

    if (!pastedCode) return

    setCode(Array.from({ length: OTP_LENGTH }, (_, index) => pastedCode[index] ?? ''))
    inputRefs.current[Math.min(pastedCode.length, OTP_LENGTH) - 1]?.focus()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isLoading) return

    const otp = code.join('')
    if (otp.length !== OTP_LENGTH) {
      setErrorMessage('Enter the complete 6-digit reset code.')
      return
    }

    setErrorMessage('')
    setIsLoading(true)

    try {
      const response = await axios.post(
        'http://localhost:3000/api/auth/verify-reset-otp',
        { email, otp },
        { withCredentials: true }
      )
      navigate('/reset-password', {
        state: { email, resetToken: response.data.resetToken }
      })
    } catch (error) {
      console.error('Reset OTP verification error:', error.response?.data || error.message)
      setErrorMessage(
        error.response?.data?.message || 'Unable to verify the reset code. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-form-screen auth-flow-screen">
      <div className="auth-step-icon auth-verify-icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none">
          <rect x="7" y="11" width="34" height="26" rx="6" />
          <path d="m9 15 15 11 15-11" />
          <circle cx="36" cy="34" r="8" />
          <path d="m32.5 34 2.3 2.3 4.3-4.6" />
        </svg>
      </div>
      <div className="auth-heading">
        <span className="auth-heading-kicker">VERIFY RESET CODE</span>
        <h2>Check your email</h2>
        <p>
          {email
            ? `If an account exists for ${email}, a 6-digit reset code was sent there.`
            : 'Your reset request is missing. Request a new code to continue.'}
        </p>
      </div>

      {email ? (
        <form onSubmit={handleSubmit}>
          <div className="auth-otp-inputs" role="group" aria-label="6-digit password reset code">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(element) => { inputRefs.current[index] = element }}
                aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                className="auth-otp-input"
                inputMode="numeric"
                maxLength={index === 0 ? OTP_LENGTH : 1}
                onChange={(event) => handleChange(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onPaste={handlePaste}
                type="text"
                value={digit}
              />
            ))}
          </div>
          {errorMessage && <p className="text-red-600 font-bold" role="alert">{errorMessage}</p>}
          <div className="auth-verification-tip">
            <button className="auth-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
              {isLoading ? <span className="auth-submit-loader" /> : 'Verify code'}
            </button>
          </div>
        </form>
      ) : null}

      <Link
        className="auth-back-link"
        to="/forgot-password"
        state={email ? { email } : undefined}
      >
        <span aria-hidden="true">←</span> {email ? 'Request a new code' : 'Start password recovery'}
      </Link>
    </div>
  )
}

export default ResetPasswordOtp
