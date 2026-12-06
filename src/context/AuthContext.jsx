import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import {
  clearAuthToken,
  registerUnauthorizedHandler,
  setAuthToken,
} from '../api/tokenStore.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const clearSession = useCallback(() => {
    clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
      navigate('/login', { replace: true });
    });
    return () => registerUnauthorizedHandler(null);
  }, [clearSession, navigate]);

  const applyAuthSession = useCallback((nextToken, nextUser) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      setLoading(true);
      try {
        const { data } = await api.post('/auth/login', { email, password });
        applyAuthSession(data.token, data.user);
        return data;
      } finally {
        setLoading(false);
      }
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (payload) => {
      setLoading(true);
      try {
        const { data } = await api.post('/auth/register', payload);
        applyAuthSession(data.token, data.user);
        return data;
      } finally {
        setLoading(false);
      }
    },
    [applyAuthSession]
  );

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    const { data } = await api.get('/auth/me');
    if (data?.user) {
      setUser(data.user);
      return data.user;
    }
    return null;
  }, [token]);

  const updateUserState = useCallback((updater) => {
    setUser((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      refreshUser,
      updateUserState,
      applyAuthSession,
    }),
    [user, token, loading, login, register, logout, refreshUser, updateUserState, applyAuthSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
