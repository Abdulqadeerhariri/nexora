import AuthLayout from './AuthLayout.jsx'
import EmailVerification from './EmailVerification.jsx'
import ForgotPassword from './ForgotPassword.jsx'
import Login from './Login.jsx'
import ResetPassword from './ResetPassword.jsx'
import ResetPasswordOtp from './ResetPasswordOtp.jsx'
import SignUp from './SignUp.jsx'

function AuthPage({ page }) {
  const screens = {
    Login: <Login />,
    'Sign Up': <SignUp />,
    'Forgot Password': <ForgotPassword />,
    'Email Verification': <EmailVerification />,
    'Verify Reset OTP': <ResetPasswordOtp />,
    'Reset Password': <ResetPassword />,
  }

  return <AuthLayout>{screens[page]}</AuthLayout>
}

export default AuthPage
