import type { Category } from '../types';

export const CATEGORIES: Record<Category, { label: string; icon: string; color: string }> = {
  kira: { label: 'Kira', icon: '🏠', color: '#6366f1' },
  aidat: { label: 'Aidat', icon: '🏢', color: '#8b5cf6' },
  elektrik: { label: 'Elektrik', icon: '⚡', color: '#f59e0b' },
  su: { label: 'Su', icon: '💧', color: '#0ea5e9' },
  dogalgaz: { label: 'Doğalgaz', icon: '🔥', color: '#ef4444' },
  internet: { label: 'İnternet', icon: '📶', color: '#14b8a6' },
  market: { label: 'Market', icon: '🛒', color: '#22c55e' },
  temizlik: { label: 'Temizlik', icon: '🧽', color: '#06b6d4' },
  yemek: { label: 'Yemek', icon: '🍕', color: '#f97316' },
  diger: { label: 'Diğer', icon: '📦', color: '#64748b' },
};

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export const MEMBER_COLORS = [
  '#6366f1',
  '#ec4899',
  '#10b981',
  '#f59e0b',
  '#0ea5e9',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
];

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
