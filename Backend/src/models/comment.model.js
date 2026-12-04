const mongoose = require('mongoose')


const commentSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "post",
        required: true
    },
    text: {
        type: String,
        required: [true, 'Comment text is required.'],
        trim: true,
        maxlength: [2200, 'Comment cannot exceed 2200 characters.']
    }
}, {
    timestamps: true
})


const commentModel = mongoose.model('comment', commentSchema)

module.exports = commentModel