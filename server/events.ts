import type { Response } from 'express';

/**
 * Server-Sent Events: bir evde değişiklik olunca o eve bağlı tüm tarayıcılara haber verir.
 * İstemci haberi alınca güncel durumu yeniden çeker.
 */
const clients = new Map<string, Set<Response>>();

export function subscribe(houseId: string, res: Response) {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write('retry: 3000\n\n');
  let set = clients.get(houseId);
  if (!set) clients.set(houseId, (set = new Set()));
  set.add(res);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  res.on('close', () => {
    clearInterval(ping);
    set!.delete(res);
    if (set!.size === 0) clients.delete(houseId);
  });
}

export function broadcast(houseId: string, payload: { clientId?: string; kind: string }) {
  const set = clients.get(houseId);
  if (!set) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) res.write(data);
}

/** Kullanıcı evden çıkınca açık bağlantılarını kapatmak için */
export function closeAll(houseId: string) {
  for (const res of clients.get(houseId) ?? []) res.end();
  clients.delete(houseId);
}
