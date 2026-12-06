const express = require('express');
const {
  getPublicStats,
  getOverviewAnalytics,
  getCategoryAnalytics,
  getMonthlyAnalytics,
  getDepartmentAnalytics,
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public', getPublicStats);
router.get('/overview', protect, authorize('admin'), getOverviewAnalytics);
router.get('/categories', protect, authorize('admin'), getCategoryAnalytics);
router.get('/monthly', protect, authorize('admin'), getMonthlyAnalytics);
router.get('/departments', protect, authorize('admin'), getDepartmentAnalytics);

module.exports = router;
