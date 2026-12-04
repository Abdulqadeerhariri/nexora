const mongoose = require('mongoose')

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    type: {
      type: String,
      enum: ['photo', 'video'],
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
    caption: {
      type: String,
      trim: true,
      maxlength: 2200
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0
    },
    savesCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
)

const postModel = mongoose.model('post', postSchema)

module.exports = postModel