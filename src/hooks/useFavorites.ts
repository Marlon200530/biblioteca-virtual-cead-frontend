import { useState, useCallback, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    const stored = localStorage.getItem('favorites');
    return stored ? new Set(JSON.parse(stored)) : new Set(['1', '3', '8']);
  });
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!isAuthenticated) return;
      try {
        const response = await api.favorites.list();
        if (cancelled) return;
        const list = Array.isArray(response) ? response : response.favorites ?? [];
        const next = new Set(list);
        setFavorites(next);
        localStorage.setItem('favorites', JSON.stringify([...next]));
      } catch {
        // fallback to localStorage
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const toggleFavorite = useCallback((materialId: string) => {
    setFavorites(prev => {
      const next = new Set(prev);
      if (next.has(materialId)) {
        next.delete(materialId);
        api.favorites.remove(materialId).catch(() => {
          // keep optimistic update
        });
      } else {
        next.add(materialId);
        api.favorites.add(materialId).catch(() => {
          // keep optimistic update
        });
      }
      localStorage.setItem('favorites', JSON.stringify([...next]));
      return next;
    });
  }, []);

  const isFavorite = useCallback((materialId: string) => {
    return favorites.has(materialId);
  }, [favorites]);

  return {
    favorites,
    toggleFavorite,
    isFavorite,
  };
}
