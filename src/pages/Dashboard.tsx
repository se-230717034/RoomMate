import { useMemo } from 'react';
import { useStore } from '../store';
import { computeBalances, simplifyDebts } from '../lib/balance';
import { billStatus } from '../lib/bills';
import { addDays, currentMonthKey, daysBetween, FREQ_DAYS, formatDate, monthKey, monthLabel, relativeDays, todayISO } from '../lib/dates';
import { CATEGORIES } from '../lib/meta';
import { formatTL } from '../lib/money';
import { Avatar, MemberChip } from '../components/ui';
import type { Page } from '../App';

export function Dashboard({ go }: { go: (p: Page) => void }) {
  const { state, me, memberById } = useStore();
  const month = currentMonthKey();
  const today = todayISO();

  const balances = useMemo(() => computeBalances(state.members, state.expenses, state.payments), [state]);
  const transfers = useMemo(() => simplifyDebts(balances), [balances]);
  const myBalance = me ? balances[me.id] ?? 0 : 0;
  const myTransfers = transfers.filter((t) => t.from === me?.id || t.to === me?.id);

  const monthExpenses = state.expenses.filter((e) => monthKey(e.date) === month);
  const monthTotal = monthExpenses.reduce((t, e) => t + e.amount, 0);
  const myMonthShare = monthExpenses.reduce((t, e) => t + (e.split.find((s) => s.memberId === me?.id)?.share ?? 0), 0);

  const bills = state.bills
    .filter((b) => b.active)
    .map((b) => ({ bill: b, status: billStatus(b, month, state.expenses) }))
    .sort((a, b) => a.bill.dueDay - b.bill.dueDay);
  const unpaid = bills.filter((b) => b.status.kind !== 'paid');

  const chores = state.chores.map((c) => {
    const assignee = c.rotation[c.currentIndex % Math.max(c.rotation.length, 1)];
    const due = c.lastDone ? addDays(c.lastDone, FREQ_DAYS[c.frequency]) : today;
    return { chore: c, assignee, diff: daysBetween(today, due) };
  });
  const myChores = chores.filter((c) => c.assignee === me?.id).sort((a, b) => a.diff - b.diff);

  const pinned = state.notes.filter((n) => n.pinned);
  const openShopping = state.shopping.filter((s) => !s.done).length;
  const recent = [...state.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="muted">{state.houseName}</p>
          <h1>Merhaba {me?.name ?? ''} 👋</h1>
          <p className="muted">{monthLabel(month)} özeti</p>
        </div>
      </div>

      <div className="stats">
        <button className="stat" onClick={() => go('balances')}>
          <span className="stat-label">Bakiyen</span>
          <span className={`stat-value ${myBalance > 0 ? 'pos' : myBalance < 0 ? 'neg' : ''}`}>
            {myBalance === 0 ? 'Ödeşik' : formatTL(Math.abs(myBalance))}
          </span>
          <span className="stat-sub">{myBalance > 0 ? 'alacaklısın' : myBalance < 0 ? 'borçlusun' : 'kimseye borcun yok'}</span>
        </button>
        <button className="stat" onClick={() => go('expenses')}>
          <span className="stat-label">Bu ay ev harcaması</span>
          <span className="stat-value">{formatTL(monthTotal)}</span>
          <span className="stat-sub">senin payın {formatTL(myMonthShare)}</span>
        </button>
        <button className="stat" onClick={() => go('bills')}>
          <span className="stat-label">Bekleyen ödemeler</span>
          <span className={`stat-value ${unpaid.some((u) => u.status.kind === 'overdue') ? 'neg' : ''}`}>{unpaid.length}</span>
          <span className="stat-sub">{bills.length - unpaid.length}/{bills.length} bu ay ödendi</span>
        </button>
        <button className="stat" onClick={() => go('shopping')}>
          <span className="stat-label">Alışveriş listesi</span>
          <span className="stat-value">{openShopping}</span>
          <span className="stat-sub">alınacak ürün</span>
        </button>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>📅 Kira, aidat ve faturalar</h2>
            <button className="link" onClick={() => go('bills')}>Tümü →</button>
          </div>
          {bills.length === 0 && <p className="muted">Henüz tekrarlayan ödeme yok. Kira ve aidatı ekle.</p>}
          <ul className="list">
            {bills.map(({ bill, status }) => (
              <li key={bill.id} className="list-item">
                <span className="cat-icon" style={{ background: CATEGORIES[bill.category].color + '22' }}>
                  {CATEGORIES[bill.category].icon}
                </span>
                <div className="grow">
                  <strong>{bill.title}</strong>
                  <div className="muted small">Ayın {bill.dueDay}. günü · {memberById(bill.payerId)?.name} öder</div>
                </div>
                {status.kind === 'paid' ? (
                  <span className="badge ok">Ödendi</span>
                ) : status.kind === 'overdue' ? (
                  <span className="badge bad">{relativeDays(status.days)}</span>
                ) : (
                  <span className={`badge ${status.days <= 3 ? 'warn' : ''}`}>{relativeDays(status.days)}</span>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>💸 Borç durumun</h2>
            <button className="link" onClick={() => go('balances')}>Detay →</button>
          </div>
          {myTransfers.length === 0 ? (
            <p className="muted">Herkesle ödeşiksin. 🎉</p>
          ) : (
            <ul className="list">
              {myTransfers.map((t, i) => {
                const other = memberById(t.from === me?.id ? t.to : t.from);
                const iOwe = t.from === me?.id;
                return (
                  <li key={i} className="list-item">
                    <Avatar member={other} />
                    <div className="grow">
                      <strong>{other?.name}</strong>
                      <div className="muted small">{iOwe ? 'sen ödeyeceksin' : 'sana ödeyecek'}</div>
                    </div>
                    <strong className={iOwe ? 'neg' : 'pos'}>{formatTL(t.amount)}</strong>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>🧹 Sıradaki görevlerin</h2>
            <button className="link" onClick={() => go('chores')}>Görevler →</button>
          </div>
          {myChores.length === 0 ? (
            <p className="muted">Şu an sırada olduğun bir görev yok.</p>
          ) : (
            <ul className="list">
              {myChores.map(({ chore, diff }) => (
                <li key={chore.id} className="list-item">
                  <div className="grow">
                    <strong>{chore.title}</strong>
                  </div>
                  <span className={`badge ${diff < 0 ? 'bad' : diff === 0 ? 'warn' : ''}`}>{relativeDays(diff)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>🧾 Son harcamalar</h2>
            <button className="link" onClick={() => go('expenses')}>Tümü →</button>
          </div>
          {recent.length === 0 && <p className="muted">Henüz harcama yok.</p>}
          <ul className="list">
            {recent.map((e) => (
              <li key={e.id} className="list-item">
                <span className="cat-icon" style={{ background: CATEGORIES[e.category].color + '22' }}>
                  {CATEGORIES[e.category].icon}
                </span>
                <div className="grow">
                  <strong>{e.title}</strong>
                  <div className="muted small">
                    {formatDate(e.date)} · {memberById(e.paidBy)?.name} ödedi
                  </div>
                </div>
                <strong>{formatTL(e.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {pinned.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>📌 Sabitlenmiş duyurular</h2>
            <button className="link" onClick={() => go('board')}>Pano →</button>
          </div>
          {pinned.map((n) => (
            <div key={n.id} className="note pinned">
              <p>{n.text}</p>
              <MemberChip member={memberById(n.authorId)} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
