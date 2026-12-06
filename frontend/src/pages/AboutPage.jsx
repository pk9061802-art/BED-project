import { Link } from 'react-router-dom';
import { Building2, Eye, Handshake, ShieldCheck } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';

export default function AboutPage() {
  return (
    <PublicLayout>
      <section className="hero" style={{ padding: '56px 0' }}>
        <div className="container">
          <h1>About CivicPulse</h1>
          <p style={{ color: '#cbd5e1', maxWidth: 680, marginTop: 12, fontSize: '1.05rem' }}>
            Bridging the gap between neighborhood residents and municipal engineering teams with accountable, geo-located issue resolution.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: 28 }}>
            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 12 }}>Our Purpose</h2>
              <p style={{ color: 'var(--slate-600)' }}>
                Urban infrastructure issues—from potholes and broken streetlamps to burst water pipes and drainage blockages—directly impact public safety and daily life. Traditional phone hotlines leave residents guessing whether anyone heard their report.
              </p>
              <p style={{ color: 'var(--slate-600)', marginBottom: 0 }}>
                CivicPulse replaces opaque ticket queues with a real-time civic command platform: every submission generates a verifiable tracking ID, geospatial map record, and auditable status timeline.
              </p>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '1.45rem', marginBottom: 12 }}>
                Citizens &amp; Authorities Working Together
              </h2>
              <p style={{ color: 'var(--slate-600)' }}>
                Citizens act as the eyes of the city by pinpointing problems with GPS coordinates and photographic evidence, and supporting existing neighborhood reports to surface high-impact priorities.
              </p>
              <p style={{ color: 'var(--slate-600)', marginBottom: 0 }}>
                City administrators verify reports, route them to specialized municipal departments, monitor field staff progress, and validate before-and-after resolution evidence before closing any case.
              </p>
            </div>
          </div>

          <div className="grid-4" style={{ marginTop: 32 }}>
            {[
              {
                icon: Eye,
                title: 'Full Transparency',
                text: 'Public complaint tracking and open status histories build community trust.',
              },
              {
                icon: ShieldCheck,
                title: 'Verified Resolutions',
                text: 'Staff upload resolution photos reviewed by administrators before final closure.',
              },
              {
                icon: Handshake,
                title: 'Community Support',
                text: 'Nearby complaint detection prevents duplicates and highlights urgent areas.',
              },
              {
                icon: Building2,
                title: 'Department Analytics',
                text: 'Data-driven SLAs track resolution speed across wards and municipal units.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card">
                  <div
                    className="stat-icon"
                    style={{
                      background: 'var(--green-50)',
                      color: 'var(--green-700)',
                      marginBottom: 12,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--slate-600)' }}>
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 36, textAlign: 'center' }}>
            <Link to="/report" className="btn btn-green btn-lg">
              Submit Your First Report
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
