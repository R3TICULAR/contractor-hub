import { Link } from 'react-router-dom';
import StarRating from './StarRating';
import CategoryBadge from './CategoryBadge';

interface Listing {
  id: string;
  title: string;
  category_id: string;
  category_name?: string;
  price_min: number;
  price_max?: number;
  avg_rating?: number;
  review_count?: number;
  contractor_name?: string;
  is_verified?: boolean;
  image_url?: string;
}

interface ListingCardProps {
  listing: Listing;
}

function formatPrice(min: number, max?: number): string {
  const fmt = (n: number) => `$${Number(n).toFixed(0)}`;
  return max && Number(max) !== Number(min) ? `${fmt(min)} – ${fmt(max)}` : fmt(min);
}

export default function ListingCard({ listing }: ListingCardProps) {
  const {
    id,
    title,
    category_name,
    price_min,
    price_max,
    avg_rating,
    review_count,
    contractor_name,
    is_verified,
    image_url,
  } = listing;

  return (
    <Link
      to={`/listings/${id}`}
      className="block w-full bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
    >
      {/* Image */}
      <div className="w-full h-40 bg-gray-100 overflow-hidden">
        {image_url ? (
          <img
            src={image_url}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-blue-50">
            <svg className="w-10 h-10 text-blue-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z" />
            </svg>
          </div>
        )}
      </div>

      <div className="p-4 space-y-2">
        {/* Title */}
        <h3 className="text-base font-semibold text-gray-900 line-clamp-2">{title}</h3>

        {/* Category */}
        {category_name && <CategoryBadge name={category_name} />}

        {/* Price */}
        <p className="text-sm font-medium text-gray-700">{formatPrice(price_min, price_max)}</p>

        {/* Rating */}
        {avg_rating != null && Number(avg_rating) > 0 && (
          <div className="flex items-center gap-1">
            <StarRating rating={Number(avg_rating)} size="sm" />
            <span className="text-xs text-gray-500">
              {Number(avg_rating).toFixed(1)}
              {review_count != null && ` (${review_count})`}
            </span>
          </div>
        )}

        {/* Footer: contractor + verified */}
        <div className="flex items-center justify-between pt-1">
          {contractor_name && (
            <span className="text-xs text-gray-500 truncate">{contractor_name}</span>
          )}
          {is_verified && (
            <span className="ml-auto text-xs font-medium text-blue-600 flex items-center gap-0.5">
              ✓ Verified
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
