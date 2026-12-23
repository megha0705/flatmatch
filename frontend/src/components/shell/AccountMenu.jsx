import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';
import { InitialAvatar } from '../common/SharedUI';
import { cn } from '../../utils/cn';

export default function AccountMenu({
  displayName,
  email,
  photoUrl,
  activeView,
  onOpenProfile,
  onSignOut,
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const focusOnOpenRef = useRef(null);

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closeMenu]);

  useEffect(() => {
    if (!open || !focusOnOpenRef.current) return;
    const target =
      focusOnOpenRef.current === 'last'
        ? menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])')
        : menuRef.current?.querySelector('[role="menuitem"]:not([disabled])');
    const item =
      target && typeof target.length === 'number' ? target[target.length - 1] : target;
    focusOnOpenRef.current = null;
    item?.focus();
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [activeView]);

  const openAndFocus = (position) => {
    if (open) {
      const items = menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])');
      if (!items?.length) return;
      items[position === 'last' ? items.length - 1 : 0]?.focus();
      return;
    }
    focusOnOpenRef.current = position;
    setOpen(true);
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openAndFocus('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openAndFocus('last');
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleMenuKeyDown = (event) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])') || []
    );
    if (!items.length) return;

    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'Tab') {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${displayName}`}
        className={cn(
          'group inline-flex h-11 min-w-0 items-center gap-2 rounded-full border border-line-strong bg-card py-1 pl-1 pr-2 text-left shadow-elevation transition-[background-color,border-color,box-shadow] duration-150 ease-out hover:border-[#C9B9AA] hover:bg-inset active:bg-[#EDE5DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          open && 'border-line-strong bg-inset'
        )}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleTriggerKeyDown}
        title="Account menu"
        type="button"
      >
        <InitialAvatar name={displayName} photoUrl={photoUrl} size="sm" />
        <span className="hidden max-w-[140px] truncate text-sm font-semibold text-foreground sm:inline">
          {displayName}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out',
            open && 'rotate-180'
          )}
        />
      </button>

      {open ? (
        <div
          ref={menuRef}
          id={menuId}
          aria-labelledby={triggerId}
          className="animate-panel-in absolute right-0 top-[calc(100%+8px)] z-50 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-card border border-line bg-card p-2 shadow-modal"
          onKeyDown={handleMenuKeyDown}
          role="menu"
        >
          <div className="flex items-center gap-3 px-2.5 py-2">
            <InitialAvatar name={displayName} photoUrl={photoUrl} size="sm" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold leading-6 text-foreground">
                {displayName}
              </p>
              {email ? (
                <p className="truncate text-sm leading-5 text-muted-foreground">{email}</p>
              ) : null}
            </div>
          </div>

          <div className="my-1 h-px bg-line" role="separator" />

          <button
            aria-current={activeView === 'profile' ? 'page' : undefined}
            className={cn(
              'flex min-h-[44px] w-full items-center gap-2.5 rounded-control px-3 text-left text-[0.9375rem] font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
              activeView === 'profile'
                ? 'bg-primary-tint text-primary-text'
                : 'text-foreground hover:bg-inset active:bg-[#EDE5DC]'
            )}
            onClick={() => {
              setOpen(false);
              onOpenProfile();
            }}
            role="menuitem"
            tabIndex={-1}
            type="button"
          >
            <UserRound aria-hidden="true" className="size-[18px] shrink-0" />
            <span>My profile</span>
            {activeView === 'profile' ? (
              <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-primary" />
            ) : null}
          </button>

          <button
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-control px-3 text-left text-[0.9375rem] font-semibold text-destructive transition-colors duration-150 ease-out hover:bg-destructive-soft active:bg-[#F9D8D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            role="menuitem"
            tabIndex={-1}
            type="button"
          >
            <LogOut aria-hidden="true" className="size-[18px] shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
