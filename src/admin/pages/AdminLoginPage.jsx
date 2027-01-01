import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import SEO from '../../seo/SEO';
import '../styles/admin.css';
import '../styles/pages/people.css';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const from = location.state?.from?.pathname || '/admin/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    const res = await login(email, password, rememberMe);
    setIsLoading(false);
    if (res.success) {
      navigate(from, { replace: true });
    } else {
      setErrorMsg(res.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="admin-layout admin-login">
      <SEO title="Admin Login | Ellangala’s Academy" noindex={true} />

      <aside className="admin-login__aside">
        <div className="admin-login__brand">
          <span className="admin-sidebar__mark" aria-hidden="true">E</span>
          <div>
            <strong>Ellangala’s Academy</strong>
            <span>Admin</span>
          </div>
        </div>
        <div className="admin-login__pitch">
          <h2>Welcome back.</h2>
          <p>Manage enrollments, events, the feed, blogs and book orders in one place.</p>
        </div>
        <p className="admin-login__foot">
          “Understanding the mind is the foundation for conscious living and personal transformation.”
        </p>
      </aside>

      <main className="admin-login__main">
        <div className="admin-login__card">
          <h1>Sign in</h1>
          <p>Use your admin email and password.</p>

          <form onSubmit={handleSubmit} className="admin-login__form" noValidate={false}>
            {errorMsg && (
              <div className="admin-login__error" role="alert">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="admin-email">Email</label>
              <div className="admin-login__field">
                <Mail size={17} />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  placeholder="admin@ellangala.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="admin-input"
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="admin-password">Password</label>
              <div className="admin-login__field">
                <Lock size={17} />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="admin-input has-toggle"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="admin-icon-btn admin-login__toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="admin-login__row">
              <label htmlFor="rememberMe">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Keep me signed in on this browser
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="admin-btn admin-btn--primary admin-btn--lg admin-login__submit"
            >
              {isLoading ? 'Signing in…' : <>Sign in <ArrowRight size={16} /></>}
            </button>
          </form>

          <div className="admin-login__back">
            <a href="/"><ArrowLeft size={14} /> Back to the website</a>
          </div>
        </div>
      </main>
    </div>
  );
}
