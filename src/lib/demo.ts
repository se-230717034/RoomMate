import type { AppState, Category, Expense } from '../types';
import { addDays, currentMonthKey, monthLabel, shiftMonth, todayISO } from './dates';
import { splitByWeights, splitEqual } from './money';

/** Sunum ve deneme için örnek bir ev oluşturur. */
export function buildDemoState(): AppState {
  const ids = { ayse: 'm-ayse', mehmet: 'm-mehmet', zeynep: 'm-zeynep', can: 'm-can' };
  const all = Object.values(ids);
  const today = todayISO();
  const month = currentMonthKey();
  const prev = shiftMonth(month, -1);
  const rentWeights = { [ids.ayse]: 1.2, [ids.mehmet]: 1, [ids.zeynep]: 1, [ids.can]: 0.8 };
  const equalWeights = Object.fromEntries(all.map((id) => [id, 1]));

  const exp = (
    id: string,
    title: string,
    tl: number,
    category: Category,
    paidBy: string,
    date: string,
    extra: Partial<Expense> = {},
  ): Expense => {
    const amount = Math.round(tl * 100);
    return { id, title, amount, category, paidBy, date, split: splitEqual(amount, all), ...extra };
  };

  return {
    version: 1,
    houseName: 'Moda Sokak No:12',
    currentUserId: ids.ayse,
    members: [
      { id: ids.ayse, name: 'Ayşe', color: '#6366f1' },
      { id: ids.mehmet, name: 'Mehmet', color: '#ec4899' },
      { id: ids.zeynep, name: 'Zeynep', color: '#10b981' },
      { id: ids.can, name: 'Can', color: '#f59e0b' },
    ],
    bills: [
      { id: 'b-kira', title: 'Kira', category: 'kira', amount: 3_200_000, dueDay: 5, payerId: ids.ayse, weights: rentWeights, active: true },
      { id: 'b-aidat', title: 'Aidat', category: 'aidat', amount: 180_000, dueDay: 10, payerId: ids.mehmet, weights: equalWeights, active: true },
      { id: 'b-elektrik', title: 'Elektrik', category: 'elektrik', amount: 120_000, dueDay: 18, payerId: ids.zeynep, weights: equalWeights, active: true },
      { id: 'b-internet', title: 'İnternet', category: 'internet', amount: 54_900, dueDay: 25, payerId: ids.can, weights: equalWeights, active: true },
      { id: 'b-dogalgaz', title: 'Doğalgaz', category: 'dogalgaz', amount: 210_000, dueDay: 28, payerId: ids.mehmet, weights: equalWeights, active: true },
    ],
    expenses: [
      exp('e1', `Kira – ${monthLabel(prev)}`, 32000, 'kira', ids.ayse, `${prev}-05`, {
        billId: 'b-kira',
        billMonth: prev,
        split: splitByWeights(3_200_000, rentWeights),
      }),
      exp('e2', `Aidat – ${monthLabel(prev)}`, 1800, 'aidat', ids.mehmet, `${prev}-09`, { billId: 'b-aidat', billMonth: prev }),
      exp('e3', `Kira – ${monthLabel(month)}`, 32000, 'kira', ids.ayse, `${month}-04`, {
        billId: 'b-kira',
        billMonth: month,
        split: splitByWeights(3_200_000, rentWeights),
      }),
      exp('e4', `Aidat – ${monthLabel(month)}`, 1800, 'aidat', ids.mehmet, `${month}-03`, { billId: 'b-aidat', billMonth: month }),
      exp('e5', 'Haftalık market', 1460.75, 'market', ids.zeynep, addDays(today, -6)),
      exp('e6', 'Deterjan, çöp poşeti', 389.9, 'temizlik', ids.can, addDays(today, -3)),
      exp('e7', 'Cuma akşamı pizza', 960, 'yemek', ids.mehmet, addDays(today, -1), {
        split: splitEqual(96_000, [ids.mehmet, ids.zeynep, ids.can]),
      }),
    ],
    payments: [{ id: 'p1', from: ids.can, to: ids.ayse, amount: 500_000, date: addDays(today, -2), note: 'Kira payının bir kısmı' }],
    chores: [
      { id: 'c1', title: 'Çöpleri çıkarmak', frequency: 'gunluk', rotation: all, currentIndex: 1, lastDone: addDays(today, -1), history: [{ memberId: ids.ayse, date: addDays(today, -1) }] },
      { id: 'c2', title: 'Banyo temizliği', frequency: 'haftalik', rotation: all, currentIndex: 2, lastDone: addDays(today, -8), history: [{ memberId: ids.mehmet, date: addDays(today, -8) }] },
      { id: 'c3', title: 'Mutfak & bulaşık makinesi', frequency: 'haftalik', rotation: [ids.zeynep, ids.can, ids.ayse, ids.mehmet], currentIndex: 0, lastDone: addDays(today, -3), history: [] },
      { id: 'c4', title: 'Salonu süpürmek', frequency: 'iki-haftalik', rotation: all, currentIndex: 3, lastDone: addDays(today, -5), history: [] },
    ],
    shopping: [
      { id: 's1', name: 'Tuvalet kağıdı', qty: '1 paket', addedBy: ids.zeynep, done: false, createdAt: today },
      { id: 's2', name: 'Süt', qty: '2 lt', addedBy: ids.can, done: false, createdAt: today },
      { id: 's3', name: 'Bulaşık deterjanı', addedBy: ids.ayse, done: true, doneBy: ids.can, createdAt: addDays(today, -3) },
    ],
    notes: [
      { id: 'n1', authorId: ids.ayse, text: "Ev kuralı: Saat 23.00'ten sonra müzik kulaklıkla.", createdAt: addDays(today, -20), pinned: true },
      { id: 'n2', authorId: ids.mehmet, text: 'Cumartesi kombici geliyor, 10:00-12:00 arası evde biri olmalı.', createdAt: addDays(today, -1), pinned: false },
    ],
  };
}
