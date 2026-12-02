import { useLayoutEffect, useRef, type ReactNode } from 'react';
export function AccountModal({ children, title, onCancel }: { children: ReactNode; title: string; onCancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); origin?.focus(); };
  }, []);
  return <dialog ref={dialog} className="account-modal" aria-label={title} onCancel={event => {
    event.preventDefault(); onCancel();
  }}>{children}</dialog>;
}
