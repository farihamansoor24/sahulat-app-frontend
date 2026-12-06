import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api, { SERVER_ORIGIN } from '../api/axios.js';

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || SERVER_ORIGIN).replace(/\/+$/, '');
const POLL_INTERVAL_MS = 5000;

export function useRealtimeUpdates({ token, user, onDataSync }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [socketConnected, setSocketConnected] = useState(false);
  const [toasts, setToasts] = useState([]);

  const onDataSyncRef = useRef(onDataSync);
  onDataSyncRef.current = onDataSync;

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
    if (!token) return;
    try {
      const { data } = await api.get('/notifications');
      if (data?.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      // Quietly ignore transient background poll errors
    }
  }, [token]);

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

  // Socket.IO connection
  useEffect(() => {
    if (!token || !user?._id) {
      setSocketConnected(false);
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('connect_error', () => {
      setSocketConnected(false);
    });

    socket.on('new_job_alert', (payload) => {
      pushToast({
        type: 'job',
        title: `New Job Alert · ${payload.trackingNumber || ''}`,
        message: `${payload.serviceTitle || 'Service'} requested by ${payload.customerName || 'Customer'} for ${payload.slotDate} at ${payload.slotTime}.`,
      });
      fetchNotifications();
      onDataSyncRef.current?.();
    });

    socket.on('booking_status_updated', (payload) => {
      const statusLabel = payload.status
        ? `Status: ${payload.status}`
        : payload.paymentStatus
          ? `Payment: ${payload.paymentStatus}`
          : 'Updated';
      pushToast({
        type: 'status',
        title: `Booking ${payload.trackingNumber || ''} Updated`,
        message: `${statusLabel}${payload.note ? ` — ${payload.note}` : ''}`,
      });
      fetchNotifications();
      onDataSyncRef.current?.();
    });

    socket.on('notification:new', (notification) => {
      setNotifications((prev) => {
        if (prev.some((item) => item._id === notification._id)) {
          return prev;
        }
        return [notification, ...prev];
      });
      setUnreadCount((prev) => prev + 1);
    });

    socket.on('provider_onboarding_submitted', (payload) => {
      pushToast({
        type: 'verification',
        title: 'Provider Onboarding Submitted',
        message: `${payload.name} (${payload.category}) submitted documents for review.`,
      });
      fetchNotifications();
      onDataSyncRef.current?.();
    });

    return () => {
      socket.disconnect();
      setSocketConnected(false);
    };
  }, [token, user?._id, fetchNotifications, pushToast]);

  // Smart Polling: every 5s ONLY while tab is visible (seamless Vercel fallback)
  useEffect(() => {
    if (!token) return undefined;

    fetchNotifications();

    let timerId = null;

    const runPollTick = () => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
        onDataSyncRef.current?.();
      }
    };

    const startPolling = () => {
      if (timerId) clearInterval(timerId);
      if (document.visibilityState === 'visible') {
        timerId = setInterval(runPollTick, POLL_INTERVAL_MS);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runPollTick();
        startPolling();
      } else if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timerId) clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [token, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    socketConnected,
    toasts,
    dismissToast,
    pushToast,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications,
  };
}

export default useRealtimeUpdates;
