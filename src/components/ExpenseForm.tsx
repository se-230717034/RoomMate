import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import type { Category, Expense } from '../types';
import { CATEGORIES, CATEGORY_KEYS } from '../lib/meta';
import { formatTL, isEqualSplit, parseTL, splitEqual, toInput } from '../lib/money';
import { todayISO } from '../lib/dates';
import { Avatar } from './ui';

export type ExpenseDraft = Omit<Expense, 'id'>;

interface Props {
  initial?: Partial<Expense>;
  submitLabel?: string;
  onSubmit: (e: ExpenseDraft) => void;
  onCancel: () => void;
}

export function ExpenseForm({ initial, submitLabel = 'Kaydet', onSubmit, onCancel }: Props) {
  const { state, me } = useStore();
  const members = state.members;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [amountStr, setAmountStr] = useState(initial?.amount ? toInput(initial.amount) : '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'market');
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? me?.id ?? members[0]?.id ?? '');
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [note, setNote] = useState(initial?.note ?? '');
  const [mode, setMode] = useState<'equal' | 'custom'>(
    initial?.split && !isEqualSplit(initial.split) ? 'custom' : 'equal',
  );
  const [participants, setParticipants] = useState<string[]>(
    initial?.split?.map((s) => s.memberId) ?? members.map((m) => m.id),
  );
  const [custom, setCustom] = useState<Record<string, string>>(() =>
    Object.fromEntries((initial?.split ?? []).map((s) => [s.memberId, toInput(s.share)])),
  );
  const [error, setError] = useState('');

  const amount = parseTL(amountStr);
  const customTotal = members.reduce((t, m) => t + (parseTL(custom[m.id] ?? '') ?? 0), 0);

  const toggle = (id: string) =>
    setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!title.trim()) return setError('Bir açıklama yaz.');
    if (!amount || amount <= 0) return setError('Geçerli bir tutar gir (ör. 1.250,50).');
    if (!paidBy) return setError('Kimin ödediğini seç.');
    let split;
    if (mode === 'equal') {
      if (!participants.length) return setError('En az bir kişi seç.');
      // Üye sırasını koru
      split = splitEqual(amount, members.map((m) => m.id).filter((id) => participants.includes(id)));
    } else {
      split = members
        .map((m) => ({ memberId: m.id, share: parseTL(custom[m.id] ?? '') ?? 0 }))
        .filter((s) => s.share > 0);
      if (customTotal !== amount)
        return setError(`Payların toplamı (${formatTL(customTotal)}) tutara (${formatTL(amount)}) eşit olmalı.`);
    }
    onSubmit({
      title: title.trim(),
      amount,
      category,
      paidBy,
      date,
      split,
      note: note.trim() || undefined,
      billId: initial?.billId,
      billMonth: initial?.billMonth,
    });
  };

  return (
    <form onSubmit={submit} className="form">
      <label>
        Açıklama
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ör. Haftalık market" autoFocus />
      </label>
      <div className="row">
        <label>
          Tutar (₺)
          <input value={amountStr} onChange={(e) => setAmountStr(e.target.value)} inputMode="decimal" placeholder="0,00" />
        </label>
        <label>
          Tarih
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="row">
        <label>
          Kategori
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORY_KEYS.map((k) => (
              <option key={k} value={k}>
                {CATEGORIES[k].icon} {CATEGORIES[k].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kim ödedi?
          <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.id === me?.id ? ' (ben)' : ''}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset>
        <legend>Nasıl bölünsün?</legend>
        <div className="segmented">
          <button type="button" className={mode === 'equal' ? 'active' : ''} onClick={() => setMode('equal')}>
            Eşit böl
          </button>
          <button type="button" className={mode === 'custom' ? 'active' : ''} onClick={() => setMode('custom')}>
            Tutar gir
          </button>
        </div>
        {mode === 'equal' ? (
          <div className="split-list">
            {members.map((m) => {
              const on = participants.includes(m.id);
              const share = amount && participants.length && on ? Math.round(amount / participants.length) : 0;
              return (
                <label key={m.id} className={`split-item ${on ? 'on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(m.id)} />
                  <Avatar member={m} size={22} /> {m.name}
                  <span className="spacer" />
                  <span className="muted">{on ? `≈ ${formatTL(share)}` : 'katılmıyor'}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="split-list">
            {members.map((m) => (
              <div key={m.id} className="split-item on">
                <Avatar member={m} size={22} /> {m.name}
                <span className="spacer" />
                <input
                  className="small-input"
                  value={custom[m.id] ?? ''}
                  onChange={(e) => setCustom((c) => ({ ...c, [m.id]: e.target.value }))}
                  inputMode="decimal"
                  placeholder="0,00"
                />
              </div>
            ))}
            <p className={`muted ${amount && customTotal !== amount ? 'warn' : ''}`}>
              Toplam: {formatTL(customTotal)} {amount ? `/ ${formatTL(amount)}` : ''}
            </p>
          </div>
        )}
      </fieldset>

      <label>
        Not (isteğe bağlı)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fiş, detay..." />
      </label>

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Vazgeç
        </button>
        <button type="submit" className="btn primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
