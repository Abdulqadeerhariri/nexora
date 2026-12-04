const mongoose = require('mongoose')

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      default: null
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'post',
      default: null
    },
    reason: {
      type: String,
      enum: [
        'spam',
        'harassment',
        'inappropriate_content',
        'violence',
        'fake_account',
        'other'
      ],
      required: true
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved', 'rejected'],
      default: 'pending'
    }
  },
  { timestamps: true }
)

const reportModel = mongoose.model('report', reportSchema)

module.exports = reportModel