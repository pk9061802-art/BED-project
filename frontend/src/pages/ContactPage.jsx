import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/contact', form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      showToast('Inquiry sent to the Civic Support Desk.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="hero" style={{ padding: '56px 0' }}>
        <div className="container">
          <h1>Contact Us</h1>
          <p style={{ color: '#cbd5e1', maxWidth: 640, marginTop: 12, fontSize: '1.05rem' }}>
            Have questions about municipal services, partnership programs, or urgent civic inquiries? Reach our support desk directly.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2" style={{ gap: 32, alignItems: 'start' }}>
            <div className="card">
              <h2 style={{ fontSize: '1.4rem', marginBottom: 16 }}>Send a Message</h2>

              {submitted && (
                <div className="alert alert-success">
                  <CheckCircle2 size={18} />
                  <span>
                    Thank you! Your inquiry has been logged and our civic team will respond shortly.
                  </span>
                </div>
              )}

              {error && <div className="alert alert-error">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-name">Full Name</label>
                  <input
                    id="contact-name"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jordan Taylor"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-email">Email Address</label>
                  <input
                    id="contact-email"
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="citizen@example.com"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-subject">Subject</label>
                  <input
                    id="contact-subject"
                    className="form-control"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Inquiry regarding neighborhood service"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="contact-message">Message</label>
                  <textarea
                    id="contact-message"
                    className="form-control"
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Write your message here..."
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <Send size={16} />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>

            <div style={{ display: 'grid', gap: 18 }}>
              <div className="card">
                <h3 style={{ fontSize: '1.15rem', marginBottom: 14 }}>
                  Municipal Support Offices
                </h3>
                <div style={{ display: 'grid', gap: 14, color: 'var(--slate-700)' }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <MapPin size={20} color="#059669" />
                    <div>
                      <strong>City Hall Civic Operations Center</strong>
                      <div style={{ fontSize: '0.88rem', color: 'var(--slate-600)' }}>
                        100 Civic Plaza, Suite 400, Metro City
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <Phone size={20} color="#059669" />
                    <div>
                      <strong>24/7 Emergency Civic Helpline</strong>
                      <div style={{ fontSize: '0.88rem', color: 'var(--slate-600)' }}>
                        Dial 311 or +1 (555) 311-0100
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <Mail size={20} color="#059669" />
                    <div>
                      <strong>Digital Portal Support</strong>
                      <div style={{ fontSize: '0.88rem', color: 'var(--slate-600)' }}>
                        support@civicpulse.gov
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card" style={{ background: 'var(--navy-50)', borderColor: 'var(--navy-100)' }}>
                <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>
                  Reporting an Infrastructure Hazard?
                </h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--slate-600)' }}>
                  For faster dispatch with GPS coordinates and photos, use our dedicated problem submission portal instead of the general contact form.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
