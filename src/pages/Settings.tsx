import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { useStore } from '../store';
import { useAuth } from '../auth';
import { api } from '../api';
import { MEMBER_COLORS, uid } from '../lib/meta';
import { computeBalances } from '../lib/balance';
import { formatTL } from '../lib/money';
import { todayISO } from '../lib/dates';
import { Avatar, PageHeader } from '../components/ui';

/** Yazarken değil, alandan çıkınca (veya Enter'da) kaydeden metin kutusu: sunucuya her harfte istek gitmesin */
function CommitInput({ value, onCommit, ...rest }: { value: string; onCommit: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => {
    const t = v.trim();
    if (t && t !== value) onCommit(t);
    else setV(value);
  };
  return <input {...rest} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />;
}

export function Settings() {
  const { state, update, reload, me } = useStore();
  const { session, logout, refresh } = useAuth();
  const [newName, setNewName] = useState('');
  const [copied, setCopied] = useState(false);
  const balances = computeBalances(state.members, state.expenses, state.payments);

  const addMember = () => {
    const name = newName.trim();
    if (!name) return;
    update((s) => {
      const id = uid();
      return {
        ...s,
        members: [...s.members, { id, name, color: MEMBER_COLORS[s.members.length % MEMBER_COLORS.length], userId: null }],
        // Yeni üyeyi eşit payla ödemelere ve görev sırasına ekle
        bills: s.bills.map((b) => ({ ...b, weights: { ...b.weights, [id]: 1 } })),
        chores: s.chores.map((c) => ({ ...c, rotation: [...c.rotation, id] })),
      };
    });
    setNewName('');
  };

  const rename = (id: string, name: string) => update((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, name } : m)) }));
  const recolor = (id: string, color: string) => update((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, color } : m)) }));

  const removeMember = (id: string) => {
    const bal = balances[id] ?? 0;
    if (bal !== 0) {
      alert(`Bu kişinin ${formatTL(Math.abs(bal))} ${bal > 0 ? 'alacağı' : 'borcu'} var. Önce ödeşmeyi kaydedin.`);
      return;
    }
    if (state.members.length <= 1) return;
    if (!confirm('Bu kişi evden çıkarılsın mı? Geçmiş kayıtlarda adı görünmeye devam eder.')) return;
    update((s) => {
      const fallback = s.members.find((m) => m.id !== id)!.id;
      return {
        ...s,
        members: s.members.filter((m) => m.id !== id),
        bills: s.bills.map((b) => {
          const { [id]: _, ...rest } = b.weights;
          return { ...b, weights: rest, payerId: b.payerId === id ? fallback : b.payerId };
        }),
        chores: s.chores.map((c) => {
          const rotation = c.rotation.filter((x) => x !== id);
          return { ...c, rotation: rotation.length ? rotation : [fallback], currentIndex: rotation.length ? c.currentIndex % rotation.length : 0 };
        }),
      };
    });
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(state.inviteCode ?? '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* pano izni yoksa kod zaten ekranda */
    }
  };

  const newCode = async () => {
    if (!confirm('Yeni davet kodu oluşturulsun mu? Eski kod artık çalışmaz.')) return;
    await api(`/houses/${state.houseId}/invite-code`, { method: 'POST' });
    await reload();
  };

  const leave = async () => {
    if (!confirm('Bu evden ayrılmak istiyor musun? Kayıtların evde kalır; davet koduyla tekrar katılabilirsin.')) return;
    await api(`/houses/${state.houseId}/leave`, { method: 'POST' });
    await refresh();
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `roommate-yedek-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="page">
      <PageHeader title="Ev ayarları" />

      <section className="card invite">
        <div>
          <h2>Ev arkadaşlarını davet et</h2>
          <p className="muted small">Bu kodu paylaş. Hesap açıp "Davet koduyla katıl" diyerek eve girerler.</p>
        </div>
        <div className="invite-code">{state.inviteCode}</div>
        <div className="btn-group">
          <button className="btn primary" onClick={copyCode}>{copied ? '✓ Kopyalandı' : 'Kodu kopyala'}</button>
          <button className="btn" onClick={newCode}>Yeni kod</button>
        </div>
      </section>

      <section className="card form">
        <label>
          Evin adı
          <CommitInput value={state.houseName} onCommit={(name) => update((s) => ({ ...s, houseName: name }))} maxLength={60} />
        </label>
      </section>

      <section className="card">
        <h2>Ev arkadaşları</h2>
        <ul className="list">
          {state.members.map((m) => (
            <li key={m.id} className="list-item">
              <Avatar member={m} />
              <CommitInput className="grow plain" value={m.name} onCommit={(name) => rename(m.id, name)} aria-label="İsim" maxLength={40} />
              <span className={`badge ${m.userId ? 'ok' : ''}`} title={m.userId ? 'Hesabı bağlı' : 'Henüz katılmadı'}>
                {m.id === me?.id ? 'sen' : m.userId ? 'katıldı' : 'davet bekliyor'}
              </span>
              <input type="color" value={m.color} onChange={(e) => recolor(m.id, e.target.value)} aria-label="Renk" />
              <span className={`small ${(balances[m.id] ?? 0) < 0 ? 'neg' : 'pos'}`}>{formatTL(balances[m.id] ?? 0)}</span>
              <button className="icon-btn" onClick={() => removeMember(m.id)} aria-label="Çıkar" disabled={state.members.length <= 1 || m.id === me?.id}>🗑</button>
            </li>
          ))}
        </ul>
        <div className="add-row">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addMember()} placeholder="Yeni ev arkadaşı adı" maxLength={40} />
          <button className="btn primary" onClick={addMember}>Ekle</button>
        </div>
      </section>

      <section className="card">
        <h2>Hesap</h2>
        <p className="muted small">{session?.user.name} · {session?.user.email}</p>
        <div className="btn-group wrap">
          <button className="btn" onClick={exportData}>⬇ Verileri indir (.json)</button>
          <button className="btn" onClick={logout}>Çıkış yap</button>
          <button className="btn danger" onClick={leave}>Evden ayrıl</button>
        </div>
      </section>
    </div>
  );
}
