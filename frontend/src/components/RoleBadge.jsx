export const ROLE_LABELS = {
  ADMIN: 'System Admin',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export function RoleBadge({ role }) {
  const cls =
    role === 'ADMIN'
      ? 'badge badge-admin'
      : role === 'STORE_OWNER'
      ? 'badge badge-owner'
      : 'badge badge-user';

  return <span className={cls}>{ROLE_LABELS[role] || role}</span>;
}
