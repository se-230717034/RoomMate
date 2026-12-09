import { useMemo, useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { computeBalances, simplifyDebts, type Transfer } from '../lib/balance';
import { formatDate, todayISO } from '../lib/dates';
import { uid } from '../lib/meta';
import { formatTL, parseTL, toInput } from '../lib/money';
import { Avatar, Empty, Modal, PageHeader } from '../components/ui';

export function Balances() {
  const { state, update, me, memberById } = useStore();
  const [paying, setPaying] = useState<Partial<Transfer> | null>(null);

  const balances = useMemo(() => computeBalances(state.members, state.expenses, state.payments), [state]);
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const maxAbs = Math.max(1, ...Object.values(balances).map(Math.abs));

  const totals = state.members.map((m) => ({
    m,
    paid: state.expenses.filter((e) => e.paidBy === m.id).reduce((t, e) => t + e.amount, 0),
    share: state.expenses.reduce((t, e) => t + (e.split.find((s) => s.memberId === m.id)?.share ?? 0), 0),
  }));

  const payments = [...state.payments].sort((a, b) => b.date.localeCompare(a.date));

  const removePayment = (id: string) => {
    if (!confirm('Bu ödeme kaydı silinsin mi?')) return;
    update((s) => ({ ...s, payments: s.payments.filter((p) => p.id !== id) }));
  };

  return (
    <div className="page">
      <PageHeader
        title="Borçlar ve ödeşme"
        subtitle="Kim kime ne kadar borçlu? Borçlar en az sayıda ödemeyle kapanacak şekilde sadeleştirilir."
        action={<button className="btn primary" onClick={() => setPaying({ from: me?.id })}>+ Ödeme kaydet</button>}
      />

      <section className="card">
        <h2>Net bakiyeler</h2>
        <div className="balance-bars">
          {state.members.map((m) => {
            const v = balances[m.id] ?? 0;
            return (
              <div key={m.id} className="balance-row">
                <span className="balance-name">
                  <Avatar member={m} size={24} /> {m.name}
                </span>
                <div className="balance-track">
                  <div className="balance-mid" />
                  <div
                    className={`balance-fill ${v >= 0 ? 'pos' : 'neg'}`}
                    style={{ width: `${(Math.abs(v) / maxAbs) * 50}%`, [v >= 0 ? 'left' : 'right']: '50%' }}
                  />
                </div>
                <strong className={`balance-val ${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}`}>
                  {v > 0 ? '+' : v < 0 ? '−' : ''}
                  {formatTL(Math.abs(v))}
                </strong>
              </div>
            );
          })}
        </div>
        <p className="muted small">+ alacaklı, − borçlu</p>
      </section>

      <section className="card">
        <h2>Önerilen ödemeler</h2>
        {transfers.length === 0 ? (
          <Empty icon="🎉" text="Herkes ödeşik! Kimsenin kimseye borcu yok." />
        ) : (
          <ul className="list">
            {transfers.map((t, i) => (
              <li key={i} className={`list-item ${t.from === me?.id || t.to === me?.id ? 'highlight' : ''}`}>
                <Avatar member={memberById(t.from)} />
                <span className="arrow">→</span>
                <Avatar member={memberById(t.to)} />
                <div className="grow">
                  <strong>{memberById(t.from)?.name}</strong> → <strong>{memberById(t.to)?.name}</strong>
                </div>
                <strong>{formatTL(t.amount)}</strong>
                <button className="btn sm" onClick={() => setPaying(t)}>Ödendi</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>Kim ne kadar harcadı?</h2>
        <div className="table-wrap"><table className="table">
          <thead>
            <tr>
              <th>Kişi</th>
              <th>Ödediği</th>
              <th>Payına düşen</th>
              <th>Fark</th>
            </tr>
          </thead>
          <tbody>
            {totals.map(({ m, paid, share }) => (
              <tr key={m.id}>
                <td><Avatar member={m} size={20} /> {m.name}</td>
                <td>{formatTL(paid)}</td>
                <td>{formatTL(share)}</td>
                <td className={paid - share >= 0 ? 'pos' : 'neg'}>{formatTL(paid - share)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className="muted small">Fark, ödeşmeler (aşağıdaki ödeme geçmişi) hariç hesaplanır.</p>
      </section>

      <section className="card">
        <h2>Ödeme geçmişi</h2>
        {payments.length === 0 ? (
          <p className="muted">Henüz ödeşme kaydı yok.</p>
        ) : (
          <ul className="list">
            {payments.map((p) => (
              <li key={p.id} className="list-item">
                <Avatar member={memberById(p.from)} size={24} />
                <span className="arrow">→</span>
                <Avatar member={memberById(p.to)} size={24} />
                <div className="grow">
                  <strong>{memberById(p.from)?.name}</strong> → <strong>{memberById(p.to)?.name}</strong>
                  <div className="muted small">{formatDate(p.date)}{p.note ? ` · ${p.note}` : ''}</div>
                </div>
                <strong>{formatTL(p.amount)}</strong>
                <button className="icon-btn" onClick={() => removePayment(p.id)} aria-label="Sil">🗑</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {paying && <PaymentModal initial={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}

function PaymentModal({ initial, onClose }: { initial: Partial<Transfer>; onClose: () => void }) {
  const { state, update } = useStore();
  const [from, setFrom] = useState(initial.from ?? state.members[0]?.id ?? '');
  const [to, setTo] = useState(initial.to ?? state.members.find((m) => m.id !== initial.from)?.id ?? '');
  const [amountStr, setAmountStr] = useState(initial.amount ? toInput(initial.amount) : '');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const amount = parseTL(amountStr);
    if (from === to) return setError('Gönderen ve alan farklı kişiler olmalı.');
    if (!amount || amount <= 0) return setError('Geçerli bir tutar gir.');
    update((s) => ({ ...s, payments: [...s.payments, { id: uid(), from, to, amount, date, note: note.trim() || undefined }] }));
    onClose();
  };

  return (
    <Modal title="Ödeşme kaydet" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <div className="row">
          <label>
            Ödeyen
            <select value={from} onChange={(e) => setFrom(e.target.value)}>
              {state.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label>
            Alan
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {state.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        </div>
        <div className="row">
          <label>
            Tutar (₺)
            <input value={amountStr} onChange={(e) => setAmountStr(e.target.value)} inputMode="decimal" autoFocus />
          </label>
          <label>
            Tarih
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <label>
          Not
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ör. IBAN'a gönderildi" />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Vazgeç</button>
          <button type="submit" className="btn primary">Kaydet</button>
        </div>
      </form>
    </Modal>
  );
}
