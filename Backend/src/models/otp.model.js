const mongoose = require('mongoose')


const otpSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: [true, "username is required"]
    },
    email: {
        type: String,
        required: true
    },
    purpose: {
        type: String,
        enum: ['EMAIL_VERIFICATION', 'PASSWORD_RESET'],
        default: 'EMAIL_VERIFICATION',
        required: true
    },
    otpHash: {
        type: String,
        required: [true, "OTP hash is required"]
    },
    resetTokenHash: {
        type: String
    },
    expiresAt: {
        type: Date
    },
    attempts: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
})


const otpModel = mongoose.model('otp', otpSchema)

module.exports = otpModel