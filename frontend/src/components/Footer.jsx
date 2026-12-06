import { Link } from 'react-router-dom';
import { Building2, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="grid-4" style={{ gap: 32 }}>
          <div>
            <div className="brand" style={{ color: '#fff', marginBottom: 12 }}>
              <span className="brand-badge">
                <Building2 size={18} />
              </span>
              <span>CivicPulse</span>
            </div>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', margin: 0 }}>
              Official Municipal Civic Issue Reporting &amp; Resolution Platform connecting citizens and city departments for faster, transparent urban governance.
            </p>
          </div>

          <div>
            <h4>Citizen Services</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: '0.88rem' }}>
              <li><Link to="/report">Report a Civic Problem</Link></li>
              <li><Link to="/track">Track Your Complaint</Link></li>
              <li><Link to="/map">Live Civic Issue Map</Link></li>
              <li><Link to="/register">Citizen Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4>Platform Info</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, fontSize: '0.88rem' }}>
              <li><Link to="/about">About the Platform</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/contact">Contact Support Desk</Link></li>
              <li><Link to="/login">Staff &amp; Admin Login</Link></li>
            </ul>
          </div>

          <div>
            <h4>Municipal Contact</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10, fontSize: '0.88rem' }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="#10b981" /> City Hall Annex, 100 Civic Plaza
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={16} color="#10b981" /> 311 Civic Helpline (24/7)
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={16} color="#10b981" /> support@civicpulse.gov
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            marginTop: 36,
            paddingTop: 20,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: '0.82rem',
            color: '#94a3b8',
          }}
        >
          <span>© {new Date().getFullYear()} CivicPulse Smart City Administration. All rights reserved.</span>
          <span>Powered by OpenStreetMap &amp; Transparent Civic Open Data</span>
        </div>
      </div>
    </footer>
  );
}
