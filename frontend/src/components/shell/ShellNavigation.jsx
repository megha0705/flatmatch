import React, { useEffect, useRef } from 'react';
import {
  FileText,
  Home,
  Inbox,
  MessageCircle,
  Search,
  SlidersHorizontal,
  UserRound,
  Users,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { cn } from '../../utils/cn';

function getNavigationGroups(portalMode, { matchesCount, myListingsCount, pendingRequestsCount }) {
  if (portalMode === 'guest') {
    return [
      {
        id: 'explore',
        label: 'Explore',
        items: [
          { id: 'overview', label: 'Overview', icon: Home },
          { id: 'discover', label: 'Find a room', icon: Search },
        ],
      },
    ];
  }

  if (portalMode === 'onboarding') {
    return [
      {
        id: 'get-started',
        label: 'Setup',
        items: [{ id: 'overview', label: 'Get started', icon: Home }],
      },
      {
        id: 'account',
        label: 'Account',
        items: [
          { id: 'profile', label: 'My profile', icon: UserRound },
          { id: 'lifestyle', label: 'Lifestyle & budget', icon: SlidersHorizontal },
        ],
      },
    ];
  }

  if (portalMode === 'host') {
    return [
      {
        id: 'hosting',
        label: 'Hosting',
        items: [
          { id: 'overview', label: 'Host overview', icon: Home },
          {
            id: 'listings',
            label: 'My listings',
            icon: FileText,
            count: myListingsCount,
          },
          {
            id: 'requests',
            label: 'Room requests',
            icon: Inbox,
            count: pendingRequestsCount > 0 ? pendingRequestsCount : null,
          },
        ],
      },
      {
        id: 'coming-soon',
        label: 'Coming soon',
        items: [
          { id: 'messages', label: 'Messages', icon: MessageCircle, comingSoon: true },
        ],
      },
      {
        id: 'account',
        label: 'Account',
        items: [
          { id: 'profile', label: 'My profile', icon: UserRound },
          { id: 'lifestyle', label: 'Living preferences', icon: SlidersHorizontal },
        ],
      },
    ];
  }

  return [
    {
      id: 'find-a-room',
      label: 'Your search',
      items: [
        { id: 'overview', label: 'Overview', icon: Home },
        { id: 'discover', label: 'Find a room', icon: Search },
        {
          id: 'matches',
          label: 'Flatmate matches',
          icon: Users,
          count: matchesCount,
        },
      ],
    },
    {
      id: 'coming-soon',
      label: 'Coming soon',
      items: [
        { id: 'messages', label: 'Messages', icon: MessageCircle, comingSoon: true },
      ],
    },
    {
      id: 'account',
      label: 'Account',
      items: [
        { id: 'profile', label: 'My profile', icon: UserRound },
        { id: 'lifestyle', label: 'Lifestyle & budget', icon: SlidersHorizontal },
      ],
    },
  ];
}

function isItemActive(activeView, item) {
  return (
    activeView === item.id ||
    ((activeView === 'create-listing' || activeView === 'edit-listing') &&
      item.id === 'listings')
  );
}

const NavItem = React.forwardRef(function NavItem(
  { item, active, mobile = false, onNavigate },
  ref
) {
  const Icon = item.icon;
  const sharedClass = mobile
    ? 'h-11 shrink-0 rounded-full px-3.5'
    : 'h-11 w-full justify-start rounded-control px-3';

  if (item.comingSoon) {
    return (
      <Button
        aria-disabled="true"
        className={cn(sharedClass, 'font-medium text-muted-foreground')}
        disabled
        title="Coming soon"
        type="button"
        variant="ghost"
      >
        <Icon aria-hidden="true" />
        <span className="whitespace-nowrap">{item.label}</span>
        <span
          className={cn(
            'ml-auto text-xs font-medium leading-[1.125rem] text-muted-foreground',
            mobile ? 'inline' : 'sr-only'
          )}
        >
          Soon
        </span>
      </Button>
    );
  }

  return (
    <Button
      ref={ref}
      aria-current={active ? 'page' : undefined}
      className={cn(
        sharedClass,
        active
          ? 'shadow-elevation'
          : 'font-medium text-muted-foreground hover:text-foreground'
      )}
      onClick={() => onNavigate(item.id)}
      type="button"
      variant={active ? 'default' : 'ghost'}
    >
      <Icon aria-hidden="true" />
      <span className="whitespace-nowrap">{item.label}</span>
      {item.count != null ? (
        <span
          className={cn(
            'ml-auto inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold leading-[1.125rem] tabular-nums',
            active
              ? 'bg-primary-foreground/20 text-primary-foreground'
              : 'bg-background text-muted-foreground'
          )}
        >
          {item.count}
        </span>
      ) : null}
    </Button>
  );
});

export function SidebarNavigation({
  portalMode,
  activeView,
  counts,
  portalInfo,
  backendOnline,
  onNavigate,
}) {
  const groups = getNavigationGroups(portalMode, counts);

  return (
    <aside className="relative hidden border-r border-line bg-card lg:block">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-full bg-card"
        style={{ width: 'max(0px, calc((100vw - 1440px) / 2))' }}
      />
      <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="mb-3 rounded-inset bg-inset p-3.5">
            <Badge variant="secondary">{portalInfo.badge}</Badge>
            <p className="mt-2 font-display text-[0.9375rem] font-semibold leading-5 text-foreground">
              {portalInfo.label}
            </p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">{portalInfo.subtitle}</p>
          </div>

          <nav aria-label={`${portalMode} navigation`}>
            {groups.map((group, groupIndex) => {
              const labelId = `shell-nav-desktop-${portalMode}-${group.id}`;
              return (
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={labelId}
                  className={cn(
                    groupIndex > 0 && 'mt-3 border-t border-line pt-3'
                  )}
                >
                  <p
                    className="mb-2 px-3 text-sm font-medium leading-5 text-muted-foreground"
                    id={labelId}
                  >
                    {group.label}
                  </p>
                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <NavItem
                        key={item.id}
                        active={isItemActive(activeView, item)}
                        item={item}
                        onNavigate={onNavigate}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="shrink-0 border-t border-line px-4 py-3">
          <div
            className="flex items-center gap-2 px-3 text-sm leading-5 text-muted-foreground"
            role="status"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2 shrink-0 rounded-full',
                backendOnline ? 'bg-success-foreground' : 'bg-destructive'
              )}
            />
            <span>{backendOnline ? 'Backend connected' : 'Backend unreachable'}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileNavigation({ portalMode, activeView, counts, onNavigate }) {
  const navRef = useRef(null);
  const activeItemRef = useRef(null);
  const groups = getNavigationGroups(portalMode, counts);

  useEffect(() => {
    const activeItem = activeItemRef.current;
    const nav = navRef.current;
    if (!activeItem || !nav) return;

    const itemRect = activeItem.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    if (itemRect.left < navRect.left || itemRect.right > navRect.right) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      activeItem.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeView, portalMode]);

  return (
    <div className="sticky top-16 z-30 w-full min-w-0 max-w-full overflow-hidden border-b border-line bg-card lg:hidden">
      <nav
        ref={navRef}
        aria-label="Main navigation"
        className="mx-auto flex w-full min-w-0 max-w-[1440px] items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((group, groupIndex) => {
          const labelId = `shell-nav-mobile-${portalMode}-${group.id}`;
          return (
            <React.Fragment key={group.id}>
              {groupIndex > 0 ? (
                <span aria-hidden="true" className="mx-0.5 h-6 w-px shrink-0 bg-line" />
              ) : null}
              <div
                aria-labelledby={labelId}
                className="flex shrink-0 items-center gap-2"
                role="group"
              >
                <span className="sr-only" id={labelId}>
                  {group.label}
                </span>
                {group.items.map((item) => {
                  const active = isItemActive(activeView, item);
                  return (
                    <NavItem
                      key={item.id}
                      ref={active ? activeItemRef : undefined}
                      active={active}
                      item={item}
                      mobile
                      onNavigate={onNavigate}
                    />
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
}
