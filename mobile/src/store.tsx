import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, AppState as RNAppState, Text, View } from 'react-native';
import EventSource from 'react-native-sse';
import { api, CLIENT_ID, getServerUrl, getToken } from './api';
import { diffOps, type AppState, type Member } from './shared';
import { Btn, C } from './ui';

interface StoreValue {
  state: AppState;
  /** Durumu saf bir fonksiyonla değiştir (s => yeniDurum). Ekran hemen güncellenir, sunucuya arkada gönderilir. */
  update: (fn: (s: AppState) => AppState) => void;
  reload: () => Promise<void>;
  me: Member | undefined;
  memberById: (id: string | undefined) => Member | undefined;
  saving: boolean;
  online: boolean;
  error: string;
  clearError: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ houseId, children }: { houseId: string; children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(true);
  const [error, setError] = useState('');

  const apply = (s: AppState) => {
    stateRef.current = s;
    setState(s);
  };

  const reload = useCallback(async () => {
    try {
      apply(await api<AppState>(`/houses/${houseId}/state`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [houseId]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Canlı senkron: başka biri değişiklik yapınca sunucu haber verir, güncel durumu çekeriz
  useEffect(() => {
    const es = new EventSource(`${getServerUrl()}/api/houses/${houseId}/events`, {
      headers: { Authorization: `Bearer ${getToken()}` },
      pollingInterval: 3000, // bağlantı koparsa 3 sn'de bir yeniden dene
    });
    es.addEventListener('open', () => setOnline(true));
    es.addEventListener('error', () => setOnline(false));
    es.addEventListener('message', (ev) => {
      try {
        if (JSON.parse(ev.data ?? '{}').clientId === CLIENT_ID) return;
      } catch {
        /* yok say */
      }
      queue.current = queue.current.then(() => (pending.current === 0 ? reload() : undefined));
    });
    // Uygulama arka plandan dönünce de tazele
    const sub = RNAppState.addEventListener('change', (s) => s === 'active' && reload());
    return () => {
      es.removeAllEventListeners();
      es.close();
      sub.remove();
    };
  }, [houseId, reload]);

  const update = useCallback(
    (fn: (s: AppState) => AppState) => {
      const prev = stateRef.current;
      if (!prev) return;
      const next = fn(prev);
      if (next === prev) return;
      apply(next);
      const ops = diffOps(prev, next, houseId);
      if (!ops.length) return;
      pending.current++;
      setSaving(true);
      queue.current = queue.current.then(async () => {
        try {
          for (const op of ops) await api(op.path, { method: op.method, body: op.body });
        } catch (e) {
          setError((e as Error).message);
          await reload();
        } finally {
          pending.current--;
          if (pending.current === 0) setSaving(false);
        }
      });
    },
    [houseId, reload],
  );

  const value = useMemo<StoreValue | null>(() => {
    if (!state) return null;
    const byId = new Map([...(state.formerMembers ?? []), ...state.members].map((m) => [m.id, m]));
    return {
      state,
      update,
      reload,
      saving,
      online,
      error,
      clearError: () => setError(''),
      me: state.currentUserId ? byId.get(state.currentUserId) : undefined,
      memberById: (id) => (id ? byId.get(id) : undefined),
    };
  }, [state, update, reload, saving, online, error]);

  if (!value) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.bg, gap: 16 }}>
        {error ? (
          <>
            <Text style={{ color: C.neg, textAlign: 'center' }}>{error}</Text>
            <Btn title="Tekrar dene" onPress={() => { setError(''); reload(); }} />
          </>
        ) : (
          <ActivityIndicator size="large" color={C.primary} />
        )}
      </View>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore, StoreProvider içinde kullanılmalı');
  return v;
}
