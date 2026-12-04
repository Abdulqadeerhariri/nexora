const userModel = require('../models/user.model')
const sessionModel = require('../models/session.model')
const profileModel = require('../models/profile.model')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { sendEmail } = require('../service/email.service')
const otpModel = require('../models/otp.model')
const { generateOTP, getOTPHtml } = require('../utils/utils')
const crypto = require('crypto')

async function getUserPayload(user) {
    const profile = await profileModel.findOne({ user: user._id }).select('profilePic bio')

    return {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        verify: user.verify,
        profilePic: profile?.profilePic || null,
        bio: profile?.bio || '',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    }
}

const OTP_EXPIRY_MS = 3 * 60 * 1000

async function createLoginSession(req, res, user) {
    const refreshToken = jwt.sign({
        id: user._id
    }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    })

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10)
    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers["user-agent"]
    })

    const accessToken = jwt.sign({
        id: user._id,
        sessionId: session._id
    }, process.env.JWT_SECRET, {
        expiresIn: "15m"
    })

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    res.cookie("token", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
    })

    return accessToken
}

async function registerUser(req, res) {
    const { fullName, email, password } = req.body || {};

    // 1. Validate required fields
    if (
        typeof fullName !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !fullName.trim() ||
        !email.trim() ||
        !password
    ) {
        return res.status(400).json({
            message: 'Full name, email, and password are required.'
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            message: 'Password must be at least 8 characters long.'
        });
    }

    const isAlreadyRegistered = await userModel.findOne({
        $or: [
            { email }
        ]
    })

    if (isAlreadyRegistered) {
        return res.status(401).json({
            message: "user already exist with this email, please try differend"
        })
    }

    const hash = await bcrypt.hash(password, 10)
    const user = await userModel.create({
        fullName,
        email,
        password: hash,
    })

    const otp = generateOTP();
    const otpHTML = getOTPHtml(otp);
    const otpHash = await bcrypt.hash(otp, 10)

    await otpModel.create({
        email,
        user: user._id,
        otpHash,
        purpose: 'EMAIL_VERIFICATION',
        expiresAt: new Date(Date.now() + OTP_EXPIRY_MS)
    })

    await sendEmail(email, "Verify your email", `Your OTP is ${otp}`, otpHTML)

    res.status(201).json({
        message: "user created successfully",
        user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            verify: user.verify,
            profilePic: null
        }
    })

}

async function loginUser(req, res) {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(401).json({
            message: "email and password are required"
        })
    }


    const user = await userModel.findOne({ email })

    if (!user) {
        return res.status(401).json({
            message: "Invalid email address"
        })
    }

    if (!user.verify) {
        return res.status(401).json({
            message: "email is not verified yet, Please verify your email first"
        })
    }

    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.password
    );
    if (!isPasswordCorrect) {
        return res.status(401).json({
            message: "Invalid password, Please try again"
        })
    }

    const accessToken = await createLoginSession(req, res, user)

    res.status(200).json({
        message: "user login successfully",
        user: await getUserPayload(user),
        accessToken
    })
}

async function googleAuthCallback(req, res) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

    try {
        if (!req.user) {
            return res.redirect(`${frontendUrl}/login?error=google_auth_failed`)
        }

        await createLoginSession(req, res, req.user)
        return res.redirect(`${frontendUrl}/`)
    } catch (error) {
        console.error('Google login error:', error.message)
        return res.redirect(`${frontendUrl}/login?error=google_auth_failed`)
    }
}

async function getMe(req, res) {
    const user = req.user

    return res.status(200).json({
        message: "user fetched successfully",
        user: await getUserPayload(user)
    })
}

async function refreshToken(req, res) {
    const refreshToken = req.cookies?.refreshToken

    if (!refreshToken || typeof refreshToken !== 'string') {
        return res.status(401).json({
            message: "refresh token not found"
        })
    }

    let decoded
    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_SECRET)
    } catch (error) {
        return res.status(401).json({
            message: "Invalid refresh token"
        })
    }

    const sessions = await sessionModel.find({
        user: decoded.id,
        revoked: false
    })

    let session = null
    for (const candidate of sessions) {
        if (await bcrypt.compare(refreshToken, candidate.refreshTokenHash)) {
            session = candidate
            break
        }
    }

    if (!session) {
        return res.status(401).json({
            message: "Invalid refresh token"
        })
    }

    const accessToken = jwt.sign({
        id: decoded.id,
        sessionId: session._id
    }, process.env.JWT_SECRET, {
        expiresIn: "15m"
    })

    const newRefreshToken = jwt.sign({
        id: decoded.id
    }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    })

    const newRefreshTokenHash = await bcrypt.hash(newRefreshToken, 10)

    session.refreshTokenHash = newRefreshTokenHash
    await session.save()

    res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    res.cookie("token", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 15 * 60 * 1000
    })

    res.status(200).json({
        message: "Access token refreshed successfully",
        accessToken
    })
}

