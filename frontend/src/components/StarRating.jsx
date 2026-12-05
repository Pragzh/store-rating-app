import { Star } from 'lucide-react';

export function RatingBadge({ rating, count }) {
  if (rating === null || rating === undefined) {
    return <span style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>No ratings yet</span>;
  }

  return (
    <span className="rating-pill">
      <Star size={15} fill="var(--star)" color="var(--star)" />
      <span>{Number(rating).toFixed(2).replace(/\.00$/, '.0')}</span>
      {typeof count === 'number' && (
        <span style={{ color: 'var(--text-light)', fontWeight: 400, fontSize: '0.8rem' }}>
          ({count})
        </span>
      )}
    </span>
  );
}

export function StarRatingInput({ value, onChange, disabled = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem' }}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Number(value || 0);
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            className={`star-btn ${filled ? 'filled' : ''}`}
            aria-label={`Rate ${star} out of 5`}
            title={`${star} star${star > 1 ? 's' : ''}`}
          >
            <Star size={18} fill={filled ? 'currentColor' : 'none'} />
          </button>
        );
      })}
    </div>
  );
}
