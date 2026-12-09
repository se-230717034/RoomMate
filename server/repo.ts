import type { DB } from './db';
import { tx } from './db';
import type { AppState, Expense, Member } from '../src/types';
import { CATEGORY_KEYS } from '../src/lib/meta';

/** API'nin dışa açtığı koleksiyon adları (istemcideki AppState alanlarıyla aynı) */
export const COLLECTIONS = ['members', 'expenses', 'payments', 'bills', 'chores', 'shopping', 'notes'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

type Kind = 'text' | 'optText' | 'int' | 'bool' | 'json';
interface Field {
  key: string; // istemcideki alan adı
  col: string; // tablodaki sütun adı
  kind: Kind;
}

const f = (key: string, col: string, kind: Kind): Field => ({ key, col, kind });

const DEFS: Record<Exclude<CollectionName, 'members'>, { table: string; fields: Field[] }> = {
  expenses: {
    table: 'expenses',
    fields: [
      f('title', 'title', 'text'),
      f('amount', 'amount', 'int'),
      f('category', 'category', 'text'),
      f('paidBy', 'paid_by', 'text'),
      f('date', 'date', 'text'),
      f('note', 'note', 'optText'),
      f('billId', 'bill_id', 'optText'),
      f('billMonth', 'bill_month', 'optText'),
    ],
  },
  payments: {
    table: 'payments',
    fields: [
      f('from', 'from_member', 'text'),
      f('to', 'to_member', 'text'),
      f('amount', 'amount', 'int'),
      f('date', 'date', 'text'),
      f('note', 'note', 'optText'),
    ],
  },
  bills: {
    table: 'bills',
    fields: [
      f('title', 'title', 'text'),
      f('category', 'category', 'text'),
      f('amount', 'amount', 'int'),
      f('dueDay', 'due_day', 'int'),
      f('payerId', 'payer_id', 'text'),
      f('weights', 'weights', 'json'),
      f('active', 'active', 'bool'),
    ],
  },
  chores: {
    table: 'chores',
    fields: [
      f('title', 'title', 'text'),
      f('frequency', 'frequency', 'text'),
      f('rotation', 'rotation', 'json'),
      f('currentIndex', 'current_index', 'int'),
      f('lastDone', 'last_done', 'optText'),
      f('history', 'history', 'json'),
    ],
  },
  shopping: {
    table: 'shopping_items',
    fields: [
      f('name', 'name', 'text'),
      f('qty', 'qty', 'optText'),
      f('addedBy', 'added_by', 'text'),
      f('done', 'done', 'bool'),
      f('doneBy', 'done_by', 'optText'),
      f('createdAt', 'created_at', 'text'),
    ],
  },
  notes: {
    table: 'notes',
    fields: [
      f('authorId', 'author_id', 'text'),
      f('text', 'text', 'text'),
      f('createdAt', 'created_at', 'text'),
      f('pinned', 'pinned', 'bool'),
    ],
  },
};

export class ValidationError extends Error {
  status = 400;
}
export class ForbiddenError extends Error {
  status = 403;
}
export class ConflictError extends Error {
  status = 409;
}

type Row = Record<string, unknown>;

function fromRow(fields: Field[], row: Row): Record<string, unknown> {
  const out: Record<string, unknown> = { id: row.id };
  for (const fl of fields) {
    const v = row[fl.col];
    if (fl.kind === 'json') out[fl.key] = JSON.parse(String(v));
    else if (fl.kind === 'bool') out[fl.key] = Boolean(v);
    else if (fl.kind === 'int') out[fl.key] = Number(v);
    else if (fl.kind === 'optText') {
      if (v !== null && v !== undefined) out[fl.key] = String(v);
    } else out[fl.key] = String(v);
  }
  return out;
}

function toParams(fields: Field[], item: Record<string, unknown>): (string | number | null)[] {
  return fields.map((fl) => {
    const v = item[fl.key];
    switch (fl.kind) {
      case 'json':
        return JSON.stringify(v);
      case 'bool':
        return v ? 1 : 0;
      case 'int':
        return Number(v);
      case 'optText':
        return v === undefined || v === null || v === '' ? null : String(v);
      default:
        return String(v);
    }
  });
}

/* ---------- Doğrulama ---------- */

const isInt = (v: unknown) => typeof v === 'number' && Number.isInteger(v);
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isStr = (v: unknown, max = 300) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function checkFieldTypes(fields: Field[], item: Record<string, unknown>) {
  for (const fl of fields) {
    const v = item[fl.key];
    const bad = (msg: string) => {
      throw new ValidationError(`"${fl.key}" alanı ${msg}.`);
    };
    if (fl.kind === 'text' && !isStr(v, 2000)) bad('zorunlu bir metin olmalı');
    if (fl.kind === 'optText' && v !== undefined && v !== null && typeof v !== 'string') bad('metin olmalı');
    if (fl.kind === 'int' && !isInt(v)) bad('tam sayı olmalı');
    if (fl.kind === 'bool' && typeof v !== 'boolean') bad('true/false olmalı');
    if (fl.kind === 'json' && (v === undefined || v === null || typeof v !== 'object')) bad('nesne veya dizi olmalı');
  }
}

interface HouseCtx {
  all: Set<string>; // eski üyeler dahil
  active: Set<string>;
}

function houseMembers(db: DB, houseId: string): HouseCtx {
  const rows = db.prepare('SELECT id, left_at FROM members WHERE house_id = ?').all(houseId) as Row[];
  return {
    all: new Set(rows.map((r) => String(r.id))),
    active: new Set(rows.filter((r) => r.left_at === null).map((r) => String(r.id))),
  };
}

function validate(name: CollectionName, item: Record<string, unknown>, ctx: HouseCtx) {
  const member = (id: unknown, label: string, activeOnly = false) => {
    if (typeof id !== 'string' || !(activeOnly ? ctx.active : ctx.all).has(id))
      throw new ValidationError(`${label} bu evin üyesi değil.`);
  };
  switch (name) {
    case 'expenses': {
      if (!CATEGORY_KEYS.includes(item.category as never)) throw new ValidationError('Geçersiz kategori.');
      if (!isDate(item.date)) throw new ValidationError('Tarih YYYY-AA-GG biçiminde olmalı.');
      if ((item.amount as number) <= 0) throw new ValidationError('Tutar sıfırdan büyük olmalı.');
      member(item.paidBy, 'Ödeyen kişi');
      const split = item.split as Expense['split'];
      if (!Array.isArray(split) || split.length === 0) throw new ValidationError('Harcama en az bir kişiye bölünmeli.');
      const seen = new Set<string>();
      let sum = 0;
      for (const s of split) {
        member(s?.memberId, 'Paylaşımdaki kişi');
        if (!isInt(s.share) || s.share < 0) throw new ValidationError('Paylar sıfır veya pozitif tam sayı (kuruş) olmalı.');
        if (seen.has(s.memberId)) throw new ValidationError('Aynı kişi paylaşımda iki kez var.');
        seen.add(s.memberId);
        sum += s.share;
      }
      if (sum !== item.amount) throw new ValidationError('Payların toplamı harcama tutarına eşit olmalı.');
      break;
    }
    case 'payments':
      member(item.from, 'Ödeyen');
      member(item.to, 'Alan');
      if (item.from === item.to) throw new ValidationError('Kişi kendine ödeme yapamaz.');
      if ((item.amount as number) <= 0) throw new ValidationError('Tutar sıfırdan büyük olmalı.');
      if (!isDate(item.date)) throw new ValidationError('Geçersiz tarih.');
      break;
    case 'bills': {
      if (!CATEGORY_KEYS.includes(item.category as never)) throw new ValidationError('Geçersiz kategori.');
      const d = item.dueDay as number;
      if (d < 1 || d > 28) throw new ValidationError('Son ödeme günü 1-28 arası olmalı.');
      if ((item.amount as number) <= 0) throw new ValidationError('Tutar sıfırdan büyük olmalı.');
      member(item.payerId, 'Ödeyen kişi', true);
      const w = item.weights as Record<string, unknown>;
      if (Array.isArray(w)) throw new ValidationError('Ağırlıklar nesne olmalı.');
      let any = false;
      for (const [id, v] of Object.entries(w)) {
        member(id, 'Paylaşımdaki kişi', true);
        if (typeof v !== 'number' || v < 0 || !Number.isFinite(v)) throw new ValidationError('Ağırlıklar sıfır veya pozitif sayı olmalı.');
        if (v > 0) any = true;
      }
      if (!any) throw new ValidationError('En az bir kişi ödemeye katılmalı.');
      break;
    }
    case 'chores': {
      if (!['gunluk', 'haftalik', 'iki-haftalik', 'aylik'].includes(item.frequency as string))
        throw new ValidationError('Geçersiz görev sıklığı.');
      const rot = item.rotation as unknown[];
      if (!Array.isArray(rot) || rot.length === 0) throw new ValidationError('Görev sırasında en az bir kişi olmalı.');
      rot.forEach((id) => member(id, 'Sıradaki kişi', true));
      if (!Array.isArray(item.history)) throw new ValidationError('Geçmiş bir dizi olmalı.');
      if (item.lastDone && !isDate(item.lastDone)) throw new ValidationError('Geçersiz tarih.');
      break;
    }
    case 'shopping':
      member(item.addedBy, 'Ekleyen kişi');
      if (item.doneBy) member(item.doneBy, 'Alan kişi');
      break;
    case 'notes':
      member(item.authorId, 'Yazan kişi');
      break;
    case 'members':
      if (!isStr(item.name, 40)) throw new ValidationError('İsim 1-40 karakter olmalı.');
      if (typeof item.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(item.color)) throw new ValidationError('Renk #RRGGBB biçiminde olmalı.');
      break;
  }
}

/* ---------- Okuma ---------- */

function memberFromRow(r: Row): Member {
  return { id: String(r.id), name: String(r.name), color: String(r.color), userId: (r.user_id as string | null) ?? null };
}

export function getSnapshot(db: DB, houseId: string, userId: string): AppState {
  const house = db.prepare('SELECT * FROM houses WHERE id = ?').get(houseId) as Row;
  const memberRows = db.prepare('SELECT * FROM members WHERE house_id = ? ORDER BY rowid').all(houseId) as Row[];
  const members = memberRows.filter((r) => r.left_at === null).map(memberFromRow);
  const formerMembers = memberRows.filter((r) => r.left_at !== null).map(memberFromRow);
  const me = members.find((m) => m.userId === userId);

  const load = (name: Exclude<CollectionName, 'members'>) => {
    const def = DEFS[name];
    return (db.prepare(`SELECT * FROM ${def.table} WHERE house_id = ? ORDER BY rowid`).all(houseId) as Row[]).map((r) =>
      fromRow(def.fields, r),
    );
  };

  const expenses = load('expenses') as unknown as Expense[];
  const splits = db
    .prepare(
      `SELECT s.expense_id, s.member_id, s.share FROM expense_splits s
       JOIN expenses e ON e.id = s.expense_id WHERE e.house_id = ? ORDER BY s.rowid`,
    )
    .all(houseId) as Row[];
  const byExpense = new Map<string, Expense['split']>();
  for (const s of splits) {
    const id = String(s.expense_id);
    if (!byExpense.has(id)) byExpense.set(id, []);
    byExpense.get(id)!.push({ memberId: String(s.member_id), share: Number(s.share) });
  }
  for (const e of expenses) e.split = byExpense.get(e.id) ?? [];

  return {
    version: 1,
    houseId,
    houseName: String(house.name),
    inviteCode: String(house.invite_code),
    members,
    formerMembers,
    currentUserId: me?.id ?? null,
    expenses,
    payments: load('payments') as unknown as AppState['payments'],
    bills: load('bills') as unknown as AppState['bills'],
    chores: load('chores') as unknown as AppState['chores'],
    shopping: load('shopping') as unknown as AppState['shopping'],
    notes: load('notes') as unknown as AppState['notes'],
  };
}

/* ---------- Yazma ---------- */

function assertSameHouse(db: DB, table: string, id: string, houseId: string) {
  const row = db.prepare(`SELECT house_id FROM ${table} WHERE id = ?`).get(id) as Row | undefined;
  if (row && row.house_id !== houseId) throw new ForbiddenError('Bu kayıt başka bir eve ait.');
  return !!row;
}

export function upsertItem(db: DB, houseId: string, name: CollectionName, item: Record<string, unknown>) {
  if (typeof item?.id !== 'string' || !/^[\w-]{1,64}$/.test(item.id)) throw new ValidationError('Geçersiz kayıt kimliği.');
  const ctx = houseMembers(db, houseId);

  if (name === 'members') {
    validate('members', item, ctx);
    tx(db, () => {
      const exists = assertSameHouse(db, 'members', item.id as string, houseId);
      if (exists) {
        db.prepare('UPDATE members SET name = ?, color = ?, left_at = NULL WHERE id = ?').run(
          String(item.name).trim(),
          String(item.color),
          String(item.id),
        );
      } else {
        db.prepare('INSERT INTO members (id, house_id, name, color) VALUES (?, ?, ?, ?)').run(
          String(item.id),
          houseId,
          String(item.name).trim(),
          String(item.color),
        );
      }
    });
    return;
  }

  const def = DEFS[name];
  checkFieldTypes(def.fields, item);
  validate(name, item, ctx);
  const cols = def.fields.map((fl) => fl.col);
  const sql =
    `INSERT INTO ${def.table} (id, house_id, ${cols.join(', ')}) VALUES (?, ?, ${cols.map(() => '?').join(', ')}) ` +
    `ON CONFLICT(id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(', ')}`;

  tx(db, () => {
    assertSameHouse(db, def.table, item.id as string, houseId);
    db.prepare(sql).run(item.id as string, houseId, ...toParams(def.fields, item));
    if (name === 'expenses') {
      db.prepare('DELETE FROM expense_splits WHERE expense_id = ?').run(item.id as string);
      const ins = db.prepare('INSERT INTO expense_splits (expense_id, member_id, share) VALUES (?, ?, ?)');
      for (const s of item.split as Expense['split']) ins.run(item.id as string, s.memberId, s.share);
    }
  });
}

export function memberBalance(db: DB, memberId: string): number {
  const one = (sql: string) => Number((db.prepare(sql).get(memberId) as Row).v ?? 0);
  return (
    one('SELECT SUM(amount) AS v FROM expenses WHERE paid_by = ?') -
    one('SELECT SUM(share) AS v FROM expense_splits WHERE member_id = ?') +
    one('SELECT SUM(amount) AS v FROM payments WHERE from_member = ?') -
    one('SELECT SUM(amount) AS v FROM payments WHERE to_member = ?')
  );
}

export function deleteItem(db: DB, houseId: string, name: CollectionName, id: string) {
  if (name === 'members') {
    const row = db.prepare('SELECT * FROM members WHERE id = ? AND house_id = ? AND left_at IS NULL').get(id, houseId) as Row | undefined;
    if (!row) return;
    const bal = memberBalance(db, id);
    if (bal !== 0) throw new ConflictError('Bu kişinin ödenmemiş borcu/alacağı var. Önce ödeşmeyi kaydedin.');
    const active = db.prepare('SELECT COUNT(*) AS n FROM members WHERE house_id = ? AND left_at IS NULL').get(houseId) as Row;
    if (Number(active.n) <= 1) throw new ConflictError('Evde en az bir kişi kalmalı.');
    // Silmek yerine "ayrıldı" işaretle: geçmiş harcamalarda adı görünmeye devam eder
    db.prepare("UPDATE members SET left_at = datetime('now'), user_id = NULL WHERE id = ?").run(id);
    return;
  }
  const def = DEFS[name];
  db.prepare(`DELETE FROM ${def.table} WHERE id = ? AND house_id = ?`).run(id, houseId);
}
