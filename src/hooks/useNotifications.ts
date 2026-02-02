import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';

export interface Notification {
  id: string;
  type: 'success' | 'info' | 'warning' | 'achievement';
  title: string;
  message?: string;
  createdAt: string;
  read: boolean;
}

interface UseNotificationsResult {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  notifyReadingStart: (materialTitle: string) => void;
  notifyReadingComplete: (materialTitle: string) => void;
  notifyProgress: (materialTitle: string, percentage: number) => void;
  notifyAchievement: (title: string, message: string) => void;
}

const STORAGE_KEY = 'notifications';

export function useNotifications(): UseNotificationsResult {
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const createId = () => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return `fallback-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: createId(),
      createdAt: new Date().toISOString(),
      read: false,
    };

    setNotifications(prev => [newNotification, ...prev].slice(0, 50)); // Keep last 50
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const notifyReadingStart = useCallback((materialTitle: string) => {
    toast.info('Leitura iniciada', {
      description: `A ler "${materialTitle}"`,
    });
    addNotification({
      type: 'info',
      title: 'Leitura iniciada',
      message: `Começou a ler "${materialTitle}"`,
    });
  }, [addNotification]);

  const notifyReadingComplete = useCallback((materialTitle: string) => {
    toast.success('Leitura concluída! 🎉', {
      description: `Terminou "${materialTitle}"`,
    });
    addNotification({
      type: 'success',
      title: 'Leitura concluída',
      message: `Parabéns! Concluiu "${materialTitle}"`,
    });
  }, [addNotification]);

  const notifyProgress = useCallback((materialTitle: string, percentage: number) => {
    if (percentage === 25 || percentage === 50 || percentage === 75) {
      toast.info(`${percentage}% concluído`, {
        description: `Progresso em "${materialTitle}"`,
      });
    }
  }, []);

  const notifyAchievement = useCallback((title: string, message: string) => {
    toast.success(title, {
      description: message,
      icon: '🏆',
    });
    addNotification({
      type: 'achievement',
      title,
      message,
    });
  }, [addNotification]);

  return {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    notifyReadingStart,
    notifyReadingComplete,
    notifyProgress,
    notifyAchievement,
  };
}
