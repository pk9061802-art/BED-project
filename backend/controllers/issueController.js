const Issue = require('../models/Issue');
const IssueHistory = require('../models/IssueHistory');
const Department = require('../models/Department');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateTrackingId } = require('../utils/trackingId');
const { uploadImages } = require('../services/uploadService');
const { createNotification } = require('../services/notificationService');
const {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
} = require('../config/constants');

const parseCoordinates = (reqBody) => {
  // Accept longitude/latitude directly, or location JSON string, or GeoJSON object
  let lng = reqBody.longitude !== undefined ? Number(reqBody.longitude) : undefined;
  let lat = reqBody.latitude !== undefined ? Number(reqBody.latitude) : undefined;

  if ((lng === undefined || lat === undefined) && reqBody.location) {
    const loc =
      typeof reqBody.location === 'string'
        ? JSON.parse(reqBody.location)
        : reqBody.location;
    if (Array.isArray(loc?.coordinates) && loc.coordinates.length === 2) {
      lng = Number(loc.coordinates[0]);
      lat = Number(loc.coordinates[1]);
    }
  }

  if (
    Number.isNaN(lng) ||
    Number.isNaN(lat) ||
    lng === undefined ||
    lat === undefined ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    throw new ApiError(
      400,
      'Valid latitude (-90..90) and longitude (-180..180) coordinates are required.'
    );
  }

  return [lng, lat];
};

const ensureUniqueTrackingId = async () => {
  for (let i = 0; i < 5; i += 1) {
    const candidate = generateTrackingId();
    const exists = await Issue.exists({ trackingId: candidate });
    if (!exists) return candidate;
  }
  return `${generateTrackingId()}-${Date.now().toString().slice(-4)}`;
};

const buildIssueFilter = (query) => {
  const filter = {};
  if (query.category && ISSUE_CATEGORIES.includes(query.category)) {
    filter.category = query.category;
  }
  if (query.status && ISSUE_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }
  if (query.priority && ISSUE_PRIORITIES.includes(query.priority)) {
    filter.priority = query.priority;
  }
  if (query.department) {
    filter.department = query.department;
  }
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { trackingId: regex },
      { description: regex },
      { 'location.address': regex },
      { 'location.area': regex },
    ];
  }
  return filter;
};

// POST /api/issues
const createIssue = asyncHandler(async (req, res) => {
  const { title, description, category, address, area } = req.body;

  if (!title || !description || !category || !address) {
    throw new ApiError(
      400,
      'Title, description, category, and address/area name are required.'
    );
  }

  if (!ISSUE_CATEGORIES.includes(category)) {
    throw new ApiError(400, 'Invalid complaint category selected.');
  }

  let coordinates;
  try {
    coordinates = parseCoordinates(req.body);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(400, 'Invalid location format provided.');
  }

  const uploadedPhotos = await uploadImages(req.files, 'smart-city-reporter/issues');
  const trackingId = await ensureUniqueTrackingId();

  const issue = await Issue.create({
    trackingId,
    title: String(title).trim(),
    description: String(description).trim(),
    category,
    status: 'Submitted',
    location: {
      type: 'Point',
      coordinates,
      address: String(address).trim(),
      area: area ? String(area).trim() : String(address).trim().split(',')[0].trim() || 'General Ward',
    },
    photos: uploadedPhotos,
    reporter: req.user._id,
  });

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus: null,
    newStatus: 'Submitted',
    note: 'Complaint submitted by citizen.',
  });

  await createNotification({
    recipient: req.user._id,
    issue: issue._id,
    message: `Your complaint "${issue.title}" (${issue.trackingId}) has been submitted successfully.`,
  });

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name role')
    .populate('department', 'name');

  res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully.',
    issue: populated,
  });
});

// GET /api/issues/public
const getPublicIssues = asyncHandler(async (req, res) => {
  const filter = buildIssueFilter(req.query);
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const skip = (page - 1) * limit;

  const [issues, total] = await Promise.all([
    Issue.find(filter)
      .select(
        'trackingId title description category status priority location photos department supporters resolvedAt createdAt updatedAt'
      )
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Issue.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    total,
    page,
    issues,
  });
});

