import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { User } from '@/types';
import { api } from '@/lib/api';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  needsProfile: boolean;
  needsPasswordChange: boolean;
}

const listeners = new Set<() => void>();
let didHydrate = false;

function readInitialState(): AuthState {
  const stored = localStorage.getItem('auth');
  if (stored) {
    const parsed = JSON.parse(stored) as { user: User; needsProfile?: boolean; needsPasswordChange?: boolean; token?: string };
    return {
      user: parsed.user,
      needsProfile: Boolean(parsed.needsProfile),
      needsPasswordChange: Boolean((parsed as { needsPasswordChange?: boolean }).needsPasswordChange),
      isAuthenticated: true,
      isLoading: false,
      error: null,
    };
  }
  return { user: null, isAuthenticated: false, isLoading: false, error: null, needsProfile: false, needsPasswordChange: false };
}

let authState: AuthState = readInitialState();

function setAuthState(next: AuthState) {
  authState = next;
  listeners.forEach((listener) => listener());
}

function getAuthState() {
  return authState;
}

function subscribeAuth(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function hydrateAuth() {
  if (didHydrate) return;
  didHydrate = true;
  const stored = localStorage.getItem('auth');
  if (!stored) return;
  try {
    const data = await api.auth.me();
    const user = data.user as User;
    const isStaff = user.role === 'ADMIN' || user.role === 'GESTOR_CONTEUDO';
    const next = {
      user,
      needsProfile: isStaff ? false : Boolean(data.needsProfile),
      needsPasswordChange: Boolean(data.needsPasswordChange),
      token: localStorage.getItem('auth_token') ?? undefined,
    };
    localStorage.setItem('auth', JSON.stringify(next));
    setAuthState({
      user,
      needsProfile: isStaff ? false : Boolean(data.needsProfile),
      needsPasswordChange: Boolean(data.needsPasswordChange),
      isAuthenticated: true,
      isLoading: false,
      error: null,
    });
  } catch {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth');
    setAuthState({ user: null, isAuthenticated: false, isLoading: false, error: null, needsProfile: false, needsPasswordChange: false });
  }
}

export function useAuth() {
  const state = useSyncExternalStore(subscribeAuth, getAuthState, getAuthState);

  useEffect(() => {
    hydrateAuth();
  }, []);

  const login = useCallback(async (codigo: string, password: string) => {
    setAuthState({ ...getAuthState(), isLoading: true, error: null });
    
    try {
      const data = await api.auth.login({ codigo, password });
      const user = data.user as User;
      const needsProfile = user.role === 'ADMIN' || user.role === 'GESTOR_CONTEUDO' ? false : Boolean(data.needsProfile);
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      localStorage.setItem('auth', JSON.stringify({ user, needsProfile, needsPasswordChange: data.needsPasswordChange, token: data.token }));
      setAuthState({ user, needsProfile, needsPasswordChange: Boolean(data.needsPasswordChange), isAuthenticated: true, isLoading: false, error: null });
      void (async () => {
        try {
          const me = await api.auth.me();
          const refreshedUser = me.user as User;
          const isStaff = refreshedUser.role === 'ADMIN' || refreshedUser.role === 'GESTOR_CONTEUDO';
          const refreshedNeedsProfile = isStaff ? false : Boolean(me.needsProfile ?? needsProfile);
          localStorage.setItem('auth', JSON.stringify({ user: refreshedUser, needsProfile: refreshedNeedsProfile, needsPasswordChange: me.needsPasswordChange, token: data.token }));
          setAuthState({ user: refreshedUser, needsProfile: refreshedNeedsProfile, needsPasswordChange: Boolean(me.needsPasswordChange), isAuthenticated: true, isLoading: false, error: null });
        } catch {
          // keep login response if profile refresh fails
        }
      })();
      return true;
    } catch (err) {
      setAuthState({
        ...getAuthState(),
        isLoading: false,
        error: err instanceof Error ? err.message : 'Credenciais inválidas. Verifique o código e palavra-passe.',
      });
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      // ignore logout errors
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth');
    setAuthState({ user: null, isAuthenticated: false, isLoading: false, error: null, needsProfile: false, needsPasswordChange: false });
  }, []);

  const clearError = useCallback(() => {
    setAuthState({ ...getAuthState(), error: null });
  }, []);

  const setNeedsPasswordChange = useCallback((value: boolean) => {
    const current = getAuthState();
    if (!current.user) return;
    const stored = localStorage.getItem('auth');
    const parsed = stored ? (JSON.parse(stored) as { user: User; needsProfile?: boolean; needsPasswordChange?: boolean; token?: string }) : null;
    localStorage.setItem('auth', JSON.stringify({
      user: current.user,
      needsProfile: current.needsProfile,
      needsPasswordChange: value,
      token: parsed?.token
    }));
    setAuthState({ ...current, needsPasswordChange: value });
  }, []);

  const isAdmin = state.user?.role === 'ADMIN';
  const isContentManager = state.user?.role === 'GESTOR_CONTEUDO';

  const completeProfile = useCallback(async (payload: { curso: string; ano: number }) => {
    setAuthState({ ...getAuthState(), isLoading: true, error: null });
    try {
      const data = await api.profile.complete(payload);
      const user = data.user as User;
      const token = localStorage.getItem('auth_token');
      localStorage.setItem('auth', JSON.stringify({ user, needsProfile: false, needsPasswordChange: false, token }));
      setAuthState({ user, needsProfile: false, needsPasswordChange: false, isAuthenticated: true, isLoading: false, error: null });
      return true;
    } catch (err) {
      setAuthState({
        ...getAuthState(),
        isLoading: false,
        error: err instanceof Error ? err.message : 'Não foi possível completar o perfil.',
      });
      return false;
    }
  }, []);

  const updateProfile = useCallback(async (payload: { curso?: string; ano?: number; nome?: string }) => {
    setAuthState({ ...getAuthState(), isLoading: true, error: null });
    try {
      const data = await api.profile.update(payload);
      const user = data.user as User;
      const stored = localStorage.getItem('auth');
      const parsed = stored ? (JSON.parse(stored) as { needsProfile?: boolean; token?: string }) : {};
      const needsProfile = Boolean(parsed?.needsProfile);
      localStorage.setItem('auth', JSON.stringify({ user, needsProfile, needsPasswordChange: false, token: parsed?.token }));
      setAuthState({ user, needsProfile, needsPasswordChange: false, isAuthenticated: true, isLoading: false, error: null });
      return true;
    } catch (err) {
      setAuthState({
        ...getAuthState(),
        isLoading: false,
        error: err instanceof Error ? err.message : 'Não foi possível atualizar o perfil.',
      });
      return false;
    }
  }, []);

  return {
    ...state,
    isAdmin,
    isContentManager,
    login,
    logout,
    clearError,
    setNeedsPasswordChange,
    completeProfile,
    updateProfile,
  };
}
