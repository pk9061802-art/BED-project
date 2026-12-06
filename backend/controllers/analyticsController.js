const Issue = require('../models/Issue');
const Department = require('../models/Department');
const Feedback = require('../models/Feedback');
const asyncHandler = require('../utils/asyncHandler');
const { ISSUE_CATEGORIES, ISSUE_STATUSES } = require('../config/constants');

const computeStatusSummary = async () => {
  const [statusAgg, resolutionAgg, total] = await Promise.all([
    Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Issue.aggregate([
      { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$createdAt'] },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: '$resolutionMs' },
        },
      },
    ]),
    Issue.countDocuments(),
  ]);

  const countsByStatus = ISSUE_STATUSES.reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  for (const row of statusAgg) {
    countsByStatus[row._id] = row.count;
  }

  const avgMs = resolutionAgg[0]?.avgResolutionMs || 0;
  const avgResolutionHours = avgMs ? Number((avgMs / (1000 * 60 * 60)).toFixed(1)) : 0;

  return {
    total,
    countsByStatus,
    avgResolutionHours,
  };
};

// GET /api/analytics/public (Real DB stats for public home page)
const getPublicStats = asyncHandler(async (req, res) => {
  const [{ total, countsByStatus, avgResolutionHours }, departmentCount, feedbackAgg] =
    await Promise.all([
      computeStatusSummary(),
      Department.countDocuments({ active: true }),
      Feedback.aggregate([
        { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
    ]);

  const resolved = countsByStatus.Resolved || 0;
  const inProgress =
    (countsByStatus['In Progress'] || 0) + (countsByStatus.Assigned || 0);
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  res.status(200).json({
    success: true,
    stats: {
      totalComplaints: total,
      resolvedComplaints: resolved,
      activeInProgress: inProgress,
      pendingVerification: countsByStatus.Submitted || 0,
      resolutionRate,
      avgResolutionHours,
      activeDepartments: departmentCount,
      averageCitizenRating: feedbackAgg[0]?.avgRating
        ? Number(feedbackAgg[0].avgRating.toFixed(1))
        : 0,
    },
  });
});

// GET /api/analytics/overview (Admin)
const getOverviewAnalytics = asyncHandler(async (req, res) => {
  const [{ total, countsByStatus, avgResolutionHours }, areaStats, priorityStats] =
    await Promise.all([
      computeStatusSummary(),
      Issue.aggregate([
        {
          $group: {
            _id: { $ifNull: ['$location.area', 'General Ward'] },
            total: { $sum: 1 },
            resolved: {
              $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
            },
            open: {
              $sum: {
                $cond: [
                  { $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 10 },
      ]),
      Issue.aggregate([
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
    ]);

  res.status(200).json({
    success: true,
    overview: {
      total,
      submitted: countsByStatus.Submitted,
      verified: countsByStatus.Verified,
      assigned: countsByStatus.Assigned,
      inProgress: countsByStatus['In Progress'],
      resolved: countsByStatus.Resolved,
      rejected: countsByStatus.Rejected,
      reopened: countsByStatus.Reopened,
      avgResolutionHours,
      statusBreakdown: ISSUE_STATUSES.map((status) => ({
        status,
        count: countsByStatus[status] || 0,
      })),
      areaStats: areaStats.map((a) => ({
        area: a._id || 'General Ward',
        total: a.total,
        resolved: a.resolved,
        open: a.open,
      })),
      priorityBreakdown: priorityStats.map((p) => ({
        priority: p._id || 'Medium',
        count: p.count,
      })),
    },
  });
});

// GET /api/analytics/categories
const getCategoryAnalytics = asyncHandler(async (req, res) => {
  const agg = await Issue.aggregate([
    {
      $group: {
        _id: '$category',
        total: { $sum: 1 },
        resolved: {
          $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
        },
        pending: {
          $sum: {
            $cond: [
              { $not: [{ $in: ['$status', ['Resolved', 'Rejected']] }] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const map = new Map(agg.map((item) => [item._id, item]));
  const categories = ISSUE_CATEGORIES.map((category) => {
    const found = map.get(category);
    return {
      category,
      total: found?.total || 0,
      resolved: found?.resolved || 0,
      pending: found?.pending || 0,
    };
  });

  res.status(200).json({
    success: true,
    categories,
  });
});

// GET /api/analytics/monthly
const getMonthlyAnalytics = asyncHandler(async (req, res) => {
  const monthsBack = Math.min(Math.max(Number(req.query.months) || 6, 3), 12);
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - (monthsBack - 1));
  startDate.setDate(1);
  startDate.setHours(0, 0, 0, 0);

  const [submittedAgg, resolvedAgg] = await Promise.all([
    Issue.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Issue.aggregate([
      { $match: { resolvedAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$resolvedAt' },
            month: { $month: '$resolvedAt' },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const submittedMap = new Map(
    submittedAgg.map((r) => [`${r._id.year}-${r._id.month}`, r.count])
  );
  const resolvedMap = new Map(
    resolvedAgg.map((r) => [`${r._id.year}-${r._id.month}`, r.count])
  );

  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const monthly = [];
  const cursor = new Date(startDate);
  for (let i = 0; i < monthsBack; i += 1) {
    const y = cursor.getFullYear();
    const m = cursor.getMonth() + 1;
    const key = `${y}-${m}`;
    monthly.push({
      month: `${monthNames[m - 1]} ${y}`,
      submitted: submittedMap.get(key) || 0,
      resolved: resolvedMap.get(key) || 0,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  res.status(200).json({
    success: true,
    monthly,
  });
});

// GET /api/analytics/departments
const getDepartmentAnalytics = asyncHandler(async (req, res) => {
  const [departments, issueAgg] = await Promise.all([
    Department.find().sort({ name: 1 }),
    Issue.aggregate([
      { $match: { department: { $ne: null } } },
      {
        $project: {
          department: 1,
          status: 1,
          resolutionMs: {
            $cond: [
              { $and: [{ $eq: ['$status', 'Resolved'] }, { $ne: ['$resolvedAt', null] }] },
              { $subtract: ['$resolvedAt', '$createdAt'] },
              null,
            ],
          },
        },
      },
      {
        $group: {
          _id: '$department',
          totalAssigned: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          avgResolutionMs: { $avg: '$resolutionMs' },
        },
      },
    ]),
  ]);

  const aggMap = new Map(issueAgg.map((row) => [row._id.toString(), row]));

  const performance = departments.map((dept) => {
    const stat = aggMap.get(dept._id.toString());
    const totalAssigned = stat?.totalAssigned || 0;
    const resolved = stat?.resolved || 0;
    const avgResolutionHours = stat?.avgResolutionMs
      ? Number((stat.avgResolutionMs / (1000 * 60 * 60)).toFixed(1))
      : 0;

    return {
      departmentId: dept._id,
      department: dept.name,
      active: dept.active,
      totalAssigned,
      resolved,
      inProgress: stat?.inProgress || 0,
      resolutionRate:
        totalAssigned > 0 ? Math.round((resolved / totalAssigned) * 100) : 0,
      avgResolutionHours,
    };
  });

  res.status(200).json({
    success: true,
    departments: performance,
  });
});

module.exports = {
  getPublicStats,
  getOverviewAnalytics,
  getCategoryAnalytics,
  getMonthlyAnalytics,
  getDepartmentAnalytics,
};
