import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

interface Reply {
  id: string;
  inquiry_id: string;
  sender_id: string;
  message: string;
  created_at: string;
}

interface Inquiry {
  id: string;
  consumer_id: string;
  contractor_id: string;
  listing_id: string | null;
  message: string;
  created_at: string;
  replies: Reply[];
}

export default function InquiryThreadPage() {
  const { user } = useAuth();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);

  async function fetchInquiries() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ inquiries: Inquiry[]; total: number }>('/inquiries');
      setInquiries(data.inquiries);
      setTotal(data.total);
      if (data.inquiries.length > 0 && !selected) {
        setSelected(data.inquiries[0]);
      }
    } catch {
      setError('Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchInquiries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setReplyError(null);
    setReplying(true);
    try {
      const reply = await apiFetch<Reply>(`/inquiries/${selected.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyText }),
      });
      setSelected((prev) => prev ? { ...prev, replies: [...prev.replies, reply] } : prev);
      setInquiries((prev) =>
        prev.map((inq) =>
          inq.id === selected.id ? { ...inq, replies: [...inq.replies, reply] } : inq
        )
      );
      setReplyText('');
    } catch (err: unknown) {
      const e = err as { body?: { message?: string } };
      setReplyError(e.body?.message || 'Failed to send reply.');
    } finally {
      setReplying(false);
    }
  }

  if (loading) return <div className="flex justify-center py-16"><LoadingSpinner /></div>;
  if (error) return <div className="p-4"><ErrorMessage message={error} /></div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold text-gray-900">
        {user?.role === 'contractor' ? 'Received Inquiries' : 'Sent Inquiries'}
        {total > 0 && <span className="ml-2 text-sm font-normal text-gray-500">({total})</span>}
      </h1>

      {inquiries.length === 0 ? (
        <p className="text-gray-500">No inquiries yet.</p>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:gap-0">
          {/* Thread list — full width on mobile, left panel on lg+ */}
          <aside className="w-full overflow-y-auto border-b border-gray-200 lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
            <ul className="divide-y divide-gray-100">
              {inquiries.map((inq) => (
                <li key={inq.id}>
                  <button
                    onClick={() => setSelected(inq)}
                    className={`w-full px-4 py-3 text-left hover:bg-gray-50 ${
                      selected?.id === inq.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <p className="truncate text-sm font-medium text-gray-900">{inq.message}</p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      {new Date(inq.created_at).toLocaleDateString()}
                      {inq.replies.length > 0 && (
                        <span className="ml-2 text-blue-600">{inq.replies.length} repl{inq.replies.length === 1 ? 'y' : 'ies'}</span>
                      )}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          {/* Thread detail — full width on mobile, right panel on lg+ */}
          <main className="flex-1 lg:pl-6">
            {selected ? (
              <div className="flex h-full flex-col">
                <div className="flex-1 space-y-4 overflow-y-auto">
                  {/* Original message */}
                  <div className="rounded-lg bg-gray-50 p-4">
                    <p className="text-xs text-gray-400 mb-1">
                      {new Date(selected.created_at).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-800">{selected.message}</p>
                  </div>

                  {/* Replies */}
                  {selected.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className={`rounded-lg p-4 ${
                        reply.sender_id === user?.id
                          ? 'ml-8 bg-blue-50'
                          : 'mr-8 bg-gray-50'
                      }`}
                    >
                      <p className="text-xs text-gray-400 mb-1">
                        {new Date(reply.created_at).toLocaleString()}
                      </p>
                      <p className="text-sm text-gray-800">{reply.message}</p>
                    </div>
                  ))}
                </div>

                {/* Reply form — contractors only */}
                {user?.role === 'contractor' && (
                  <form onSubmit={handleReply} className="mt-4 space-y-2 border-t border-gray-200 pt-4">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      rows={3}
                      required
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {replyError && <p className="text-sm text-red-600">{replyError}</p>}
                    <button
                      type="submit"
                      disabled={replying || !replyText.trim()}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {replying ? 'Sending…' : 'Reply'}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <p className="text-gray-400">Select an inquiry to view the thread.</p>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
