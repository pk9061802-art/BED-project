const mongoose = require('mongoose');

const issueHistorySchema = new mongoose.Schema({
  issue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true,
    index: true,
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  oldStatus: {
    type: String,
    default: null,
  },
  newStatus: {
    type: String,
    required: true,
  },
  note: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: '',
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('IssueHistory', issueHistorySchema);
