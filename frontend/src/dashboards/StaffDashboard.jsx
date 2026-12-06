import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  ImagePlus,
  MapPin,
  Wrench,
  X,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import IssuesMap from '../components/IssuesMap';
import api, { resolveAssetUrl } from '../services/api';
import { formatDate, formatDateTime } from '../services/constants';
import { useToast } from '../context/ToastContext';
import { useNotifications } from '../hooks/useNotifications';

export default function StaffDashboard() {
  const { showToast } = useToast();
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();

  const [activeTab, setActiveTab] = useState('tasks');
  const [issues, setIssues] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [progressNote, setProgressNote] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchAssignedIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (statusFilter) params.set('status', statusFilter);
      const { data } = await api.get(`/issues?${params.toString()}`);
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned tasks.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchAssignedIssues();
  }, [fetchAssignedIssues]);

  const openTaskModal = async (issueId) => {
    try {
      const { data } = await api.get(`/issues/${issueId}`);
      setSelectedDetail(data);
      setProgressNote('');
      setResolutionNotes('');
      setResolutionFiles([]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to load complaint.', 'error');
    }
  };

  const handleProgressSubmit = async (e) => {
    e.preventDefault();
    if (!progressNote.trim() || !selectedDetail?.issue) return;
    setSubmitting(true);
    try {
      await api.post(`/issues/${selectedDetail.issue._id}/progress`, {
        note: progressNote.trim(),
        status: 'In Progress',
      });
      showToast('Progress update recorded.');
      await Promise.all([
        openTaskModal(selectedDetail.issue._id),
        fetchAssignedIssues(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add progress note.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolutionNotes.trim() || !selectedDetail?.issue) {
      showToast('Please enter resolution summary notes.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('notes', resolutionNotes.trim());
      resolutionFiles.forEach((f) => formData.append('photos', f));

      await api.post(`/issues/${selectedDetail.issue._id}/resolve`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast('Resolution evidence submitted!');
      await Promise.all([
        openTaskModal(selectedDetail.issue._id),
        fetchAssignedIssues(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit resolution.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const assignedCount = issues.filter((i) =>
    ['Assigned', 'Reopened'].includes(i.status)
  ).length;
  const inProgressCount = issues.filter((i) => i.status === 'In Progress').length;
  const completedCount = issues.filter((i) => i.status === 'Resolved').length;

  const navItems = [
    { id: 'tasks', label: 'Assigned Tasks', icon: ClipboardList },
    { id: 'map', label: 'Field Map', icon: MapPin },
    {
      id: 'notifications',
      label: `Notifications${unreadCount ? ` (${unreadCount})` : ''}`,
      icon: Bell,
    },
  ];

  return (
    <DashboardLayout
      title="Staff Field Operations"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div>
            <div className="stat-label">Awaiting Action</div>
            <div className="stat-value">{assignedCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--purple-100)', color: 'var(--purple-600)' }}>
            <Clock size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Work In Progress</div>
            <div className="stat-value">{inProgressCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--amber-100)', color: 'var(--amber-600)' }}>
            <Wrench size={20} />
          </div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Tasks</div>
            <div className="stat-value">{completedCount}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--green-100)', color: 'var(--green-700)' }}>
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {activeTab === 'tasks' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div
            className="card"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
          >
            <h3 style={{ fontSize: '1.1rem' }}>
              My Assigned Complaints ({issues.length})
            </h3>
            <select
              className="form-control"
              style={{ maxWidth: 210 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Assigned</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Reopened">Reopened</option>
              <option value="Resolved">Completed (Resolved)</option>
            </select>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="card" style={{ padding: 40, textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
          ) : issues.length === 0 ? (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--slate-500)' }}>
              No complaints currently assigned to your account.
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Complaint &amp; Address</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assigned Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr key={issue._id}>
                      <td><strong>{issue.trackingId}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{issue.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
                          {issue.location?.address}
                        </div>
                      </td>
                      <td>{issue.category}</td>
                      <td><PriorityBadge priority={issue.priority} /></td>
                      <td><StatusBadge status={issue.status} /></td>
                      <td>{formatDate(issue.updatedAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => openTaskModal(issue._id)}
                        >
                          Manage Task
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

      {activeTab === 'map' && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
            Assigned Field Locations
          </h3>
          <IssuesMap issues={issues} height="520px" zoom={12} />
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.1rem' }}>Staff Notifications</h3>
            {unreadCount > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={markAllAsRead}>
                Mark All Read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: 'var(--slate-500)' }}>No notifications yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {notifications.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--slate-200)',
                    borderRadius: 6,
                    background: n.isRead ? '#fff' : 'var(--navy-50)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div>{n.message}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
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

      {/* Task Action Modal */}
      {selectedDetail?.issue && (
        <div className="modal-backdrop" onClick={() => setSelectedDetail(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                    <strong>{selectedDetail.issue.trackingId}</strong>
                    <StatusBadge status={selectedDetail.issue.status} />
                    <PriorityBadge priority={selectedDetail.issue.priority} />
                  </div>
                  <h3 style={{ fontSize: '1.25rem' }}>{selectedDetail.issue.title}</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSelectedDetail(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <p style={{ margin: 0 }}>{selectedDetail.issue.description}</p>
              <div style={{ fontSize: '0.86rem', color: 'var(--slate-600)' }}>
                <strong>Address:</strong> {selectedDetail.issue.location?.address} •{' '}
                <strong>Citizen:</strong> {selectedDetail.issue.reporter?.name}
              </div>

              {selectedDetail.issue.photos?.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selectedDetail.issue.photos.map((p, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(p.url)}
                      alt="Reported problem"
                      style={{ width: 110, height: 84, objectFit: 'cover', borderRadius: 6 }}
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
                height="200px"
              />

              {selectedDetail.issue.status !== 'Resolved' && (
                <div className="grid-2" style={{ gap: 16 }}>
                  <form
                    onSubmit={handleProgressSubmit}
                    style={{
                      padding: 14,
                      border: '1px solid var(--slate-200)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <h4 style={{ marginBottom: 10 }}>Update Work Progress</h4>
                    <div className="form-group">
                      <label className="form-label">Progress Note</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={progressNote}
                        onChange={(e) => setProgressNote(e.target.value)}
                        placeholder="e.g. Crew arrived on site, isolating main line..."
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={submitting}
                    >
                      Save Progress (In Progress)
                    </button>
                  </form>

                  <form
                    onSubmit={handleResolveSubmit}
                    style={{
                      padding: 14,
                      border: '1px solid var(--slate-200)',
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <h4 style={{ marginBottom: 10 }}>Submit Resolution Evidence</h4>
                    <div className="form-group">
                      <label className="form-label">Resolution Notes *</label>
                      <textarea
                        className="form-control"
                        rows={2}
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        placeholder="Describe repair completed..."
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                        <ImagePlus size={15} /> Attach After-Repair Photos ({resolutionFiles.length})
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          style={{ display: 'none' }}
                          onChange={(e) =>
                            setResolutionFiles(Array.from(e.target.files || []).slice(0, 5))
                          }
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="btn btn-green btn-sm"
                      disabled={submitting}
                    >
                      Mark Resolved &amp; Submit Evidence
                    </button>
                  </form>
                </div>
              )}

              <div>
                <h4 style={{ marginBottom: 10 }}>History Timeline</h4>
                <ComplaintTimeline history={selectedDetail.history} />
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
