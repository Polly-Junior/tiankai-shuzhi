import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, LoginRequest } from '@/types';
import { authApi } from '@/api/auth';

interface AuthState {
  user: User | null; token: string | null; loading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('tks_token');
    const u = localStorage.getItem('tks_user');
    if (t && u) { try { setToken(t); setUser(JSON.parse(u)); } catch { localStorage.removeItem('tks_token'); localStorage.removeItem('tks_user'); } }
    setLoading(false);
  }, []);

  const login = useCallback(async (data: LoginRequest) => {
    const res = await authApi.login(data);
    const { token: t, user: u } = res.data.data!;
    localStorage.setItem('tks_token', t); localStorage.setItem('tks_user', JSON.stringify(u));
    setToken(t); setUser(u);
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { }
    localStorage.removeItem('tks_token'); localStorage.removeItem('tks_user');
    setToken(null); setUser(null);
  }, []);

  const hasRole = useCallback((...roles: string[]) => user !== null && roles.includes(user.role), [user]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token && !!user, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthState => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
