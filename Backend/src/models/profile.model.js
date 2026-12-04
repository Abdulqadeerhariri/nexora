const mongoose = require('mongoose')

const profileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    profilePic: {
        type: String
    },
    profilePicFileId: {
        type: String
    },
    coverPic: {
        type: String
    },
    coverPicFileId: {
        type: String
    },
    bio: {
        type: String,
        default: '',
        trim: true,
        maxlength: 500
    }
})

const profileModel = mongoose.model('profile', profileSchema)

module.exports = profileModel