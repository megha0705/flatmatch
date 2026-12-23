import React from 'react';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

const BASE_CLASSES =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-sans text-[0.9375rem] font-semibold leading-5 transition-[background-color,border-color,color,box-shadow] duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[1.125rem] [&_svg]:shrink-0';

const VARIANT_CLASSES = {
  default:
    'bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(33,27,23,0.08)] hover:bg-primary-hover active:bg-primary-pressed focus-visible:ring-primary-foreground focus-visible:ring-offset-primary',
  outline:
    'border border-line-strong bg-card text-foreground shadow-[0_1px_2px_rgba(33,27,23,0.03)] hover:border-[#C9B9AA] hover:bg-inset active:bg-[#EDE5DC]',
  secondary:
    'border border-primary-tint-strong bg-primary-tint text-primary-text hover:border-[#EDBFAF] hover:bg-[#F8DED4] active:bg-primary-tint-strong',
  ghost:
    'text-muted-foreground hover:bg-inset hover:text-foreground active:bg-[#EDE5DC]',
  link:
    'h-auto rounded-[4px] px-0 py-0 text-primary-text underline-offset-4 hover:text-primary-pressed hover:underline active:text-primary-pressed',
  destructive:
    'border border-destructive/25 bg-card text-destructive hover:border-destructive/35 hover:bg-destructive-soft active:bg-[#F9D8D4]',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3 text-sm [&_svg]:size-4',
  default: 'h-11 px-4',
  lg: 'h-12 px-5',
  icon: 'size-11 p-0',
};

export const Button = React.forwardRef(
  (
    {
      className,
      variant = 'default',
      size = 'default',
      type = 'button',
      loading = false,
      loadingText,
      disabled = false,
      children,
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        BASE_CLASSES,
        SIZE_CLASSES[size] || SIZE_CLASSES.default,
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.default,
        className
      )}
      {...props}
    >
      <span className="grid place-items-center">
        <span
          aria-hidden={loading || undefined}
          className={cn('col-start-1 row-start-1 inline-flex items-center justify-center gap-2', loading && 'invisible')}
        >
          {children}
        </span>
        {loading ? (
          <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2">
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            {loadingText ?? children}
          </span>
        ) : null}
      </span>
    </button>
  )
);

Button.displayName = 'Button';
