export type ID = string;

/** Tüm para tutarları kuruş cinsinden tam sayı olarak tutulur (yuvarlama hatası olmasın diye). */
export type Kurus = number;

export interface Member {
  id: ID;
  name: string;
  color: string;
  /** Bu üyeye bağlı kullanıcı hesabı (yoksa davet koduyla katılan biri sahiplenebilir) */
  userId?: ID | null;
}

export type Category =
  | 'kira'
  | 'aidat'
  | 'elektrik'
  | 'su'
  | 'dogalgaz'
  | 'internet'
  | 'market'
  | 'temizlik'
  | 'yemek'
  | 'diger';

export interface Split {
  memberId: ID;
  share: Kurus;
}

export interface Expense {
  id: ID;
  title: string;
  amount: Kurus;
  category: Category;
  paidBy: ID;
  date: string; // YYYY-MM-DD
  split: Split[];
  note?: string;
  /** Tekrarlayan bir ödemeden (kira, aidat, fatura) oluşturulduysa */
  billId?: ID;
  billMonth?: string; // YYYY-MM
}

/** Ev arkadaşları arasındaki borç kapatma ödemesi */
export interface Payment {
  id: ID;
  from: ID;
  to: ID;
  amount: Kurus;
  date: string;
  note?: string;
}

export interface RecurringBill {
  id: ID;
  title: string;
  category: Category;
  /** Varsayılan aylık tutar (faturalar için tahmini) */
  amount: Kurus;
  /** Ayın kaçında ödenmeli (1-28) */
  dueDay: number;
  /** Genelde kim öder (ev sahibine / yönetime) */
  payerId: ID;
  /** Paylaşım ağırlıkları: 0 = katılmıyor, 1 = eşit pay, 2 = iki kat pay (ör. büyük oda) */
  weights: Record<ID, number>;
  active: boolean;
}

export type ChoreFrequency = 'gunluk' | 'haftalik' | 'iki-haftalik' | 'aylik';

export interface Chore {
  id: ID;
  title: string;
  frequency: ChoreFrequency;
  rotation: ID[];
  currentIndex: number;
  lastDone?: string;
  history: { memberId: ID; date: string }[];
}

export interface ShoppingItem {
  id: ID;
  name: string;
  qty?: string;
  addedBy: ID;
  done: boolean;
  doneBy?: ID;
  createdAt: string;
}

export interface Note {
  id: ID;
  authorId: ID;
  text: string;
  createdAt: string;
  pinned: boolean;
}

export interface AppState {
  version: 1;
  houseId?: ID;
  inviteCode?: string;
  houseName: string;
  /** Evden ayrılmış üyeler: geçmiş kayıtlarda isimleri görünsün diye */
  formerMembers?: Member[];
  members: Member[];
  currentUserId: ID | null;
  expenses: Expense[];
  payments: Payment[];
  bills: RecurringBill[];
  chores: Chore[];
  shopping: ShoppingItem[];
  notes: Note[];
}
