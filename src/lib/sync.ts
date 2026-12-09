import type { AppState } from '../types';

const COLLECTIONS = ['members', 'expenses', 'payments', 'bills', 'chores', 'shopping', 'notes'] as const;
type Collection = (typeof COLLECTIONS)[number];
export type Op = { method: 'PUT' | 'DELETE' | 'PATCH'; path: string; body?: unknown };

/**
 * İki durum arasındaki farkı sunucu isteklerine çevirir.
 * Sayfalar saf fonksiyonlarla durumu değiştirir (s => yeniDurum); burada değişen kayıtlar
 * PUT, silinenler DELETE olarak gönderilir. Yeni üyeler önce eklenir, silinen üyeler en son silinir
 * ki diğer kayıtlar (faturalar, görevler) her zaman var olan üyelere bağlı olsun.
 */
export function diffOps(prev: AppState, next: AppState, houseId: string): Op[] {
  const ups: Op[] = [];
  const dels: Op[] = [];
  if (prev.houseName !== next.houseName && next.houseName.trim()) ups.push({ method: 'PATCH', path: `/houses/${houseId}`, body: { name: next.houseName } });
  for (const c of COLLECTIONS) {
    const before = new Map((prev[c] as { id: string }[]).map((x) => [x.id, x]));
    const after = new Map((next[c] as { id: string }[]).map((x) => [x.id, x]));
    for (const [id, item] of after) {
      const old = before.get(id);
      if (old !== item && JSON.stringify(old) !== JSON.stringify(item))
        ups.push({ method: 'PUT', path: `/houses/${houseId}/${c}/${encodeURIComponent(id)}`, body: item });
    }
    for (const id of before.keys())
      if (!after.has(id)) dels.push({ method: 'DELETE', path: `/houses/${houseId}/${c}/${encodeURIComponent(id)}` });
  }
  const isMember = (o: Op) => o.path.includes('/members/');
  return [...ups.filter(isMember), ...ups.filter((o) => !isMember(o)), ...dels.filter((o) => !isMember(o)), ...dels.filter(isMember)];
}

