import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { formatDate, todayISO } from '../lib/dates';
import { uid } from '../lib/meta';
import { Empty, MemberChip, PageHeader } from '../components/ui';

export function Board() {
  const { state, update, me, memberById } = useStore();
  const [text, setText] = useState('');

  const notes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !me) return;
    update((s) => ({ ...s, notes: [{ id: uid(), authorId: me.id, text: text.trim(), createdAt: todayISO(), pinned: false }, ...s.notes] }));
    setText('');
  };

  const togglePin = (id: string) => update((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)) }));
  const remove = (id: string) => {
    if (!confirm('Not silinsin mi?')) return;
    update((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
  };

  return (
    <div className="page">
      <PageHeader title="Duyuru panosu" subtitle="Ev kuralları, misafir haberi, tamirci randevusu... Önemli olanları sabitle." />
      <section className="card">
        <form className="form" onSubmit={add}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Ev arkadaşlarına bir not yaz..." />
          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={!text.trim()}>Paylaş</button>
          </div>
        </form>
      </section>
      {notes.length === 0 ? (
        <section className="card"><Empty icon="📌" text="Henüz duyuru yok." /></section>
      ) : (
        <div className="notes-grid">
          {notes.map((n) => (
            <div key={n.id} className={`note ${n.pinned ? 'pinned' : ''}`}>
              <p>{n.text}</p>
              <div className="note-foot">
                <MemberChip member={memberById(n.authorId)} />
                <span className="muted small">{formatDate(n.createdAt)}</span>
                <span className="spacer" />
                <button className="icon-btn" onClick={() => togglePin(n.id)} title={n.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}>
                  {n.pinned ? '📌' : '📍'}
                </button>
                <button className="icon-btn" onClick={() => remove(n.id)} aria-label="Sil">🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
