import type { ReactNode } from 'react';
import { Dialog } from './ui';
export function AccountModal({ children, title, onCancel }: { children: ReactNode; title: string; onCancel: () => void }) {
  return <Dialog title={title} className="account-modal" onCancel={onCancel}>{children}</Dialog>;
}
