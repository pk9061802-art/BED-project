const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Department = require('../models/Department');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { USER_ROLES } = require('../config/constants');

// GET /api/users (Admin only)
const getUsers = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role && USER_ROLES.includes(req.query.role)) {
    filter.role = req.query.role;
  }
  if (req.query.search && String(req.query.search).trim()) {
    const regex = new RegExp(
      String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .populate('department', 'name active')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    users: users.map((u) => u.toSafeObject()),
  });
});

// POST /api/users/staff (Admin creates staff account)
const createStaff = asyncHandler(async (req, res) => {
  const { name, email, password, departmentId, phone } = req.body;
  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (String(password).length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters long.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  let department = null;
  if (departmentId) {
    department = await Department.findById(departmentId);
    if (!department) {
      throw new ApiError(404, 'Selected department not found.');
    }
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  const staff = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'staff',
    department: department ? department._id : null,
    phone: phone ? String(phone).trim() : '',
  });

  const populated = await User.findById(staff._id).populate('department', 'name active');

  res.status(201).json({
    success: true,
    message: 'Staff account created successfully.',
    user: populated.toSafeObject(),
  });
});

// PATCH /api/users/:id (Admin updates user status or staff department)
const updateUser = asyncHandler(async (req, res) => {
  const { isActive, departmentId, name, phone } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.toString() === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, 'Administrators cannot deactivate their own account.');
  }

  if (isActive !== undefined) {
    user.isActive = Boolean(isActive);
  }
  if (name !== undefined && String(name).trim()) {
    user.name = String(name).trim();
  }
  if (phone !== undefined) {
    user.phone = String(phone).trim();
  }
  if (departmentId !== undefined) {
    if (departmentId === null || departmentId === '') {
      user.department = null;
    } else {
      const dept = await Department.findById(departmentId);
      if (!dept) throw new ApiError(404, 'Department not found.');
      user.department = dept._id;
    }
  }

  await user.save();
  const populated = await User.findById(user._id).populate('department', 'name active');

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    user: populated.toSafeObject(),
  });
});

module.exports = {
  getUsers,
  createStaff,
  updateUser,
};
