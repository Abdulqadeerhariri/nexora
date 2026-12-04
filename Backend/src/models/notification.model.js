const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    type: {
      type: String,
      enum: ['like', 'comment', 'follow', 'mention'],
      required: true
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'post',
      default: null
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'comment',
      default: null
    },
    message: {
      type: String,
      trim: true
    },
    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 })

module.exports = mongoose.model('Notification', notificationSchema)