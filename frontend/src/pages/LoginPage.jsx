import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, LogIn, Mail } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.name}!`);
      const redirectTo =
        location.state?.from ||
        (user.role === 'admin'
          ? '/dashboard/admin'
          : user.role === 'staff'
          ? '/dashboard/staff'
          : '/dashboard/citizen');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid login credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <section className="section">
        <div className="container" style={{ maxWidth: 480 }}>
          <div className="card" style={{ padding: 32 }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <h1 style={{ fontSize: '1.7rem' }}>Sign In to CivicPulse</h1>
              <p style={{ color: 'var(--slate-600)', marginTop: 6, fontSize: '0.92rem' }}>
                Access your citizen, staff, or administrator dashboard.
              </p>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--slate-400)',
                    }}
                  />
                  <input
                    id="login-email"
                    type="email"
                    className="form-control"
                    style={{ paddingLeft: 38 }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--slate-400)',
                    }}
                  />
                  <input
                    id="login-password"
                    type="password"
                    className="form-control"
                    style={{ paddingLeft: 38 }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 8 }}
                disabled={loading}
              >
                <LogIn size={17} />
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <p
              style={{
                textAlign: 'center',
                marginTop: 20,
                marginBottom: 0,
                fontSize: '0.9rem',
                color: 'var(--slate-600)',
              }}
            >
              New resident?{' '}
              <Link to="/register" style={{ color: 'var(--green-600)', fontWeight: 600 }}>
                Create a Citizen Account
              </Link>
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