// GET /api/issues/nearby?lat=...&lng=...&radius=1500&category=...
const getNearbyIssues = asyncHandler(async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radiusMeters = Math.min(Math.max(Number(req.query.radius) || 1500, 100), 25000);

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    throw new ApiError(400, 'lat and lng query parameters are required.');
  }

  const filter = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat],
        },
        $maxDistance: radiusMeters,
      },
    },
    status: { $ne: 'Rejected' },
  };

  if (req.query.category && ISSUE_CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }

  const issues = await Issue.find(filter)
    .select('trackingId title category status priority location supporters createdAt')
    .limit(10);

  res.status(200).json({
    success: true,
    issues,
  });
});

// GET /api/issues (Role-scoped!)
const getIssues = asyncHandler(async (req, res) => {
  const filter = buildIssueFilter(req.query);

  if (req.user.role === 'citizen') {
    filter.reporter = req.user._id;
  } else if (req.user.role === 'staff') {
    filter.assignedStaff = req.user._id;
  }
  // Admin can view all issues matching query filters

  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const skip = (page - 1) * limit;

  const [issues, total] = await Promise.all([
    Issue.find(filter)
      .populate('reporter', 'name email phone')
      .populate('assignedStaff', 'name email department')
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Issue.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    total,
    page,
    issues,
  });
});

// GET /api/issues/:id (Object-level access control)
const getIssueById = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id)
    .populate('reporter', 'name email phone')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name description')
    .populate('progressNotes.addedBy', 'name role')
    .populate('resolutionEvidence.submittedBy', 'name role')
    .populate('resolutionEvidence.reviewedBy', 'name role');

  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  const isOwner = issue.reporter?._id.toString() === req.user._id.toString();
  const isAssignedStaff =
    issue.assignedStaff &&
    issue.assignedStaff._id.toString() === req.user._id.toString();

  if (req.user.role === 'citizen' && !isOwner) {
    throw new ApiError(403, 'You are not authorized to view this private complaint record.');
  }
  if (req.user.role === 'staff' && !isAssignedStaff) {
    throw new ApiError(403, 'Staff members can only access complaints assigned to them.');
  }

  const [history, feedback] = await Promise.all([
    IssueHistory.find({ issue: issue._id })
      .populate('actor', 'name role')
      .sort({ timestamp: 1 }),
    Feedback.find({ issue: issue._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    issue,
    history,
    feedback,
  });
});

