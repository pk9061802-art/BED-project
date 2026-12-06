const express = require('express');
const {
  getUsers,
  createStaff,
  updateUser,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/', getUsers);
router.post('/staff', createStaff);
router.patch('/:id', updateUser);

module.exports = router;
