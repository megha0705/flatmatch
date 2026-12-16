import React, { useMemo } from 'react';
import { AlertCircle, ArrowRight, ChevronRight, RefreshCw } from 'lucide-react';
import { ListingCard, SectionHeading, Surface } from '../components/common/SharedUI';
import MatchCard from '../components/matches/MatchCard';
import { Button } from '../components/ui/button';
import { capitalizeWords } from '../utils/formatters';

export default function SeekerOverviewPage({
  isAuthenticated,
  profile,
  preferences,
  workLocation,
  overviewListings,
  listingsLoading,
  listingsError,
  overviewMatches,
  matchesLoading,
  onNavigate,
  onOpenAuth,
  onViewRoom,
  onRetryListings,
}) {
  const completeness = useMemo(() => {
    if (!isAuthenticated) return 0;
    let score = 0;
    if (profile) score += 35;
    if (preferences) score += 35;
    if (profile?.photoUrl) score += 15;
    if (profile?.bio || profile?.workLabel) score += 15;
    return score;
  }, [isAuthenticated, profile, preferences]);

  const cityLabel = profile?.city ? capitalizeWords(profile.city) : 'India';

  return (
    <div className="space-y-9">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-end">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
            Your search, made more human
          </p>
          <h1 className="max-w-3xl break-words font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
            Find a room that feels like yours.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Good homes start with good people. Explore real rooms and meet flatmates ranked by your everyday habits.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button className="min-h-[44px] rounded-lg" onClick={() => onNavigate('discover')}>
              Explore rooms <ArrowRight aria-hidden="true" />
            </Button>
            {!isAuthenticated ? (
              <Button
                variant="outline"
                className="min-h-[44px] rounded-lg"
                onClick={() => onOpenAuth('signup')}
              >
                Create account
              </Button>
            ) : null}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-secondary/60 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Your readiness
              </p>
              <p className="mt-1 font-semibold text-foreground">
                {!isAuthenticated
                  ? 'Sign in to get started'
                  : !profile
                    ? 'Complete your profile'
                    : !preferences
                      ? 'Add habits & budget'
                      : completeness === 100
                        ? 'Ready for matching'
                        : 'Looking good'}
              </p>
            </div>
            <span className="font-bold text-primary">{completeness}%</span>
          </div>
          <div
            aria-label={`Profile readiness ${completeness} percent`}
            className="mt-3 h-2 overflow-hidden rounded-full bg-background"
            role="img"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${completeness}%` }}
            />
          </div>
          <Button
            className="mt-3 h-auto p-0 text-sm"
            onClick={() => {
              if (!isAuthenticated) onOpenAuth('login');
              else if (!profile) onNavigate('profile');
              else onNavigate('lifestyle');
            }}
            variant="link"
          >
            {!isAuthenticated
              ? 'Sign in now'
              : !profile
                ? 'Set up profile'
                : !preferences
                  ? 'Set habits & budget'
                  : 'Update lifestyle & budget'}
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>

      {isAuthenticated ? (
        <section>
          <SectionHeading
            title="People who could feel like home"
            action={
              <Button
                className="px-0 text-sm"
                onClick={() => onNavigate('matches')}
                variant="link"
              >
                All matches <ArrowRight aria-hidden="true" />
              </Button>
            }
          />

          {!profile ? (
            <Surface className="flex flex-wrap items-center justify-between gap-4 p-5">
              <p className="text-sm text-muted-foreground">
                Complete your profile first to unlock compatibility matching.
              </p>
              <Button onClick={() => onNavigate('profile')} className="min-h-[44px] rounded-lg">
                Complete profile
              </Button>
            </Surface>
          ) : matchesLoading ? (
            <div className="grid gap-4 xl:grid-cols-2" aria-busy="true">
              {[1, 2].map((n) => (
                <Surface key={n} className="h-48 animate-pulse bg-muted/40" />
              ))}
            </div>
          ) : overviewMatches.length > 0 ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {overviewMatches.slice(0, 2).map((match) => (
                <MatchCard key={match.userId} match={match} onViewRoom={onViewRoom} />
              ))}
            </div>
          ) : (
            <Surface className="p-6 text-sm text-muted-foreground">
              No matches in your budget yet. Try adjusting your monthly budget or must-haves in{' '}
              <button
                type="button"
                onClick={() => onNavigate('lifestyle')}
                className="font-semibold text-primary underline"
              >
                Lifestyle &amp; budget
              </button>
              .
            </Surface>
          )}
        </section>
      ) : null}

      <section>
        <SectionHeading
          title={`Latest rooms around ${cityLabel}`}
          action={
            <Button
              className="px-0 text-sm"
              onClick={() => onNavigate('discover')}
              variant="link"
            >
              See all rooms <ArrowRight aria-hidden="true" />
            </Button>
          }
        />

        {listingsError ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5">
            <span className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {listingsError}
            </span>
            <Button variant="outline" size="sm" onClick={onRetryListings} className="min-h-[40px]">
              <RefreshCw aria-hidden="true" /> Retry
            </Button>
          </Surface>
        ) : listingsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <Surface key={n} className="h-72 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : overviewListings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {overviewListings.slice(0, 3).map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                workLocation={workLocation}
                onViewListing={onViewRoom}
              />
            ))}
          </div>
        ) : (
          <Surface className="p-6 text-sm text-muted-foreground">
            No rooms listed yet. Check back soon or explore all filters in Find a room.
          </Surface>
        )}
      </section>
    </div>
  );
}
