const express = require('express');
const {
  createIssue,
  getPublicIssues,
  getNearbyIssues,
  getIssues,
  getIssueById,
  trackIssueByTrackingId,
  updateIssueStatus,
  assignIssue,
  addProgressUpdate,
  resolveIssue,
  reviewResolution,
  reopenIssue,
  toggleSupportIssue,
} = require('../controllers/issueController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Public routes (must precede /:id)
router.get('/public', getPublicIssues);
router.get('/nearby', getNearbyIssues);
router.get('/track/:trackingId', trackIssueByTrackingId);

// Protected routes
router.post('/', protect, upload.array('photos', 5), createIssue);
router.get('/', protect, getIssues);
router.get('/:id', protect, getIssueById);

router.patch('/:id/status', protect, authorize('admin'), updateIssueStatus);
router.patch('/:id/assign', protect, authorize('admin'), assignIssue);
router.patch(
  '/:id/resolution-review',
  protect,
  authorize('admin'),
  reviewResolution
);

router.post(
  '/:id/progress',
  protect,
  authorize('staff', 'admin'),
  addProgressUpdate
);
router.post(
  '/:id/resolve',
  protect,
  authorize('staff', 'admin'),
  upload.array('photos', 5),
  resolveIssue
);

router.post('/:id/reopen', protect, authorize('citizen', 'admin'), reopenIssue);
router.post('/:id/support', protect, toggleSupportIssue);

module.exports = router;
