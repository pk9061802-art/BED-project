import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Mail,
  MapPin,
  ShieldCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import IssuesMap from '../components/IssuesMap';
import api, { resolveAssetUrl } from '../services/api';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  STATUS_COLORS,
  formatDate,
  formatDateTime,
} from '../services/constants';
import { useToast } from '../context/ToastContext';

export default function AdminDashboard() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Analytics data
  const [overview, setOverview] = useState(null);
  const [categoryStats, setCategoryStats] = useState([]);
  const [monthlyStats, setMonthlyStats] = useState([]);
  const [deptStats, setDeptStats] = useState([]);

  // Operational data
  const [issues, setIssues] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Selected complaint modal state
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [modalActionLoading, setModalActionLoading] = useState(false);
  const [statusUpdateForm, setStatusUpdateForm] = useState({
    status: 'Verified',
    priority: 'Medium',
    note: '',
  });
  const [assignForm, setAssignForm] = useState({
    departmentId: '',
    staffId: '',
    priority: 'Medium',
    note: '',
  });
  const [reviewNote, setReviewNote] = useState('');

  // Create Staff / Department forms
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    departmentId: '',
    phone: '',
  });
  const [deptForm, setDeptForm] = useState({
    name: '',
    description: '',
    supportedCategories: [],
  });

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const issueParams = new URLSearchParams({ limit: '150' });
      if (search.trim()) issueParams.set('search', search.trim());
      if (statusFilter) issueParams.set('status', statusFilter);
      if (categoryFilter) issueParams.set('category', categoryFilter);
      if (priorityFilter) issueParams.set('priority', priorityFilter);

      const [
        ovRes,
        catRes,
        monRes,
        deptAnalyticsRes,
        issuesRes,
        deptsRes,
        usersRes,
        contactRes,
      ] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/categories'),
        api.get('/analytics/monthly?months=6'),
        api.get('/analytics/departments'),
        api.get(`/issues?${issueParams.toString()}`),
        api.get('/departments'),
        api.get('/users'),
        api.get('/contact'),
      ]);

      setOverview(ovRes.data.overview);
      setCategoryStats(catRes.data.categories || []);
      setMonthlyStats(monRes.data.monthly || []);
      setDeptStats(deptAnalyticsRes.data.departments || []);
      setIssues(issuesRes.data.issues || []);
      setDepartments(deptsRes.data.departments || []);
      setUsers(usersRes.data.users || []);
      setContactMessages(contactRes.data.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load administrator data.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, priorityFilter]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const openComplaintModal = async (issueId) => {
    try {
      const { data } = await api.get(`/issues/${issueId}`);
      setSelectedDetail(data);
      const iss = data.issue;
      setStatusUpdateForm({
        status: iss.status === 'Submitted' ? 'Verified' : iss.status,
        priority: iss.priority || 'Medium',
        note: '',
      });
      setAssignForm({
        departmentId: iss.department?._id || '',
        staffId: iss.assignedStaff?._id || '',
        priority: iss.priority || 'Medium',
        note: '',
      });
      setReviewNote('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load complaint details.', 'error');
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedDetail?.issue) return;
    setModalActionLoading(true);
    try {
      await api.patch(`/issues/${selectedDetail.issue._id}/status`, statusUpdateForm);
      showToast('Complaint status & priority updated.');
      await Promise.all([
        openComplaintModal(selectedDetail.issue._id),
        loadAllAdminData(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Status update failed.', 'error');
    } finally {
      setModalActionLoading(false);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDetail?.issue) return;
    setModalActionLoading(true);
    try {
      await api.patch(`/issues/${selectedDetail.issue._id}/assign`, assignForm);
      showToast('Complaint assigned to department & staff.');
      await Promise.all([
        openComplaintModal(selectedDetail.issue._id),
        loadAllAdminData(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Assignment failed.', 'error');
    } finally {
      setModalActionLoading(false);
    }
  };

  const handleResolutionReview = async (decision) => {
    if (!selectedDetail?.issue) return;
    setModalActionLoading(true);
    try {
      await api.patch(`/issues/${selectedDetail.issue._id}/resolution-review`, {
        decision,
        reviewNote,
      });
      showToast(`Resolution ${decision.toLowerCase()}.`);
      await Promise.all([
        openComplaintModal(selectedDetail.issue._id),
        loadAllAdminData(),
      ]);
    } catch (err) {
      showToast(err.response?.data?.message || 'Review action failed.', 'error');
    } finally {
      setModalActionLoading(false);
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/staff', staffForm);
      showToast('Staff account created successfully.');
      setStaffForm({ name: '', email: '', password: '', departmentId: '', phone: '' });
      loadAllAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create staff account.', 'error');
    }
  };

  const handleToggleUserActive = async (targetUser) => {
    try {
      await api.patch(`/users/${targetUser._id}`, {
        isActive: !targetUser.isActive,
      });
      showToast(
        `${targetUser.name} ${targetUser.isActive ? 'deactivated' : 'activated'}.`
      );
      loadAllAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update user.', 'error');
    }
  };

  const handleCreateDepartment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/departments', deptForm);
      showToast('Department created.');
      setDeptForm({ name: '', description: '', supportedCategories: [] });
      loadAllAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create department.', 'error');
    }
  };

  const handleToggleDepartment = async (dept) => {
    try {
      await api.patch(`/departments/${dept._id}`, { active: !dept.active });
      showToast(`Department ${dept.active ? 'deactivated' : 'activated'}.`);
      loadAllAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  const handleMarkContactReviewed = async (id) => {
    try {
      await api.patch(`/contact/${id}/reviewed`);
      showToast('Inquiry marked as reviewed.');
      loadAllAdminData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update inquiry.', 'error');
    }
  };

  const staffUsers = users.filter((u) => u.role === 'staff' && u.isActive);

  const navItems = [
    { id: 'analytics', label: 'Analytics & Overview', icon: BarChart3 },
    { id: 'complaints', label: 'Manage Complaints', icon: ClipboardList },
    { id: 'map', label: 'City Issue Map', icon: MapPin },
    { id: 'users', label: 'Citizens & Staff', icon: Users },
    { id: 'departments', label: 'Departments', icon: Building2 },
    { id: 'inquiries', label: 'Contact Inquiries', icon: Mail },
  ];

  return (
    <DashboardLayout
      title="Administrator Command Center"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {error && <div className="alert alert-error">{error}</div>}

      {/* Top KPI Cards */}
      {overview && (
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <div className="stat-card">
            <div>
              <div className="stat-label">Total Complaints</div>
              <div className="stat-value">{overview.total}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--navy-100)', color: 'var(--navy-900)' }}>
              <FileText size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Pending (Submitted)</div>
              <div className="stat-value">{overview.submitted}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--slate-100)', color: 'var(--slate-700)' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Verified / Assigned</div>
              <div className="stat-value">
                {overview.verified} / {overview.assigned}
              </div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--blue-100)', color: 'var(--blue-600)' }}>
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">In Progress</div>
              <div className="stat-value">{overview.inProgress}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--amber-100)', color: 'var(--amber-600)' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Resolved</div>
              <div className="stat-value">{overview.resolved}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--green-100)', color: 'var(--green-700)' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Rejected</div>
              <div className="stat-value">{overview.rejected}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--red-100)', color: 'var(--red-600)' }}>
              <XCircle size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Reopened</div>
              <div className="stat-value">{overview.reopened}</div>
            </div>
            <div className="stat-icon" style={{ background: '#ffedd5', color: '#c2410c' }}>
              <Clock size={20} />
            </div>
          </div>
          <div className="stat-card">
            <div>
              <div className="stat-label">Avg Resolution Time</div>
              <div className="stat-value">{overview.avgResolutionHours} hrs</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--green-50)', color: 'var(--green-700)' }}>
              <BarChart3 size={20} />
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === 'analytics' && (
        <div style={{ display: 'grid', gap: 24 }}>
          {loading ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
            </div>
          ) : (
            <>
              <div className="grid-2">
                <div className="card">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 14 }}>
                    Complaints by Category
                  </h3>
                  <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <BarChart data={categoryStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="category"
                          tick={{ fontSize: 11 }}
                          interval={0}
                          angle={-18}
                          textAnchor="end"
                          height={70}
                        />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="total" name="Total" fill="#0f2942" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 14 }}>
                    Complaints by Status
                  </h3>
                  <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={(overview?.statusBreakdown || []).filter((s) => s.count > 0)}
                          dataKey="count"
                          nameKey="status"
                          cx="50%"
                          cy="50%"
                          outerRadius={95}
                          label
                        >
                          {(overview?.statusBreakdown || [])
                            .filter((s) => s.count > 0)
                            .map((entry) => (
                              <Cell
                                key={entry.status}
                                fill={STATUS_COLORS[entry.status] || '#0f2942'}
                              />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 14 }}>
                    Monthly Complaint Trends
                  </h3>
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer>
                      <LineChart data={monthlyStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="submitted"
                          name="Submitted"
                          stroke="#0f2942"
                          strokeWidth={2.5}
                        />
                        <Line
                          type="monotone"
                          dataKey="resolved"
                          name="Resolved"
                          stroke="#059669"
                          strokeWidth={2.5}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card">
                  <h3 style={{ fontSize: '1.08rem', marginBottom: 14 }}>
                    Department-Wise Performance
                  </h3>
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={deptStats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="totalAssigned" name="Assigned" fill="#1e4d7b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Area-Wise Statistics Table */}
              <div className="card">
                <h3 style={{ fontSize: '1.08rem', marginBottom: 12 }}>
                  Area / Ward-Wise Complaint Statistics
                </h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Area / Ward</th>
                        <th>Total Complaints</th>
                        <th>Open Complaints</th>
                        <th>Resolved Complaints</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(overview?.areaStats || []).map((row) => (
                        <tr key={row.area}>
                          <td><strong>{row.area}</strong></td>
                          <td>{row.total}</td>
                          <td>{row.open}</td>
                          <td>{row.resolved}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* COMPLAINTS MANAGEMENT TAB */}
      {activeTab === 'complaints' && (
        <div style={{ display: 'grid', gap: 18 }}>
          <div
            className="card"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
            }}
          >
            <input
              className="form-control"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, area..."
            />
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {ISSUE_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              className="form-control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              className="form-control"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="">All Priorities</option>
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Title &amp; Citizen</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Department / Staff</th>
                  <th>Created</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((issue) => (
                  <tr key={issue._id}>
                    <td><strong>{issue.trackingId}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{issue.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>
                        {issue.reporter?.name} • {issue.location?.address}
                      </div>
                    </td>
                    <td>{issue.category}</td>
                    <td><PriorityBadge priority={issue.priority} /></td>
                    <td><StatusBadge status={issue.status} /></td>
                    <td>
                      <div style={{ fontSize: '0.84rem' }}>
                        {issue.department?.name || 'Unassigned'}
                      </div>
                      {issue.assignedStaff && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                          Staff: {issue.assignedStaff.name}
                        </div>
                      )}
                    </td>
                    <td>{formatDate(issue.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => openComplaintModal(issue._id)}
                      >
                        Review / Assign
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MAP TAB */}
      {activeTab === 'map' && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
            Citywide Complaints Map ({issues.length})
          </h3>
          <IssuesMap issues={issues} height="540px" zoom={12} />
        </div>
      )}

      {/* USERS (CITIZENS & STAFF) TAB */}
      {activeTab === 'users' && (
        <div className="grid-2" style={{ gridTemplateColumns: '1fr 1.6fr', alignItems: 'start' }}>
          <form onSubmit={handleCreateStaff} className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              <UserPlus size={18} style={{ verticalAlign: 'middle' }} /> Create Staff Account
            </h3>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className="form-control"
                value={staffForm.name}
                onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className="form-control"
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password (min 8 chars) *</label>
              <input
                type="password"
                className="form-control"
                value={staffForm.password}
                onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select
                className="form-control"
                value={staffForm.departmentId}
                onChange={(e) =>
                  setStaffForm({ ...staffForm, departmentId: e.target.value })
                }
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-green">
              Create Staff Account
            </button>
          </form>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>
                        {u.email}
                      </div>
                    </td>
                    <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                      {u.role}
                    </td>
                    <td>{u.department?.name || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.isActive ? 'badge-resolved' : 'badge-rejected'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleUserActive(u)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DEPARTMENTS TAB */}
      {activeTab === 'departments' && (
        <div className="grid-2" style={{ gridTemplateColumns: '1fr 1.5fr', alignItems: 'start' }}>
          <form onSubmit={handleCreateDepartment} className="card">
            <h3 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              Add Municipal Department
            </h3>
            <div className="form-group">
              <label className="form-label">Department Name *</label>
              <input
                className="form-control"
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                placeholder="e.g. Parks & Recreation"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                rows={2}
                value={deptForm.description}
                onChange={(e) =>
                  setDeptForm({ ...deptForm, description: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label className="form-label">Supported Categories</label>
              <div style={{ display: 'grid', gap: 6 }}>
                {ISSUE_CATEGORIES.map((cat) => (
                  <label
                    key={cat}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}
                  >
                    <input
                      type="checkbox"
                      checked={deptForm.supportedCategories.includes(cat)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...deptForm.supportedCategories, cat]
                          : deptForm.supportedCategories.filter((c) => c !== cat);
                        setDeptForm({ ...deptForm, supportedCategories: next });
                      }}
                    />
                    {cat}
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              Create Department
            </button>
          </form>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Supported Categories</th>
                  <th>Status</th>
                  <th>Toggle</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{dept.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--slate-500)' }}>
                        {dept.description}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {(dept.supportedCategories || []).join(', ') || 'All'}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          dept.active ? 'badge-resolved' : 'badge-rejected'
                        }`}
                      >
                        {dept.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleDepartment(dept)}
                      >
                        {dept.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONTACT INQUIRIES TAB */}
      {activeTab === 'inquiries' && (
        <div className="card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
            Public Contact Inquiries ({contactMessages.length})
          </h3>
          {contactMessages.length === 0 ? (
            <p style={{ color: 'var(--slate-500)' }}>No contact inquiries yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {contactMessages.map((msg) => (
                <div
                  key={msg._id}
                  style={{
                    padding: 14,
                    border: '1px solid var(--slate-200)',
                    borderRadius: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{msg.subject}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)', marginBottom: 6 }}>
                      {msg.name} ({msg.email}) • {formatDateTime(msg.createdAt)}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem' }}>{msg.message}</p>
                  </div>
                  {msg.status === 'New' ? (
                    <button
                      type="button"
                      className="btn btn-green btn-sm"
                      onClick={() => handleMarkContactReviewed(msg._id)}
                    >
                      Mark Reviewed
                    </button>
                  ) : (
                    <span className="badge badge-resolved">Reviewed</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Admin Complaint Review & Assignment Modal */}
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
                <strong>Citizen:</strong> {selectedDetail.issue.reporter?.name} (
                {selectedDetail.issue.reporter?.email}) • <strong>Address:</strong>{' '}
                {selectedDetail.issue.location?.address}
              </div>

              {selectedDetail.issue.photos?.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {selectedDetail.issue.photos.map((p, i) => (
                    <img
                      key={i}
                      src={resolveAssetUrl(p.url)}
                      alt="Reported issue"
                      style={{ width: 110, height: 84, objectFit: 'cover', borderRadius: 6 }}
                    />
                  ))}
                </div>
              )}

              {/* Resolution Approval Box if staff submitted evidence */}
              {selectedDetail.issue.resolutionEvidence?.approvalStatus === 'Pending' && (
                <div
                  style={{
                    padding: 14,
                    background: 'var(--amber-100)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <strong>Pending Resolution Evidence Review</strong>
                  <p style={{ margin: '6px 0' }}>
                    {selectedDetail.issue.resolutionEvidence.notes}
                  </p>
                  {selectedDetail.issue.resolutionEvidence.photos?.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                      {selectedDetail.issue.resolutionEvidence.photos.map((p, i) => (
                        <img
                          key={i}
                          src={resolveAssetUrl(p.url)}
                          alt="Resolution"
                          style={{ width: 100, height: 76, objectFit: 'cover', borderRadius: 6 }}
                        />
                      ))}
                    </div>
                  )}
                  <input
                    className="form-control"
                    style={{ marginBottom: 10 }}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Optional inspection note..."
                  />
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-green btn-sm"
                      disabled={modalActionLoading}
                      onClick={() => handleResolutionReview('Approved')}
                    >
                      Approve Resolution
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={modalActionLoading}
                      onClick={() => handleResolutionReview('Rejected')}
                    >
                      Reject &amp; Reassign to In Progress
                    </button>
                  </div>
                </div>
              )}

              <div className="grid-2" style={{ gap: 16 }}>
                {/* Verify / Reject / Status / Priority Form */}
                <form
                  onSubmit={handleStatusUpdate}
                  style={{
                    padding: 14,
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <h4 style={{ marginBottom: 10 }}>Verify / Status &amp; Priority</h4>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-control"
                      value={statusUpdateForm.status}
                      onChange={(e) =>
                        setStatusUpdateForm({
                          ...statusUpdateForm,
                          status: e.target.value,
                        })
                      }
                    >
                      {ISSUE_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      className="form-control"
                      value={statusUpdateForm.priority}
                      onChange={(e) =>
                        setStatusUpdateForm({
                          ...statusUpdateForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      {ISSUE_PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admin Note (required if Rejected)</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={statusUpdateForm.note}
                      onChange={(e) =>
                        setStatusUpdateForm({
                          ...statusUpdateForm,
                          note: e.target.value,
                        })
                      }
                      placeholder="Verification or rejection note..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={modalActionLoading}
                  >
                    Update Status
                  </button>
                </form>

                {/* Assign Department & Staff Form */}
                <form
                  onSubmit={handleAssignSubmit}
                  style={{
                    padding: 14,
                    border: '1px solid var(--slate-200)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  <h4 style={{ marginBottom: 10 }}>Assign Department &amp; Staff</h4>
                  <div className="form-group">
                    <label className="form-label">Department</label>
                    <select
                      className="form-control"
                      value={assignForm.departmentId}
                      onChange={(e) =>
                        setAssignForm({ ...assignForm, departmentId: e.target.value })
                      }
                    >
                      <option value="">Select Department</option>
                      {departments
                        .filter((d) => d.active)
                        .map((d) => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assign Staff Member</label>
                    <select
                      className="form-control"
                      value={assignForm.staffId}
                      onChange={(e) =>
                        setAssignForm({ ...assignForm, staffId: e.target.value })
                      }
                    >
                      <option value="">Select Staff Member</option>
                      {staffUsers.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name} {st.department?.name ? `(${st.department.name})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignment Instructions</label>
                    <input
                      className="form-control"
                      value={assignForm.note}
                      onChange={(e) =>
                        setAssignForm({ ...assignForm, note: e.target.value })
                      }
                      placeholder="Optional dispatch note..."
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-green btn-sm"
                    disabled={modalActionLoading}
                  >
                    Assign Complaint
                  </button>
                </form>
              </div>

              <div>
                <h4 style={{ marginBottom: 10 }}>Audited History</h4>
                <ComplaintTimeline history={selectedDetail.history} />
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
