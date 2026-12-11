import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  SlidersHorizontal,
  User,
  Home,
  AlertCircle,
  RefreshCw,
  Lock,
  LogIn,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { getPreferences } from '../api/preferences';
import { getMatches, getMatchByUserId } from '../api/matches';
import MatchCard from './MatchCard';

const PAGE_SIZE = 20;

function MatchSkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-3xl overflow-hidden border border-[#ECE4DB] shadow-sm animate-pulse flex flex-col"
    >
      <div className="p-6 pb-4 border-b border-stone-100 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-stone-200 shrink-0" />
            <div className="space-y-2">
              <div className="h-4 w-32 bg-stone-200 rounded" />
              <div className="h-3 w-44 bg-stone-200 rounded" />
              <div className="h-5 w-24 bg-stone-200 rounded-full" />
            </div>
          </div>
          <div className="h-12 w-20 bg-stone-200 rounded-2xl" />
        </div>
        <div className="flex gap-2">
          <div className="h-6 w-24 bg-stone-200 rounded-full" />
          <div className="h-6 w-28 bg-stone-200 rounded-full" />
        </div>
      </div>
      <div className="h-48 bg-stone-200" />
      <div className="p-6 space-y-3">
        <div className="h-3 w-28 bg-stone-200 rounded" />
        <div className="h-4 w-3/4 bg-stone-200 rounded" />
        <div className="h-3 w-40 bg-stone-200 rounded" />
        <div className="grid grid-cols-2 gap-2.5 pt-3">
          <div className="h-11 bg-stone-200 rounded-xl" />
          <div className="h-11 bg-stone-200 rounded-xl" />
        </div>
        <div className="h-11 bg-stone-200 rounded-xl" />
      </div>
    </div>
  );
}

