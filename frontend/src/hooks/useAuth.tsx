import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi, getToken, setToken } from '../api/client';

export interface User {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  role: 'student' | 'teacher' | 'director' | 'admin';
  schoolId?: string;
  schoolName?: string;
  studentId?: string;
  className?: string;
  classId?: string;
  teacherId?: string;
  mustChangePassword?: boolean;
  avatarUrl?: string;
}

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (loginStr: string, password: string) => {
    const res = await authApi.login(loginStr, password);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
