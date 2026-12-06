import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  ImagePlus,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import LocationPickerMap from '../components/LocationPickerMap';
import StatusBadge from '../components/StatusBadge';
import api from '../services/api';
import { DEFAULT_MAP_CENTER, ISSUE_CATEGORIES } from '../services/constants';
import { useToast } from '../context/ToastContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ReportProblemPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialCat = searchParams.get('category');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(
    ISSUE_CATEGORIES.includes(initialCat) ? initialCat : ISSUE_CATEGORIES[0]
  );
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [coords, setCoords] = useState({
    lat: DEFAULT_MAP_CENTER[0],
    lng: DEFAULT_MAP_CENTER[1],
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [nearbyIssues, setNearbyIssues] = useState([]);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdIssue, setCreatedIssue] = useState(null);

  // Attempt automatic geolocation on mount
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {
        // User denied or unavailable; default center stays editable on map
      },
      { timeout: 6000 }
    );
  }, []);

  // Suggest nearby similar complaints whenever coordinates or category change
  useEffect(() => {
    let active = true;
    const checkNearby = async () => {
      try {
        const params = new URLSearchParams({
          lat: String(coords.lat),
          lng: String(coords.lng),
          radius: '1500',
          category,
        });
        const { data } = await api.get(`/issues/nearby?${params.toString()}`);
        if (active) setNearbyIssues(data.issues || []);
      } catch {
        if (active) setNearbyIssues([]);
      }
    };
    checkNearby();
    return () => {
      active = false;
    };
  }, [coords.lat, coords.lng, category]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        showToast('GPS coordinates captured.');
      },
      () => {
        setLocating(false);
        showToast('Could not access your GPS location. Pick manually on map.', 'error');
      }
    );
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setError('');

    if (files.length + selected.length > 5) {
      setError('You can attach at most 5 images per complaint.');
      return;
    }

    const valid = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`"${file.name}" is unsupported. Only JPEG, PNG, and WEBP images are allowed.`);
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError(`"${file.name}" exceeds the 5MB per-image size limit.`);
        return;
      }
      valid.push(file);
    }

    const nextFiles = [...files, ...valid];
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (index) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSupportNearby = async (issueId) => {
    try {
      const { data } = await api.post(`/issues/${issueId}/support`);
      showToast(
        data.supported
          ? 'Supported existing nearby complaint!'
          : 'Support removed.'
      );
      setNearbyIssues((prev) =>
        prev.map((item) =>
          item._id === issueId
            ? {
                ...item,
                supporters: new Array(data.supportCount).fill('x'),
              }
            : item
        )
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to support complaint.', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Complaint title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please provide a detailed description (at least 15 characters).');
      return;
    }
    if (!address.trim()) {
      setError('Please enter the street address or landmark.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('category', category);
      formData.append('address', address.trim());
      if (area.trim()) formData.append('area', area.trim());
      formData.append('longitude', String(coords.lng));
      formData.append('latitude', String(coords.lat));
      files.forEach((file) => formData.append('photos', file));

      const { data } = await api.post('/issues', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setCreatedIssue(data.issue);
      showToast(`Complaint submitted! Tracking ID: ${data.issue.trackingId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdIssue) {
    return (
      <PublicLayout>
        <section className="section">
          <div className="container" style={{ maxWidth: 640 }}>
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              <div
                className="stat-icon"
                style={{
                  width: 60,
                  height: 60,
                  margin: '0 auto 16px',
                  background: 'var(--green-100)',
                  color: 'var(--green-700)',
                }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h1 style={{ fontSize: '1.75rem', marginBottom: 10 }}>
                Complaint Submitted Successfully
              </h1>
              <p style={{ color: 'var(--slate-600)', marginBottom: 20 }}>
                Your civic report has been saved and routed for municipal verification. Save your tracking ID below:
              </p>
              <div
                style={{
                  background: 'var(--navy-50)',
                  border: '1px solid var(--navy-100)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px 20px',
                  fontSize: '1.45rem',
                  fontWeight: 800,
                  color: 'var(--navy-900)',
                  letterSpacing: '0.04em',
                  marginBottom: 24,
                }}
              >
                {createdIssue.trackingId}
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to={`/track/${createdIssue.trackingId}`} className="btn btn-green">
                  Track This Complaint
                </Link>
                <Link to="/dashboard/citizen" className="btn btn-primary">
                  Go to My Dashboard
                </Link>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setCreatedIssue(null);
                    setTitle('');
                    setDescription('');
                    setAddress('');
                    setArea('');
                    setFiles([]);
                    setPreviews([]);
                  }}
                >
                  Report Another Issue
                </button>
              </div>
            </div>
          </div>
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="section" style={{ paddingTop: 36 }}>
        <div className="container">
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: '2rem' }}>Report a Civic Problem</h1>
            <p style={{ color: 'var(--slate-600)', margin: '6px 0 0' }}>
              Provide accurate details, pin the exact map location, and attach photos so municipal crews can resolve it quickly.
            </p>
          </div>

          <div className="grid-2" style={{ gridTemplateColumns: '1.2fr 1fr', alignItems: 'start' }}>
            <form onSubmit={handleSubmit} className="card">
              {error && <div className="alert alert-error">{error}</div>}

              <div className="form-group">
                <label className="form-label" htmlFor="issue-title">
                  Complaint Title *
                </label>
                <input
                  id="issue-title"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Deep pothole blocking right lane on 5th Ave"
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 14 }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="issue-category">
                    Category *
                  </label>
                  <select
                    id="issue-category"
                    className="form-control"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {ISSUE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="issue-area">
                    Ward / Area Name
                  </label>
                  <input
                    id="issue-area"
                    className="form-control"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Downtown District"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="issue-address">
                  Street Address or Landmark *
                </label>
                <input
                  id="issue-address"
                  className="form-control"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 240 Central Avenue, near Bus Bay #4"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="issue-desc">
                  Detailed Description *
                </label>
                <textarea
                  id="issue-desc"
                  className="form-control"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the severity, safety risks, and how long the issue has existed..."
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="issue-photos">
                  Upload Photos (Max 5 files • JPEG, PNG, WEBP • Max 5MB each)
                </label>
                <label
                  htmlFor="issue-photos"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    padding: '18px 14px',
                    border: '2px dashed var(--slate-200)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: 'var(--slate-50)',
                    color: 'var(--slate-600)',
                    fontWeight: 500,
                  }}
                >
                  <ImagePlus size={20} color="#059669" />
                  <span>Click to select photos ({files.length}/5 selected)</span>
                </label>
                <input
                  id="issue-photos"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {previews.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
                    {previews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img
                          src={src}
                          alt={`Preview ${idx + 1}`}
                          style={{
                            width: 96,
                            height: 76,
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--slate-200)',
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          style={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: '#dc2626',
                            color: '#fff',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          aria-label="Remove image"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-green btn-lg"
                style={{ width: '100%' }}
                disabled={submitting}
              >
                <Send size={17} />
                {submitting ? 'Submitting Report...' : 'Submit Complaint'}
              </button>
            </form>

            {/* Right Column: Interactive Map + Coordinates + Nearby Similar Complaints */}
            <div style={{ display: 'grid', gap: 20 }}>
              <div className="card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <h3 style={{ fontSize: '1.08rem' }}>Pin Location on Map *</h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleUseMyLocation}
                    disabled={locating}
                  >
                    <Crosshair size={15} />
                    {locating ? 'Locating...' : 'Use My GPS Location'}
                  </button>
                </div>

                <p style={{ fontSize: '0.84rem', color: 'var(--slate-600)', marginTop: 0 }}>
                  Click anywhere on the map to adjust the problem pin, or enter coordinates manually below.
                </p>

                <LocationPickerMap
                  latitude={coords.lat}
                  longitude={coords.lng}
                  onChange={({ lat, lng }) =>
                    setCoords({
                      lat: Number(lat.toFixed(6)),
                      lng: Number(lng.toFixed(6)),
                    })
                  }
                />

                <div className="grid-2" style={{ gap: 12, marginTop: 14 }}>
                  <div>
                    <label className="form-label">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      className="form-control"
                      value={coords.lat}
                      onChange={(e) =>
                        setCoords((prev) => ({
                          ...prev,
                          lat: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="form-label">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      className="form-control"
                      value={coords.lng}
                      onChange={(e) =>
                        setCoords((prev) => ({
                          ...prev,
                          lng: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <AlertTriangle size={18} color="#d97706" />
                  <h3 style={{ fontSize: '1.02rem' }}>
                    Nearby Similar Complaints ({nearbyIssues.length})
                  </h3>
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--slate-600)', marginTop: 0 }}>
                  Before submitting a duplicate, check if a neighbor already reported this issue within 1.5 km:
                </p>

                {nearbyIssues.length === 0 ? (
                  <div style={{ fontSize: '0.86rem', color: 'var(--slate-500)' }}>
                    No similar open complaints found near this location.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {nearbyIssues.map((item) => (
                      <div
                        key={item._id}
                        style={{
                          padding: 12,
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--slate-50)',
                          border: '1px solid var(--slate-200)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--navy-700)' }}>
                            {item.trackingId}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 6 }}>
                          {item.title}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Link
                            to={`/track/${item.trackingId}`}
                            style={{ fontSize: '0.8rem', color: 'var(--green-600)', fontWeight: 600 }}
                          >
                            View Report →
                          </Link>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => handleSupportNearby(item._id)}
                          >
                            <ThumbsUp size={13} /> Support ({item.supporters?.length || 0})
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
