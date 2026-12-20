import React from 'react';
import { cn } from '../../utils/cn';

export const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'flex h-11 w-full rounded-control border border-input bg-card px-3.5 py-2 font-sans text-[0.9375rem] leading-6 text-foreground shadow-[0_1px_2px_rgba(33,27,23,0.03)] transition-[border-color,box-shadow,background-color] duration-150 ease-out',
      'placeholder:text-muted-foreground/70 hover:border-[#C9B9AA]',
      'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20',
      'disabled:cursor-not-allowed disabled:border-line disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60',
      'read-only:bg-muted/60',
      'aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/15',
      'file:border-0 file:bg-transparent file:font-sans file:text-sm file:font-medium file:text-foreground',
      className
    )}
    {...props}
  />
));

Input.displayName = 'Input';
