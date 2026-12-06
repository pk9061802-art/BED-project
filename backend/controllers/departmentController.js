const Department = require('../models/Department');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ISSUE_CATEGORIES } = require('../config/constants');

// GET /api/departments
const getDepartments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.activeOnly === 'true') {
    filter.active = true;
  }

  const departments = await Department.find(filter).sort({ name: 1 });
  res.status(200).json({
    success: true,
    departments,
  });
});

// POST /api/departments (Admin only)
const createDepartment = asyncHandler(async (req, res) => {
  const { name, supportedCategories, description, active } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Department name is required.');
  }

  const categories = Array.isArray(supportedCategories)
    ? supportedCategories.filter((c) => ISSUE_CATEGORIES.includes(c))
    : [];

  const department = await Department.create({
    name: String(name).trim(),
    supportedCategories: categories,
    description: description ? String(description).trim() : '',
    active: active !== undefined ? Boolean(active) : true,
  });

  res.status(201).json({
    success: true,
    message: 'Department created successfully.',
    department,
  });
});

// PATCH /api/departments/:id (Admin only)
const updateDepartment = asyncHandler(async (req, res) => {
  const { name, supportedCategories, description, active } = req.body;
  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  if (name !== undefined && String(name).trim()) {
    department.name = String(name).trim();
  }
  if (Array.isArray(supportedCategories)) {
    department.supportedCategories = supportedCategories.filter((c) =>
      ISSUE_CATEGORIES.includes(c)
    );
  }
  if (description !== undefined) {
    department.description = String(description).trim();
  }
  if (active !== undefined) {
    department.active = Boolean(active);
  }

  await department.save();

  res.status(200).json({
    success: true,
    message: 'Department updated successfully.',
    department,
  });
});

module.exports = {
  getDepartments,
  createDepartment,
  updateDepartment,
};
