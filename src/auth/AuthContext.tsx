import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ENABLE_AUTH } from '../config';
import { apiRequest, type AuthUser } from './api';

interface AuthContextValue {
  enabled: boolean;
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (account: string, password: string) => Promise<AuthUser>;
  register: (payload: { username: string; email?: string; password: string; inviteCode: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  enabled: ENABLE_AUTH,
  user: null,
  loading: false,
  refresh: async () => {},
  login: async () => {
    throw new Error('Auth disabled');
  },
  register: async () => {
    throw new Error('Auth disabled');
  },
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(ENABLE_AUTH);

  const refresh = useCallback(async () => {
    if (!ENABLE_AUTH) return;
    setLoading(true);
    try {
      const data = await apiRequest<{ user: AuthUser | null }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ENABLE_AUTH) {
      void refresh();
    }
  }, [refresh]);

  const login = useCallback(async (account: string, password: string) => {
    const data = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ account, password }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: { username: string; email?: string; password: string; inviteCode: string }) => {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    if (!ENABLE_AUTH) return;
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ enabled: ENABLE_AUTH, user, loading, refresh, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
