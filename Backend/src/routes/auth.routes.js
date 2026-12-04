const express = require('express')
const passport = require('passport')
const authController = require('../controller/auth.controller')
const { authUserMiddleware } = require('../middleware/auth.middleware')

const authRouter = express.Router()

// User authentication APIs
// POST APIs
authRouter.post('/register', authController.registerUser)
authRouter.post('/login', authController.loginUser)
authRouter.post('/forgot-password', authController.forgotPassword)
authRouter.post('/logout-all', authUserMiddleware, authController.logoutAllUser)
authRouter.post('/verify-email', authController.verifyEmail)
authRouter.post('/resend-otp', authController.resendOTP)
authRouter.post('/verify-reset-otp', authController.verifyResetPasswordOTP)
authRouter.post('/reset-password', authController.resetPassword)


// GET APIs
authRouter.get('/logout', authController.logoutUser)
authRouter.get('/refresh-token', authController.refreshToken)
authRouter.get('/get-me', authUserMiddleware, authController.getMe)
authRouter.get('/google', passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false
}))
authRouter.get(
    '/google/redirect',
    passport.authenticate('google', {
        session: false,
        failureRedirect: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/login?error=google_auth_failed`
    }),
    authController.googleAuthCallback
)

module.exports = authRouter