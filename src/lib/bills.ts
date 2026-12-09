import type { Expense, RecurringBill } from '../types';
import { daysBetween, dueDateFor, todayISO } from './dates';

export type BillStatus =
  | { kind: 'paid'; expense: Expense }
  | { kind: 'overdue'; dueDate: string; days: number }
  | { kind: 'upcoming'; dueDate: string; days: number };

export function billStatus(bill: RecurringBill, month: string, expenses: Expense[], today = todayISO()): BillStatus {
  const paid = expenses.find((e) => e.billId === bill.id && e.billMonth === month);
  if (paid) return { kind: 'paid', expense: paid };
  const dueDate = dueDateFor(month, bill.dueDay);
  const days = daysBetween(today, dueDate);
  return days < 0 ? { kind: 'overdue', dueDate, days } : { kind: 'upcoming', dueDate, days };
}