// GET /api/issues/track/:trackingId (Public tracking endpoint)
const trackIssueByTrackingId = asyncHandler(async (req, res) => {
  const trackingId = String(req.params.trackingId || '').trim().toUpperCase();
  if (!trackingId) {
    throw new ApiError(400, 'Tracking ID is required.');
  }

  const issue = await Issue.findOne({ trackingId })
    .select('-reporter') // Do not leak private reporter details publicly
    .populate('department', 'name description')
    .populate('assignedStaff', 'name')
    .populate('progressNotes.addedBy', 'name role')
    .populate('resolutionEvidence.submittedBy', 'name role')
    .populate('resolutionEvidence.reviewedBy', 'name role');

  if (!issue) {
    throw new ApiError(404, `No complaint found with Tracking ID "${trackingId}".`);
  }

  const [history, feedback] = await Promise.all([
    IssueHistory.find({ issue: issue._id })
      .populate('actor', 'name role')
      .sort({ timestamp: 1 }),
    Feedback.find({ issue: issue._id })
      .populate('user', 'name')
      .sort({ createdAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    issue,
    history,
    feedback,
  });
});

// PATCH /api/issues/:id/status (Admin only: Verify, Reject, Priority, General Status Update)
const updateIssueStatus = asyncHandler(async (req, res) => {
  const { status, priority, note } = req.body;
  const issue = await Issue.findById(req.params.id);

  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  const oldStatus = issue.status;

  if (priority) {
    if (!ISSUE_PRIORITIES.includes(priority)) {
      throw new ApiError(400, 'Invalid priority level.');
    }
    issue.priority = priority;
  }

  if (status) {
    if (!ISSUE_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid complaint status.');
    }
    if (status === 'Rejected' && !note?.trim()) {
      throw new ApiError(400, 'Please provide a reason when rejecting a complaint.');
    }
    issue.status = status;
    if (status === 'Rejected') {
      issue.rejectionReason = note.trim();
    }
    if (status === 'Resolved' && !issue.resolvedAt) {
      issue.resolvedAt = new Date();
    }
    if (status !== 'Resolved') {
      issue.resolvedAt = null;
    }
  }

  await issue.save();

  if (status && status !== oldStatus) {
    await IssueHistory.create({
      issue: issue._id,
      actor: req.user._id,
      oldStatus,
      newStatus: status,
      note: note ? String(note).trim() : `Status updated to ${status} by administrator.`,
    });

    const statusMsgMap = {
      Verified: `Your complaint "${issue.title}" (${issue.trackingId}) has been verified by the city administration.`,
      Rejected: `Your complaint "${issue.title}" (${issue.trackingId}) was rejected. Reason: ${note}`,
      Resolved: `Your complaint "${issue.title}" (${issue.trackingId}) has been marked as resolved.`,
      Reopened: `Your complaint "${issue.title}" (${issue.trackingId}) has been reopened.`,
      'In Progress': `Work has started on your complaint "${issue.title}" (${issue.trackingId}).`,
    };

    await createNotification({
      recipient: issue.reporter,
      issue: issue._id,
      message:
        statusMsgMap[status] ||
        `Status of your complaint "${issue.title}" (${issue.trackingId}) changed from ${oldStatus} to ${status}.`,
    });
  } else if (priority) {
    await IssueHistory.create({
      issue: issue._id,
      actor: req.user._id,
      oldStatus,
      newStatus: issue.status,
      note: note ? String(note).trim() : `Priority set to ${priority}.`,
    });
  }

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name');

  res.status(200).json({
    success: true,
    message: 'Complaint updated successfully.',
    issue: populated,
  });
});

// PATCH /api/issues/:id/assign (Admin only)
const assignIssue = asyncHandler(async (req, res) => {
  const { departmentId, staffId, priority, note } = req.body;
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  if (!departmentId && !staffId) {
    throw new ApiError(400, 'Department or staff member must be provided.');
  }

  if (departmentId) {
    const dept = await Department.findById(departmentId);
    if (!dept || !dept.active) {
      throw new ApiError(404, 'Active department not found.');
    }
    issue.department = dept._id;
  }

  let assignedStaffUser = null;
  if (staffId) {
    assignedStaffUser = await User.findById(staffId);
    if (!assignedStaffUser || assignedStaffUser.role !== 'staff' || !assignedStaffUser.isActive) {
      throw new ApiError(400, 'Selected user is not an active staff member.');
    }
    issue.assignedStaff = assignedStaffUser._id;
    if (!issue.department && assignedStaffUser.department) {
      issue.department = assignedStaffUser.department;
    }
  }

  if (priority && ISSUE_PRIORITIES.includes(priority)) {
    issue.priority = priority;
  }

  const oldStatus = issue.status;
  issue.status = 'Assigned';
  await issue.save();

  const historyNote =
    note?.trim() ||
    `Assigned${assignedStaffUser ? ` to ${assignedStaffUser.name}` : ''}.`;

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus,
    newStatus: 'Assigned',
    note: historyNote,
  });

  await createNotification({
    recipient: issue.reporter,
    issue: issue._id,
    message: `Your complaint "${issue.title}" (${issue.trackingId}) has been assigned to a municipal team.`,
  });

  if (assignedStaffUser) {
    await createNotification({
      recipient: assignedStaffUser._id,
      issue: issue._id,
      message: `New task assigned: "${issue.title}" (${issue.trackingId}) at ${issue.location.address}.`,
    });
  }

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name');

  res.status(200).json({
    success: true,
    message: 'Complaint assigned successfully.',
    issue: populated,
  });
});

