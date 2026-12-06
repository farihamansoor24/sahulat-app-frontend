import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios.js';

const POLL_INTERVAL_MS = 5000;

export function useRealtimeUpdates({ token, user, onDataSync }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);

  const onDataSyncRef = useRef(onDataSync);
  onDataSyncRef.current = onDataSync;

  const knownIdsRef = useRef(new Set());
  const initializedRef = useRef(false);
  const inFlightRef = useRef(false);

  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const nextToast = { id, ...toast };
    setToasts((prev) => [nextToast, ...prev].slice(0, 4));

    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const dismissToast = useCallback((toastId) => {
    setToasts((prev) => prev.filter((item) => item.id !== toastId));
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!token || inFlightRef.current) return false;
    inFlightRef.current = true;
    try {
      const { data } = await api.get('/notifications');
      if (data?.success) {
        const list = data.notifications || [];
        setNotifications(list);
        setUnreadCount(data.unreadCount || 0);

        if (!initializedRef.current) {
          knownIdsRef.current = new Set(list.map((item) => item._id));
          initializedRef.current = true;
        } else {
          const newlyArrivedUnread = list.filter(
            (item) => !item.isRead && !knownIdsRef.current.has(item._id)
          );

          for (const item of list) {
            knownIdsRef.current.add(item._id);
          }

          if (newlyArrivedUnread.length > 0) {
            for (const notif of newlyArrivedUnread.slice(0, 2)) {
              pushToast({
                type: notif.type || 'status',
                title: notif.title || 'New Notification',
                message: notif.message || '',
              });
            }
            return true;
          }
        }
      }
      return false;
    } catch {
      // Quietly ignore transient background poll errors
      return false;
    } finally {
      inFlightRef.current = false;
    }
  }, [token, pushToast]);

  const markAsRead = useCallback(async (notificationId) => {
    try {
      const { data } = await api.patch(`/notifications/${notificationId}/read`);
      if (data?.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Ignore
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const { data } = await api.patch('/notifications/read-all');
      if (data?.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Smart Polling: polls /api/notifications every 5s ONLY when tab is active/visible
  // Triggers toast alerts for newly arrived unread notifications and syncs dashboard data
  useEffect(() => {
    if (!token || !user?._id) {
      knownIdsRef.current = new Set();
      initializedRef.current = false;
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }

    let timerId = null;

    const runPollTick = async (forceDataSync = false) => {
      if (document.visibilityState !== 'visible') return;
      const hasNew = await fetchNotifications();
      if (forceDataSync || hasNew) {
        onDataSyncRef.current?.();
      }
    };

    const startPolling = () => {
      if (timerId) clearInterval(timerId);
      if (document.visibilityState === 'visible') {
        timerId = setInterval(() => {
          runPollTick(true);
        }, POLL_INTERVAL_MS);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runPollTick(true);
        startPolling();
      } else if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    runPollTick(false);
    startPolling();

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    return () => {
      if (timerId) clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [token, user?._id, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    socketConnected: false,
    toasts,
    dismissToast,
    pushToast,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications,
  };
}

export default useRealtimeUpdates;
