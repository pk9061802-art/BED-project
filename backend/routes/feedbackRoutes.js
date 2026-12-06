const express = require('express');
const {
  createFeedback,
  getFeedbackForIssue,
} = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', protect, authorize('citizen'), createFeedback);
router.get('/:issueId', getFeedbackForIssue);

module.exports = router;