// POST /api/issues/:id/progress (Assigned Staff or Admin)
const addProgressUpdate = asyncHandler(async (req, res) => {
  const { note, status } = req.body;
  if (!note || !String(note).trim()) {
    throw new ApiError(400, 'Progress note is required.');
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  if (
    req.user.role === 'staff' &&
    (!issue.assignedStaff || issue.assignedStaff.toString() !== req.user._id.toString())
  ) {
    throw new ApiError(403, 'You can only update complaints assigned to you.');
  }

  const oldStatus = issue.status;
  const nextStatus =
    status === 'In Progress' || oldStatus === 'Assigned' || oldStatus === 'Reopened' || oldStatus === 'Verified'
      ? 'In Progress'
      : oldStatus;

  issue.progressNotes.push({
    note: String(note).trim(),
    addedBy: req.user._id,
  });
  issue.status = nextStatus;
  await issue.save();

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus,
    newStatus: nextStatus,
    note: String(note).trim(),
  });

  if (oldStatus !== 'In Progress' && nextStatus === 'In Progress') {
    await createNotification({
      recipient: issue.reporter,
      issue: issue._id,
      message: `Work has started on your complaint "${issue.title}" (${issue.trackingId}).`,
    });
  }

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name')
    .populate('progressNotes.addedBy', 'name role');

  res.status(200).json({
    success: true,
    message: 'Progress update added.',
    issue: populated,
  });
});

// POST /api/issues/:id/resolve (Assigned Staff or Admin submits resolution evidence)
const resolveIssue = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const issue = await Issue.findById(req.params.id);

  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  if (
    req.user.role === 'staff' &&
    (!issue.assignedStaff || issue.assignedStaff.toString() !== req.user._id.toString())
  ) {
    throw new ApiError(403, 'You can only resolve complaints assigned to you.');
  }

  if (!notes || !String(notes).trim()) {
    throw new ApiError(400, 'Resolution summary notes are required.');
  }

  const uploadedPhotos = await uploadImages(
    req.files,
    'smart-city-reporter/resolutions'
  );

  const oldStatus = issue.status;
  issue.resolutionEvidence = {
    notes: String(notes).trim(),
    photos: uploadedPhotos,
    submittedBy: req.user._id,
    submittedAt: new Date(),
    approvalStatus: req.user.role === 'admin' ? 'Approved' : 'Pending',
    reviewedBy: req.user.role === 'admin' ? req.user._id : null,
    reviewedAt: req.user.role === 'admin' ? new Date() : null,
  };
  issue.status = 'Resolved';
  issue.resolvedAt = new Date();
  await issue.save();

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus,
    newStatus: 'Resolved',
    note: String(notes).trim(),
  });

  await createNotification({
    recipient: issue.reporter,
    issue: issue._id,
    message: `Your complaint "${issue.title}" (${issue.trackingId}) has been resolved. Please review and share your feedback.`,
  });

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name')
    .populate('resolutionEvidence.submittedBy', 'name role');

  res.status(200).json({
    success: true,
    message: 'Resolution evidence submitted successfully.',
    issue: populated,
  });
});

