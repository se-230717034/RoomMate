import type { ChoreFrequency } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonthKey(): string {
  return monthKey(todayISO());
}

export function addDays(iso: string, n: number): string {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function shiftMonth(key: string, n: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** b - a gün farkı */
export function daysBetween(a: string, b: string): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

export function formatDate(iso: string): string {
  return fromISO(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
}

export function dueDateFor(month: string, dueDay: number): string {
  return `${month}-${pad(dueDay)}`;
}

export const FREQ_DAYS: Record<ChoreFrequency, number> = {
  gunluk: 1,
  haftalik: 7,
  'iki-haftalik': 14,
  aylik: 30,
};

export const FREQ_LABEL: Record<ChoreFrequency, string> = {
  gunluk: 'Her gün',
  haftalik: 'Haftalık',
  'iki-haftalik': 'İki haftada bir',
  aylik: 'Aylık',
};

export function relativeDays(diff: number): string {
  if (diff === 0) return 'bugün';
  if (diff === 1) return 'yarın';
  if (diff === -1) return 'dün';
  return diff > 0 ? `${diff} gün sonra` : `${-diff} gün gecikti`;
}
