import React from 'react';
import { cn } from '../../utils/cn';

const BASE_CLASSES =
  'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium leading-[1.125rem] transition-colors [&_svg]:size-3.5 [&_svg]:shrink-0';

const VARIANT_CLASSES = {
  default: 'border-transparent bg-primary text-primary-foreground',
  secondary: 'border-primary-tint-strong bg-primary-tint text-primary-text',
  destructive: 'border-destructive/20 bg-destructive-soft text-destructive',
  outline: 'border-line-strong bg-card text-foreground',
  success: 'border-success-foreground/20 bg-success text-success-foreground',
  warning: 'border-warning-foreground/20 bg-warning text-warning-foreground',
  muted: 'border-line bg-inset text-muted-foreground',
};

export function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      className={cn(BASE_CLASSES, VARIANT_CLASSES[variant] || VARIANT_CLASSES.default, className)}
      {...props}
    />
  );
}
