export const ISSUE_CATEGORIES = [
  'Road Damage / Potholes',
  'Garbage Collection',
  'Water Leakage',
  'Streetlight Problems',
  'Drainage Problems',
  'Electricity Problems',
  'Public Property Damage',
  'Other',
];

export const ISSUE_STATUSES = [
  'Submitted',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
];

export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const STATUS_COLORS = {
  Submitted: '#64748b',
  Verified: '#2563eb',
  Assigned: '#7c3aed',
  'In Progress': '#d97706',
  Resolved: '#059669',
  Rejected: '#dc2626',
  Reopened: '#ea580c',
};

export const STATUS_BADGE_CLASS = {
  Submitted: 'badge badge-submitted',
  Verified: 'badge badge-verified',
  Assigned: 'badge badge-assigned',
  'In Progress': 'badge badge-in-progress',
  Resolved: 'badge badge-resolved',
  Rejected: 'badge badge-rejected',
  Reopened: 'badge badge-reopened',
};

export const DEFAULT_MAP_CENTER = [40.7128, -74.006];

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