async function logoutUser(req, res) {
    const refreshToken = req.cookies?.refreshToken
    if (!refreshToken) {
        return res.status(401).json({
            message: "refresh token not found"
        })
    }

    let decodedToken
    try {
        decodedToken = jwt.verify(refreshToken, process.env.JWT_SECRET)
    } catch (error) {
        res.clearCookie("refreshToken")
        return res.status(401).json({
            message: "Invalid refresh token"
        })
    }

    if (typeof decodedToken !== 'object' || typeof decodedToken.id !== 'string') {
        res.clearCookie("refreshToken")
        return res.status(401).json({
            message: "Invalid refresh token"
        })
    }

    const sessions = await sessionModel.find({
        user: decodedToken.id,
        revoked: false
    })

    let session = null
    for (const candidate of sessions) {
        if (await bcrypt.compare(refreshToken, candidate.refreshTokenHash)) {
            session = candidate
            break
        }
    }

    if (!session) {
        res.clearCookie("refreshToken")
        return res.status(401).json({
            message: "Invalid refresh token"
        })
    }

    session.revoked = true
    await session.save()
    res.clearCookie("refreshToken")
    res.clearCookie("token")

    res.status(200).json({
        message: "user logged out successfully"
    })
}

async function logoutAllUser(req, res) {
    await sessionModel.updateMany(
        { user: req.user._id, revoked: false },
        { $set: { revoked: true } }
    )

    res.clearCookie("refreshToken")
    res.clearCookie("token")
    res.status(200).json({
        message: "logged out from all device"
    })
}

async function verifyEmail(req, res) {
    const { email, otp } = req.body || {}

    if (typeof email !== 'string' || typeof otp !== 'string' || !email.trim() || !otp.trim()) {
        return res.status(400).json({
            message: 'Email and OTP are required.'
        })
    }

    const otpDocs = await otpModel.findOne({
        email: email.trim(),
        purpose: 'EMAIL_VERIFICATION'
    }).collation({ locale: 'en', strength: 2 }).sort({ createdAt: -1 })

    if (!otpDocs) {
        return res.status(400).json({
            message: "Invalid or expired OTP"
        })
    }

    if (!otpDocs.expiresAt || otpDocs.expiresAt <= new Date()) {
        await otpModel.deleteOne({ _id: otpDocs._id })
        return res.status(400).json({
            message: "OTP has expired. Please request a new code."
        })
    }

    if (!(await bcrypt.compare(otp, otpDocs.otpHash))) {
        return res.status(400).json({
            message: "Invalid OTP"
        })
    }

    const user = await userModel.findByIdAndUpdate(otpDocs.user, {
        verify: true
    }, {
        new: true
    })

    await otpModel.deleteMany({
        user: otpDocs.user
    })

    await createLoginSession(req, res, user)

    res.status(200).json({
        message: "Email verified successfully",
        user: await getUserPayload(user)
    })

}

async function resendOTP(req, res) {
    try {
        const { email } = req.body || {}

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                message: 'Email is required.'
            })
        }

        const normalizedEmail = email.trim()
        const user = await userModel.findOne({
            email: normalizedEmail
        }).collation({ locale: 'en', strength: 2 })

        if (!user || user.verify) {
            return res.status(200).json({
                message: 'If this email belongs to an unverified account, a new verification code will be sent.'
            })
        }

        const otp = generateOTP()
        const otpHash = await bcrypt.hash(otp, 10)

        await otpModel.deleteMany({
            user: user._id,
            purpose: 'EMAIL_VERIFICATION'
        })

        const otpRecord = await otpModel.create({
            email: user.email,
            user: user._id,
            otpHash,
            purpose: 'EMAIL_VERIFICATION',
            expiresAt: new Date(Date.now() + OTP_EXPIRY_MS)
        })

        try {
            await sendEmail(
                user.email,
                'Verify your email',
                `Your OTP is ${otp}`,
                getOTPHtml(otp)
            )
        } catch (emailError) {
            await otpModel.deleteOne({ _id: otpRecord._id })
            throw emailError
        }

        return res.status(200).json({
            message: 'If this email belongs to an unverified account, a new verification code will be sent.'
        })
    } catch (error) {
        console.error('Resend OTP error:', error.message)
        return res.status(500).json({
            message: 'Unable to resend the verification code. Please try again.'
        })
    }
}

async function forgotPassword(req, res) {
    try {
        const { email } = req.body || {}

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                message: "email is required"
            })
        }

        const user = await userModel.findOne({
            email: email.trim()
        }).collation({ locale: 'en', strength: 2 })

        if (!user) {
            return res.status(200).json({
                message: "If this email is registered, a reset code will be sent"
            })
        }

        const otp = generateOTP()
        const otpHash = await bcrypt.hash(otp, 10)

        await otpModel.deleteMany({
            user: user._id,
            purpose: 'PASSWORD_RESET'
        })

        const otpRecord = await otpModel.create({
            email: user.email,
            user: user._id,
            otpHash,
            purpose: 'PASSWORD_RESET',
            expiresAt: new Date(Date.now() + OTP_EXPIRY_MS)
        })

        try {
            const otpHtml = getOTPHtml(otp)
            await sendEmail(
                user.email,
                'NEXORA password reset',
                `Your password reset code is ${otp}.`,
                otpHtml
            )
        } catch (emailError) {
            await otpModel.deleteOne({ _id: otpRecord._id })
            throw emailError
        }

        return res.status(200).json({
            message: "If this email is registered, a reset code will be sent"
        })
    } catch (error) {
        console.error("Forgot password error ", error.message)
        return res.status(500).json({
            message: "Unable to process your request. Please try again."
        })
    }


}

