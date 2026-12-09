/**
 * Sunum için örnek ev oluşturur: npm run seed
 * Demo hesaplar (şifre hepsi için: demo123):
 *   ayse@demo.com, mehmet@demo.com, zeynep@demo.com, can@demo.com
 */
import crypto from 'node:crypto';
import { openDb, tx } from './db';
import { hashPassword } from './auth';
import { upsertItem } from './repo';
import { buildDemoState } from '../src/lib/demo';

const PASSWORD = 'demo123';
const db = openDb();
const demo = buildDemoState();

const old = db.prepare("SELECT id FROM houses WHERE invite_code = 'DEMO26'").get() as { id: string } | undefined;
if (old) {
  db.prepare('DELETE FROM houses WHERE id = ?').run(old.id);
  // Silinen evin üyelerine bağlı ödemeler/harcamalar CASCADE ile gider; üyeler de evle birlikte silinir
}

const houseId = crypto.randomUUID();
tx(db, () => {
  const users = demo.members.map((m) => {
    const email = `${m.id.replace('m-', '')}@demo.com`;
    db.prepare('DELETE FROM users WHERE email = ?').run(email);
    const id = crypto.randomUUID();
    db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
      id,
      email,
      m.name,
      hashPassword(PASSWORD),
      new Date().toISOString(),
    );
    return { member: m, userId: id, email };
  });
  db.prepare('INSERT INTO houses (id, name, invite_code, created_by, created_at) VALUES (?, ?, ?, ?, ?)').run(
    houseId,
    demo.houseName,
    'DEMO26',
    users[0].userId,
    new Date().toISOString(),
  );
  for (const u of users) {
    db.prepare('INSERT INTO members (id, house_id, user_id, name, color) VALUES (?, ?, ?, ?, ?)').run(
      u.member.id,
      houseId,
      u.userId,
      u.member.name,
      u.member.color,
    );
  }
});

for (const name of ['bills', 'expenses', 'payments', 'chores', 'shopping', 'notes'] as const) {
  for (const item of demo[name]) upsertItem(db, houseId, name, item as unknown as Record<string, unknown>);
}

console.log(`Örnek ev hazır: "${demo.houseName}" (davet kodu DEMO26)`);
console.log(`Giriş: ayse@demo.com / ${PASSWORD} (mehmet@, zeynep@, can@ da aynı şifreyle)`);
