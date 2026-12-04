const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const userModel = require('../models/user.model')

const googleCallbackURL = process.env.GOOGLE_CALLBACK_URL ||
    (process.env.NODE_ENV === 'production'
        ? null
        : 'http://localhost:3000/api/auth/google/redirect')

if (!googleCallbackURL) {
    throw new Error('GOOGLE_CALLBACK_URL must be set to the registered Google OAuth callback URL in production.')
}

passport.use(
    new GoogleStrategy({
        callbackURL: googleCallbackURL,
        clientID: process.env.CLIENT_ID,
        clientSecret: process.env.CLIENT_SECRET
    }, async (accessToken, refreshToken, profile, done) => {
        try {
            const email = profile.emails?.[0]?.value
            if (!profile.id || !email) {
                return done(new Error('Google did not provide a user ID and email address.'))
            }

            let user = await userModel.findOne({ googleId: profile.id })
            if (!user) {
                user = await userModel.findOne({ email }).collation({ locale: 'en', strength: 2 })
                if (user?.googleId && user.googleId !== profile.id) {
                    return done(null, false)
                }

                if (user) {
                    user.googleId = profile.id
                    user.verify = true
                    await user.save()
                } else {
                    user = await userModel.create({
                        googleId: profile.id,
                        fullName: profile.displayName || email.split('@')[0],
                        email,
                        verify: true
                    })
                }
            }

            return done(null, user)
        } catch (error) {
            return done(error, null)
        }
    })
)

module.exports = passport