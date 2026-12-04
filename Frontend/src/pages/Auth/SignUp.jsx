import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import axios from 'axios'
import { saveAccount } from '../../utils/account.js'



function SignUp() {

  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()


  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    const fullName = e.target.name.value;
    const email = e.target.email.value;
    const password = e.target.password.value

    try {
      const response = await axios.post(
        'http://localhost:3000/api/auth/register',
        {
          fullName,
          email,
          password
        },
        {
          withCredentials: true
        }
      )

      saveAccount({
        id: response.data.user._id,
        email: response.data.user.email,
        name: response.data.user.fullName
      })
      navigate('/verify-email')
    } catch (error) {
      setErrorMessage(error.response?.data?.message || 'Unable to sign in. Please try again.')
      console.error(
        'Registration error:',
        error.response?.data || error.message
      );
    } finally {
      setIsLoading(false)
    }

  }


  return (
    <div className="auth-form-screen">
      <div className="auth-heading">
        <span className="auth-heading-kicker">YOUR STORY STARTS HERE</span>
        <h2>Create your account</h2>
        <p>Join NEXORA and connect with your people.</p>
      </div>

      <form className="auth-form auth-signup-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          <span>Full name</span>
          <input type="text" name="name" placeholder="Your name" autoComplete="name" required />
        </label>
        <label className="auth-field">
          <span>Email address</span>
          <input type="email" name="email" placeholder="you@example.com" autoComplete="email" required />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <input type="password" name="password" placeholder="Create a password" autoComplete="new-password" required />
        </label>
        <label className="auth-checkbox auth-terms-check">
          <input type="checkbox" name="terms" />
          <span>I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</span>
        </label>
        {errorMessage &&
          <p role="alert" className='text-red-600 font-bold'>{errorMessage}</p>
        }
        <button className="auth-submit" type="submit" disabled={isLoading} aria-busy={isLoading}>
          {isLoading ? <span className="auth-submit-loader" aria-label="Creating account" /> : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="auth-legal">Your community is waiting. It only takes a moment to get started.</p>
    </div>
  )
}

export default SignUp
