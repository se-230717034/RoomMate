import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import type { DB } from './db';
import { tx } from './db';
import { clearSession, hashPassword, requireAuth, setSession, verifyPassword, type AuthedRequest } from './auth';
import { COLLECTIONS, deleteItem, getSnapshot, upsertItem, ValidationError, ConflictError, type CollectionName } from './repo';
import { broadcast, subscribe } from './events';
import { MEMBER_COLORS } from '../src/lib/meta';

type Row = Record<string, unknown>;

/** Hata yakalayan async route sarmalayıcısı */
const h =
  (fn: (req: AuthedRequest, res: Response) => unknown) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      Promise.resolve(fn(req as AuthedRequest, res)).catch(next);
    } catch (e) {
      next(e);
    }
  };

const newId = () => crypto.randomUUID();
const now = () => new Date().toISOString();

function inviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan 0/O, 1/I yok
  return Array.from(crypto.randomBytes(6), (b) => alphabet[b % alphabet.length]).join('');
}

export function createApp(db: DB) {
  const app = express();
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  // Mobil uygulamanın web önizlemesi (Expo, farklı port) için CORS. Çerez değil Bearer token kullandığı için
  // credentials açılmaz; böylece başka sitelerin kullanıcının çerezli oturumuyla istek atması mümkün olmaz.
  app.use('/api', (req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Id, X-Client-Type, Cache-Control, Accept, X-Requested-With',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  /* ---------- Kimlik doğrulama ---------- */

  const publicUser = (u: Row) => ({ id: u.id, name: u.name, email: u.email });

  const myHouses = (userId: string) =>
    db
      .prepare(
        `SELECT h.id, h.name, m.id AS memberId FROM houses h
         JOIN members m ON m.house_id = h.id
         WHERE m.user_id = ? AND m.left_at IS NULL`,
      )
      .all(userId);

  app.post(
    '/api/auth/register',
    h((req, res) => {
      const { name, email, password } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim() || name.length > 40) throw new ValidationError('Adını yaz (en fazla 40 karakter).');
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError('Geçerli bir e-posta gir.');
      if (typeof password !== 'string' || password.length < 6) throw new ValidationError('Şifre en az 6 karakter olmalı.');
      const normalized = email.trim().toLowerCase();
      if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(normalized)) throw new ConflictError('Bu e-posta ile zaten bir hesap var.');
      const user = { id: newId(), name: name.trim(), email: normalized };
      db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
        user.id,
        user.email,
        user.name,
        hashPassword(password),
        now(),
      );
      const token = setSession(res, user.id, req);
      res.status(201).json({ user, houses: [], token });
    }),
  );

  app.post(
    '/api/auth/login',
    h((req, res) => {
      const { email, password } = req.body ?? {};
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email ?? '').trim().toLowerCase()) as Row | undefined;
      if (!user || !verifyPassword(String(password ?? ''), String(user.password_hash)))
        return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
      const token = setSession(res, String(user.id), req);
      res.json({ user: publicUser(user), houses: myHouses(String(user.id)), token });
    }),
  );

  app.post('/api/auth/logout', (_req, res) => {
    clearSession(res);
    res.json({ ok: true });
  });

  app.get(
    '/api/auth/me',
    requireAuth,
    h((req, res) => {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId) as Row | undefined;
      if (!user) {
        clearSession(res);
        return res.status(401).json({ error: 'Hesap bulunamadı.' });
      }
      res.json({ user: publicUser(user), houses: myHouses(req.userId) });
    }),
  );

  /* ---------- Ev oluşturma / katılma ---------- */

  const assertNoHouse = (userId: string) => {
    if (myHouses(userId).length) throw new ConflictError('Zaten bir evin üyesisin. Önce o evden ayrıl.');
  };

  app.post(
    '/api/houses',
    requireAuth,
    h((req, res) => {
      assertNoHouse(req.userId);
      const name = String(req.body?.name ?? '').trim() || 'Bizim Ev';
      const roommates: string[] = Array.isArray(req.body?.roommates) ? req.body.roommates : [];
      const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.userId) as Row;
      const houseId = newId();
      tx(db, () => {
        db.prepare('INSERT INTO houses (id, name, invite_code, created_by, created_at) VALUES (?, ?, ?, ?, ?)').run(
          houseId,
          name.slice(0, 60),
          inviteCode(),
          req.userId,
          now(),
        );
        const ins = db.prepare('INSERT INTO members (id, house_id, user_id, name, color) VALUES (?, ?, ?, ?, ?)');
        ins.run(newId(), houseId, req.userId, String(user.name), MEMBER_COLORS[0]);
        // Henüz hesabı olmayan ev arkadaşları: davet koduyla katılınca kendilerini seçecekler
        roommates
          .map((r) => String(r).trim().slice(0, 40))
          .filter(Boolean)
          .slice(0, 11)
          .forEach((r, i) => ins.run(newId(), houseId, null, r, MEMBER_COLORS[(i + 1) % MEMBER_COLORS.length]));
      });
      res.status(201).json(getSnapshot(db, houseId, req.userId));
    }),
  );

  /** Davet koduyla evi önizle: ev adı ve hesabı bağlanmamış üyeler */
  app.get(
    '/api/invites/:code',
    requireAuth,
    h((req, res) => {
      const house = db.prepare('SELECT id, name FROM houses WHERE invite_code = ?').get(String(req.params.code).toUpperCase().trim()) as
        | Row
        | undefined;
      if (!house) return res.status(404).json({ error: 'Bu davet koduyla bir ev bulunamadı.' });
      const open = db
        .prepare('SELECT id, name, color FROM members WHERE house_id = ? AND user_id IS NULL AND left_at IS NULL ORDER BY rowid')
        .all(String(house.id));
      res.json({ houseName: house.name, unclaimedMembers: open });
    }),
  );

  app.post(
    '/api/invites/:code/join',
    requireAuth,
    h((req, res) => {
      assertNoHouse(req.userId);
      const house = db.prepare('SELECT id FROM houses WHERE invite_code = ?').get(String(req.params.code).toUpperCase().trim()) as
        | Row
        | undefined;
      if (!house) return res.status(404).json({ error: 'Bu davet koduyla bir ev bulunamadı.' });
      const houseId = String(house.id);
      const memberId = req.body?.memberId as string | undefined;
      tx(db, () => {
        if (memberId) {
          const r = db
            .prepare('UPDATE members SET user_id = ? WHERE id = ? AND house_id = ? AND user_id IS NULL AND left_at IS NULL')
            .run(req.userId, memberId, houseId);
          if (r.changes === 0) throw new ConflictError('Bu kişi başka biri tarafından seçilmiş.');
        } else {
          const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.userId) as Row;
          const count = db.prepare('SELECT COUNT(*) AS n FROM members WHERE house_id = ?').get(houseId) as Row;
          db.prepare('INSERT INTO members (id, house_id, user_id, name, color) VALUES (?, ?, ?, ?, ?)').run(
            newId(),
            houseId,
            req.userId,
            String(user.name),
            MEMBER_COLORS[Number(count.n) % MEMBER_COLORS.length],
          );
        }
      });
      broadcast(houseId, { kind: 'member-joined' });
      res.json(getSnapshot(db, houseId, req.userId));
    }),
  );

  /* ---------- Ev verileri (yalnız o evin üyeleri) ---------- */

  const requireMember = (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as AuthedRequest).userId;
    const row = db
      .prepare('SELECT id FROM members WHERE house_id = ? AND user_id = ? AND left_at IS NULL')
      .get(req.params.houseId, userId);
    if (!row) return res.status(403).json({ error: 'Bu evin üyesi değilsin.' });
    next();
  };
  const house = express.Router({ mergeParams: true });
  app.use('/api/houses/:houseId', requireAuth, requireMember, house);

  const clientId = (req: Request) => req.get('x-client-id') ?? undefined;

  house.get(
    '/state',
    h((req, res) => res.json(getSnapshot(db, req.params.houseId, req.userId))),
  );

  house.get('/events', (req: Request, res: Response) => subscribe((req.params as Record<string, string>).houseId, res));

  house.patch(
    '/',
    h((req, res) => {
      const name = String(req.body?.name ?? '').trim();
      if (!name || name.length > 60) throw new ValidationError('Ev adı 1-60 karakter olmalı.');
      db.prepare('UPDATE houses SET name = ? WHERE id = ?').run(name, req.params.houseId);
      broadcast(req.params.houseId, { kind: 'house', clientId: clientId(req) });
      res.json({ ok: true });
    }),
  );

  house.post(
    '/invite-code',
    h((req, res) => {
      const code = inviteCode();
      db.prepare('UPDATE houses SET invite_code = ? WHERE id = ?').run(code, req.params.houseId);
      broadcast(req.params.houseId, { kind: 'house', clientId: clientId(req) });
      res.json({ inviteCode: code });
    }),
  );

  house.post(
    '/leave',
    h((req, res) => {
      // Üye kaydı ve geçmiş kalır; sadece hesap bağlantısı kopar (başka biri sahiplenebilir)
      db.prepare('UPDATE members SET user_id = NULL WHERE house_id = ? AND user_id = ?').run(req.params.houseId, req.userId);
      broadcast(req.params.houseId, { kind: 'member-left' });
      res.json({ ok: true });
    }),
  );

  const collection = (req: Request): CollectionName => {
    const name = req.params.collection as CollectionName;
    if (!COLLECTIONS.includes(name)) throw new ValidationError('Bilinmeyen kayıt türü.');
    return name;
  };

  house.put(
    '/:collection/:id',
    h((req, res) => {
      const name = collection(req);
      if (req.body?.id !== req.params.id) throw new ValidationError('URL ve gövdedeki kimlik aynı olmalı.');
      upsertItem(db, req.params.houseId, name, req.body);
      broadcast(req.params.houseId, { kind: name, clientId: clientId(req) });
      res.json({ ok: true });
    }),
  );

  house.delete(
    '/:collection/:id',
    h((req, res) => {
      const name = collection(req);
      deleteItem(db, req.params.houseId, name, req.params.id);
      broadcast(req.params.houseId, { kind: name, clientId: clientId(req) });
      res.json({ ok: true });
    }),
  );

  /* ---------- Hata yönetimi ---------- */

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Bulunamadı.' }));

  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Sunucu hatası.' : err.message });
  });

  return app;
}
