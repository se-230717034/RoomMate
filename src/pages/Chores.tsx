import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import type { Chore, ChoreFrequency } from '../types';
import { addDays, daysBetween, FREQ_DAYS, FREQ_LABEL, formatDate, relativeDays, todayISO } from '../lib/dates';
import { uid } from '../lib/meta';
import { Avatar, Empty, Modal, PageHeader } from '../components/ui';

export function Chores() {
  const { state, update, me, memberById } = useStore();
  const [editing, setEditing] = useState<Chore | 'new' | null>(null);
  const today = todayISO();

  const markDone = (c: Chore, memberId: string) => {
    update((s) => ({
      ...s,
      chores: s.chores.map((x) =>
        x.id === c.id
          ? {
              ...x,
              lastDone: today,
              // Görevi yapan kişiden sonraki kişiye geç
              currentIndex: (Math.max(0, x.rotation.indexOf(memberId)) + 1) % Math.max(x.rotation.length, 1),
              history: [{ memberId, date: today }, ...x.history].slice(0, 30),
            }
          : x,
      ),
    }));
  };

  const save = (c: Chore) => {
    update((s) => ({ ...s, chores: s.chores.some((x) => x.id === c.id) ? s.chores.map((x) => (x.id === c.id ? c : x)) : [...s.chores, c] }));
    setEditing(null);
  };

  const remove = (c: Chore) => {
    if (!confirm(`"${c.title}" görevi silinsin mi?`)) return;
    update((s) => ({ ...s, chores: s.chores.filter((x) => x.id !== c.id) }));
    setEditing(null);
  };

  // Herkesin son 30 günde yaptığı görev sayısı
  const since = addDays(today, -30);
  const counts = state.members.map((m) => ({
    m,
    n: state.chores.reduce((t, c) => t + c.history.filter((h) => h.memberId === m.id && h.date >= since).length, 0),
  }));
  const maxN = Math.max(1, ...counts.map((c) => c.n));

  return (
    <div className="page">
      <PageHeader
        title="Görev sırası"
        subtitle="Temizlik ve ev işleri sırayla döner; yapan işaretlesin, sıra otomatik sonraki kişiye geçsin."
        action={<button className="btn primary" onClick={() => setEditing('new')}>+ Görev ekle</button>}
      />

      {state.chores.length === 0 ? (
        <section className="card">
          <Empty icon="🧹" text="Çöp, bulaşık, banyo temizliği gibi görevleri ekle.">
            <button className="btn primary" onClick={() => setEditing('new')}>İlk görevi ekle</button>
          </Empty>
        </section>
      ) : (
        <div className="bill-grid">
          {state.chores.map((c) => {
            const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
            const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
            const diff = daysBetween(today, due);
            const next = c.rotation[(c.currentIndex + 1) % Math.max(c.rotation.length, 1)];
            return (
              <section key={c.id} className={`card chore ${assignee === me?.id ? 'mine' : ''}`}>
                <div className="bill-top">
                  <div className="grow">
                    <h3>{c.title}</h3>
                    <div className="muted small">{FREQ_LABEL[c.frequency]}{c.lastDone ? ` · son: ${formatDate(c.lastDone)}` : ''}</div>
                  </div>
                  <button className="icon-btn" onClick={() => setEditing(c)} aria-label="Düzenle">✎</button>
                </div>
                <div className="chore-assignee">
                  <Avatar member={memberById(assignee)} size={40} />
                  <div className="grow">
                    <div className="muted small">Sırada</div>
                    <strong>{assignee === me?.id ? 'Sen' : memberById(assignee)?.name}</strong>
                  </div>
                  <span className={`badge ${diff < 0 ? 'bad' : diff === 0 ? 'warn' : ''}`}>{relativeDays(diff)}</span>
                </div>
                <div className="rotation">
                  {c.rotation.map((id, i) => (
                    <span key={id + i} className={`rot ${i === c.currentIndex % c.rotation.length ? 'current' : ''}`}>
                      <Avatar member={memberById(id)} size={22} />
                    </span>
                  ))}
                  <span className="muted small">sonra: {memberById(next)?.name}</span>
                </div>
                <div className="bill-foot">
                  <button className="btn primary sm" onClick={() => markDone(c, assignee)}>
                    ✓ {assignee === me?.id ? 'Yaptım' : `${memberById(assignee)?.name} yaptı`}
                  </button>
                  {me && assignee !== me.id && c.rotation.includes(me.id) && (
                    <button className="btn sm" onClick={() => markDone(c, me.id)} title="Sırası olmayan biri yaptıysa">
                      Ben yaptım
                    </button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {state.chores.length > 0 && (
        <section className="card">
          <h2>Son 30 günde kim ne kadar katkı verdi?</h2>
          <div className="balance-bars">
            {counts.map(({ m, n }) => (
              <div key={m.id} className="balance-row">
                <span className="balance-name"><Avatar member={m} size={24} /> {m.name}</span>
                <div className="balance-track simple">
                  <div className="balance-fill pos" style={{ width: `${(n / maxN) * 100}%`, left: 0, background: m.color }} />
                </div>
                <strong className="balance-val">{n} görev</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Yeni görev' : 'Görevi düzenle'} onClose={() => setEditing(null)}>
          <ChoreForm initial={editing === 'new' ? undefined : editing} onSubmit={save} onCancel={() => setEditing(null)} />
          {editing !== 'new' && <button className="btn danger full" onClick={() => remove(editing)}>Görevi sil</button>}
        </Modal>
      )}
    </div>
  );
}

function ChoreForm({ initial, onSubmit, onCancel }: { initial?: Chore; onSubmit: (c: Chore) => void; onCancel: () => void }) {
  const { state } = useStore();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [frequency, setFrequency] = useState<ChoreFrequency>(initial?.frequency ?? 'haftalik');
  const [rotation, setRotation] = useState<string[]>(initial?.rotation ?? state.members.map((m) => m.id));
  const [error, setError] = useState('');

  const toggle = (id: string) => setRotation((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  const move = (i: number, d: number) =>
    setRotation((r) => {
      const j = i + d;
      if (j < 0 || j >= r.length) return r;
      const n = [...r];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Görev adını yaz.');
    if (!rotation.length) return setError('Sıraya en az bir kişi ekle.');
    const keepIndex = initial ? Math.min(initial.currentIndex, rotation.length - 1) : 0;
    onSubmit({ id: initial?.id ?? uid(), title: title.trim(), frequency, rotation, currentIndex: keepIndex, lastDone: initial?.lastDone, history: initial?.history ?? [] });
  };

  return (
    <form className="form" onSubmit={submit}>
      <label>
        Görev
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ör. Banyo temizliği" autoFocus />
      </label>
      <label>
        Ne sıklıkla?
        <select value={frequency} onChange={(e) => setFrequency(e.target.value as ChoreFrequency)}>
          {(Object.keys(FREQ_LABEL) as ChoreFrequency[]).map((f) => <option key={f} value={f}>{FREQ_LABEL[f]}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Sıra</legend>
        <div className="split-list">
          {rotation.map((id, i) => {
            const m = state.members.find((x) => x.id === id);
            return (
              <div key={id} className="split-item on">
                <span className="muted">{i + 1}.</span> <Avatar member={m} size={22} /> {m?.name}
                <span className="spacer" />
                <button type="button" className="icon-btn" onClick={() => move(i, -1)} aria-label="Yukarı">↑</button>
                <button type="button" className="icon-btn" onClick={() => move(i, 1)} aria-label="Aşağı">↓</button>
                <button type="button" className="icon-btn" onClick={() => toggle(id)} aria-label="Çıkar">✕</button>
              </div>
            );
          })}
          {state.members.filter((m) => !rotation.includes(m.id)).map((m) => (
            <button type="button" key={m.id} className="split-item add" onClick={() => toggle(m.id)}>
              + <Avatar member={m} size={22} /> {m.name}
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Vazgeç</button>
        <button type="submit" className="btn primary">Kaydet</button>
      </div>
    </form>
  );
}
