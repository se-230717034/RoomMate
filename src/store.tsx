import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Member } from './types';
import { api, CLIENT_ID } from './api';
import { diffOps } from './lib/sync';

interface StoreValue {
  state: AppState;
  /** Durumu değiştirmek için saf bir fonksiyon ver: s => yeniDurum. Ekran hemen güncellenir, sunucuya arkada gönderilir. */
  update: (fn: (s: AppState) => AppState) => void;
  reload: () => Promise<void>;
  me: Member | undefined;
  memberById: (id: string | undefined) => Member | undefined;
  saving: boolean;
  error: string;
  clearError: () => void;
  online: boolean;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ houseId, children }: { houseId: string; children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);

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
    const es = new EventSource(`/api/houses/${houseId}/events`);
    es.onopen = () => setOnline(true);
    es.onerror = () => setOnline(false);
    es.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.clientId === CLIENT_ID) return; // kendi değişikliğimiz
      } catch {
        /* yok say */
      }
      // Gönderilmeyi bekleyen değişikliğimiz varsa, onlar bittikten sonra yenile
      queue.current = queue.current.then(() => (pending.current === 0 ? reload() : undefined));
    };
    return () => es.close();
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
          await reload(); // sunucudaki doğru duruma dön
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
      error,
      online,
      clearError: () => setError(''),
      me: state.currentUserId ? byId.get(state.currentUserId) : undefined,
      memberById: (id) => (id ? byId.get(id) : undefined),
    };
  }, [state, update, reload, saving, error, online]);

  if (!value) {
    return (
      <div className="center-screen">
        {error ? (
          <div className="setup-card">
            <p className="error">{error}</p>
            <button className="btn primary" onClick={() => { setError(''); reload(); }}>Tekrar dene</button>
          </div>
        ) : (
          <div className="spinner" aria-label="Yükleniyor" />
        )}
      </div>
    );
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore, StoreProvider içinde kullanılmalı');
  return v;
}
