const Feedback = require('../models/Feedback');
const Issue = require('../models/Issue');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/feedback
const createFeedback = asyncHandler(async (req, res) => {
  const { issueId, rating, comment } = req.body;
  if (!issueId || !rating) {
    throw new ApiError(400, 'Issue ID and rating (1-5) are required.');
  }

  const numericRating = Number(rating);
  if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5.');
  }

  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  if (issue.reporter.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Only the citizen who submitted this complaint can rate it.');
  }

  if (issue.status !== 'Resolved') {
    throw new ApiError(400, 'Feedback can only be submitted once the complaint is Resolved.');
  }

  const existing = await Feedback.findOne({ issue: issue._id, user: req.user._id });
  let feedback;
  if (existing) {
    existing.rating = numericRating;
    existing.comment = comment ? String(comment).trim() : '';
    feedback = await existing.save();
  } else {
    feedback = await Feedback.create({
      issue: issue._id,
      user: req.user._id,
      rating: numericRating,
      comment: comment ? String(comment).trim() : '',
    });
  }

  const populated = await Feedback.findById(feedback._id).populate('user', 'name');

  res.status(201).json({
    success: true,
    message: 'Thank you for your feedback!',
    feedback: populated,
  });
});

// GET /api/feedback/:issueId
const getFeedbackForIssue = asyncHandler(async (req, res) => {
  const feedback = await Feedback.find({ issue: req.params.issueId })
    .populate('user', 'name')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    feedback,
  });
});

module.exports = {
  createFeedback,
  getFeedbackForIssue,
};
