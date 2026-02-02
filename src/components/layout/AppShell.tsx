import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { createContext, useContext, useEffect, useRef } from 'react';
import { Header } from './Header';
import { useAuth } from '@/hooks/useAuth';
import { useNotifications } from '@/hooks/useNotifications';
import { useReadingProgress } from '@/hooks/useReadingProgress';
import { useMaterialsStore } from '@/hooks/useMaterialsStore';
import { Material, MaterialType, MaterialStatus } from '@/types';

export interface AppContextType {
  notifyReadingStart: (title: string) => void;
  notifyReadingComplete: (title: string) => void;
  notifyProgress: (title: string, percentage: number) => void;
  notifyAchievement: (title: string, message: string) => void;
  updateProgress: (materialId: string, currentPage: number, totalPages: number) => void;
  getProgress: (materialId: string) => import('@/hooks/useReadingProgress').ReadingProgress | undefined;
  getRecentlyRead: (limit?: number) => import('@/hooks/useReadingProgress').ReadingProgress[];
  getCompletedCount: () => number;
  getInProgressCount: () => number;
  getTotalReadingTime: () => number;
  // Materials store
  materials: Material[];
  addMaterial: (data: { title: string; type: MaterialType; course: string; year?: number; description?: string; pdfFile?: File }) => Material;
  updateMaterial: (id: string, data: { title?: string; type?: MaterialType; course?: string; year?: number; description?: string; status?: MaterialStatus }) => void;
  updateMaterialStatus: (id: string, status: MaterialStatus) => void;
  deleteMaterial: (id: string) => void;
  getActiveMaterials: () => Material[];
  // Auth
  isAdmin: boolean;
}

export const AppContext = createContext<AppContextType | null>(null);

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppShell');
  }
  return context;
}

export function AppShell() {
  const { user, isAuthenticated, isAdmin, isContentManager, needsProfile, needsPasswordChange, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const lastRedirectRef = useRef<string | null>(null);
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    clearNotifications,
    notifyReadingStart,
    notifyReadingComplete,
    notifyProgress,
    notifyAchievement,
  } = useNotifications();
  const { 
    updateProgress, 
    getProgress,
    getRecentlyRead,
    getCompletedCount,
    getInProgressCount,
    getTotalReadingTime,
  } = useReadingProgress();
  const {
    materials,
    addMaterial,
    updateMaterial,
    updateMaterialStatus,
    deleteMaterial,
    getActiveMaterials,
  } = useMaterialsStore();

  const redirectTarget = !isAuthenticated || !user
    ? "/login"
    : needsPasswordChange
      ? "/app/change-password"
      : needsProfile
        ? "/app/profile"
        : null;

  useEffect(() => {
    if (!redirectTarget) {
      lastRedirectRef.current = null;
      return;
    }
    if (location.pathname === redirectTarget) return;
    if (lastRedirectRef.current === redirectTarget) return;
    lastRedirectRef.current = redirectTarget;
    navigate(redirectTarget, { replace: true });
  }, [redirectTarget, location.pathname, navigate]);

  if (redirectTarget && location.pathname !== redirectTarget) {
    return null;
  }

  const isReaderRoute = location.pathname.startsWith('/app/reader/');

  const contextValue: AppContextType = {
    notifyReadingStart,
    notifyReadingComplete,
    notifyProgress,
    notifyAchievement,
    updateProgress,
    getProgress,
    getRecentlyRead,
    getCompletedCount,
    getInProgressCount,
    getTotalReadingTime,
    materials,
    addMaterial,
    updateMaterial,
    updateMaterialStatus,
    deleteMaterial,
    getActiveMaterials,
    isAdmin: isAdmin || isContentManager,
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className="min-h-screen bg-background">
        {!isReaderRoute && (
          <Header 
            user={user} 
            onLogout={logout}
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
            onClearNotifications={clearNotifications}
          />
        )}
        {isReaderRoute ? (
          <Outlet />
        ) : (
          <main className="page-container py-8">
            <Outlet />
          </main>
        )}
      </div>
    </AppContext.Provider>
  );
}
