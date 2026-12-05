import { ShieldCheck, Star, Store } from 'lucide-react';
import { BrandLogo } from './BrandLogo.jsx';

export function AuthLayout({ children }) {
  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <div className="auth-aside-content">
          <BrandLogo inverted size={36} />

          <h2 className="auth-aside-headline">
            Honest neighborhood ratings, built for local storefronts.
          </h2>
          <p className="auth-aside-copy">
            One unified portal for customers, store proprietors, and platform administrators to
            rate, review, and monitor local stores.
          </p>

          <div className="role-highlights">
            <div className="role-highlight-item">
              <div className="role-highlight-title">
                <Star size={15} color="#E5A024" />
                <span>Normal Users</span>
              </div>
              <div className="role-highlight-desc">
                Search registered stores by name or address and submit or update 1–5 star ratings.
              </div>
            </div>

            <div className="role-highlight-item">
              <div className="role-highlight-title">
                <Store size={15} color="#E5A024" />
                <span>Store Owners</span>
              </div>
              <div className="role-highlight-desc">
                Track live average ratings, star breakdowns, and every customer review in one place.
              </div>
            </div>

            <div className="role-highlight-item">
              <div className="role-highlight-title">
                <ShieldCheck size={15} color="#E5A024" />
                <span>System Administrators</span>
              </div>
              <div className="role-highlight-desc">
                Onboard stores, manage users across all roles, and filter or sort platform listings.
              </div>
            </div>
          </div>
        </div>

        <div className="auth-aside-footer">
          STORERATE · POSTGRESQL + EXPRESS + REACT
        </div>
      </aside>

      <main className="auth-main">{children}</main>
    </div>
  );
}
