import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Select = React.forwardRef(({ className, children, ...props }, ref) => (
  <div className="relative min-w-0">
    <select
      ref={ref}
      className={cn(
        'flex h-11 w-full appearance-none rounded-control border border-input bg-card py-2 pl-3.5 pr-10 font-sans text-[0.9375rem] leading-6 text-foreground shadow-[0_1px_2px_rgba(33,27,23,0.03)] transition-[border-color,box-shadow,background-color] duration-150 ease-out',
        'hover:border-[#C9B9AA]',
        'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20',
        'disabled:cursor-not-allowed disabled:border-line disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60',
        'aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/15',
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
    />
  </div>
));

Select.displayName = 'Select';
