import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { openDb } from './db';
import { createApp } from './app';
import { splitEqual } from '../src/lib/money';

let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp(openDb(':memory:'));
});

async function register(name: string, email: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: 'secret12' });
  expect(res.status).toBe(201);
  return agent;
}

describe('kimlik doğrulama', () => {
  it('kayıt, çıkış ve giriş', async () => {
    const a = await register('Ayşe', 'ayse@test.com');
    expect((await a.get('/api/auth/me')).body.user.name).toBe('Ayşe');
    await a.post('/api/auth/logout');
    expect((await a.get('/api/auth/me')).status).toBe(401);
    expect((await a.post('/api/auth/login').send({ email: 'ayse@test.com', password: 'yanlis' })).status).toBe(401);
    expect((await a.post('/api/auth/login').send({ email: 'AYSE@test.com', password: 'secret12' })).status).toBe(200);
  });

  it('aynı e-posta ile ikinci kayıt reddedilir', async () => {
    await register('Ayşe', 'ayse@test.com');
    const res = await request(app).post('/api/auth/register').send({ name: 'X', email: 'ayse@test.com', password: 'secret12' });
    expect(res.status).toBe(409);
  });
});

describe('ev ve paylaşım', () => {
  it('ev kur → davet koduyla katıl → harcama ekle → herkes görür', async () => {
    const ayse = await register('Ayşe', 'ayse@test.com');
    const created = await ayse.post('/api/houses').send({ name: 'Moda', roommates: ['Mehmet'] });
    expect(created.status).toBe(201);
    const { houseId, inviteCode } = created.body;
    const [ayseM, mehmetPlaceholder] = created.body.members;
    expect(mehmetPlaceholder.userId).toBeNull();

    const mehmet = await register('Mehmet', 'mehmet@test.com');
    const preview = await mehmet.get(`/api/invites/${inviteCode.toLowerCase()}`);
    expect(preview.body.unclaimedMembers).toHaveLength(1);
    const joined = await mehmet.post(`/api/invites/${inviteCode}/join`).send({ memberId: mehmetPlaceholder.id });
    expect(joined.status).toBe(200);
    expect(joined.body.currentUserId).toBe(mehmetPlaceholder.id);

    const expense = {
      id: 'exp-1',
      title: 'Market',
      amount: 10001,
      category: 'market',
      paidBy: ayseM.id,
      date: '2026-12-01',
      split: splitEqual(10001, [ayseM.id, mehmetPlaceholder.id]),
    };
    expect((await ayse.put(`/api/houses/${houseId}/expenses/exp-1`).send(expense)).status).toBe(200);

    const state = (await mehmet.get(`/api/houses/${houseId}/state`)).body;
    expect(state.expenses).toHaveLength(1);
    expect(state.expenses[0].split.reduce((t: number, s: { share: number }) => t + s.share, 0)).toBe(10001);

    // Borcu olan üye evden çıkarılamaz
    expect((await ayse.delete(`/api/houses/${houseId}/members/${mehmetPlaceholder.id}`)).status).toBe(409);
  });

  it('başka evin verisine erişilemez ve hatalı veri reddedilir', async () => {
    const ayse = await register('Ayşe', 'ayse@test.com');
    const { houseId, members } = (await ayse.post('/api/houses').send({ name: 'A' })).body;
    const yabanci = await register('Yabancı', 'x@test.com');
    expect((await yabanci.get(`/api/houses/${houseId}/state`)).status).toBe(403);

    const bad = { id: 'e', title: 'X', amount: 100, category: 'market', paidBy: members[0].id, date: '2026-12-01', split: [{ memberId: members[0].id, share: 50 }] };
    const res = await ayse.put(`/api/houses/${houseId}/expenses/e`).send(bad);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/toplam/i);

    const unknownMember = { ...bad, split: [{ memberId: 'yok', share: 100 }] };
    expect((await ayse.put(`/api/houses/${houseId}/expenses/e`).send(unknownMember)).status).toBe(400);
  });
});

describe('mobil istemci', () => {
  it('token gövdede döner ve Bearer başlığıyla çalışır (çerez yok)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('X-Client-Type', 'mobile')
      .send({ name: 'Can', email: 'can@test.com', password: 'secret12' });
    expect(res.status).toBe(201);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(typeof res.body.token).toBe('string');
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`);
    expect(me.body.user.email).toBe('can@test.com');
    // Web istemcisine token gövdede verilmez
    const web = await request(app).post('/api/auth/login').send({ email: 'can@test.com', password: 'secret12' });
    expect(web.body.token).toBeUndefined();
  });
});