export default function MatchesTab({
  refreshKey = 0,
  onGoToHabits,
  onGoToMyListings,
  onOpenProfile,
  onViewRoom,
  onRequireLogin,
  onMatchCountChange,
}) {
  // 'loading' | 'auth_error' | 'no_habits' | 'no_profile' | 'host_mode' | 'ready' | 'error'
  const [viewState, setViewState] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [matches, setMatches] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');

  // Per-card refresh state for GET /api/matches/{userId}
  const [refreshingMatchIds, setRefreshingMatchIds] = useState({});
  const [matchNotices, setMatchNotices] = useState({});

  const reportCount = useCallback(
    (countOrNull) => {
      if (onMatchCountChange) {
        onMatchCountChange(countOrNull);
      }
    },
    [onMatchCountChange]
  );

  const loadInitial = useCallback(async () => {
    setViewState('loading');
    setErrorMessage('');
    setLoadMoreError('');
    setMatchNotices({});

    try {
      // Step 1: Always check GET /api/preferences/me first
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

      // Step 2: Seeker (NEED_ROOM) -> load page 0 from GET /api/matches
      const pageData = await getMatches(0, PAGE_SIZE);
      const content = Array.isArray(pageData.content) ? pageData.content : [];
      const total = typeof pageData.totalElements === 'number' ? pageData.totalElements : content.length;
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
      const lowerMsg = msg.toLowerCase();

      if (
        status === 401 ||
        status === 403 ||
        lowerMsg.includes('unauthorized') ||
        lowerMsg.includes('log in')
      ) {
        setErrorMessage(msg);
        setViewState('auth_error');
        return;
      }

      if (status === 400) {
        if (lowerMsg.includes('profile')) {
          setErrorMessage(msg);
          setViewState('no_profile');
          return;
        }
        if (lowerMsg.includes('habit') || lowerMsg.includes('budget') || lowerMsg.includes('preference')) {
          setErrorMessage(msg);
          setViewState('no_habits');
          return;
        }
        if (lowerMsg.includes('looking for a room') || lowerMsg.includes('requests')) {
          setErrorMessage(msg);
          setViewState('host_mode');
          return;
        }
      }

      setErrorMessage(msg);
      setViewState('error');
    }
  }, [reportCount]);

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
      // Preserve exact server order; deduplicate only by userId if pages shifted
      setMatches((prev) => {
        const seen = new Set(prev.map((m) => m.userId));
        const appended = nextContent.filter((m) => m && m.userId && !seen.has(m.userId));
        return [...prev, ...appended];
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
        setErrorMessage(err.message || 'Your session has expired. Please log in again.');
        setViewState('auth_error');
      } else {
        setLoadMoreError(err?.message || 'Could not load more matches. Please try again.');
      }
    } finally {
      setLoadingMore(false);
    }
  };

  // Refresh individual match details via GET /api/matches/{userId} when expanding "See why"
  const handleExpandMatch = async (userId) => {
    if (!userId) return;
    setRefreshingMatchIds((prev) => ({ ...prev, [userId]: true }));
    setMatchNotices((prev) => {
      if (!prev[userId]) return prev;
      const next = { ...prev };
      delete next[userId];
      return next;
    });

    try {
      const freshMatch = await getMatchByUserId(userId);
      setMatches((prev) =>
        prev.map((item) => (item.userId === userId ? freshMatch : item))
      );
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        reportCount(null);
        setErrorMessage(err.message || 'Your session has expired. Please log in again.');
        setViewState('auth_error');
      } else if (err?.status === 404) {
        setMatchNotices((prev) => ({
          ...prev,
          [userId]: 'This match is no longer available. Refresh the list to see current matches.',
        }));
      }
    } finally {
      setRefreshingMatchIds((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // 1. Skeleton Loading State
  if (viewState === 'loading') {
    return (
      <div aria-busy="true" aria-live="polite" className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2 animate-pulse">
            <div className="h-7 w-52 bg-stone-200 rounded-lg" />
            <div className="h-4 w-72 bg-stone-200 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          <MatchSkeletonCard />
          <MatchSkeletonCard />
          <MatchSkeletonCard />
        </div>
      </div>
    );
  }

  // 2. 401 / Auth Required State
  if (viewState === 'auth_error') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-amber-200 text-center shadow-sm space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto border border-amber-200">
            <Lock className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-stone-900">Authentication Required</h2>
            <p className="text-xs sm:text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
              Your login session has expired or needs verification. Please log in again to view your flatmate matches.
            </p>
          </div>
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 max-w-md mx-auto font-medium">
              {errorMessage}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (onRequireLogin) {
                  onRequireLogin();
                } else {
                  window.location.reload();
                }
              }}
              className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-7 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Log In Again</span>
            </button>
            <button
              type="button"
              onClick={loadInitial}
              className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Missing Habits (404 from GET /api/preferences/me or 400 from GET /api/matches)
  if (viewState === 'no_habits') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#ECE4DB] text-center shadow-sm space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-[#FDF1EC] text-[#DE5737] flex items-center justify-center mx-auto shadow-sm">
            <SlidersHorizontal className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#211B17]">
              Fill in my habits
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
              Share your routine, lifestyle preferences, deal-breakers, and monthly budget so we can find compatible hosts with rooms in your range.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onGoToHabits && onGoToHabits()}
              className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-8 py-3 rounded-full text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <span>Fill in my habits</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Missing Profile (400 from GET /api/matches)
  if (viewState === 'no_profile') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-amber-200 text-center shadow-sm space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center mx-auto">
            <User className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#211B17]">
              Complete your profile
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
              {errorMessage || 'Complete your profile first so we can apply gender preferences and introduce you to compatible hosts.'}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onOpenProfile && onOpenProfile('initial')}
              className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-8 py-3 rounded-full text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <span>Complete your profile</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. Host Mode (lookingFor === 'HAVE_ROOM')
  if (viewState === 'host_mode') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#ECE4DB] text-center shadow-sm space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-[#FAF7F2] border border-[#ECE4DB] text-[#DE5737] flex items-center justify-center mx-auto">
            <Home className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-[#211B17]">
              You’re listed as a host
            </h2>
            <p className="text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
              Hosts don&apos;t browse people. Seekers who match your room will contact you. Requests are coming soon.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onGoToMyListings && (
              <button
                type="button"
                onClick={onGoToMyListings}
                className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
              >
                <span>View My Listings</span>
              </button>
            )}
            {onGoToHabits && (
              <button
                type="button"
                onClick={onGoToHabits}
                className="min-h-[44px] bg-[#FAF7F2] hover:bg-stone-200 text-stone-800 border border-[#ECE4DB] font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
              >
                <span>Update Habits &amp; Budget</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 6. General Error State with Retry
  if (viewState === 'error') {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 border border-red-200 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-stone-900">Unable to load matches</h2>
            <p className="text-xs sm:text-sm text-stone-700 mt-1 max-w-md mx-auto">
              {errorMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={loadInitial}
            className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  // 7. Empty State (profile & habits exist, NEED_ROOM, zero matches)
  if (matches.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#ECE4DB] text-center shadow-sm space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-[#FAF7F2] border border-[#ECE4DB] text-stone-500 flex items-center justify-center mx-auto">
            <Users className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-[#211B17]">
              No matches yet
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 max-w-md mx-auto leading-relaxed">
              No matches yet. Matches need a host with a free room in your budget. Try widening your budget or reducing your must-haves
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onGoToHabits && onGoToHabits()}
              className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-7 py-3 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>My Habits &amp; Budget</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 8. Matches Grid (exact server order)
  const hasMore = page + 1 < totalPages;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#211B17]">
            Your Flatmate Matches ({totalElements})
          </h2>
          <p className="text-xs sm:text-sm text-stone-700 mt-1">
            Ranked by compatibility with hosts who have an open room in your budget.
          </p>
        </div>

        <button
          type="button"
          onClick={loadInitial}
          className="min-h-[44px] self-start sm:self-auto px-4 py-2 rounded-full bg-white hover:bg-stone-100 border border-[#ECE4DB] text-xs font-bold text-stone-800 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
        >
          <RefreshCw className="w-3.5 h-3.5 text-stone-600" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
        {matches.map((match) => (
          <MatchCard
            key={match.userId}
            match={match}
            onViewRoom={onViewRoom}
            onExpandMatch={handleExpandMatch}
            refreshingMatch={Boolean(refreshingMatchIds[match.userId])}
            matchRefreshNotice={matchNotices[match.userId] || ''}
          />
        ))}
      </div>

      {/* Pagination: Load More */}
      {hasMore && (
        <div className="flex flex-col items-center gap-3 pt-2">
          {loadMoreError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {loadMoreError}
            </p>
          )}
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="min-h-[44px] bg-white hover:bg-stone-50 disabled:opacity-60 border border-[#ECE4DB] hover:border-stone-400 text-stone-900 font-bold px-8 py-3 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
          >
            {loadingMore ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#DE5737]" aria-hidden="true" />
                <span>Loading more matches...</span>
              </>
            ) : (
              <span>Load more</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
