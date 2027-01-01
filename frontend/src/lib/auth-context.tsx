'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Clock, ShieldAlert } from 'lucide-react';
import {
  apiClient,
  refreshAdminSession,
  markAdminActivity,
  getLastAdminActivity,
  getLastRefreshTimestamp,
  markSessionRefreshed,
  ADMIN_ACTIVITY_STORAGE_KEY,
} from './api-client';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'STAFF' | 'SUPER_ADMIN';
  isActive: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: (reason?: 'manual' | 'idle' | 'expired') => Promise<void>;
  refetchUser: () => Promise<void>;
}

// Activity-based sliding session timings:
// - Access token TTL is 15 min -> silently refresh every 10 min whenever user is active!
// - Only auto-logout when completely idle for 30 min (with a 2-min warning countdown at 28 min).
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes of total inactivity
const IDLE_WARNING_MS = 28 * 60 * 1000; // Show warning 2 minutes before sign-out
const KEEP_ALIVE_REFRESH_INTERVAL_MS = 10 * 60 * 1000; // Silently refresh every 10 min while active
const ACTIVITY_THROTTLE_MS = 2000;

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [idleWarningSeconds, setIdleWarningSeconds] = useState<number | null>(null);
  const [isExtending, setIsExtending] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const isLoggingOutRef = useRef(false);
  const lastEventTsRef = useRef(0);
  const isWarningOpenRef = useRef(false);

  useEffect(() => {
    isWarningOpenRef.current = idleWarningSeconds !== null;
  }, [idleWarningSeconds]);

  const fetchMe = useCallback(async () => {
    try {
      const data = await apiClient<UserProfile>('/api/v1/admin/auth/me');
      setUser(data);
      markAdminActivity();
      if (getLastRefreshTimestamp() === 0) {
        markSessionRefreshed();
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const logout = useCallback(
    async (reason: 'manual' | 'idle' | 'expired' = 'manual') => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      setIdleWarningSeconds(null);

      try {
        await apiClient('/api/v1/admin/auth/logout', {
          method: 'POST',
          skipAuthRefresh: true,
        });
      } catch {
        // Ignore network errors during logout
      }

      setUser(null);
      isLoggingOutRef.current = false;

      if (reason === 'idle' || reason === 'expired') {
        const redirectParam =
          typeof window !== 'undefined' &&
          window.location.pathname.startsWith('/admin') &&
          !window.location.pathname.startsWith('/admin/login')
            ? `&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
            : '';
        router.push(`/admin/login?reason=${reason}${redirectParam}`);
      } else {
        router.push('/admin/login');
      }
    },
    [router]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await apiClient('/api/v1/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuthRefresh: true,
      });
      markAdminActivity();
      markSessionRefreshed();
      await fetchMe();
    },
    [fetchMe]
  );

  const handleStaySignedIn = useCallback(async () => {
    setIsExtending(true);
    markAdminActivity();
    const ok = await refreshAdminSession();
    setIsExtending(false);
    if (ok) {
      setIdleWarningSeconds(null);
    } else {
      logout('expired');
    }
  }, [logout]);

  // Activity-based silent keep-alive & idle-only timeout watcher
  useEffect(() => {
    if (!user || pathname?.startsWith('/admin/login')) {
      setIdleWarningSeconds(null);
      return;
    }

    markAdminActivity();

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastEventTsRef.current < ACTIVITY_THROTTLE_MS) return;
      lastEventTsRef.current = now;
      markAdminActivity(now);
      if (isWarningOpenRef.current) {
        isWarningOpenRef.current = false;
        setIdleWarningSeconds(null);
        refreshAdminSession().catch(() => {});
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'keydown',
      'pointerdown',
      'mousedown',
      'touchstart',
      'scroll',
      'mousemove',
      'input',
    ];

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, recordActivity, { passive: true });
    });

    // Cross-tab activity sync
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_ACTIVITY_STORAGE_KEY && e.newValue) {
        setIdleWarningSeconds(null);
      }
    };
    window.addEventListener('storage', handleStorage);

    // When returning from a backgrounded tab / laptop sleep, immediately refresh if not past idle timeout
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      const idleMs = now - getLastAdminActivity();

      if (idleMs >= IDLE_TIMEOUT_MS) {
        logout('idle');
      } else {
        // Silently refresh access_token right away so the very next click never hits 401
        const sinceRefresh = now - getLastRefreshTimestamp();
        if (sinceRefresh >= KEEP_ALIVE_REFRESH_INTERVAL_MS) {
          refreshAdminSession().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Periodic tick (every 10s when normal, every 1s when warning countdown is visible)
    const tick = () => {
      const now = Date.now();
      const idleMs = now - getLastAdminActivity();

      // 1. Completely idle for >= 30 minutes -> auto sign out
      if (idleMs >= IDLE_TIMEOUT_MS) {
        logout('idle');
        return;
      }

      // 2. Idle between 28 and 30 minutes -> show countdown warning modal
      if (idleMs >= IDLE_WARNING_MS) {
        const remainingSec = Math.max(1, Math.ceil((IDLE_TIMEOUT_MS - idleMs) / 1000));
        setIdleWarningSeconds(remainingSec);
        return;
      }

      // 3. User is actively working -> silently renew access_token before 15-min expiry!
      setIdleWarningSeconds(null);
      const sinceRefresh = now - getLastRefreshTimestamp();
      if (sinceRefresh >= KEEP_ALIVE_REFRESH_INTERVAL_MS) {
        refreshAdminSession().catch(() => {});
      }
    };

    const intervalId = window.setInterval(tick, idleWarningSeconds !== null ? 1000 : 15000);

    return () => {
      window.clearInterval(intervalId);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, recordActivity);
      });
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, pathname, logout, idleWarningSeconds !== null]);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isStaff = user?.role === 'STAFF';

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        isStaff,
        login,
        logout,
        refetchUser: fetchMe,
      }}
    >
      {children}

      {/* Idle Timeout Warning Modal (shown 2 minutes before auto sign-out so unsaved work is protected) */}
      {idleWarningSeconds !== null && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border-2 border-amber-500/60 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-400 shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-white">
                  Inactive Session Warning
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  You have been inactive for 28 minutes. For security, you will be automatically
                  signed out in{' '}
                  <span className="font-mono font-black text-brand-neon">
                    {formatCountdown(idleWarningSeconds)}
                  </span>
                  . Click below to stay signed in and keep your open work.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-amber-300">
                <Clock className="w-4 h-4 animate-pulse" />
                {formatCountdown(idleWarningSeconds)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => logout('manual')}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={handleStaySignedIn}
                  disabled={isExtending}
                  className="px-4 py-2 rounded-xl bg-brand-neon hover:bg-brand-neon/90 text-black text-xs font-black shadow-lg shadow-brand-neon/20 transition-all cursor-pointer disabled:opacity-60"
                >
                  {isExtending ? 'Refreshing...' : 'Stay Signed In'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
