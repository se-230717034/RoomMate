import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth';
import { api } from '../api';
import { Avatar } from '../components/ui';
import type { Member } from '../types';

/** Giriş / kayıt ekranı */
export function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="setup">
      <div className="setup-card">
        <div className="logo big">🏠 RoomMate</div>
        <p className="muted">Kira, aidat, faturalar, ortak harcamalar ve ev işleri. Hepsi tek yerde, herkes için adil.</p>
        <div className="segmented full">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Giriş yap</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Hesap oluştur</button>
        </div>
        <form className="form" onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Adın
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="ör. Ayşe" />
            </label>
          )}
          <label>
            E-posta
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label>
            Şifre
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? 'En az 6 karakter' : ''}
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="btn primary full" type="submit" disabled={busy}>
            {busy ? 'Bekle…' : mode === 'login' ? 'Giriş yap' : 'Hesap oluştur'}
          </button>
        </form>
      </div>
    </div>
  );
}

/** Giriş yapmış ama evi olmayan kullanıcı: ev kur ya da davet koduyla katıl */
export function HouseSetup() {
  const { session, refresh, logout } = useAuth();
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [house, setHouse] = useState('');
  const [names, setNames] = useState<string[]>(['']);
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<{ houseName: string; unclaimedMembers: Member[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api('/houses', { method: 'POST', body: { name: house, roommates: names.map((n) => n.trim()).filter(Boolean) } });
      await refresh();
    });
  };

  const lookup = (e: FormEvent) => {
    e.preventDefault();
    run(async () => setPreview(await api(`/invites/${encodeURIComponent(code.trim())}`)));
  };

  const join = (memberId?: string) =>
    run(async () => {
      await api(`/invites/${encodeURIComponent(code.trim())}/join`, { method: 'POST', body: { memberId } });
      await refresh();
    });

  return (
    <div className="setup">
      <div className="setup-card">
        <div className="logo big">🏠 RoomMate</div>
        <p className="muted">Merhaba {session?.user.name}! Yeni bir ev kur ya da ev arkadaşından aldığın davet koduyla katıl.</p>
        <div className="segmented full">
          <button type="button" className={mode === 'create' ? 'active' : ''} onClick={() => setMode('create')}>Ev kur</button>
          <button type="button" className={mode === 'join' ? 'active' : ''} onClick={() => setMode('join')}>Davet koduyla katıl</button>
        </div>

        {mode === 'create' ? (
          <form className="form" onSubmit={create}>
            <label>
              Evin adı
              <input value={house} onChange={(e) => setHouse(e.target.value)} placeholder="ör. Moda'daki ev" />
            </label>
            <fieldset>
              <legend>Ev arkadaşların (isteğe bağlı)</legend>
              <p className="muted small">Şimdi isimlerini ekleyebilirsin. Davet koduyla katılınca kendilerini listeden seçerler.</p>
              {names.map((n, i) => (
                <div key={i} className="setup-row">
                  <input
                    value={n}
                    onChange={(e) => setNames((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={`${i + 2}. kişi`}
                  />
                  {names.length > 1 && (
                    <button type="button" className="icon-btn" onClick={() => setNames((a) => a.filter((_, j) => j !== i))} aria-label="Kaldır">✕</button>
                  )}
                </div>
              ))}
              <button type="button" className="btn ghost sm" onClick={() => setNames((a) => [...a, ''])}>+ Kişi ekle</button>
            </fieldset>
            {error && <p className="error">{error}</p>}
            <button className="btn primary full" type="submit" disabled={busy}>Evi oluştur</button>
          </form>
        ) : !preview ? (
          <form className="form" onSubmit={lookup}>
            <label>
              Davet kodu
              <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ör. K7MPQ2" className="code-input" maxLength={12} />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn primary full" type="submit" disabled={busy || !code.trim()}>Evi bul</button>
          </form>
        ) : (
          <div className="form">
            <p>
              <strong>{preview.houseName}</strong> evine katılıyorsun.
            </p>
            {preview.unclaimedMembers.length > 0 && (
              <>
                <p className="muted small">Listede sen varsan kendini seç:</p>
                <div className="split-list">
                  {preview.unclaimedMembers.map((m) => (
                    <button key={m.id} className="split-item on clickable-row" onClick={() => join(m.id)} disabled={busy}>
                      <Avatar member={m} size={24} /> {m.name} <span className="spacer" /> Bu benim →
                    </button>
                  ))}
                </div>
              </>
            )}
            {error && <p className="error">{error}</p>}
            <button className="btn primary full" onClick={() => join()} disabled={busy}>
              {preview.unclaimedMembers.length ? `Listede yokum, "${session?.user.name}" olarak katıl` : 'Katıl'}
            </button>
            <button className="btn ghost full" onClick={() => setPreview(null)}>Geri</button>
          </div>
        )}
        <button className="link" onClick={logout}>Çıkış yap ({session?.user.email})</button>
      </div>
    </div>
  );
}
