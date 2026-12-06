const ISSUE_CATEGORIES = [
  'Road Damage / Potholes',
  'Garbage Collection',
  'Water Leakage',
  'Streetlight Problems',
  'Drainage Problems',
  'Electricity Problems',
  'Public Property Damage',
  'Other',
];

const ISSUE_STATUSES = [
  'Submitted',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
];

const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const USER_ROLES = ['citizen', 'admin', 'staff'];

module.exports = {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  USER_ROLES,
};
