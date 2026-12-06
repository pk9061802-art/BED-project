const express = require('express');
const {
  submitContactMessage,
  getContactMessages,
  markContactReviewed,
} = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', submitContactMessage);
router.get('/', protect, authorize('admin'), getContactMessages);
router.patch('/:id/reviewed', protect, authorize('admin'), markContactReviewed);

module.exports = router;
