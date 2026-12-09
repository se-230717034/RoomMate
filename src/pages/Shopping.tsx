import { useState, type FormEvent } from 'react';
import { useStore } from '../store';
import { todayISO } from '../lib/dates';
import { uid } from '../lib/meta';
import { ExpenseForm, type ExpenseDraft } from '../components/ExpenseForm';
import { Avatar, Empty, Modal, PageHeader } from '../components/ui';

export function Shopping() {
  const { state, update, me, memberById } = useStore();
  const [name, setName] = useState('');
  const [qty, setQty] = useState('');
  const [toExpense, setToExpense] = useState(false);

  const open = state.shopping.filter((s) => !s.done);
  const bought = state.shopping.filter((s) => s.done);

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !me) return;
    update((s) => ({
      ...s,
      shopping: [{ id: uid(), name: name.trim(), qty: qty.trim() || undefined, addedBy: me.id, done: false, createdAt: todayISO() }, ...s.shopping],
    }));
    setName('');
    setQty('');
  };

  const toggle = (id: string) =>
    update((s) => ({
      ...s,
      shopping: s.shopping.map((x) => (x.id === id ? { ...x, done: !x.done, doneBy: !x.done ? me?.id : undefined } : x)),
    }));

  const remove = (id: string) => update((s) => ({ ...s, shopping: s.shopping.filter((x) => x.id !== id) }));
  const clearBought = () => update((s) => ({ ...s, shopping: s.shopping.filter((x) => !x.done) }));

  const saveExpense = (draft: ExpenseDraft) => {
    update((s) => ({ ...s, expenses: [...s.expenses, { ...draft, id: uid() }], shopping: s.shopping.filter((x) => !x.done) }));
    setToExpense(false);
  };

  return (
    <div className="page">
      <PageHeader title="Ortak alışveriş listesi" subtitle="Biten şeyi ekle; markete giden işaretlesin, tutarı tek tıkla harcamaya dönüştürsün." />

      <section className="card">
        <form className="add-row" onSubmit={add}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ne lazım? ör. Süt" />
          <input className="qty" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Miktar" />
          <button className="btn primary" type="submit">Ekle</button>
        </form>

        {open.length === 0 && bought.length === 0 ? (
          <Empty icon="🛒" text="Liste boş. Biten bir şey olunca buraya ekle." />
        ) : (
          <ul className="list">
            {open.map((s) => (
              <li key={s.id} className="list-item">
                <input type="checkbox" className="big-check" checked={false} onChange={() => toggle(s.id)} aria-label={`${s.name} alındı`} />
                <div className="grow">
                  <strong>{s.name}</strong> {s.qty && <span className="muted">· {s.qty}</span>}
                  <div className="muted small">{memberById(s.addedBy)?.name} ekledi</div>
                </div>
                <button className="icon-btn" onClick={() => remove(s.id)} aria-label="Sil">✕</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {bought.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Alındı ({bought.length})</h2>
            <div className="btn-group">
              <button className="btn sm" onClick={clearBought}>Listeden temizle</button>
              <button className="btn primary sm" onClick={() => setToExpense(true)}>Harcama olarak ekle</button>
            </div>
          </div>
          <ul className="list">
            {bought.map((s) => (
              <li key={s.id} className="list-item done">
                <input type="checkbox" className="big-check" checked onChange={() => toggle(s.id)} aria-label={`${s.name} geri al`} />
                <div className="grow">
                  <s>{s.name}</s> {s.qty && <span className="muted">· {s.qty}</span>}
                </div>
                {s.doneBy && <Avatar member={memberById(s.doneBy)} size={22} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {toExpense && (
        <Modal title="Alışverişi harcamaya dönüştür" onClose={() => setToExpense(false)}>
          <ExpenseForm
            initial={{ title: `Market: ${bought.map((b) => b.name).join(', ')}`.slice(0, 80), category: 'market', paidBy: me?.id }}
            submitLabel="Harcamayı ekle ve listeyi temizle"
            onSubmit={saveExpense}
            onCancel={() => setToExpense(false)}
          />
        </Modal>
      )}
    </div>
  );
}
