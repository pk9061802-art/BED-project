import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Construction,
  Droplets,
  FilePlus2,
  Lightbulb,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api from '../services/api';
import { ISSUE_CATEGORIES, formatDate } from '../services/constants';
import StatusBadge from '../components/StatusBadge';
import IssuesMap from '../components/IssuesMap';

const CATEGORY_META = {
  'Road Damage / Potholes': { icon: Construction, desc: 'Potholes, cracked pavement, and damaged curbs.' },
  'Garbage Collection': { icon: Trash2, desc: 'Missed pickups, overflowing public bins, illegal dumping.' },
  'Water Leakage': { icon: Droplets, desc: 'Burst water mains, hydrant leaks, and low pressure.' },
  'Streetlight Problems': { icon: Lightbulb, desc: 'Dark streetlamps, flickering poles, and timer faults.' },
  'Drainage Problems': { icon: Droplets, desc: 'Clogged storm drains, street flooding, sewer backups.' },
  'Electricity Problems': { icon: Zap, desc: 'Exposed utility wires, damaged public transformer boxes.' },
  'Public Property Damage': { icon: Wrench, desc: 'Broken benches, damaged bus shelters, park vandalism.' },
  Other: { icon: FilePlus2, desc: 'Any other civic infrastructure or safety concern.' },
};

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      setLoading(true);
      setError('');
      try {
        const [statsRes, issuesRes] = await Promise.all([
          api.get('/analytics/public'),
          api.get('/issues/public?limit=6'),
        ]);
        if (!active) return;
        setStats(statsRes.data.stats);
        setRecentIssues(issuesRes.data.issues || []);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load live platform data.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(16, 185, 129, 0.16)',
                  color: '#6ee7b7',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  marginBottom: 16,
                }}
              >
                Official Municipal Civic Portal
              </span>
              <h1>Make Your City Better</h1>
              <p
                style={{
                  fontSize: '1.08rem',
                  color: '#cbd5e1',
                  marginTop: 16,
                  marginBottom: 28,
                  maxWidth: 560,
                }}
              >
                Report potholes, water leaks, streetlight outages, and sanitation issues directly to city departments. Track every step from verification to field resolution in real time.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
                <Link to="/report" className="btn btn-green btn-lg">
                  <FilePlus2 size={19} /> Report a Problem
                </Link>
                <Link
                  to="/track"
                  className="btn btn-outline btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.08)',
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: '#fff',
                  }}
                >
                  <Search size={19} /> Track Complaint
                </Link>
              </div>
            </div>

            <div
              className="card"
              style={{
                background: 'rgba(255,255,255,0.08)',
                borderColor: 'rgba(255,255,255,0.16)',
                color: '#fff',
              }}
            >
              <h3 style={{ color: '#fff', marginBottom: 14, fontSize: '1.15rem' }}>
                Live Civic Resolution Metrics
              </h3>
              {loading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '24px 0' }}>
                  <div className="spinner" style={{ borderTopColor: '#10b981' }} />
                  <span style={{ color: '#cbd5e1' }}>Fetching live database statistics...</span>
                </div>
              ) : error ? (
                <p style={{ color: '#fecaca', margin: 0 }}>{error}</p>
              ) : (
                <div className="grid-2" style={{ gap: 14 }}>
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.09)',
                      padding: 16,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', textTransform: 'uppercase' }}>
                      Total Complaints
                    </div>
                    <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#fff' }}>
                      {stats?.totalComplaints ?? 0}
                    </div>
                  </div>
                  <div
                    style={{
                      background: 'rgba(16,185,129,0.18)',
                      padding: 16,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: '#a7f3d0', textTransform: 'uppercase' }}>
                      Resolved Issues
                    </div>
                    <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#6ee7b7' }}>
                      {stats?.resolvedComplaints ?? 0}
                    </div>
                  </div>
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.09)',
                      padding: 16,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', textTransform: 'uppercase' }}>
                      Active In-Progress
                    </div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>
                      {stats?.activeInProgress ?? 0}
                    </div>
                  </div>
                  <div
                    style={{
                      background: 'rgba(255,255,255,0.09)',
                      padding: 16,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1', textTransform: 'uppercase' }}>
                      Avg Resolution Time
                    </div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fff' }}>
                      {stats?.avgResolutionHours ?? 0} hrs
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics Strip */}
      <section className="section" style={{ paddingBottom: 24 }}>
        <div className="container">
          <div className="grid-4">
            <div className="stat-card">
              <div>
                <div className="stat-label">Resolution Rate</div>
                <div className="stat-value">{stats ? `${stats.resolutionRate}%` : '0%'}</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--green-100)', color: 'var(--green-700)' }}>
                <CheckCircle2 size={22} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Active Departments</div>
                <div className="stat-value">{stats?.activeDepartments ?? 0}</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--navy-100)', color: 'var(--navy-900)' }}>
                <ShieldCheck size={22} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Pending Review</div>
                <div className="stat-value">{stats?.pendingVerification ?? 0}</div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--amber-100)', color: 'var(--amber-600)' }}>
                <Clock size={22} />
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Citizen Rating</div>
                <div className="stat-value">
                  {stats?.averageCitizenRating ? `${stats.averageCitizenRating}/5` : 'N/A'}
                </div>
              </div>
              <div className="stat-icon" style={{ background: 'var(--blue-100)', color: 'var(--blue-600)' }}>
                <Users size={22} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Preview */}
      <section className="section">
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 28,
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.85rem' }}>How CivicPulse Works</h2>
              <p style={{ color: 'var(--slate-600)', margin: '6px 0 0' }}>
                A transparent, audited workflow from citizen report to verified field resolution.
              </p>
            </div>
            <Link to="/how-it-works" className="btn btn-outline btn-sm">
              Full Workflow Details <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-3">
            {[
              {
                step: '01',
                title: 'Pin & Submit Report',
                body: 'Drop a pin on the interactive city map, attach photos, and receive a unique tracking ID immediately.',
              },
              {
                step: '02',
                title: 'Verify & Dispatch',
                body: 'Municipal administrators verify the complaint, set priority, and assign the specialized department crew.',
              },
              {
                step: '03',
                title: 'Resolve & Review',
                body: 'Field staff upload resolution evidence photos, citizens receive real-time alerts, and rate the outcome.',
              },
            ].map((item) => (
              <div key={item.step} className="card card-hover">
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: 'var(--green-700)',
                    background: 'var(--green-100)',
                    padding: '4px 10px',
                    borderRadius: 999,
                    marginBottom: 12,
                  }}
                >
                  STEP {item.step}
                </span>
                <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{item.title}</h3>
                <p style={{ margin: 0, color: 'var(--slate-600)', fontSize: '0.92rem' }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem Categories */}
      <section className="section section-muted">
        <div className="container">
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.85rem' }}>Problem Categories</h2>
            <p style={{ color: 'var(--slate-600)', margin: '6px 0 0' }}>
              Select a civic category to report an issue or view active reports on the map.
            </p>
          </div>

          <div className="grid-4">
            {ISSUE_CATEGORIES.map((category) => {
              const meta = CATEGORY_META[category] || CATEGORY_META.Other;
              const Icon = meta.icon;
              return (
                <Link
                  key={category}
                  to={`/report?category=${encodeURIComponent(category)}`}
                  className="card card-hover"
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  <div
                    className="stat-icon"
                    style={{ background: 'var(--navy-50)', color: 'var(--navy-900)' }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1rem' }}>{category}</h3>
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--slate-600)' }}>
                    {meta.desc}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recently Reported Problems + City Map Preview */}
      <section className="section">
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 16,
              marginBottom: 28,
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.85rem' }}>Recently Reported Problems</h2>
              <p style={{ color: 'var(--slate-600)', margin: '6px 0 0' }}>
                Live civic complaints fetched directly from our municipal database.
              </p>
            </div>
            <Link to="/map" className="btn btn-primary btn-sm">
              <MapPin size={15} /> Open Full Interactive Map
            </Link>
          </div>

          {recentIssues.length === 0 && !loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ color: 'var(--slate-600)', margin: 0 }}>
                No public complaints recorded yet. Be the first citizen to report an issue!
              </p>
            </div>
          ) : (
            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div style={{ display: 'grid', gap: 14 }}>
                {recentIssues.map((issue) => (
                  <div key={issue._id} className="card card-hover" style={{ padding: 18 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: 'var(--navy-700)',
                          background: 'var(--navy-50)',
                          padding: '2px 8px',
                          borderRadius: 4,
                        }}
                      >
                        {issue.trackingId}
                      </span>
                      <StatusBadge status={issue.status} />
                    </div>
                    <h3 style={{ fontSize: '1.02rem', marginBottom: 6 }}>{issue.title}</h3>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 12,
                        fontSize: '0.82rem',
                        color: 'var(--slate-500)',
                        marginBottom: 10,
                      }}
                    >
                      <span>{issue.category}</span>
                      <span>• {issue.location?.address}</span>
                      <span>• {formatDate(issue.createdAt)}</span>
                    </div>
                    <Link
                      to={`/track/${issue.trackingId}`}
                      style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--green-600)' }}
                    >
                      Track Progress →
                    </Link>
                  </div>
                ))}
              </div>

              <div className="card" style={{ padding: 16 }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>
                  Recent Reports Map
                </h3>
                <IssuesMap issues={recentIssues} height="440px" zoom={12} />
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
