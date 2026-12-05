import { useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../../api/client.js';
import {
  getPasswordChecks,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../../utils/validation.js';

export function AddUserModal({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: 'USER',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const nameLen = form.name.trim().length;
  const addressLen = form.address.trim().length;
  const passwordChecks = getPasswordChecks(form.password);

  const handleClose = () => {
    setForm({ name: '', email: '', address: '', password: '', role: 'USER' });
    setErrors({});
    setFormError('');
    onClose();
  };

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
      const res = await apiRequest('/admin/users', {
        method: 'POST',
        body: form,
      });
      onCreated(res.user);
      handleClose();
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setFormError(err.message || 'Failed to add user.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title">Add New User</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body form-stack">
            {formError && <div className="alert alert-error">{formError}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="add-user-role">
                Role
              </label>
              <select
                id="add-user-role"
                className="select"
                value={form.role}
                onChange={handleChange('role')}
              >
                <option value="USER">Normal User</option>
                <option value="ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="add-user-name">
                  Full Name
                </label>
                <span className={`char-hint ${nameLen >= 20 && nameLen <= 60 ? 'valid' : ''}`}>
                  {nameLen} / 20–60 chars
                </span>
              </div>
              <input
                id="add-user-name"
                type="text"
                className={`input ${errors.name ? 'has-error' : ''}`}
                placeholder="20 to 60 characters"
                value={form.name}
                onChange={handleChange('name')}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="add-user-email">
                Email Address
              </label>
              <input
                id="add-user-email"
                type="email"
                className={`input ${errors.email ? 'has-error' : ''}`}
                placeholder="user@example.com"
                value={form.email}
                onChange={handleChange('email')}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="add-user-address">
                  Address
                </label>
                <span className={`char-hint ${addressLen > 400 ? 'invalid' : ''}`}>
                  {addressLen} / 400 max
                </span>
              </div>
              <textarea
                id="add-user-address"
                rows={2}
                className={`textarea ${errors.address ? 'has-error' : ''}`}
                placeholder="Street, city, state"
                value={form.address}
                onChange={handleChange('address')}
              />
              {errors.address && <span className="field-error">{errors.address}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="add-user-password">
                Password
              </label>
              <input
                id="add-user-password"
                type="password"
                className={`input ${errors.password ? 'has-error' : ''}`}
                placeholder="8–16 characters"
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
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
