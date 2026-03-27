import { useState } from 'react';
import { apiFetch } from '../api/client';

interface InquiryFormProps {
  contractorId: string;
  listingId?: string;
  onSuccess?: () => void;
}

export default function InquiryForm({ contractorId, listingId, onSuccess }: InquiryFormProps) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRateLimited(false);
    setSubmitting(true);

    try {
      await apiFetch('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ contractor_id: contractorId, listing_id: listingId, message }),
      });
      setSent(true);
      setMessage('');
      onSuccess?.();
    } catch (err: unknown) {
      const e = err as { status?: number; body?: { message?: string } };
      if (e.status === 429) {
        setRateLimited(true);
      } else {
        setError(e.body?.message || 'Failed to send inquiry. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-lg bg-green-50 p-4 text-sm text-green-800">
        Your inquiry was sent successfully.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Describe what you need..."
        rows={4}
        required
        className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {rateLimited && (
        <p className="text-sm text-red-600">
          You've reached the limit of 10 inquiries to this contractor in the past 24 hours.
        </p>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || !message.trim()}
        className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? 'Sending…' : 'Send Inquiry'}
      </button>
    </form>
  );
}
