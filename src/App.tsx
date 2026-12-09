import { useEffect, useState } from 'react';
import { useStore } from './store';
import { useAuth } from './auth';
import { Avatar } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import { Expenses } from './pages/Expenses';
import { Bills } from './pages/Bills';
import { Balances } from './pages/Balances';
import { Chores } from './pages/Chores';
import { Shopping } from './pages/Shopping';
import { Board } from './pages/Board';
import { Settings } from './pages/Settings';

export type Page = 'home' | 'expenses' | 'bills' | 'balances' | 'chores' | 'shopping' | 'board' | 'settings';

const NAV: { id: Page; label: string; icon: string; mobile?: boolean }[] = [
  { id: 'home', label: 'Panel', icon: '🏠', mobile: true },
  { id: 'bills', label: 'Kira & Faturalar', icon: '📅', mobile: true },
  { id: 'expenses', label: 'Harcamalar', icon: '🧾', mobile: true },
  { id: 'balances', label: 'Borçlar', icon: '💸', mobile: true },
  { id: 'chores', label: 'Görevler', icon: '🧹', mobile: true },
  { id: 'shopping', label: 'Alışveriş', icon: '🛒' },
  { id: 'board', label: 'Pano', icon: '📌' },
  { id: 'settings', label: 'Ayarlar', icon: '⚙️' },
];

const readHash = (): Page => {
  const h = window.location.hash.slice(1) as Page;
  return NAV.some((n) => n.id === h) ? h : 'home';
};

export default function App() {
  const { state, me, saving, error, clearError, online } = useStore();
  const { logout } = useAuth();
  const [page, setPage] = useState<Page>(readHash);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (p: Page) => {
    window.location.hash = p;
    setPage(p);
    setMoreOpen(false);
    window.scrollTo({ top: 0 });
  };

  const content = {
    home: <Dashboard go={go} />,
    expenses: <Expenses />,
    bills: <Bills />,
    balances: <Balances />,
    chores: <Chores />,
    shopping: <Shopping />,
    board: <Board />,
    settings: <Settings />,
  }[page];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">🏠 RoomMate</div>
        <div className="house-name">{state.houseName}</div>
        <nav>
          {NAV.map((n) => (
            <button key={n.id} className={`nav-item ${page === n.id ? 'active' : ''}`} onClick={() => go(n.id)}>
              <span>{n.icon}</span> {n.label}
            </button>
          ))}
        </nav>
        <div className="user-switch">
          <div className="user-row">
            <Avatar member={me} />
            <div className="grow">
              <strong>{me?.name}</strong>
              <div className="muted small"><SyncDot saving={saving} online={online} /></div>
            </div>
          </div>
          <button className="btn sm" onClick={logout}>Çıkış yap</button>
        </div>
      </aside>

      <header className="topbar">
        <div className="logo">🏠 RoomMate</div>
        <div className="user-row">
          <SyncDot saving={saving} online={online} compact />
          <Avatar member={me} size={28} />
        </div>
      </header>

      <main className="main">
        {error && (
          <div className="banner error" role="alert">
            {error}
            <button className="icon-btn" onClick={clearError} aria-label="Kapat">✕</button>
          </div>
        )}
        {content}
      </main>

      <nav className="bottom-nav">
        {NAV.filter((n) => n.mobile).map((n) => (
          <button key={n.id} className={page === n.id ? 'active' : ''} onClick={() => go(n.id)}>
            <span>{n.icon}</span>
            <small>{n.label.split(' ')[0]}</small>
          </button>
        ))}
        <button className={!NAV.find((n) => n.id === page)?.mobile ? 'active' : ''} onClick={() => setMoreOpen((o) => !o)}>
          <span>☰</span>
          <small>Diğer</small>
        </button>
        {moreOpen && (
          <div className="more-menu">
            {NAV.filter((n) => !n.mobile).map((n) => (
              <button key={n.id} onClick={() => go(n.id)}>{n.icon} {n.label}</button>
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}

function SyncDot({ saving, online, compact }: { saving: boolean; online: boolean; compact?: boolean }) {
  const label = !online ? 'Bağlantı yok' : saving ? 'Kaydediliyor…' : 'Senkronize';
  return (
    <span className="sync" title={label}>
      <i className={`dot ${!online ? 'off' : saving ? 'busy' : 'on'}`} />
      {!compact && label}
    </span>
  );
}
