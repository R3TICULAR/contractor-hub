interface StarRatingProps {
  rating: number;
  max?: number;
  interactive?: boolean;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClass = { sm: 'text-sm', md: 'text-xl', lg: 'text-3xl' };

/** Round to nearest 0.5 for half-star support */
function roundHalf(n: number) {
  return Math.round(n * 2) / 2;
}

export default function StarRating({
  rating,
  max = 5,
  interactive = false,
  onChange,
  size = 'md',
}: StarRatingProps) {
  const rounded = roundHalf(rating);

  return (
    <span
      className={`inline-flex items-center gap-0.5 ${sizeClass[size]}`}
      aria-label={`Rating: ${rating} out of ${max}`}
      role={interactive ? 'radiogroup' : 'img'}
    >
      {Array.from({ length: max }, (_, i) => {
        const starValue = i + 1;
        const filled = rounded >= starValue;
        const half = !filled && rounded >= starValue - 0.5;

        const label = `${starValue} star${starValue > 1 ? 's' : ''}`;

        if (interactive) {
          return (
            <button
              key={i}
              type="button"
              aria-label={label}
              onClick={() => onChange?.(starValue)}
              className={`leading-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded ${
                filled ? 'text-yellow-400' : 'text-gray-300'
              }`}
            >
              ★
            </button>
          );
        }

        return (
          <span
            key={i}
            aria-hidden="true"
            className={filled ? 'text-yellow-400' : half ? 'text-yellow-200' : 'text-gray-300'}
          >
            ★
          </span>
        );
      })}
    </span>
  );
}
