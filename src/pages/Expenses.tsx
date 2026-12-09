import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { Category, Expense } from '../types';
import { currentMonthKey, formatDate, monthKey, monthLabel, shiftMonth } from '../lib/dates';
import { CATEGORIES, CATEGORY_KEYS, uid } from '../lib/meta';
import { formatTL } from '../lib/money';
import { ExpenseForm } from '../components/ExpenseForm';
import { Avatar, Empty, Modal, PageHeader } from '../components/ui';

export function Expenses() {
  const { state, update, me, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);

  const monthItems = useMemo(
    () => state.expenses.filter((e) => monthKey(e.date) === month).sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, month],
  );
  const items = cat === 'all' ? monthItems : monthItems.filter((e) => e.category === cat);
  const total = monthItems.reduce((t, e) => t + e.amount, 0);
  const byCat = CATEGORY_KEYS.map((k) => ({ k, sum: monthItems.filter((e) => e.category === k).reduce((t, e) => t + e.amount, 0) }))
    .filter((x) => x.sum > 0)
    .sort((a, b) => b.sum - a.sum);
  const myShare = monthItems.reduce((t, e) => t + (e.split.find((s) => s.memberId === me?.id)?.share ?? 0), 0);

  const save = (draft: Omit<Expense, 'id'>) => {
    update((s) =>
      editing && editing !== 'new'
        ? { ...s, expenses: s.expenses.map((e) => (e.id === editing.id ? { ...draft, id: editing.id } : e)) }
        : { ...s, expenses: [...s.expenses, { ...draft, id: uid() }] },
    );
    setEditing(null);
  };

  const remove = (e: Expense) => {
    if (!confirm(`"${e.title}" silinsin mi? Bakiyeler yeniden hesaplanır.`)) return;
    update((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== e.id) }));
    setEditing(null);
  };

  return (
    <div className="page">
      <PageHeader
        title="Harcamalar"
        subtitle="Ortak alınan her şeyi ekle, kim ne kadar ödemeli otomatik hesaplansın."
        action={<button className="btn primary" onClick={() => setEditing('new')}>+ Harcama ekle</button>}
      />

      <div className="toolbar">
        <div className="month-nav">
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Önceki ay">‹</button>
          <strong>{monthLabel(month)}</strong>
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Sonraki ay">›</button>
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value as Category | 'all')}>
          <option value="all">Tüm kategoriler</option>
          {CATEGORY_KEYS.map((k) => (
            <option key={k} value={k}>{CATEGORIES[k].icon} {CATEGORIES[k].label}</option>
          ))}
        </select>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Ay toplamı</span>
          <span className="stat-value">{formatTL(total)}</span>
          <span className="stat-sub">{monthItems.length} harcama</span>
        </div>
        <div className="stat">
          <span className="stat-label">Senin payın</span>
          <span className="stat-value">{formatTL(myShare)}</span>
          <span className="stat-sub">kişi başı ort. {formatTL(state.members.length ? Math.round(total / state.members.length) : 0)}</span>
        </div>
      </div>

      {byCat.length > 0 && (
        <section className="card">
          <h2>Kategori dağılımı</h2>
          <div className="stack-bar">
            {byCat.map(({ k, sum }) => (
              <span key={k} style={{ width: `${(sum / total) * 100}%`, background: CATEGORIES[k].color }} title={`${CATEGORIES[k].label}: ${formatTL(sum)}`} />
            ))}
          </div>
          <div className="legend">
            {byCat.map(({ k, sum }) => (
              <button key={k} className={`legend-item ${cat === k ? 'active' : ''}`} onClick={() => setCat(cat === k ? 'all' : k)}>
                <i style={{ background: CATEGORIES[k].color }} /> {CATEGORIES[k].label} <b>{formatTL(sum)}</b>
                <span className="muted">%{Math.round((sum / total) * 100)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        {items.length === 0 ? (
          <Empty icon="🧾" text="Bu ay için harcama yok.">
            <button className="btn primary" onClick={() => setEditing('new')}>İlk harcamayı ekle</button>
          </Empty>
        ) : (
          <ul className="list">
            {items.map((e) => {
              const mine = e.split.find((s) => s.memberId === me?.id)?.share ?? 0;
              return (
                <li key={e.id} className="list-item clickable" onClick={() => setEditing(e)}>
                  <span className="cat-icon" style={{ background: CATEGORIES[e.category].color + '22' }}>{CATEGORIES[e.category].icon}</span>
                  <div className="grow">
                    <strong>{e.title}</strong>
                    <div className="muted small">
                      {formatDate(e.date)} · <Avatar member={memberById(e.paidBy)} size={16} /> {memberById(e.paidBy)?.name} ödedi ·{' '}
                      {e.split.length} kişiye bölündü
                      {e.billId && <span className="badge tiny">tekrarlayan</span>}
                    </div>
                  </div>
                  <div className="right">
                    <strong>{formatTL(e.amount)}</strong>
                    <div className="muted small">{mine ? `payın ${formatTL(mine)}` : 'dahil değilsin'}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {editing && (
        <Modal title={editing === 'new' ? 'Yeni harcama' : 'Harcamayı düzenle'} onClose={() => setEditing(null)}>
          <ExpenseForm initial={editing === 'new' ? undefined : editing} onSubmit={save} onCancel={() => setEditing(null)} />
          {editing !== 'new' && (
            <button className="btn danger full" onClick={() => remove(editing)}>Harcamayı sil</button>
          )}
        </Modal>
      )}
    </div>
  );
}
