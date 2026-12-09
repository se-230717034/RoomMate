import { describe, expect, it } from 'vitest';
import { computeBalances, simplifyDebts } from './balance';
import { isEqualSplit, parseTL, splitByWeights, splitEqual } from './money';
import { billStatus } from './bills';
import type { Expense, Member, RecurringBill } from '../types';

const members: Member[] = ['a', 'b', 'c'].map((id) => ({ id, name: id, color: '#000' }));

describe('parseTL', () => {
  it('Türkçe ve İngilizce yazımları anlar', () => {
    expect(parseTL('1250')).toBe(125000);
    expect(parseTL('1.250,50')).toBe(125050);
    expect(parseTL('1250.5')).toBe(125050);
    expect(parseTL('1.250')).toBe(125000);
    expect(parseTL('₺ 99,9')).toBe(9990);
    expect(parseTL('abc')).toBeNull();
    expect(parseTL('')).toBeNull();
  });
});

describe('bölüştürme', () => {
  it('eşit bölmede kuruş kaybolmaz', () => {
    const s = splitEqual(10000, ['a', 'b', 'c']);
    expect(s.reduce((t, x) => t + x.share, 0)).toBe(10000);
    expect(isEqualSplit(s)).toBe(true);
  });
  it('ağırlıklı bölme (büyük oda daha çok öder)', () => {
    const s = splitByWeights(3_000_000, { a: 2, b: 1, c: 0 });
    expect(s).toEqual([
      { memberId: 'a', share: 2_000_000 },
      { memberId: 'b', share: 1_000_000 },
    ]);
  });
});

describe('bakiye ve sadeleştirme', () => {
  it('ödeyen alacaklı, diğerleri borçlu olur; ödeşme sonrası sıfırlanır', () => {
    const e: Expense = { id: '1', title: 'x', amount: 900, category: 'market', paidBy: 'a', date: '2026-01-01', split: splitEqual(900, ['a', 'b', 'c']) };
    const bal = computeBalances(members, [e], []);
    expect(bal).toEqual({ a: 600, b: -300, c: -300 });
    const transfers = simplifyDebts(bal);
    expect(transfers).toHaveLength(2);
    const payments = transfers.map((t, i) => ({ id: String(i), from: t.from, to: t.to, amount: t.amount, date: '2026-01-02' }));
    expect(Object.values(computeBalances(members, [e], payments)).every((v) => v === 0)).toBe(true);
  });
});

describe('fatura durumu', () => {
  const bill: RecurringBill = { id: 'k', title: 'Kira', category: 'kira', amount: 100, dueDay: 5, payerId: 'a', weights: { a: 1 }, active: true };
  it('vadesi geçmiş ve yaklaşan', () => {
    expect(billStatus(bill, '2026-11', [], '2026-11-08').kind).toBe('overdue');
    expect(billStatus(bill, '2026-11', [], '2026-11-02')).toMatchObject({ kind: 'upcoming', days: 3 });
  });
  it('ödenmiş', () => {
    const e: Expense = { id: '1', title: 'Kira', amount: 100, category: 'kira', paidBy: 'a', date: '2026-11-04', split: [], billId: 'k', billMonth: '2026-11' };
    expect(billStatus(bill, '2026-11', [e], '2026-11-20').kind).toBe('paid');
  });
});
