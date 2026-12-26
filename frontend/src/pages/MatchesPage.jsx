import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Home,
  Lock,
  LogIn,
  RefreshCw,
  SlidersHorizontal,
  User,
  Users,
} from 'lucide-react';
import { getMatches } from '../api/matches';
import { getPreferences } from '../api/preferences';
import { Button } from '../components/ui/button';
import MatchCard from '../components/matches/MatchCard';
import { EmptyState } from '../components/common/Feedback';
import { PageHeading, Surface } from '../components/common/SharedUI';

const PAGE_SIZE = 20;

export default function RoomieMatchesView({
  isAuthenticated,
  refreshKey = 0,
  workLocation = null,
  onOpenAuth,
  onGoToProfile,
  onGoToLifestyle,
  onGoToListings,
  onViewRoom,
  onOpenMatch,
  onMatchCountChange,
}) {
  const [viewState, setViewState] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [matches, setMatches] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');

  const reportCount = useCallback(
    (count) => {
      if (onMatchCountChange) onMatchCountChange(count);
    },
    [onMatchCountChange]
  );

  const loadInitial = useCallback(async () => {
    if (!isAuthenticated) {
      reportCount(null);
      setMatches([]);
      setErrorMessage('Sign in to see flatmates ranked by your routines, habits, and budget.');
      setViewState('auth_error');
      return;
    }

    setViewState('loading');
    setErrorMessage('');
    setLoadMoreError('');

    try {
      const prefRes = await getPreferences();
      if (!prefRes.success || !prefRes.exists || !prefRes.preferences) {
        reportCount(null);
        setMatches([]);
        setViewState('no_habits');
        return;
      }

      if (prefRes.preferences.lookingFor === 'HAVE_ROOM') {
        reportCount(null);
        setMatches([]);
        setViewState('host_mode');
        return;
      }

      const pageData = await getMatches(0, PAGE_SIZE);
      const content = Array.isArray(pageData.content) ? pageData.content : [];
      const total =
        typeof pageData.totalElements === 'number' ? pageData.totalElements : content.length;
      const pages = typeof pageData.totalPages === 'number' ? pageData.totalPages : 0;

      setMatches(content);
      setPage(typeof pageData.page === 'number' ? pageData.page : 0);
      setTotalElements(total);
      setTotalPages(pages);
      reportCount(total);
      setViewState('ready');
    } catch (err) {
      reportCount(null);
      const status = err?.status;
      const msg = err?.message || 'Unable to load your matches right now.';
      const lower = msg.toLowerCase();

      if (status === 401 || status === 403 || lower.includes('log in') || lower.includes('sign in')) {
        setErrorMessage(msg);
        setViewState('auth_error');
        return;
      }

      if (status === 400) {
        if (lower.includes('profile')) {
          setErrorMessage(msg);
          setViewState('no_profile');
          return;
        }
        if (lower.includes('habit') || lower.includes('budget') || lower.includes('preference')) {
          setErrorMessage(msg);
          setViewState('no_habits');
          return;
        }
        if (lower.includes('looking for a room') || lower.includes('requests')) {
          setErrorMessage(msg);
          setViewState('host_mode');
          return;
        }
      }

      setErrorMessage(msg);
      setViewState('error');
    }
  }, [isAuthenticated, reportCount]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial, refreshKey]);

  const handleLoadMore = async () => {
    if (loadingMore || page + 1 >= totalPages) return;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const nextPage = page + 1;
      const pageData = await getMatches(nextPage, PAGE_SIZE);
      const nextContent = Array.isArray(pageData.content) ? pageData.content : [];
      setMatches((prev) => {
        const seen = new Set(prev.map((m) => m.userId));
        return [...prev, ...nextContent.filter((m) => m?.userId && !seen.has(m.userId))];
      });
      setPage(typeof pageData.page === 'number' ? pageData.page : nextPage);
      if (typeof pageData.totalPages === 'number') setTotalPages(pageData.totalPages);
      if (typeof pageData.totalElements === 'number') {
        setTotalElements(pageData.totalElements);
        reportCount(pageData.totalElements);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        reportCount(null);
        setErrorMessage(err.message || 'Your session has expired. Please sign in again.');
        setViewState('auth_error');
      } else {
        setLoadMoreError(err?.message || 'Could not load more matches. Please try again.');
      }
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div>
      <PageHeading
        title="Your flatmate matches"
        description="Every score comes with the reasons behind it: routine, habits, and budget."
        action={
          viewState === 'ready' ? (
            <Button type="button" variant="outline" onClick={loadInitial}>
              <RefreshCw aria-hidden="true" /> Refresh
            </Button>
          ) : null
        }
      />

      {viewState === 'loading' ? (
        <div aria-busy="true">
          <span className="sr-only">Loading your matches…</span>
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <Surface key={n} className="animate-pulse p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <div className="size-16 shrink-0 rounded-full bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-5 w-36 rounded bg-muted" />
                    <div className="h-4 w-28 rounded bg-muted" />
                    <div className="h-5 w-24 rounded-full bg-muted" />
                  </div>
                  <div className="size-[76px] shrink-0 rounded-full bg-muted" />
                </div>
                <div className="mt-4 h-20 rounded-inset bg-muted" />
                <div className="mt-3 flex gap-3">
                  <div className="size-20 shrink-0 rounded-inset bg-muted" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-24 rounded bg-muted" />
                    <div className="h-4 w-36 rounded bg-muted" />
                    <div className="h-4 w-28 rounded bg-muted" />
                  </div>
                </div>
                <div className="mt-5 flex gap-2 border-t border-line pt-4">
                  <div className="h-11 flex-1 rounded-control bg-muted sm:flex-none sm:w-36" />
                  <div className="h-11 flex-1 rounded-control bg-muted sm:flex-none sm:w-28" />
                </div>
              </Surface>
            ))}
          </div>
        </div>
      ) : viewState === 'auth_error' ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={Lock}
            title="Sign in to view matches"
            description={errorMessage}
            action={
              <>
                <Button onClick={onOpenAuth}>
                  <LogIn aria-hidden="true" /> Sign in
                </Button>
                {isAuthenticated ? (
                  <Button onClick={loadInitial} variant="outline">
                    <RefreshCw aria-hidden="true" /> Retry
                  </Button>
                ) : null}
              </>
            }
          />
        </Surface>
      ) : viewState === 'no_profile' ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={User}
            title="Complete your profile first"
            description={
              errorMessage ||
              'Complete your profile so we can apply gender preferences and introduce you to compatible hosts.'
            }
            action={
              <Button onClick={onGoToProfile}>
                Complete profile
              </Button>
            }
          />
        </Surface>
      ) : viewState === 'no_habits' ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={SlidersHorizontal}
            title="Set your habits & budget"
            description={
              errorMessage ||
              'Share your sleep routine, cleanliness, and monthly budget so we can rank compatible hosts with rooms in your range.'
            }
            action={
              <Button onClick={onGoToLifestyle}>
                Fill in my habits
              </Button>
            }
          />
        </Surface>
      ) : viewState === 'host_mode' ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={Home}
            title="You're set as a host"
            description="Your preferences are currently saved as “I have a room”. Matches are for people looking for a room; update your living preferences if you're seeking a room."
            action={
              <>
                <Button onClick={onGoToListings}>Manage my listings</Button>
                <Button onClick={onGoToLifestyle} variant="outline">
                  Update lifestyle &amp; budget
                </Button>
              </>
            }
          />
        </Surface>
      ) : viewState === 'error' ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={AlertCircle}
            title="Unable to load matches"
            description={errorMessage}
            action={
              <Button onClick={loadInitial}>
                <RefreshCw aria-hidden="true" /> Retry
              </Button>
            }
          />
        </Surface>
      ) : matches.length === 0 ? (
        <Surface className="mx-auto max-w-xl p-6 sm:p-8">
          <EmptyState
            icon={Users}
            title="No matches yet"
            description="Matches need a host with an open room in your budget. Try widening your budget or reducing your must-haves."
            action={
              <Button onClick={onGoToLifestyle}>
                Adjust habits &amp; budget
              </Button>
            }
          />
        </Surface>
      ) : (
        <>
          <div className="mb-6 flex items-start gap-3 rounded-inset bg-inset p-4 sm:p-5">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary-text">
              <Users aria-hidden="true" className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {totalElements} ranked {totalElements === 1 ? 'match' : 'matches'}
              </p>
              <p className="mt-0.5 text-sm leading-[1.55] text-muted-foreground">
                Best matches first, based on the habits you both shared. Open any match to see
                the full compatibility breakdown.
              </p>
            </div>
          </div>

          <div
            className={`match-grid grid grid-cols-1 gap-4 ${
              matches.length > 1 ? 'xl:grid-cols-2' : ''
            }`}
          >
            {matches.map((match) => (
              <MatchCard
                key={match.userId}
                match={match}
                workLocation={workLocation}
                onViewRoom={onViewRoom}
                onOpenMatch={onOpenMatch}
                wide={matches.length === 1}
              />
            ))}
          </div>

          {page + 1 < totalPages ? (
            <div className="mt-6 flex flex-col items-center gap-3">
              {loadMoreError ? (
                <p role="alert" className="text-sm font-semibold text-destructive">
                  {loadMoreError}
                </p>
              ) : null}
              <Button
                type="button"
                variant="outline"
                loading={loadingMore}
                loadingText="Loading more…"
                onClick={handleLoadMore}
                className="px-8"
              >
                Load more matches
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
