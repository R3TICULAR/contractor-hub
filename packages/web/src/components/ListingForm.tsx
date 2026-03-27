import { useState, useEffect } from 'react';
import { apiFetch } from '../api/client';
import ErrorMessage from './ErrorMessage';
import LoadingSpinner from './LoadingSpinner';

interface ListingFormProps {
  listing?: {
    id: string;
    title: string;
    description?: string;
    category_id: string;
    price_min: number;
    price_max?: number;
    availability?: string;
  };
  onSuccess: () => void;
  onCancel: () => void;
}

interface Category {
  id: string;
  name: string;
}

interface FieldError {
  field: string;
  message: string;
}

interface ValidationErrorBody {
  error: string;
  fields?: FieldError[];
}

interface ListingImage {
  id: string;
  position: number;
  storage_key: string;
}

interface ListingWithImages {
  id: string;
  images?: ListingImage[];
}

export default function ListingForm({ listing, onSuccess, onCancel }: ListingFormProps) {
  const isEditMode = Boolean(listing);

  // Form fields
  const [title, setTitle] = useState(listing?.title ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [categoryId, setCategoryId] = useState(listing?.category_id ?? '');
  const [priceMin, setPriceMin] = useState(listing?.price_min != null ? String(listing.price_min) : '');
  const [priceMax, setPriceMax] = useState(listing?.price_max != null ? String(listing.price_max) : '');
  const [availability, setAvailability] = useState(listing?.availability ?? '');

  // UI state
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Image state (edit mode only)
  const [imageCount, setImageCount] = useState(0);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Load categories on mount
  useEffect(() => {
    apiFetch<Category[]>('/categories')
      .then(setCategories)
      .catch(() => {/* silently ignore — user will see empty select */})
      .finally(() => setCategoriesLoading(false));
  }, []);

  // Load existing image count in edit mode
  useEffect(() => {
    if (!isEditMode || !listing?.id) return;
    apiFetch<ListingWithImages>(`/listings/${listing.id}`)
      .then((data) => setImageCount(data.images?.length ?? 0))
      .catch(() => {/* ignore */});
  }, [isEditMode, listing?.id]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    const payload = {
      title,
      description,
      category_id: categoryId,
      price_min: priceMin !== '' ? Number(priceMin) : undefined,
      price_max: priceMax !== '' ? Number(priceMax) : undefined,
      availability: availability || undefined,
    };

    try {
      if (isEditMode && listing) {
        await apiFetch(`/listings/${listing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/listings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      onSuccess();
    } catch (err: unknown) {
      const e = err as { status?: number; body?: ValidationErrorBody; message?: string };
      if (e.status === 400 && e.body?.error === 'VALIDATION_ERROR' && e.body.fields) {
        const errors: Record<string, string> = {};
        for (const f of e.body.fields) {
          errors[f.field] = f.message;
        }
        setFieldErrors(errors);
      } else {
        setSubmitError(e.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !listing?.id) return;

    if (imageCount >= 10) {
      setImageError('Maximum of 10 images allowed per listing.');
      return;
    }

    setImageUploading(true);
    setImageError(null);

    try {
      // Get pre-signed URL
      const { url } = await apiFetch<{ url: string }>(`/listings/${listing.id}/images`, {
        method: 'POST',
        body: JSON.stringify({ filename: file.name, content_type: file.type }),
      });

      // Upload directly to S3
      await fetch(url, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });

      setImageCount((c) => c + 1);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setImageError(e.message || 'Image upload failed. Please try again.');
    } finally {
      setImageUploading(false);
      // Reset file input
      e.target.value = '';
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Global submit error */}
      {submitError && <ErrorMessage message={submitError} />}

      {/* Title */}
      <div>
        <label htmlFor="lf-title" className="block text-sm font-medium text-gray-700 mb-1">
          Title <span aria-hidden="true" className="text-red-500">*</span>
        </label>
        <input
          id="lf-title"
          type="text"
          required
          value={title}
          onChange={(e) => { setTitle(e.target.value); clearFieldError('title'); }}
          className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            fieldErrors.title ? 'border-red-400' : 'border-gray-300'
          }`}
          placeholder="e.g. Professional Plumbing Services"
        />
        {fieldErrors.title && (
          <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="lf-description" className="block text-sm font-medium text-gray-700 mb-1">
          Description <span aria-hidden="true" className="text-red-500">*</span>
        </label>
        <textarea
          id="lf-description"
          required
          rows={5}
          maxLength={2000}
          value={description}
          onChange={(e) => { setDescription(e.target.value); clearFieldError('description'); }}
          className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y ${
            fieldErrors.description ? 'border-red-400' : 'border-gray-300'
          }`}
          placeholder="Describe your service in detail…"
        />
        <div className="flex items-start justify-between mt-1">
          {fieldErrors.description
            ? <p className="text-xs text-red-600">{fieldErrors.description}</p>
            : <span />}
          <p className={`text-xs ml-auto ${description.length > 1900 ? 'text-orange-500' : 'text-gray-400'}`}>
            {description.length}/2000
          </p>
        </div>
      </div>

      {/* Category */}
      <div>
        <label htmlFor="lf-category" className="block text-sm font-medium text-gray-700 mb-1">
          Category <span aria-hidden="true" className="text-red-500">*</span>
        </label>
        {categoriesLoading ? (
          <LoadingSpinner size="sm" className="justify-start py-1" />
        ) : (
          <select
            id="lf-category"
            required
            value={categoryId}
            onChange={(e) => { setCategoryId(e.target.value); clearFieldError('category_id'); }}
            className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white ${
              fieldErrors.category_id ? 'border-red-400' : 'border-gray-300'
            }`}
          >
            <option value="">Select a category…</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        )}
        {fieldErrors.category_id && (
          <p className="mt-1 text-xs text-red-600">{fieldErrors.category_id}</p>
        )}
      </div>

      {/* Price range */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="lf-price-min" className="block text-sm font-medium text-gray-700 mb-1">
            Min Price ($) <span aria-hidden="true" className="text-red-500">*</span>
          </label>
          <input
            id="lf-price-min"
            type="number"
            required
            min={0}
            step="0.01"
            value={priceMin}
            onChange={(e) => { setPriceMin(e.target.value); clearFieldError('price_min'); }}
            className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              fieldErrors.price_min ? 'border-red-400' : 'border-gray-300'
            }`}
            placeholder="0"
          />
          {fieldErrors.price_min && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.price_min}</p>
          )}
        </div>

        <div>
          <label htmlFor="lf-price-max" className="block text-sm font-medium text-gray-700 mb-1">
            Max Price ($) <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="lf-price-max"
            type="number"
            min={0}
            step="0.01"
            value={priceMax}
            onChange={(e) => { setPriceMax(e.target.value); clearFieldError('price_max'); }}
            className={`w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              fieldErrors.price_max ? 'border-red-400' : 'border-gray-300'
            }`}
            placeholder="e.g. 200"
          />
          {fieldErrors.price_max && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.price_max}</p>
          )}
        </div>
      </div>

      {/* Availability */}
      <div>
        <label htmlFor="lf-availability" className="block text-sm font-medium text-gray-700 mb-1">
          Availability <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          id="lf-availability"
          type="text"
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="e.g. Weekdays 9am-5pm"
        />
      </div>

      {/* Photos section */}
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Photos</h4>
        {isEditMode ? (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">
              {imageCount} / 10 photos uploaded
            </p>
            {imageError && <ErrorMessage message={imageError} className="text-xs" />}
            {imageCount < 10 ? (
              <div>
                <label
                  htmlFor="lf-image-upload"
                  className={`inline-flex items-center gap-2 cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors ${
                    imageUploading ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  {imageUploading ? (
                    <>
                      <LoadingSpinner size="sm" className="inline-flex" />
                      Uploading…
                    </>
                  ) : (
                    'Add Photo'
                  )}
                  <input
                    id="lf-image-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleImageUpload}
                    disabled={imageUploading}
                  />
                </label>
                <p className="mt-1 text-xs text-gray-400">Max 5 MB per image. Requires S3 configuration.</p>
              </div>
            ) : (
              <p className="text-xs text-gray-500">Maximum of 10 photos reached.</p>
            )}
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Save the listing first, then add photos from the edit form.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="w-full sm:w-auto rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="w-full sm:w-auto rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {submitting && <LoadingSpinner size="sm" className="inline-flex" />}
          {isEditMode ? 'Save Changes' : 'Create Listing'}
        </button>
      </div>
    </form>
  );
}
