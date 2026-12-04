import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from 'react';
import './SelectionControl.css';

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'role'> {
  indeterminate?: boolean;
}

export function Checkbox({ indeterminate = false, ref, className = '', ...props }: CheckboxProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!);
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  });
  return <input {...props} ref={input} type="checkbox" className={`ui-checkbox ${className}`}
    aria-checked={indeterminate ? 'mixed' : props['aria-checked']}
    onChange={event => {
      props.onChange?.(event);
      event.currentTarget.indeterminate = indeterminate;
    }}/>;
}
