import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
  Star,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api, { resolveAssetUrl } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ComplaintTimeline from '../components/ComplaintTimeline';
import IssuesMap from '../components/IssuesMap';
import { formatDateTime } from '../services/constants';

const LIFECYCLE_STEPS = [
  'Submitted',
  'Verified',
  'Assigned',
  'In Progress',
  'Resolved',
];

export default function TrackComplaintPage() {
  const { trackingId: paramId } = useParams();
  const navigate = useNavigate();

  const [queryId, setQueryId] = useState(paramId || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTracking = useCallback(async (idToFetch) => {
    const clean = String(idToFetch || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/issues/track/${encodeURIComponent(clean)}`);
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(
        err.response?.data?.message || `No complaint found with Tracking ID "${clean}".`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paramId) {
      setQueryId(paramId);
      fetchTracking(paramId);
    }
  }, [paramId, fetchTracking]);

  const handleSearch = (e) => {
    e.preventDefault();
    const clean = queryId.trim().toUpperCase();
    if (!clean) return;
    navigate(`/track/${encodeURIComponent(clean)}`);
  };

  const issue = data?.issue;
  const activeStepIdx = issue ? LIFECYCLE_STEPS.indexOf(issue.status) : -1;

  return (
    <PublicLayout>
      <section className="hero" style={{ padding: '48px 0' }}>
        <div className="container">
          <h1>Track Your Complaint</h1>
          <p style={{ color: '#cbd5e1', maxWidth: 620, marginTop: 10 }}>
            Enter your unique tracking ID (for example, <strong>SCR-2026-A104F2</strong>) to view live progress, assigned department, field updates, and resolution proof.
          </p>

          <form
            onSubmit={handleSearch}
            style={{
              marginTop: 22,
              display: 'flex',
              gap: 10,
              maxWidth: 560,
              flexWrap: 'wrap',
            }}
          >
            <input
              className="form-control"
              style={{ flex: 1, minWidth: 220 }}
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Tracking ID (e.g. SCR-2026-A104F2)"
              aria-label="Tracking ID"
            />
            <button type="submit" className="btn btn-green">
              <Search size={17} /> Track Status
            </button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading && (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div className="spinner" style={{ margin: '0 auto 12px' }} />
              <span style={{ color: 'var(--slate-600)' }}>Retrieving complaint record...</span>
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          {!loading && !error && !issue && (
            <div className="card" style={{ textAlign: 'center', padding: 44 }}>
              <Search size={36} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
              <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>
                Enter a Tracking ID Above
              </h2>
              <p style={{ color: 'var(--slate-600)', margin: 0 }}>
                Every submitted civic complaint receives a tracking code that lets anyone inspect transparent resolution progress.
              </p>
            </div>
          )}

          {!loading && issue && (
            <div style={{ display: 'grid', gap: 24 }}>
              {/* Header Card */}
              <div className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: '0.88rem',
                          color: 'var(--navy-900)',
                          background: 'var(--navy-100)',
                          padding: '4px 10px',
                          borderRadius: 6,
                        }}
                      >
                        {issue.trackingId}
                      </span>
                      <StatusBadge status={issue.status} />
                      <PriorityBadge priority={issue.priority} />
                    </div>
                    <h2 style={{ fontSize: '1.55rem' }}>{issue.title}</h2>
                  </div>
                </div>

                <p style={{ color: 'var(--slate-700)', marginBottom: 18 }}>
                  {issue.description}
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 14,
                    paddingTop: 14,
                    borderTop: '1px solid var(--slate-200)',
                    fontSize: '0.88rem',
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <CheckCircle2 size={17} color="#059669" />
                    <span>
                      <strong>Category:</strong> {issue.category}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Calendar size={17} color="#059669" />
                    <span>
                      <strong>Submitted:</strong> {formatDateTime(issue.createdAt)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <Building2 size={17} color="#059669" />
                    <span>
                      <strong>Department:</strong>{' '}
                      {issue.department?.name || 'Pending Assignment'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <MapPin size={17} color="#059669" />
                    <span>
                      <strong>Location:</strong> {issue.location?.address}
                    </span>
                  </div>
                </div>

                {/* Progress Stepper */}
                <div style={{ marginTop: 24 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                      gap: 8,
                    }}
                  >
                    {LIFECYCLE_STEPS.map((step, idx) => {
                      const reached =
                        activeStepIdx >= idx &&
                        !['Rejected', 'Reopened'].includes(issue.status);
                      return (
                        <div
                          key={step}
                          style={{
                            padding: '10px 8px',
                            borderRadius: 'var(--radius-sm)',
                            textAlign: 'center',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            background: reached ? 'var(--green-600)' : 'var(--slate-100)',
                            color: reached ? '#fff' : 'var(--slate-500)',
                          }}
                        >
                          {idx + 1}. {step}
                        </div>
                      );
                    })}
                  </div>
                  {['Rejected', 'Reopened'].includes(issue.status) && (
                    <div
                      className="alert alert-info"
                      style={{ marginTop: 12, marginBottom: 0 }}
                    >
                      <strong>Current State: {issue.status}</strong> —{' '}
                      {issue.status === 'Rejected'
                        ? issue.rejectionReason
                        : issue.reopenReason}
                    </div>
                  )}
                </div>
              </div>

              {/* Map + Photos */}
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                    Pinned Location
                  </h3>
                  <IssuesMap
                    issues={[issue]}
                    center={[
                      issue.location.coordinates[1],
                      issue.location.coordinates[0],
                    ]}
                    zoom={15}
                    height="300px"
                  />
                </div>

                <div className="card">
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                    Submitted Photos &amp; Resolution Evidence
                  </h3>
                  {issue.photos?.length > 0 ? (
                    <div style={{ marginBottom: 18 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>
                        Reported Issue Photos
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        {issue.photos.map((photo, idx) => (
                          <img
                            key={idx}
                            src={resolveAssetUrl(photo.url)}
                            alt={`Complaint evidence ${idx + 1}`}
                            style={{
                              width: 140,
                              height: 110,
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--slate-200)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p style={{ color: 'var(--slate-500)', fontSize: '0.88rem' }}>
                      No citizen photos were attached to this report.
                    </p>
                  )}

                  {issue.resolutionEvidence?.notes && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 14,
                        background: 'var(--green-50)',
                        border: '1px solid #a7f3d0',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: 'var(--green-700)', marginBottom: 6 }}>
                        Resolution Evidence ({issue.resolutionEvidence.approvalStatus})
                      </div>
                      <p style={{ margin: '0 0 10px', fontSize: '0.9rem' }}>
                        {issue.resolutionEvidence.notes}
                      </p>
                      {issue.resolutionEvidence.photos?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                          {issue.resolutionEvidence.photos.map((photo, idx) => (
                            <img
                              key={idx}
                              src={resolveAssetUrl(photo.url)}
                              alt={`Resolution proof ${idx + 1}`}
                              style={{
                                width: 140,
                                height: 110,
                                objectFit: 'cover',
                                borderRadius: 'var(--radius-sm)',
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Timeline + Staff Updates + Citizen Feedback */}
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                  <h3 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
                    Progress Timeline (Audited History)
                  </h3>
                  <ComplaintTimeline history={data.history || []} />
                </div>

                <div style={{ display: 'grid', gap: 20 }}>
                  <div className="card">
                    <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                      Field &amp; Staff Notes
                    </h3>
                    {issue.progressNotes?.length > 0 ? (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {issue.progressNotes.map((pn) => (
                          <div
                            key={pn._id}
                            style={{
                              padding: 12,
                              background: 'var(--slate-50)',
                              border: '1px solid var(--slate-200)',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            <p style={{ margin: '0 0 4px', fontSize: '0.9rem' }}>{pn.note}</p>
                            <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                              {pn.addedBy?.name || 'Staff'} • {formatDateTime(pn.createdAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ color: 'var(--slate-500)', fontSize: '0.88rem', margin: 0 }}>
                        No field progress notes posted yet.
                      </p>
                    )}
                  </div>

                  {data.feedback?.length > 0 && (
                    <div className="card">
                      <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>
                        Citizen Feedback
                      </h3>
                      {data.feedback.map((fb) => (
                        <div key={fb._id} style={{ padding: '8px 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                            {Array.from({ length: fb.rating }).map((_, idx) => (
                              <Star key={idx} size={16} fill="#f59e0b" color="#f59e0b" />
                            ))}
                            <span style={{ fontSize: '0.82rem', color: 'var(--slate-500)', marginLeft: 6 }}>
                              by {fb.user?.name || 'Citizen'}
                            </span>
                          </div>
                          {fb.comment && (
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate-700)' }}>
                              {fb.comment}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
