/**
 * Web uygulamasıyla ortak kod: tipler ve hesaplama mantığı tek yerde (../src) yaşar,
 * mobil uygulama buradan kullanır. Böylece borç/para hesapları iki tarafta da aynıdır.
 */
export * from '../../src/types';
export * from '../../src/lib/money';
export * from '../../src/lib/balance';
export * from '../../src/lib/dates';
export * from '../../src/lib/bills';
export * from '../../src/lib/meta';
export * from '../../src/lib/sync';

// Mobil yazı tipinde ₺ işareti yok; tutarları "1.250,50 TL" biçiminde göster.
import { formatTL as formatWithSymbol } from '../../src/lib/money';
import type { Kurus } from '../../src/types';
export const formatTL = (k: Kurus): string => `${formatWithSymbol(k).replace('₺', '').trim()} TL`;
