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

export function AddStoreModal({ isOpen, onClose, storeOwners, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
  });
  const [ownerMode, setOwnerMode] = useState('none'); // 'none' | 'existing' | 'new'
  const [ownerId, setOwnerId] = useState('');
  const [newOwner, setNewOwner] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const storeNameLen = form.name.trim().length;
  const storeAddressLen = form.address.trim().length;
  const ownerNameLen = newOwner.name.trim().length;
  const ownerAddressLen = newOwner.address.trim().length;
  const ownerPasswordChecks = getPasswordChecks(newOwner.password);

  const handleClose = () => {
    setForm({ name: '', email: '', address: '' });
    setOwnerMode('none');
    setOwnerId('');
    setNewOwner({ name: '', email: '', address: '', password: '' });
    setErrors({});
    setFormError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    const nameErr = validateName(form.name, 'Store name');
    if (nameErr) nextErrors.name = nameErr;

    const emailErr = validateEmail(form.email, 'Store email');
    if (emailErr) nextErrors.email = emailErr;

    const addrErr = validateAddress(form.address, 'Store address');
    if (addrErr) nextErrors.address = addrErr;

    if (ownerMode === 'existing' && !ownerId) {
      nextErrors.ownerId = 'Please select a Store Owner.';
    }

    if (ownerMode === 'new') {
      const oNameErr = validateName(newOwner.name, 'Owner name');
      if (oNameErr) nextErrors['newOwner.name'] = oNameErr;

      const oEmailErr = validateEmail(newOwner.email, 'Owner email');
      if (oEmailErr) nextErrors['newOwner.email'] = oEmailErr;

      const oAddrErr = validateAddress(newOwner.address, 'Owner address');
      if (oAddrErr) nextErrors['newOwner.address'] = oAddrErr;

      const oPassErr = validatePassword(newOwner.password, 'Owner password');
      if (oPassErr) nextErrors['newOwner.password'] = oPassErr;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      ...form,
      ...(ownerMode === 'existing' ? { ownerId: Number(ownerId) } : {}),
      ...(ownerMode === 'new' ? { newOwner } : {}),
    };

    setSubmitting(true);
    try {
      const res = await apiRequest('/admin/stores', {
        method: 'POST',
        body: payload,
      });
      onCreated(res.store);
      handleClose();
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      setFormError(err.message || 'Failed to create store.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title">Add New Store</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body form-stack">
            {formError && <div className="alert alert-error">{formError}</div>}

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="store-name">
                  Store Name
                </label>
                <span
                  className={`char-hint ${
                    storeNameLen >= 20 && storeNameLen <= 60 ? 'valid' : ''
                  }`}
                >
                  {storeNameLen} / 20–60 chars
                </span>
              </div>
              <input
                id="store-name"
                type="text"
                className={`input ${errors.name ? 'has-error' : ''}`}
                placeholder="20 to 60 characters"
                value={form.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setErrors((p) => ({ ...p, name: '' }));
                }}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="store-email">
                Store Email
              </label>
              <input
                id="store-email"
                type="email"
                className={`input ${errors.email ? 'has-error' : ''}`}
                placeholder="contact@store.com"
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  setErrors((p) => ({ ...p, email: '' }));
                }}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="store-address">
                  Store Address
                </label>
                <span className={`char-hint ${storeAddressLen > 400 ? 'invalid' : ''}`}>
                  {storeAddressLen} / 400 max
                </span>
              </div>
              <textarea
                id="store-address"
                rows={2}
                className={`textarea ${errors.address ? 'has-error' : ''}`}
                placeholder="Store street address"
                value={form.address}
                onChange={(e) => {
                  setForm((p) => ({ ...p, address: e.target.value }));
                  setErrors((p) => ({ ...p, address: '' }));
                }}
              />
              {errors.address && <span className="field-error">{errors.address}</span>}
            </div>

            <div
              className="form-group"
              style={{
                paddingTop: '0.5rem',
                borderTop: '1px solid var(--border)',
              }}
            >
              <span className="form-label">Store Owner Assignment (Optional)</span>
              <div className="radio-group" style={{ marginTop: '0.25rem' }}>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="ownerMode"
                    checked={ownerMode === 'none'}
                    onChange={() => setOwnerMode('none')}
                  />
                  <span>Unassigned</span>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="ownerMode"
                    checked={ownerMode === 'existing'}
                    onChange={() => setOwnerMode('existing')}
                  />
                  <span>Existing Owner</span>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="ownerMode"
                    checked={ownerMode === 'new'}
                    onChange={() => setOwnerMode('new')}
                  />
                  <span>Create New Owner</span>
                </label>
              </div>
            </div>

            {ownerMode === 'existing' && (
              <div className="form-group">
                <label className="form-label" htmlFor="existing-owner-select">
                  Select Store Owner
                </label>
                <select
                  id="existing-owner-select"
                  className={`select ${errors.ownerId ? 'has-error' : ''}`}
                  value={ownerId}
                  onChange={(e) => {
                    setOwnerId(e.target.value);
                    setErrors((p) => ({ ...p, ownerId: '' }));
                  }}
                >
                  <option value="">-- Choose a Store Owner --</option>
                  {storeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
                {errors.ownerId && <span className="field-error">{errors.ownerId}</span>}
              </div>
            )}

            {ownerMode === 'new' && (
              <div
                className="form-stack"
                style={{
                  padding: '0.85rem',
                  background: 'var(--surface-muted)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <div className="form-group">
                  <div className="form-label-row">
                    <label className="form-label" htmlFor="new-owner-name">
                      Owner Full Name
                    </label>
                    <span
                      className={`char-hint ${
                        ownerNameLen >= 20 && ownerNameLen <= 60 ? 'valid' : ''
                      }`}
                    >
                      {ownerNameLen} / 20–60
                    </span>
                  </div>
                  <input
                    id="new-owner-name"
                    type="text"
                    className={`input ${errors['newOwner.name'] ? 'has-error' : ''}`}
                    value={newOwner.name}
                    onChange={(e) =>
                      setNewOwner((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                  {errors['newOwner.name'] && (
                    <span className="field-error">{errors['newOwner.name']}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-owner-email">
                    Owner Email
                  </label>
                  <input
                    id="new-owner-email"
                    type="email"
                    className={`input ${errors['newOwner.email'] ? 'has-error' : ''}`}
                    value={newOwner.email}
                    onChange={(e) =>
                      setNewOwner((p) => ({ ...p, email: e.target.value }))
                    }
                  />
                  {errors['newOwner.email'] && (
                    <span className="field-error">{errors['newOwner.email']}</span>
                  )}
                </div>

                <div className="form-group">
                  <div className="form-label-row">
                    <label className="form-label" htmlFor="new-owner-address">
                      Owner Address
                    </label>
                    <span className={`char-hint ${ownerAddressLen > 400 ? 'invalid' : ''}`}>
                      {ownerAddressLen} / 400
                    </span>
                  </div>
                  <input
                    id="new-owner-address"
                    type="text"
                    className={`input ${errors['newOwner.address'] ? 'has-error' : ''}`}
                    value={newOwner.address}
                    onChange={(e) =>
                      setNewOwner((p) => ({ ...p, address: e.target.value }))
                    }
                  />
                  {errors['newOwner.address'] && (
                    <span className="field-error">{errors['newOwner.address']}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-owner-password">
                    Owner Password
                  </label>
                  <input
                    id="new-owner-password"
                    type="password"
                    className={`input ${errors['newOwner.password'] ? 'has-error' : ''}`}
                    value={newOwner.password}
                    onChange={(e) =>
                      setNewOwner((p) => ({ ...p, password: e.target.value }))
                    }
                  />
                  <div className="password-rules">
                    <span className={`rule-chip ${ownerPasswordChecks.length ? 'ok' : ''}`}>
                      8–16 chars
                    </span>
                    <span className={`rule-chip ${ownerPasswordChecks.uppercase ? 'ok' : ''}`}>
                      1 uppercase
                    </span>
                    <span className={`rule-chip ${ownerPasswordChecks.special ? 'ok' : ''}`}>
                      1 special char
                    </span>
                  </div>
                  {errors['newOwner.password'] && (
                    <span className="field-error">{errors['newOwner.password']}</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
