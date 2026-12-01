import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { authApi } from '../api/authApi';
import {
  clearPendingRefresh,
  setAuthToken,
  setOnSessionExpired,
  setOnTokenRefreshed,
} from '../api/client';
import { isAdminRole, ROLES } from '../constants/amana';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState({ initialized: true, loading: true });
  const hadActiveSessionRef = useRef(false);
  const sessionExpiredNotifiedRef = useRef(false);

  const clearLocalAuth = useCallback(() => {
    setAuthToken(null);
    clearPendingRefresh();
    setUser(null);
    hadActiveSessionRef.current = false;
  }, []);

  const refreshStatusAndSession = useCallback(async () => {
    try {
      const status = await authApi.getStatus();
      const initialized = !status.needsAdminBootstrap;

      if (!initialized) {
        clearLocalAuth();
        setAuthStatus({ initialized: false, loading: false });
        return;
      }

      // Restore 7-day persistent login session automatically from HttpOnly refresh cookie
      try {
        const res = await authApi.refresh();
        const data = res?.data || {};
        if (data.token && data.user) {
          setAuthToken(data.token);
          setUser(data.user);
          hadActiveSessionRef.current = true;
          sessionExpiredNotifiedRef.current = false;
        }
      } catch {
        // No valid session cookie yet; user stays logged out without an expiration toast
        clearLocalAuth();
      }

      setAuthStatus({ initialized: true, loading: false });
    } catch {
      setAuthStatus({ initialized: true, loading: false });
    }
  }, [clearLocalAuth]);

  useEffect(() => {
    setOnTokenRefreshed((refreshedUser) => {
      if (refreshedUser) {
        setUser(refreshedUser);
        hadActiveSessionRef.current = true;
        sessionExpiredNotifiedRef.current = false;
      }
    });

    setOnSessionExpired(() => {
      const wasActive = hadActiveSessionRef.current;
      clearLocalAuth();
      if (wasActive && !sessionExpiredNotifiedRef.current) {
        sessionExpiredNotifiedRef.current = true;
        toast.error('انتهت صلاحية جلسة تسجيل الدخول، من فضلك سجل الدخول مرة أخرى.', {
          toastId: 'amana-session-expired',
        });
      }
    });

    refreshStatusAndSession();
  }, [clearLocalAuth, refreshStatusAndSession]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    setAuthToken(res.data.token);
    setUser(res.data.user);
    hadActiveSessionRef.current = true;
    sessionExpiredNotifiedRef.current = false;
    return res.data.user;
  };

  const bootstrapAdmin = async (payload) => {
    const res = await authApi.bootstrapAdmin(payload);
    setAuthToken(res.data.token);
    setUser(res.data.user);
    hadActiveSessionRef.current = true;
    sessionExpiredNotifiedRef.current = false;
    setAuthStatus({ initialized: true, loading: false });
    return res.data.user;
  };

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless of network failure
    } finally {
      clearLocalAuth();
    }
  }, [clearLocalAuth]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      clearLocalAuth();
    }
  }, [clearLocalAuth]);

  const hasPermission = useCallback(
    (...perms) => {
      if (!user) return false;
      if (user.role === ROLES.SUPER_ADMIN) return true;
      if (user.role !== ROLES.ADMIN) return false;
      if (perms.length === 0) return true;
      const list = Array.isArray(user.permissions) ? user.permissions : [];
      return perms.some((p) => list.includes(p));
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: isAdminRole(user?.role),
        hasPermission,
        authStatus,
        refreshStatus: refreshStatusAndSession,
        login,
        bootstrapAdmin,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
