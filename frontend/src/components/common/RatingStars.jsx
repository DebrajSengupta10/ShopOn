import React from 'react';
import { Star } from 'lucide-react';

const RatingStars = ({ rating = 0, count, showCount = true, size = 16 }) => {
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center text-amber-400">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={size}
            className={`${
              star <= rounded
                ? 'fill-amber-400 text-amber-400'
                : star - 0.5 <= rounded
                ? 'fill-amber-400/50 text-amber-400'
                : 'text-slate-300'
            }`}
          />
        ))}
      </div>
      {showCount && (
        <span className="text-xs font-semibold text-slate-700">
          {rating.toFixed(1)} {count !== undefined && <span className="text-slate-400 font-normal">({count})</span>}
        </span>
      )}
    </div>
  );
};

export default RatingStars;

