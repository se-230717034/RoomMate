import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import type { Category, RecurringBill } from '../types';
import { billStatus } from '../lib/bills';
import { currentMonthKey, formatDate, monthLabel, relativeDays, shiftMonth, todayISO } from '../lib/dates';
import { CATEGORIES, CATEGORY_KEYS, uid } from '../lib/meta';
import { formatTL, parseTL, splitByWeights, toInput } from '../lib/money';
import { Avatar, Empty, Modal, PageHeader } from '../components/ui';

export function Bills() {
  const { state, update, memberById } = useStore();
  const [month, setMonth] = useState(currentMonthKey());
  const [editing, setEditing] = useState<RecurringBill | 'new' | null>(null);
  const [paying, setPaying] = useState<RecurringBill | null>(null);

  const bills = [...state.bills].sort((a, b) => Number(b.active) - Number(a.active) || a.dueDay - b.dueDay);
  const active = bills.filter((b) => b.active);
  const statuses = active.map((b) => billStatus(b, month, state.expenses));
  const paidTotal = statuses.reduce((t, s) => t + (s.kind === 'paid' ? s.expense.amount : 0), 0);
  const expectedTotal = active.reduce((t, b, i) => {
    const s = statuses[i];
    return t + (s.kind === 'paid' ? s.expense.amount : b.amount);
  }, 0);

  const saveBill = (b: RecurringBill) => {
    update((s) => ({
      ...s,
      bills: s.bills.some((x) => x.id === b.id) ? s.bills.map((x) => (x.id === b.id ? b : x)) : [...s.bills, b],
    }));
    setEditing(null);
  };

  const removeBill = (b: RecurringBill) => {
    if (!confirm(`"${b.title}" silinsin mi? Geçmiş ödemeler harcamalarda kalır.`)) return;
    update((s) => ({ ...s, bills: s.bills.filter((x) => x.id !== b.id) }));
    setEditing(null);
  };

  const undoPayment = (expenseId: string) => {
    if (!confirm('Bu ayın ödeme kaydı geri alınsın mı?')) return;
    update((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== expenseId) }));
  };

  return (
    <div className="page">
      <PageHeader
        title="Kira, aidat ve faturalar"
        subtitle="Her ay tekrarlayan ödemeleri tanımla; ödendiğinde tek tıkla herkese paylaştırılsın."
        action={<button className="btn primary" onClick={() => setEditing('new')}>+ Ödeme tanımla</button>}
      />

      <div className="toolbar">
        <div className="month-nav">
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Önceki ay">‹</button>
          <strong>{monthLabel(month)}</strong>
          <button className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Sonraki ay">›</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Bu ay beklenen</span>
          <span className="stat-value">{formatTL(expectedTotal)}</span>
          <span className="stat-sub">{active.length} tekrarlayan ödeme</span>
        </div>
        <div className="stat">
          <span className="stat-label">Ödenen</span>
          <span className="stat-value pos">{formatTL(paidTotal)}</span>
          <span className="stat-sub">{statuses.filter((s) => s.kind === 'paid').length}/{active.length} tamam</span>
        </div>
      </div>

      {bills.length === 0 ? (
        <section className="card">
          <Empty icon="🏠" text="Kira, aidat, elektrik, su, doğalgaz, internet gibi aylık ödemeleri ekle.">
            <button className="btn primary" onClick={() => setEditing('new')}>İlk ödemeyi tanımla</button>
          </Empty>
        </section>
      ) : (
        <div className="bill-grid">
          {bills.map((b) => {
            const st = billStatus(b, month, state.expenses);
            const preview = splitByWeights(b.amount, b.weights);
            return (
              <section key={b.id} className={`card bill ${!b.active ? 'inactive' : ''}`}>
                <div className="bill-top">
                  <span className="cat-icon big" style={{ background: CATEGORIES[b.category].color + '22' }}>{CATEGORIES[b.category].icon}</span>
                  <div className="grow">
                    <h3>{b.title}</h3>
                    <div className="muted small">Ayın {b.dueDay}. günü · {memberById(b.payerId)?.name} öder</div>
                  </div>
                  <button className="icon-btn" onClick={() => setEditing(b)} aria-label="Düzenle">✎</button>
                </div>
                <div className="bill-amount">
                  {st.kind === 'paid' ? formatTL(st.expense.amount) : formatTL(b.amount)}
                  {st.kind !== 'paid' && b.category !== 'kira' && b.category !== 'aidat' && <span className="muted small"> tahmini</span>}
                </div>
                <div className="share-row">
                  {preview.map((p) => (
                    <span key={p.memberId} className="share-pill">
                      <Avatar member={memberById(p.memberId)} size={18} /> {formatTL(p.share)}
                    </span>
                  ))}
                </div>
                {!b.active ? (
                  <span className="badge">Pasif</span>
                ) : st.kind === 'paid' ? (
                  <div className="bill-foot">
                    <span className="badge ok">✓ {formatDate(st.expense.date)} ödendi</span>
                    <button className="link" onClick={() => undoPayment(st.expense.id)}>Geri al</button>
                  </div>
                ) : (
                  <div className="bill-foot">
                    <span className={`badge ${st.kind === 'overdue' ? 'bad' : st.days <= 3 ? 'warn' : ''}`}>
                      Son gün {formatDate(st.dueDate)} · {relativeDays(st.days)}
                    </span>
                    <button className="btn primary sm" onClick={() => setPaying(b)}>Ödendi işaretle</button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Yeni tekrarlayan ödeme' : 'Ödemeyi düzenle'} onClose={() => setEditing(null)}>
          <BillForm initial={editing === 'new' ? undefined : editing} onSubmit={saveBill} onCancel={() => setEditing(null)} />
          {editing !== 'new' && <button className="btn danger full" onClick={() => removeBill(editing)}>Sil</button>}
        </Modal>
      )}
      {paying && <PayModal bill={paying} month={month} onClose={() => setPaying(null)} />}
    </div>
  );
}

function BillForm({ initial, onSubmit, onCancel }: { initial?: RecurringBill; onSubmit: (b: RecurringBill) => void; onCancel: () => void }) {
  const { state, me } = useStore();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'kira');
  const [amountStr, setAmountStr] = useState(initial ? toInput(initial.amount) : '');
  const [dueDay, setDueDay] = useState(initial?.dueDay ?? 5);
  const [payerId, setPayerId] = useState(initial?.payerId ?? me?.id ?? state.members[0]?.id ?? '');
  const [weights, setWeights] = useState<Record<string, number>>(
    initial?.weights ?? Object.fromEntries(state.members.map((m) => [m.id, 1])),
  );
  const [active, setActive] = useState(initial?.active ?? true);
  const [error, setError] = useState('');

  const amount = parseTL(amountStr) ?? 0;
  const preview = splitByWeights(amount, weights);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Bir isim gir (ör. Kira).');
    if (amount <= 0) return setError('Aylık tutarı gir. Değişken faturalarda tahmini yazabilirsin.');
    if (!Object.values(weights).some((w) => w > 0)) return setError('En az bir kişi ödemeye katılmalı.');
    onSubmit({ id: initial?.id ?? uid(), title: title.trim(), category, amount, dueDay, payerId, weights, active });
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="row">
        <label>
          İsim
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ör. Kira" autoFocus />
        </label>
        <label>
          Kategori
          <select
            value={category}
            onChange={(e) => {
              const c = e.target.value as Category;
              setCategory(c);
              if (!title) setTitle(CATEGORIES[c].label);
            }}
          >
            {CATEGORY_KEYS.map((k) => (
              <option key={k} value={k}>{CATEGORIES[k].icon} {CATEGORIES[k].label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <label>
          Aylık tutar (₺)
          <input value={amountStr} onChange={(e) => setAmountStr(e.target.value)} inputMode="decimal" placeholder="0,00" />
        </label>
        <label>
          Son ödeme günü
          <select value={dueDay} onChange={(e) => setDueDay(Number(e.target.value))}>
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>Ayın {d}. günü</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Genelde kim öder?
        <select value={payerId} onChange={(e) => setPayerId(e.target.value)}>
          {state.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Paylaşım oranları</legend>
        <p className="muted small">1 = eşit pay. Büyük oda için 1,5 ya da 2; katılmayan için 0 yaz.</p>
        <div className="split-list">
          {state.members.map((m) => (
            <div key={m.id} className="split-item on">
              <Avatar member={m} size={22} /> {m.name}
              <span className="spacer" />
              <span className="muted">{formatTL(preview.find((p) => p.memberId === m.id)?.share ?? 0)}</span>
              <input
                className="small-input"
                type="number"
                min={0}
                step={0.1}
                value={weights[m.id] ?? 0}
                onChange={(e) => setWeights((w) => ({ ...w, [m.id]: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Aktif (her ay takip edilsin)
      </label>
      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Vazgeç</button>
        <button type="submit" className="btn primary">Kaydet</button>
      </div>
    </form>
  );
}

function PayModal({ bill, month, onClose }: { bill: RecurringBill; month: string; onClose: () => void }) {
  const { state, update } = useStore();
  const [amountStr, setAmountStr] = useState(toInput(bill.amount));
  const [payerId, setPayerId] = useState(bill.payerId);
  const [date, setDate] = useState(month === currentMonthKey() ? todayISO() : `${month}-${String(bill.dueDay).padStart(2, '0')}`);
  const [error, setError] = useState('');
  const amount = parseTL(amountStr) ?? 0;
  const split = splitByWeights(amount, bill.weights);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return setError('Geçerli bir tutar gir.');
    update((s) => ({
      ...s,
      expenses: [
        ...s.expenses,
        { id: uid(), title: `${bill.title} – ${monthLabel(month)}`, amount, category: bill.category, paidBy: payerId, date, split, billId: bill.id, billMonth: month },
      ],
    }));
    onClose();
  };

  return (
    <Modal title={`${bill.title} · ${monthLabel(month)}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="row">
          <label>
            Ödenen tutar (₺)
            <input value={amountStr} onChange={(e) => setAmountStr(e.target.value)} inputMode="decimal" autoFocus />
          </label>
          <label>
            Ödeme tarihi
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label>
          Kim ödedi?
          <select value={payerId} onChange={(e) => setPayerId(e.target.value)}>
            {state.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <div className="split-list">
          {split.map((p) => {
            const m = state.members.find((x) => x.id === p.memberId);
            return (
              <div key={p.memberId} className="split-item on">
                <Avatar member={m} size={22} /> {m?.name}
                <span className="spacer" />
                <strong>{formatTL(p.share)}</strong>
              </div>
            );
          })}
        </div>
        <p className="muted small">Kaydedince harcamalara eklenir ve herkesin borcu otomatik güncellenir.</p>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Vazgeç</button>
          <button type="submit" className="btn primary">Ödendi olarak kaydet</button>
        </div>
      </form>
    </Modal>
  );
}
