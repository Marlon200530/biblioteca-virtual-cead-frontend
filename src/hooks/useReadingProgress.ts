import { useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export interface ReadingProgress {
  materialId: string;
  currentPage: number;
  totalPages: number;
  percentage: number;
  lastReadAt: string;
  completed: boolean;
  startedAt: string;
}

interface UseReadingProgressResult {
  progress: Map<string, ReadingProgress>;
  getProgress: (materialId: string) => ReadingProgress | undefined;
  updateProgress: (materialId: string, currentPage: number, totalPages: number) => void;
  markAsCompleted: (materialId: string) => void;
  getRecentlyRead: (limit?: number) => ReadingProgress[];
  getCompletedCount: () => number;
  getInProgressCount: () => number;
  getTotalReadingTime: () => number;
}

const STORAGE_KEY_PREFIX = 'reading_progress';

export function useReadingProgress(): UseReadingProgressResult {
  const { isAuthenticated, user } = useAuth();
  const storageKey = user?.id ? `${STORAGE_KEY_PREFIX}:${user.id}` : `${STORAGE_KEY_PREFIX}:anonymous`;
  const [progress, setProgress] = useState<Map<string, ReadingProgress>>(new Map());

  // Persist to localStorage
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    const obj = Object.fromEntries(progress);
    localStorage.setItem(storageKey, JSON.stringify(obj));
  }, [progress, storageKey, isAuthenticated, user?.id]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setProgress(new Map());
      return;
    }
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed = JSON.parse(stored);
      setProgress(new Map(Object.entries(parsed)));
      return;
    }
    setProgress(new Map());
  }, [isAuthenticated, storageKey, user?.id]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    let cancelled = false;

    api.readingProgress
      .list()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        if (!list.length) return;

        setProgress((prev) => {
          const next = new Map(prev);

          list.forEach((item) => {
            const materialId = String(
              (item as any).material_id ?? (item as any).materialId ?? ''
            );
            if (!materialId) return;

            const currentPage = Number((item as any).current_page ?? (item as any).currentPage ?? 0);
            const totalPages = Number((item as any).total_pages ?? (item as any).totalPages ?? 0);
            const rawPercentage =
              (item as any).percentage ??
              (totalPages > 0 ? (currentPage / totalPages) * 100 : 0);
            const percentage = Math.round(Number(rawPercentage) || 0);
            const lastReadAt =
              (item as any).updated_at ??
              (item as any).updatedAt ??
              new Date().toISOString();
            const existing = next.get(materialId);

            next.set(materialId, {
              materialId,
              currentPage,
              totalPages,
              percentage,
              lastReadAt,
              completed: percentage >= 100 || (totalPages > 0 && currentPage >= totalPages),
              startedAt: existing?.startedAt ?? lastReadAt,
            });
          });

          return next;
        });
      })
      .catch(() => {
        // ignore sync failures
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id]);

  const getProgress = useCallback((materialId: string) => {
    return progress.get(materialId);
  }, [progress]);

  const updateProgress = useCallback((materialId: string, currentPage: number, totalPages: number) => {
    setProgress(prev => {
      const next = new Map(prev);
      const existing = next.get(materialId);
      const percentage = totalPages > 0 ? Math.round((currentPage / totalPages) * 100) : 0;
      const completed = currentPage >= totalPages;

      next.set(materialId, {
        materialId,
        currentPage,
        totalPages,
        percentage,
        lastReadAt: new Date().toISOString(),
        completed,
        startedAt: existing?.startedAt || new Date().toISOString(),
      });

      return next;
    });
    api.readingProgress.update(materialId, { currentPage, totalPages }).catch(() => {
      // keep local progress if sync fails
    });
  }, []);

  const markAsCompleted = useCallback((materialId: string) => {
    setProgress(prev => {
      const next = new Map(prev);
      const existing = next.get(materialId);
      
      if (existing) {
        next.set(materialId, {
          ...existing,
          completed: true,
          percentage: 100,
          currentPage: existing.totalPages,
          lastReadAt: new Date().toISOString(),
        });
      }

      return next;
    });
  }, []);

  const getRecentlyRead = useCallback((limit = 5) => {
    return Array.from(progress.values())
      .sort((a, b) => new Date(b.lastReadAt).getTime() - new Date(a.lastReadAt).getTime())
      .slice(0, limit);
  }, [progress]);

  const getCompletedCount = useCallback(() => {
    return Array.from(progress.values()).filter(p => p.completed).length;
  }, [progress]);

  const getInProgressCount = useCallback(() => {
    return Array.from(progress.values()).filter(p => !p.completed && p.percentage > 0).length;
  }, [progress]);

  const getTotalReadingTime = useCallback(() => {
    // Estimate: 2 minutes per page read
    const totalPages = Array.from(progress.values()).reduce((acc, p) => acc + p.currentPage, 0);
    return totalPages * 2;
  }, [progress]);

  return {
    progress,
    getProgress,
    updateProgress,
    markAsCompleted,
    getRecentlyRead,
    getCompletedCount,
    getInProgressCount,
    getTotalReadingTime,
  };
}
