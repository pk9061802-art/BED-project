import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  MessageSquareHeart,
  ShieldAlert,
  UserCheck,
  Wrench,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';

const STEPS = [
  {
    num: 1,
    icon: UserCheck,
    title: 'Register or Login',
    desc: 'Create a verified citizen account in seconds so you can submit complaints, receive real-time alerts, and track all your reports from one dashboard.',
  },
  {
    num: 2,
    icon: FilePlus2,
    title: 'Submit Civic Problem',
    desc: 'Describe the issue, choose a category, upload photos, and drop a pin on the interactive Leaflet map. Our system automatically checks for nearby similar complaints.',
  },
  {
    num: 3,
    icon: ShieldAlert,
    title: 'Admin Verification',
    desc: 'City administrators review incoming complaints, validate location and photos, set priority levels (Low to Critical), or reject invalid duplicates.',
  },
  {
    num: 4,
    icon: ClipboardCheck,
    title: 'Staff Assignment',
    desc: 'Verified issues are routed to the appropriate municipal department and assigned to an authorized field engineer or technician.',
  },
  {
    num: 5,
    icon: Wrench,
    title: 'Problem Resolution',
    desc: 'Assigned field staff post progress notes as work begins and upload after-resolution photos and evidence once repairs are complete.',
  },
  {
    num: 6,
    icon: MessageSquareHeart,
    title: 'Citizen Feedback or Reopen',
    desc: 'Citizens receive notification of resolution, rate the service quality (1–5 stars), or request reopening if the issue persists.',
  },
];

export default function HowItWorksPage() {
  return (
    <PublicLayout>
      <section className="hero" style={{ padding: '56px 0' }}>
        <div className="container">
          <h1>How It Works</h1>
          <p style={{ color: '#cbd5e1', maxWidth: 660, marginTop: 12, fontSize: '1.05rem' }}>
            Every civic problem moves through an audited, 6-stage lifecycle designed for accountability and speed.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-3">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.num} className="card card-hover">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 14,
                    }}
                  >
                    <div
                      className="stat-icon"
                      style={{ background: 'var(--navy-900)', color: '#fff' }}
                    >
                      <Icon size={20} />
                    </div>
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: '0.85rem',
                        color: 'var(--green-700)',
                        background: 'var(--green-100)',
                        padding: '4px 10px',
                        borderRadius: 999,
                      }}
                    >
                      Stage {s.num}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{s.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate-600)' }}>
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="card" style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: '1.35rem', marginBottom: 14 }}>
              Official Complaint Status Sequence
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              {[
                '1. Submitted',
                '2. Verified',
                '3. Assigned',
                '4. In Progress',
                '5. Resolved',
                '6. Rejected / Reopened',
              ].map((label) => (
                <span
                  key={label}
                  className="badge"
                  style={{
                    background: 'var(--navy-50)',
                    color: 'var(--navy-900)',
                    border: '1px solid var(--navy-100)',
                    padding: '8px 14px',
                    fontSize: '0.88rem',
                  }}
                >
                  <CheckCircle2 size={15} color="#059669" /> {label}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/report" className="btn btn-green">
                Report a Problem Now
              </Link>
              <Link to="/track" className="btn btn-outline">
                Track Existing Complaint
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
