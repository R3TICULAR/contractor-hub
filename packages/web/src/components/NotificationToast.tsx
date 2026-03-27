import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationToast() {
  const { notifications, dismissNotification } = useAuth();

  // Auto-dismiss after 5 seconds
  useEffect(() => {
    if (notifications.length === 0) return;
    const latest = notifications[0];
    const timer = setTimeout(() => dismissNotification(latest.id), 5000);
    return () => clearTimeout(timer);
  }, [notifications, dismissNotification]);

  if (notifications.length === 0) return null;

  const latest = notifications[0];

  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-start gap-3 rounded-lg bg-gray-900 px-4 py-3 text-white shadow-lg sm:bottom-6 sm:right-6"
    >
      <div className="flex-1">
        <p className="text-sm font-medium">New inquiry received</p>
        {notifications.length > 1 && (
          <p className="text-xs text-gray-400">+{notifications.length - 1} more</p>
        )}
      </div>
      <button
        onClick={() => dismissNotification(latest.id)}
        aria-label="Dismiss notification"
        className="ml-2 text-gray-400 hover:text-white"
      >
        ✕
      </button>
    </div>
  );
}
