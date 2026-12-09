import { useEffect, type ReactNode } from 'react';
import type { Member } from '../types';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Kapat">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Avatar({ member, size = 28 }: { member?: Member; size?: number }) {
  if (!member) return <span className="avatar" style={{ width: size, height: size, background: '#cbd5e1' }}>?</span>;
  return (
    <span
      className="avatar"
      title={member.name}
      style={{ width: size, height: size, background: member.color, fontSize: size * 0.45 }}
    >
      {member.name.slice(0, 1).toLocaleUpperCase('tr-TR')}
    </span>
  );
}

export function MemberChip({ member }: { member?: Member }) {
  return (
    <span className="chip">
      <Avatar member={member} size={20} />
      {member?.name ?? 'Silinmiş üye'}
    </span>
  );
}

export function Empty({ icon, text, children }: { icon: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
