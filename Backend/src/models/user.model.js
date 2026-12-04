const mongoose = require('mongoose')


const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: [true, "name is required!"],
    },
    email: {
        type: String,
        required: [true, "email address is required!"],
    },
    password: {
        type: String,
        required: false,
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    verify: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
})


const userModel = mongoose.model('user', userSchema)

module.exports = userModel