// PATCH /api/issues/:id/resolution-review (Admin approves or rejects staff resolution evidence)
const reviewResolution = asyncHandler(async (req, res) => {
  const { decision, reviewNote } = req.body;
  if (!['Approved', 'Rejected'].includes(decision)) {
    throw new ApiError(400, 'Decision must be either Approved or Rejected.');
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }
  if (!issue.resolutionEvidence || issue.resolutionEvidence.approvalStatus === 'None') {
    throw new ApiError(400, 'No resolution evidence has been submitted for this complaint.');
  }

  const oldStatus = issue.status;
  issue.resolutionEvidence.approvalStatus = decision;
  issue.resolutionEvidence.reviewedBy = req.user._id;
  issue.resolutionEvidence.reviewedAt = new Date();
  issue.resolutionEvidence.reviewNote = reviewNote ? String(reviewNote).trim() : '';

  if (decision === 'Rejected') {
    issue.status = 'In Progress';
    issue.resolvedAt = null;
  } else {
    issue.status = 'Resolved';
    if (!issue.resolvedAt) issue.resolvedAt = new Date();
  }

  await issue.save();

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus,
    newStatus: issue.status,
    note:
      decision === 'Approved'
        ? `Resolution evidence approved by admin.${reviewNote ? ` Note: ${reviewNote}` : ''}`
        : `Resolution evidence rejected by admin.${reviewNote ? ` Reason: ${reviewNote}` : ''}`,
  });

  if (decision === 'Rejected' && issue.assignedStaff) {
    await createNotification({
      recipient: issue.assignedStaff,
      issue: issue._id,
      message: `Resolution evidence for "${issue.title}" (${issue.trackingId}) was rejected. Please revisit and update.`,
    });
  }

  await createNotification({
    recipient: issue.reporter,
    issue: issue._id,
    message:
      decision === 'Approved'
        ? `Resolution for "${issue.title}" (${issue.trackingId}) has been verified and approved by administration.`
        : `Resolution for "${issue.title}" (${issue.trackingId}) did not pass inspection and is back in progress.`,
  });

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name');

  res.status(200).json({
    success: true,
    message: `Resolution ${decision.toLowerCase()} successfully.`,
    issue: populated,
  });
});

// POST /api/issues/:id/reopen (Citizen owner of resolved/rejected issue or Admin)
const reopenIssue = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || String(reason).trim().length < 5) {
    throw new ApiError(400, 'Please provide a clear reason (at least 5 characters) to reopen.');
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  const isOwner = issue.reporter.toString() === req.user._id.toString();
  if (req.user.role === 'citizen' && !isOwner) {
    throw new ApiError(403, 'You can only reopen your own complaints.');
  }

  if (!['Resolved', 'Rejected'].includes(issue.status)) {
    throw new ApiError(400, 'Only Resolved or Rejected complaints can be reopened.');
  }

  const oldStatus = issue.status;
  issue.status = 'Reopened';
  issue.reopenReason = String(reason).trim();
  issue.resolvedAt = null;
  await issue.save();

  await IssueHistory.create({
    issue: issue._id,
    actor: req.user._id,
    oldStatus,
    newStatus: 'Reopened',
    note: `Reopened: ${String(reason).trim()}`,
  });

  await createNotification({
    recipient: issue.reporter,
    issue: issue._id,
    message: `Your complaint "${issue.title}" (${issue.trackingId}) has been reopened.`,
  });

  if (issue.assignedStaff) {
    await createNotification({
      recipient: issue.assignedStaff,
      issue: issue._id,
      message: `Complaint "${issue.title}" (${issue.trackingId}) was reopened: ${String(reason).trim()}`,
    });
  }

  const populated = await Issue.findById(issue._id)
    .populate('reporter', 'name email')
    .populate('assignedStaff', 'name email')
    .populate('department', 'name');

  res.status(200).json({
    success: true,
    message: 'Complaint reopened successfully.',
    issue: populated,
  });
});

// POST /api/issues/:id/support (Toggle support/upvote on similar community complaint)
const toggleSupportIssue = asyncHandler(async (req, res) => {
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    throw new ApiError(404, 'Complaint not found.');
  }

  const userIdStr = req.user._id.toString();
  const alreadySupported = issue.supporters.some((id) => id.toString() === userIdStr);

  if (alreadySupported) {
    issue.supporters = issue.supporters.filter((id) => id.toString() !== userIdStr);
  } else {
    issue.supporters.push(req.user._id);
  }

  await issue.save();

  res.status(200).json({
    success: true,
    supported: !alreadySupported,
    supportCount: issue.supporters.length,
  });
});

module.exports = {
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
};
