import React, { createContext, useContext, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const DialogContext = createContext(null);

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function getFocusableElements(panel) {
  if (!panel) return [];
  return Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element.getAttribute('aria-hidden') !== 'true' &&
      element.getAttribute('aria-disabled') !== 'true' &&
      element.getClientRects().length > 0
  );
}

export function Dialog({ open, onOpenChange, children }) {
  const titleId = useId();
  const descriptionId = useId();
  const overlayRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const panel = overlayRef.current?.querySelector('[data-dialog-panel]');
      if (!panel) return;
      const focusable = getFocusableElements(panel);
      (focusable[0] || panel).focus({ preventScroll: true });
    }, 0);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onOpenChangeRef.current?.(false);
        return;
      }

      if (event.key !== 'Tab') return;

      const panel = overlayRef.current?.querySelector('[data-dialog-panel]');
      if (!panel) return;
      const focusable = getFocusableElements(panel);

      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function') {
        window.setTimeout(() => previous.focus({ preventScroll: true }), 0);
      }
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const close = () => onOpenChangeRef.current?.(false);

  return createPortal(
    <DialogContext.Provider value={{ close, titleId, descriptionId }}>
      <div
        ref={overlayRef}
        className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-foreground/45 p-0 animate-overlay-in sm:items-center sm:p-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {children}
      </div>
    </DialogContext.Provider>,
    document.body
  );
}

export function DialogContent({ className, children, onClose, hideClose = false, ...props }) {
  const context = useContext(DialogContext);
  const close = onClose || context?.close;

  return (
    <div
      data-dialog-panel
      role="dialog"
      aria-modal="true"
      aria-labelledby={context?.titleId}
      aria-describedby={context?.descriptionId}
      tabIndex={-1}
      className={cn(
        'relative z-50 my-0 grid max-h-[92dvh] w-full max-w-lg gap-5 overflow-y-auto rounded-t-modal border border-line bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-card-foreground shadow-modal outline-none animate-panel-in sm:my-auto sm:max-h-none sm:overflow-visible sm:rounded-modal sm:p-7',
        className
      )}
      {...props}
    >
      {children}
      {!hideClose && close ? (
        <button
          type="button"
          onClick={close}
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-inset hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <X className="size-[18px]" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export function DialogHeader({ className, ...props }) {
  return <div className={cn('flex flex-col gap-1.5 pr-8 text-left', className)} {...props} />;
}

export function DialogFooter({ className, ...props }) {
  return (
    <div
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }) {
  const context = useContext(DialogContext);
  return (
    <h2
      id={context?.titleId}
      className={cn(
        'font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-foreground',
        className
      )}
      {...props}
    />
  );
}

export function DialogDescription({ className, ...props }) {
  const context = useContext(DialogContext);
  return (
    <p
      id={context?.descriptionId}
      className={cn('text-sm leading-6 text-muted-foreground', className)}
      {...props}
    />
  );
}
