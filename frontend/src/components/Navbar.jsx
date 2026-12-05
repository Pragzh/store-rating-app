import { useState } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';
import { ChangePasswordModal } from './ChangePasswordModal.jsx';
import { RoleBadge } from './RoleBadge.jsx';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <BrandLogo size={32} />

          <div className="nav-actions">
            <div className="user-pill">
              <span className="avatar-circle" aria-hidden="true">
                {getInitials(user.name)}
              </span>
              <span className="user-pill-name" title={user.name}>
                {user.name}
              </span>
              <RoleBadge role={user.role} />
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPasswordModalOpen(true)}
            >
              <KeyRound size={14} />
              <span>Update Password</span>
            </button>

            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              <LogOut size={14} />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <ChangePasswordModal
        isOpen={passwordModalOpen}
        onClose={() => setPasswordModalOpen(false)}
      />
    </>
  );
}
