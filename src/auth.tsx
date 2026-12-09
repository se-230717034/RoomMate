import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';

export interface User {
  id: string;
  name: string;
  email: string;
}
export interface HouseRef {
  id: string;
  name: string;
  memberId: string;
}
interface Session {
  user: User;
  houses: HouseRef[];
}

interface AuthValue {
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setSession(await api<Session>('/auth/me'));
    } catch {
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value: AuthValue = {
    session,
    loading,
    refresh,
    login: async (email, password) => setSession(await api<Session>('/auth/login', { method: 'POST', body: { email, password } })),
    register: async (name, email, password) =>
      setSession(await api<Session>('/auth/register', { method: 'POST', body: { name, email, password } })),
    logout: async () => {
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      setSession(null);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth, AuthProvider içinde kullanılmalı');
  return v;
}
