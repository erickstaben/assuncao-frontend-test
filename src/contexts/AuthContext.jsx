import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';

const AUTH_TOKEN_KEY = 'assuncao_access_token';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY) || null);
  const [user, setUser] = useState(null);
  const [authCheckDone, setAuthCheckDone] = useState(false);

  const setToken = useCallback((newToken) => {
    if (newToken) {
      localStorage.setItem(AUTH_TOKEN_KEY, newToken);
      setTokenState(newToken);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setTokenState(null);
      setUser(null);
    }
    api.setAuthToken(newToken);
  }, []);

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      setTokenState(null);
      setUser(null);
    });
  }, []);

  const login = useCallback(async (username, password) => {
    const result = await api.authUser({ username, password });
    const accessToken = result.access_token;
    setToken(accessToken);
  }, [setToken]);

  const logout = useCallback(() => {
    setToken(null);
  }, [setToken]);

  useEffect(() => {
    if (!token) {
      setAuthCheckDone(true);
      return;
    }
    api.setAuthToken(token);
    api
      .getMe()
      .then((me) => {
        setUser(me?.email ?? null);
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => {
        setAuthCheckDone(true);
      });
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: !!token,
      authCheckDone,
      login,
      logout,
    }),
    [token, user, authCheckDone, login, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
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
