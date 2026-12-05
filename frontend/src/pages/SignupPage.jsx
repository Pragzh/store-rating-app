import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { getDefaultRouteForRole, useAuth } from '../context/AuthContext.jsx';
import {
  getPasswordChecks,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation.js';

export function SignupPage() {
  const { user, signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  const trimmedNameLen = form.name.trim().length;
  const trimmedAddressLen = form.address.trim().length;
  const passwordChecks = getPasswordChecks(form.password);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const nameErr = validateName(form.name);
    if (nameErr) nextErrors.name = nameErr;

    const emailErr = validateEmail(form.email);
    if (emailErr) nextErrors.email = emailErr;

    const addrErr = validateAddress(form.address);
    if (addrErr) nextErrors.address = addrErr;

    const passErr = validatePassword(form.password);
    if (passErr) nextErrors.password = passErr;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await signup(form);
      navigate(getDefaultRouteForRole(created.role), { replace: true });
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setFormError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="auth-card" style={{ maxWidth: 490 }}>
        <div className="auth-header">
          <div className="page-kicker">New Member</div>
          <h1>Create Normal User Account</h1>
          <p>Register to explore local stores and share your 1–5 star ratings</p>
        </div>

        {formError && <div className="alert alert-error">{formError}</div>}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label" htmlFor="signup-name">
                Full Name
              </label>
              <span
                className={`char-hint ${
                  trimmedNameLen >= 20 && trimmedNameLen <= 60 ? 'valid' : ''
                }`}
              >
                {trimmedNameLen} / 20–60
              </span>
            </div>
            <input
              id="signup-name"
              type="text"
              className={`input ${errors.name ? 'has-error' : ''}`}
              placeholder="Minimum 20 characters, maximum 60"
              value={form.name}
              onChange={handleChange('name')}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-email">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              className={`input ${errors.email ? 'has-error' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange('email')}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label" htmlFor="signup-address">
                Address
              </label>
              <span className={`char-hint ${trimmedAddressLen > 400 ? 'invalid' : ''}`}>
                {trimmedAddressLen} / 400 max
              </span>
            </div>
            <textarea
              id="signup-address"
              rows={2}
              className={`textarea ${errors.address ? 'has-error' : ''}`}
              placeholder="Enter your residential or mailing address"
              value={form.address}
              onChange={handleChange('address')}
            />
            {errors.address && <span className="field-error">{errors.address}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="signup-password">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              className={`input ${errors.password ? 'has-error' : ''}`}
              placeholder="8–16 characters with uppercase & special character"
              value={form.password}
              onChange={handleChange('password')}
            />
            <div className="password-rules">
              <span className={`rule-chip ${passwordChecks.length ? 'ok' : ''}`}>8–16 chars</span>
              <span className={`rule-chip ${passwordChecks.uppercase ? 'ok' : ''}`}>
                1 uppercase
              </span>
              <span className={`rule-chip ${passwordChecks.special ? 'ok' : ''}`}>
                1 special char
              </span>
            </div>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.15rem', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
