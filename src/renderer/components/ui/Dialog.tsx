import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps, type RefObject } from 'react';
import './Dialog.css';

export interface DialogProps extends Omit<ComponentProps<'dialog'>, 'onCancel' | 'title' | 'open'> {
  title: string;
  open?: boolean;
  dismissible?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onCancel: () => void;
}

export function Dialog({ title, children, open = true, dismissible = true, initialFocusRef,
  onCancel, onClose, ref, className = '', ...props }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => dialog.current!);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const origin = document.activeElement as HTMLElement | null;
    if (!element.open) element.showModal();
    const focus = initialFocusRef?.current;
    if (focus && element.contains(focus)) focus.focus();
    return () => { element.close(); if (origin?.isConnected) origin.focus(); };
  }, [open, initialFocusRef]);
  return <dialog {...props} ref={dialog} className={`ui-dialog ${className}`} aria-label={title}
    onClose={event => {
      if (event.currentTarget.open) return;
      onClose?.(event);
      if (open) onCancel();
    }}
    onCancel={event => { event.preventDefault(); if (dismissible) onCancel(); }}>{children}</dialog>;
}
