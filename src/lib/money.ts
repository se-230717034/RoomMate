import type { ID, Kurus, Split } from '../types';

const fmt = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });

export function formatTL(k: Kurus): string {
  return fmt.format(k / 100);
}

/** Kuruşu form alanında gösterilecek metne çevirir: 125050 -> "1250,50" */
export function toInput(k: Kurus): string {
  return (k / 100).toFixed(2).replace('.', ',');
}

/**
 * Kullanıcının yazdığı tutarı kuruşa çevirir.
 * Kabul edilenler: "1250", "1250,5", "1.250,50", "1250.50", "1.250", "₺1.250"
 */
export function parseTL(input: string): Kurus | null {
  let s = input.trim().replace(/\s|₺|tl/gi, '');
  if (!s) return null;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // "1.250" gibi binlik ayraçlı yazım
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

/**
 * Tutarı ağırlıklara göre böler. Küsurat (kuruş) en büyük kalan yöntemiyle
 * dağıtılır, böylece payların toplamı her zaman tutara eşittir.
 */
export function splitByWeights(amount: Kurus, weights: Record<ID, number>): Split[] {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (!total) return [];
  const parts = entries.map(([memberId, w], i) => {
    const exact = (amount * w) / total;
    const share = Math.floor(exact);
    return { memberId, share, frac: exact - share, i };
  });
  let rem = amount - parts.reduce((s, p) => s + p.share, 0);
  const order = [...parts].sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const p of order) {
    if (rem <= 0) break;
    p.share += 1;
    rem -= 1;
  }
  return parts.map(({ memberId, share }) => ({ memberId, share }));
}

export function splitEqual(amount: Kurus, ids: ID[]): Split[] {
  return splitByWeights(amount, Object.fromEntries(ids.map((id) => [id, 1])));
}

/** Paylar eşit bölünmüş mü (en fazla 1 kuruş fark)? */
export function isEqualSplit(split: Split[]): boolean {
  if (split.length === 0) return true;
  const shares = split.map((s) => s.share);
  return Math.max(...shares) - Math.min(...shares) <= 1;
}
