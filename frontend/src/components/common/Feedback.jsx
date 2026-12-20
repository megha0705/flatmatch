import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, RefreshCw } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../ui/button';

const NOTICE_TONES = {
  neutral: {
    container: 'border-line bg-inset text-foreground',
    icon: 'text-muted-foreground',
    Icon: Info,
  },
  info: {
    container: 'border-line bg-inset text-foreground',
    icon: 'text-muted-foreground',
    Icon: Info,
  },
  success: {
    container: 'border-success-foreground/20 bg-success text-success-foreground',
    icon: 'text-success-foreground',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-warning-foreground/20 bg-warning text-warning-foreground',
    icon: 'text-warning-foreground',
    Icon: AlertTriangle,
  },
  danger: {
    container: 'border-destructive/20 bg-destructive-soft text-destructive',
    icon: 'text-destructive',
    Icon: AlertCircle,
  },
};

/**
 * Compact inline feedback for status, success, warning and error messages.
 */
export function InlineNotice({
  tone = 'neutral',
  title,
  children,
  action = null,
  icon: CustomIcon,
  role,
  className = '',
  ...props
}) {
  const config = NOTICE_TONES[tone] || NOTICE_TONES.neutral;
  const Icon = CustomIcon || config.Icon;
  const resolvedRole = role || (tone === 'danger' ? 'alert' : 'status');

  return (
    <div
      role={resolvedRole}
      className={cn(
        'flex items-start gap-3 rounded-inset border px-4 py-3 text-sm leading-[1.55]',
        config.container,
        className
      )}
      {...props}
    >
      <Icon aria-hidden="true" className={cn('mt-0.5 size-[18px] shrink-0', config.icon)} />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold leading-[1.45]">{title}</p> : null}
        {children ? <div className={cn('min-w-0', title && 'mt-0.5')}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/**
 * One icon, one short explanation, one next action.
 * Wrapping surfaces are left to the page so the state can sit inside a card or on paper.
 */
export function EmptyState({ icon: Icon, title, description, action = null, className = '' }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-md flex-col items-center px-2 py-4 text-center',
        className
      )}
    >
      {Icon ? (
        <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-inset text-muted-foreground">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      ) : null}
      {title ? (
        <h2 className="font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-foreground">
          {title}
        </h2>
      ) : null}
      {description ? (
        <p className="mt-2 max-w-[46ch] text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  retryLabel = 'Try again',
  action = null,
  className = '',
}) {
  const nextAction =
    action ||
    (onRetry ? (
      <Button type="button" variant="outline" onClick={onRetry}>
        <RefreshCw aria-hidden="true" />
        {retryLabel}
      </Button>
    ) : null);

  return (
    <EmptyState
      icon={AlertCircle}
      title={title}
      description={description}
      action={nextAction}
      className={className}
    />
  );
}

export function Skeleton({ className = '', ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-control bg-muted', className)}
      {...props}
    />
  );
}