async function verifyResetPasswordOTP(req, res) {
    try {
        const { email, otp } = req.body || {}

        if (
            typeof email !== 'string' ||
            typeof otp !== 'string' ||
            !email.trim() ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: 'Email and a valid 6-digit reset code are required.'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const otpRecord = await otpModel.findOne({
            email: normalizedEmail,
            purpose: 'PASSWORD_RESET'
        }).collation({ locale: 'en', strength: 2 }).sort({ createdAt: -1 })

        if (!otpRecord) {
            return res.status(400).json({
                message: 'Invalid or expired reset code. Please request a new code.'
            })
        }

        if (!otpRecord.expiresAt || otpRecord.expiresAt <= new Date()) {
            await otpModel.deleteOne({ _id: otpRecord._id })
            return res.status(400).json({
                message: 'The reset code has expired. Please request a new code.'
            })
        }

        if (otpRecord.attempts >= 5) {
            await otpModel.deleteOne({ _id: otpRecord._id })
            return res.status(429).json({
                message: 'Too many attempts. Please request a new code.'
            })
        }

        if (!(await bcrypt.compare(otp, otpRecord.otpHash))) {
            otpRecord.attempts += 1
            await otpRecord.save()
            return res.status(400).json({
                message: 'Invalid reset code.'
            })
        }

        const resetToken = crypto.randomBytes(32).toString('hex')
        otpRecord.resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex')
        await otpRecord.save()

        return res.status(200).json({
            message: 'Reset code verified successfully.',
            resetToken
        })
    } catch (error) {
        console.error('Reset OTP verification error:', error.message)
        return res.status(500).json({
            message: 'Unable to verify the reset code. Please try again.'
        })
    }
}

async function resetPassword(req, res) {
    try {
        const { email, resetToken, newPassword } = req.body || {}

        if (
            typeof email !== 'string' ||
            typeof resetToken !== 'string' ||
            typeof newPassword !== 'string' ||
            !email.trim() ||
            !/^[a-f\d]{64}$/i.test(resetToken)
        ) {
            return res.status(400).json({
                message: 'Email, verified reset code, and new password are required.'
            })
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters long.'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const otpRecord = await otpModel.findOne({
            email: normalizedEmail,
            purpose: 'PASSWORD_RESET'
        }).collation({ locale: 'en', strength: 2 }).sort({ createdAt: -1 })

        if (!otpRecord) {
            return res.status(400).json({
                message: 'Invalid or expired reset session. Please verify your code again.'
            })
        }

        if (!otpRecord.expiresAt || otpRecord.expiresAt <= new Date()) {
            await otpModel.deleteOne({ _id: otpRecord._id })

            return res.status(400).json({
                message: 'Reset session has expired. Please request a new code.'
            })
        }

        if (
            typeof otpRecord.resetTokenHash !== 'string' ||
            !/^[a-f\d]{64}$/i.test(otpRecord.resetTokenHash)
        ) {
            return res.status(400).json({
                message: 'Please verify your reset code before choosing a new password.'
            })
        }

        const suppliedTokenHash = crypto.createHash('sha256').update(resetToken).digest()
        const savedTokenHash = Buffer.from(otpRecord.resetTokenHash, 'hex')
        if (!crypto.timingSafeEqual(suppliedTokenHash, savedTokenHash)) {
            return res.status(400).json({
                message: 'Invalid or expired reset session. Please verify your code again.'
            })
        }

        const user = await userModel.findOne({
            _id: otpRecord.user,
            email: normalizedEmail
        }).collation({ locale: 'en', strength: 2 })

        if (!user) {
            await otpModel.deleteOne({ _id: otpRecord._id })

            return res.status(400).json({
                message: 'Unable to reset password for this account.'
            })
        }

        user.password = await bcrypt.hash(newPassword, 10)
        await user.save()

        await otpModel.deleteMany({
            user: otpRecord.user,
            purpose: 'PASSWORD_RESET'
        })

        return res.status(200).json({
            message: 'Password reset successfully. Please log in.'
        })

    } catch (error) {
        console.error('Reset password error:', error.message)

        return res.status(500).json({
            message: 'Unable to reset password. Please try again.'
        })
    }
}


module.exports = {
    registerUser,
    loginUser,
    googleAuthCallback,
    getMe,
    refreshToken,
    logoutUser,
    logoutAllUser,
    verifyEmail,
    resendOTP,
    forgotPassword,
    verifyResetPasswordOTP,
    resetPassword
}