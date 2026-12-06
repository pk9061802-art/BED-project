import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, MapPin, ThumbsUp } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import IssuesMap from '../components/IssuesMap';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  formatDate,
} from '../services/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function PublicMapPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [issues, setIssues] = useState([]);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMapIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '150' });
      if (category) params.set('category', category);
      if (status) params.set('status', status);
      if (search.trim()) params.set('search', search.trim());

      const { data } = await api.get(`/issues/public?${params.toString()}`);
      setIssues(data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load city map issues.');
    } finally {
      setLoading(false);
    }
  }, [category, status, search]);

  useEffect(() => {
    fetchMapIssues();
  }, [fetchMapIssues]);

  const handleSupport = async (issueId) => {
    if (!isAuthenticated) {
      showToast('Please login to support community complaints.', 'error');
      return;
    }
    try {
      const { data } = await api.post(`/issues/${issueId}/support`);
      setIssues((prev) =>
        prev.map((item) => {
          if (item._id !== issueId) return item;
          const supporters = data.supported
            ? [...(item.supporters || []), user._id]
            : (item.supporters || []).filter((id) => id !== user._id);
          return { ...item, supporters };
        })
      );
      showToast(
        data.supported ? 'Added your support to this complaint.' : 'Support removed.'
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update support.', 'error');
    }
  };

  return (
    <PublicLayout>
      <section className="section" style={{ paddingTop: 36 }}>
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div>
              <h1 style={{ fontSize: '2rem' }}>Live City Problem Map</h1>
              <p style={{ color: 'var(--slate-600)', margin: '6px 0 0' }}>
                Explore all reported civic issues across the city. Click any color-coded marker to inspect details.
              </p>
            </div>
            <Link to="/report" className="btn btn-green">
              <MapPin size={17} /> Pin New Problem
            </Link>
          </div>

          <div className="card" style={{ marginBottom: 22 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 14,
                alignItems: 'end',
              }}
            >
              <div>
                <label className="form-label">Search Title, ID, or Area</label>
                <input
                  className="form-control"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. pothole or SCR-2026..."
                />
              </div>
              <div>
                <label className="form-label">Category</label>
                <select
                  className="form-control"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {ISSUE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Status</label>
                <select
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setCategory('');
                  setStatus('');
                  setSearch('');
                }}
              >
                <Filter size={16} /> Reset Filters
              </button>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto 12px' }} />
              <span style={{ color: 'var(--slate-600)' }}>Loading city complaints map...</span>
            </div>
          ) : (
            <div className="grid-2" style={{ gridTemplateColumns: '1.5fr 1fr', alignItems: 'start' }}>
              <div className="card" style={{ padding: 16 }}>
                <IssuesMap issues={issues} height="540px" zoom={12} />
              </div>

              <div className="card" style={{ maxHeight: 615, overflowY: 'auto' }}>
                <h3 style={{ fontSize: '1.08rem', marginBottom: 14 }}>
                  Filtered Complaints ({issues.length})
                </h3>
                {issues.length === 0 ? (
                  <p style={{ color: 'var(--slate-500)' }}>
                    No complaints match your selected filters.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {issues.map((issue) => {
                      const supportedByMe =
                        user && (issue.supporters || []).includes(user._id);
                      return (
                        <div
                          key={issue._id}
                          style={{
                            border: '1px solid var(--slate-200)',
                            borderRadius: 'var(--radius-sm)',
                            padding: 14,
                            background: 'var(--slate-50)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              marginBottom: 6,
                            }}
                          >
                            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy-700)' }}>
                              {issue.trackingId}
                            </span>
                            <StatusBadge status={issue.status} />
                          </div>
                          <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 4 }}>
                            {issue.title}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)', marginBottom: 10 }}>
                            {issue.category} • {issue.location?.address} • {formatDate(issue.createdAt)}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <Link
                              to={`/track/${issue.trackingId}`}
                              style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--green-600)' }}
                            >
                              Track Details →
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleSupport(issue._id)}
                              className={`btn btn-sm ${supportedByMe ? 'btn-green' : 'btn-outline'}`}
                            >
                              <ThumbsUp size={13} />
                              <span>{issue.supporters?.length || 0}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
