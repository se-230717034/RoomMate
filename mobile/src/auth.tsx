import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setServerUrl, setToken, storage, getServerUrl } from './api';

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
  serverUrl: string;
  changeServer: (url: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const TOKEN_KEY = 'roommate_token';
const SERVER_KEY = 'roommate_server';
const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [serverUrl, setServerState] = useState(getServerUrl());

  const refresh = useCallback(async () => {
    try {
      setSession(await api<Session>('/auth/me'));
    } catch {
      setSession(null);
    }
  }, []);

  // Açılışta kayıtlı sunucu adresini ve oturumu geri yükle
  useEffect(() => {
    (async () => {
      const [savedServer, savedToken] = await Promise.all([storage.get(SERVER_KEY), storage.get(TOKEN_KEY)]);
      if (savedServer) {
        setServerUrl(savedServer);
        setServerState(savedServer);
      }
      if (savedToken) {
        setToken(savedToken);
        await refresh();
      }
      setLoading(false);
    })();
  }, [refresh]);

  const start = async (res: Session & { token?: string }) => {
    if (!res.token) throw new Error('Sunucu oturum anahtarı göndermedi.');
    setToken(res.token);
    await storage.set(TOKEN_KEY, res.token);
    setSession({ user: res.user, houses: res.houses });
  };

  const value: AuthValue = {
    session,
    loading,
    serverUrl,
    refresh,
    changeServer: async (url) => {
      setServerUrl(url);
      setServerState(url);
      await storage.set(SERVER_KEY, url);
    },
    login: async (email, password) => start(await api('/auth/login', { method: 'POST', body: { email, password } })),
    register: async (name, email, password) => start(await api('/auth/register', { method: 'POST', body: { name, email, password } })),
    logout: async () => {
      setToken(null);
      await storage.remove(TOKEN_KEY);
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
