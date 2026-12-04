const mongoose = require('mongoose')

const storySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        mediaUrl: {
            type: String,
            required: true
        },
        mediaFileId: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ['photo', 'video'],
            required: true
        },
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
    },
    { timestamps: true }
)

storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const storyModel = mongoose.model('story', storySchema)

module.exports = storyModel