const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  issue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be between 1 and 5'],
    max: [5, 'Rating must be between 1 and 5'],
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

feedbackSchema.index({ issue: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Feedback', feedbackSchema);
