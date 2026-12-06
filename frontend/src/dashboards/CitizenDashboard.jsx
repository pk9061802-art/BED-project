import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  RotateCcw,
  Star,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import IssuesMap from '../components/IssuesMap';
import api, { resolveAssetUrl } from '../services/api';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  formatDate,
  formatDateTime,
} from '../services/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../hooks/useNotifications';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState('complaints');
  const [myIssues, setMyIssues] = useState([]);
  const [communityIssues, setCommunityIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchMyComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (categoryFilter) params.set('category', categoryFilter);

      const [mineRes, publicRes] = await Promise.all([
        api.get(`/issues?${params.toString()}`),
        api.get('/issues/public?limit=30'),
      ]);
      setMyIssues(mineRes.data.issues || []);
      setCommunityIssues(publicRes.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your complaints.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchMyComplaints();
  }, [fetchMyComplaints]);

  const openComplaintDetail = async (id) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/issues/${id}`);
      setSelectedDetail(data);
      setRating(5);
      setFeedbackComment('');
      setReopenReason('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load complaint details.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleSupport = async (issueId) => {
    try {
      const { data } = await api.post(`/issues/${issueId}/support`);
      setCommunityIssues((prev) =>
        prev.map((item) => {
          if (item._id !== issueId) return item;
          const supporters = data.supported
            ? [...(item.supporters || []), user._id]
            : (item.supporters || []).filter((id) => id !== user._id);
          return { ...item, supporters };
        })
      );
      showToast(data.supported ? 'Supported complaint!' : 'Support removed.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to toggle support.', 'error');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDetail?.issue) return;
    setActionLoading(true);
    try {
      await api.post('/feedback', {
        issueId: selectedDetail.issue._id,
        rating,
        comment: feedbackComment,
      });
      showToast('Thank you! Your feedback has been saved.');
      await openComplaintDetail(selectedDetail.issue._id);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit feedback.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopenSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDetail?.issue) return;
    if (reopenReason.trim().length < 5) {
      showToast('Please enter a clear reason (min 5 characters).', 'error');
      return;
    }
    setActionLoading(true);
    try {
      await api.post(`/issues/${selectedDetail.issue._id}/reopen`, {
        reason: reopenReason.trim(),
      });
      showToast('Complaint reopened and escalated for review.');
      await Promise.all([
        openComplaintDetail(selectedDetail.issue._id),
        fetchMyComplaints(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to reopen complaint.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const totalCount = myIssues.length;
  const pendingCount = myIssues.filter((i) =>
    ['Submitted', 'Verified', 'Assigned', 'Reopened'].includes(i.status)
  ).length;
  const inProgressCount = myIssues.filter((i) => i.status === 'In Progress').length;
  const resolvedCount = myIssues.filter((i) => i.status === 'Resolved').length;

  const navItems = [
    { id: 'complaints', label: 'My Complaints', icon: FileText },
    { id: 'community', label: 'Support Similar Issues', icon: Users },
    {
      id: 'notifications',
      label: `Notifications${unreadCount ? ` (${unreadCount})` : ''}`,
      icon: Bell,
    },
  ];

  return (
    <DashboardLayout
      title="Citizen Dashboard"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {/* Overview Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Submitted</div>
            <div className="stat-value">{totalCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--navy-100)', color: 'var(--navy-900)' }}>
            <FileText size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Pending</div>
            <div className="stat-value">{pendingCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--blue-100)', color: 'var(--blue-600)' }}>
            <Clock size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{inProgressCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--amber-100)', color: 'var(--amber-600)' }}>
            <Clock size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Resolved</div>
            <div className="stat-value">{resolvedCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--green-100)', color: 'var(--green-700)' }}>
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {activeTab === 'complaints' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div
            className="card"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, flex: 1 }}>
              <input
                className="form-control"
                style={{ maxWidth: 260 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, ID, address..."
              />
              <select
                className="form-control"
                style={{ maxWidth: 180 }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                {ISSUE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                className="form-control"
                style={{ maxWidth: 210 }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <Link to="/report" className="btn btn-green">
              <FilePlus2 size={17} /> Submit New Complaint
            </Link>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto 10px' }} />
              <span>Loading your complaints...</span>
            </div>
          ) : myIssues.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 40 }}>
              <h3 style={{ marginBottom: 8 }}>No Complaints Found</h3>
              <p style={{ color: 'var(--slate-600)', marginBottom: 16 }}>
                You haven&apos;t reported any civic problems matching your current filters.
              </p>
              <Link to="/report" className="btn btn-green">
                Report Your First Problem
              </Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Title &amp; Location</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Department</th>
                    <th>Submitted</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myIssues.map((issue) => (
                    <tr key={issue._id}>
                      <td>
                        <strong>{issue.trackingId}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{issue.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                          {issue.location?.address}
                        </div>
                      </td>
                      <td>{issue.category}</td>
                      <td>
                        <StatusBadge status={issue.status} />
                      </td>
                      <td>{issue.department?.name || 'Pending'}</td>
                      <td>{formatDate(issue.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openComplaintDetail(issue._id)}
                        >
                          View &amp; History
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'community' && (
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', marginBottom: 6 }}>
            Support Similar Community Complaints
          </h3>
          <p style={{ color: 'var(--slate-600)', fontSize: '0.9rem', marginTop: 0, marginBottom: 18 }}>
            Upvote existing neighborhood issues to help city administrators prioritize urgent repairs.
          </p>

          <div className="grid-2">
            {communityIssues.map((issue) => {
              const supported = (issue.supporters || []).includes(user._id);
              return (
                <div
                  key={issue._id}
                  style={{
                    padding: 16,
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--slate-50)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <strong style={{ fontSize: '0.8rem', color: 'var(--navy-700)' }}>
                      {issue.trackingId}
                    </strong>
                    <StatusBadge status={issue.status} />
                  </div>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{issue.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)', marginBottom: 12 }}>
                    {issue.category} • {issue.location?.address}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Link
                      to={`/track/${issue.trackingId}`}
                      style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--green-600)' }}
                    >
                      Track →
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleSupport(issue._id)}
                      className={`btn btn-sm ${supported ? 'btn-green' : 'btn-outline'}`}
                    >
                      <ThumbsUp size={14} /> Support ({issue.supporters?.length || 0})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <h3 style={{ fontSize: '1.15rem' }}>
              Notification History ({unreadCount} unread)
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={markAllAsRead}
              >
                Mark All as Read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--slate-500)' }}>No notifications received yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {notifications.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--slate-200)',
                    background: n.isRead ? '#fff' : 'var(--navy-50)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: n.isRead ? 400 : 600 }}>{n.message}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--slate-500)', marginTop: 4 }}>
                      {formatDateTime(n.createdAt)}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => markAsRead(n._id)}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {(selectedDetail || detailLoading) && (
        <div className="modal-backdrop" onClick={() => setSelectedDetail(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            {detailLoading ? (
              <div style={{ padding: 40, textAlign: 'center' }}>
                <div className="spinner" style={{ margin: '0 auto' }} />
              </div>
            ) : (
              selectedDetail?.issue && (
                <div style={{ display: 'grid', gap: 18 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                        <strong>{selectedDetail.issue.trackingId}</strong>
                        <StatusBadge status={selectedDetail.issue.status} />
                        <PriorityBadge priority={selectedDetail.issue.priority} />
                      </div>
                      <h3 style={{ fontSize: '1.3rem' }}>{selectedDetail.issue.title}</h3>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSelectedDetail(null)}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <p style={{ margin: 0, color: 'var(--slate-700)' }}>
                    {selectedDetail.issue.description}
                  </p>

                  <div style={{ fontSize: '0.86rem', color: 'var(--slate-600)' }}>
                    <strong>Address:</strong> {selectedDetail.issue.location?.address} •{' '}
                    <strong>Department:</strong>{' '}
                    {selectedDetail.issue.department?.name || 'Pending Assignment'}
                  </div>

                  {selectedDetail.issue.photos?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      {selectedDetail.issue.photos.map((p, i) => (
                        <img
                          key={i}
                          src={resolveAssetUrl(p.url)}
                          alt="Complaint"
                          style={{
                            width: 120,
                            height: 90,
                            objectFit: 'cover',
                            borderRadius: 6,
                          }}
                        />
                      ))}
                    </div>
                  )}

                  <IssuesMap
                    issues={[selectedDetail.issue]}
                    center={[
                      selectedDetail.issue.location.coordinates[1],
                      selectedDetail.issue.location.coordinates[0],
                    ]}
                    zoom={15}
                    height="220px"
                  />

                  {selectedDetail.issue.resolutionEvidence?.notes && (
                    <div
                      style={{
                        padding: 14,
                        background: 'var(--green-50)',
                        border: '1px solid #a7f3d0',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <strong style={{ color: 'var(--green-700)' }}>
                        Resolution Evidence ({selectedDetail.issue.resolutionEvidence.approvalStatus})
                      </strong>
                      <p style={{ margin: '6px 0' }}>
                        {selectedDetail.issue.resolutionEvidence.notes}
                      </p>
                      {selectedDetail.issue.resolutionEvidence.photos?.length > 0 && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {selectedDetail.issue.resolutionEvidence.photos.map((p, i) => (
                            <img
                              key={i}
                              src={resolveAssetUrl(p.url)}
                              alt="Resolution"
                              style={{
                                width: 110,
                                height: 82,
                                objectFit: 'cover',
                                borderRadius: 6,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <h4 style={{ marginBottom: 10 }}>Complaint History</h4>
                    <ComplaintTimeline history={selectedDetail.history} />
                  </div>

                  {/* Feedback & Reopen for Resolved / Rejected complaints */}
                  {selectedDetail.issue.status === 'Resolved' && (
                    <div className="grid-2" style={{ gap: 16 }}>
                      <form
                        onSubmit={handleFeedbackSubmit}
                        style={{
                          padding: 14,
                          border: '1px solid var(--slate-200)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <h4 style={{ marginBottom: 10 }}>
                          <Star size={16} style={{ verticalAlign: 'middle' }} /> Rate Resolution
                        </h4>
                        <div className="form-group">
                          <label className="form-label">Rating (1–5 Stars)</label>
                          <select
                            className="form-control"
                            value={rating}
                            onChange={(e) => setRating(Number(e.target.value))}
                          >
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>
                                {n} Star{n > 1 ? 's' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Comment</label>
                          <textarea
                            className="form-control"
                            rows={2}
                            value={feedbackComment}
                            onChange={(e) => setFeedbackComment(e.target.value)}
                            placeholder="Share your satisfaction..."
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn btn-green btn-sm"
                          disabled={actionLoading}
                        >
                          Submit Feedback
                        </button>
                      </form>

                      <form
                        onSubmit={handleReopenSubmit}
                        style={{
                          padding: 14,
                          border: '1px solid var(--slate-200)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <h4 style={{ marginBottom: 10 }}>
                          <RotateCcw size={16} style={{ verticalAlign: 'middle' }} /> Request Reopening
                        </h4>
                        <div className="form-group">
                          <label className="form-label">Why is the problem unresolved?</label>
                          <textarea
                            className="form-control"
                            rows={4}
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            placeholder="Explain what still needs attention..."
                            required
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn btn-danger btn-sm"
                          disabled={actionLoading}
                        >
                          Reopen Complaint
                        </button>
                      </form>
                    </div>
                  )}

                  {selectedDetail.issue.status === 'Rejected' && (
                    <form
                      onSubmit={handleReopenSubmit}
                      style={{
                        padding: 14,
                        border: '1px solid var(--slate-200)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <h4 style={{ marginBottom: 8 }}>Appeal / Reopen Rejected Complaint</h4>
                      <div className="form-group">
                        <textarea
                          className="form-control"
                          rows={2}
                          value={reopenReason}
                          onChange={(e) => setReopenReason(e.target.value)}
                          placeholder="Provide clarification to request reopening..."
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={actionLoading}
                      >
                        Request Reopen
                      </button>
                    </form>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
