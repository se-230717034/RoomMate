import type { Expense, ID, Kurus, Member, Payment } from '../types';

/**
 * Her üyenin net bakiyesi.
 * Pozitif = evden alacaklı, negatif = borçlu.
 */
export function computeBalances(
  members: Member[],
  expenses: Expense[],
  payments: Payment[],
): Record<ID, Kurus> {
  const bal: Record<ID, Kurus> = Object.fromEntries(members.map((m) => [m.id, 0]));
  const add = (id: ID, v: number) => {
    bal[id] = (bal[id] ?? 0) + v;
  };
  for (const e of expenses) {
    add(e.paidBy, e.amount);
    for (const s of e.split) add(s.memberId, -s.share);
  }
  for (const p of payments) {
    add(p.from, p.amount);
    add(p.to, -p.amount);
  }
  return bal;
}

export interface Transfer {
  from: ID;
  to: ID;
  amount: Kurus;
}

/**
 * Borçları sadeleştirir: en çok borçlu olan en çok alacaklı olana öder.
 * N kişilik evde en fazla N-1 ödeme ile herkes ödeşir.
 */
export function simplifyDebts(balances: Record<ID, Kurus>): Transfer[] {
  const debtors = Object.entries(balances)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, v: -v }));
  const creditors = Object.entries(balances)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, v }));
  const out: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.v - a.v);
    creditors.sort((a, b) => b.v - a.v);
    const d = debtors[0];
    const c = creditors[0];
    const amt = Math.min(d.v, c.v);
    if (amt > 0) out.push({ from: d.id, to: c.id, amount: amt });
    d.v -= amt;
    c.v -= amt;
    if (d.v === 0) debtors.shift();
    if (c.v === 0) creditors.shift();
  }
  return out;
}
