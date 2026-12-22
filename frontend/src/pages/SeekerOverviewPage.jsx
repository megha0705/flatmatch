import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  MapPin,
  Navigation,
  RefreshCw,
  SlidersHorizontal,
  UserRound,
  Users,
} from 'lucide-react';
import { ListingCard, SectionHeading, Surface } from '../components/common/SharedUI';
import MatchCard from '../components/matches/MatchCard';
import { Button } from '../components/ui/button';
import { formatBudgetRange, formatCity } from '../utils/formatters';
import { DEFAULT_RADIUS_KM } from '../utils/geo';
import { cn } from '../utils/cn';

export default function SeekerOverviewPage({
  isAuthenticated,
  profile,
  preferences,
  locationSetup,
  workLocation,
  overviewListings,
  listingsLoading,
  listingsError,
  overviewMatches,
  matchesLoading,
  matchesError,
  matchesCount,
  onNavigate,
  onOpenAuth,
  onViewRoom,
  onOpenMatch,
  onRetryListings,
  onRetryMatches,
}) {
  const profileCityLabel = profile?.city ? formatCity(profile.city) : '';
  const searchCityLabel = locationSetup?.city
    ? formatCity(locationSetup.city)
    : profileCityLabel;
  const radiusKm = Number(locationSetup?.radiusKm) || DEFAULT_RADIUS_KM;
  const locationConfigured = Boolean(locationSetup?.locationConfigured);
  const hasBudget =
    preferences?.budgetMin != null &&
    preferences?.budgetMax != null &&
    Number.isFinite(Number(preferences.budgetMin)) &&
    Number.isFinite(Number(preferences.budgetMax));
  const budgetLabel = hasBudget
    ? formatBudgetRange(preferences.budgetMin, preferences.budgetMax)
    : '';

  const readinessSteps = useMemo(() => {
    if (!isAuthenticated) return [];
    const workPinned = profile?.workLat != null && profile?.workLng != null;
    return [
      {
        key: 'profile',
        label: 'Profile basics',
        title: 'Complete your profile',
        description:
          'Add your name, age, city and occupation so people know who they are talking to.',
        done: Boolean(profile),
        actionLabel: 'Open profile',
        target: 'profile',
      },
      {
        key: 'lifestyle',
        label: 'Lifestyle & budget',
        title: 'Set your lifestyle & budget',
        description:
          'Share your routine, monthly budget and must-haves so matches fit your day-to-day life.',
        done: Boolean(preferences),
        actionLabel: 'Open lifestyle & budget',
        target: 'lifestyle',
      },
      {
        key: 'searchArea',
        label: 'Search area',
        title: 'Choose your search area',
        description:
          'Pin where you want to live and choose a 2, 5 or 10 km radius for room recommendations.',
        done: locationConfigured,
        actionLabel: preferences ? 'Open profile' : 'Open lifestyle & budget',
        target: preferences ? 'profile' : 'lifestyle',
      },
      {
        key: 'photo',
        label: 'Profile photo',
        title: 'Add a profile photo',
        description: 'A clear photo helps hosts and flatmates recognise you.',
        done: Boolean(profile?.photoUrl),
        actionLabel: 'Open profile',
        target: 'profile',
      },
      {
        key: 'about',
        label: 'About you',
        title: 'Write a short intro',
        description:
          'Share a little about your routine, hobbies or the kind of home you enjoy.',
        done: Boolean(profile?.bio && profile.bio.trim()),
        actionLabel: 'Open profile',
        target: 'profile',
      },
      {
        key: 'commuteAnchor',
        label: 'Commute anchor',
        title: 'Pin your commute anchor',
        description:
          'Optional: helps show how far rooms are from your workplace or campus.',
        done: workPinned,
        actionLabel: 'Open profile',
        target: 'profile',
      },
    ];
  }, [isAuthenticated, profile, preferences, locationConfigured]);

  const completedCount = readinessSteps.filter((step) => step.done).length;
  const completeness = readinessSteps.length
    ? Math.round((completedCount / readinessSteps.length) * 100)
    : 0;
  const missingSteps = readinessSteps.filter((step) => !step.done);
  const nextSteps = missingSteps.slice(0, 3);
  const firstName = profile?.name?.trim()?.split(/\s+/)[0] || '';

  let heroTitle = 'Find a room that feels like yours.';
  let heroDescription =
    'Good homes start with good people. Explore real rooms and meet flatmates ranked by your everyday habits.';

  if (isAuthenticated) {
    if (!profile) {
      heroTitle = 'Welcome to roomie.';
      heroDescription =
        'Complete your profile to save your preferences, see compatible flatmates and get room recommendations that fit your budget.';
    } else {
      heroTitle = `Welcome back, ${firstName || 'there'}.`;
      if (!preferences) {
        heroDescription = `Your profile is ready. Add your lifestyle and monthly budget so we can match you with people and rooms that fit.`;
      } else if (locationConfigured && hasBudget) {
        heroDescription = `Your saved ${radiusKm} km search around ${searchCityLabel} and budget of ${budgetLabel} shape the rooms below, with flatmates ranked by the habits you share.`;
      } else if (locationConfigured) {
        heroDescription = `Your saved ${radiusKm} km search around ${searchCityLabel} shapes the rooms below, with flatmates ranked by the habits you share. Add a monthly budget to refine room prices.`;
      } else if (hasBudget) {
        heroDescription = `Rooms below fit your budget of ${budgetLabel}. Add a saved search area in your profile to see rooms closer to where you want to live.`;
      } else {
        heroDescription =
          'Here are the newest rooms and the flatmates most likely to feel at home with you. Add a search area and budget for sharper recommendations.';
      }
    }
  }

  let roomsTitle = 'Latest rooms to explore';
  if (isAuthenticated && locationConfigured && searchCityLabel) {
    roomsTitle = `Rooms within ${radiusKm} km of ${searchCityLabel}`;
  } else if (isAuthenticated && searchCityLabel) {
    roomsTitle = `Rooms around ${searchCityLabel}`;
  }

  let roomsContext = 'Newest rooms added across roomie.';
  if (!isAuthenticated) {
    roomsContext =
      'Newest rooms added across roomie. Sign in to save a search area and budget for tailored recommendations.';
  } else if (locationConfigured && hasBudget) {
    roomsContext = `Matching your saved ${radiusKm} km search around ${searchCityLabel} and budget of ${budgetLabel}.`;
  } else if (locationConfigured) {
    roomsContext = `Within ${radiusKm} km of ${searchCityLabel}. Add a monthly budget in Lifestyle & budget to refine prices.`;
  } else if (hasBudget) {
    roomsContext = `Priced within your ${budgetLabel} budget. Add a saved search area in your profile to see rooms nearby.`;
  } else if (searchCityLabel) {
    roomsContext = `Newest rooms in ${searchCityLabel}. Set your lifestyle and search area for tailored picks.`;
  }

  const heroPrimary = (() => {
    if (!isAuthenticated) {
      return (
        <Button className="w-full sm:w-auto" onClick={() => onNavigate('discover')}>
          Explore rooms <ArrowRight aria-hidden="true" />
        </Button>
      );
    }
    if (!profile) {
      return (
        <Button className="w-full sm:w-auto" onClick={() => onNavigate('profile')}>
          Complete profile
        </Button>
      );
    }
    if (!preferences) {
      return (
        <Button className="w-full sm:w-auto" onClick={() => onNavigate('lifestyle')}>
          Set lifestyle &amp; budget
        </Button>
      );
    }
    return (
      <Button className="w-full sm:w-auto" onClick={() => onNavigate('discover')}>
        Explore rooms <ArrowRight aria-hidden="true" />
      </Button>
    );
  })();

  return (
    <div className="space-y-8">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <div className="min-w-0">
          <h1 className="type-page-title break-words">{heroTitle}</h1>
          <p className="mt-2.5 max-w-[62ch] text-base leading-[1.625] text-muted-foreground">
            {heroDescription}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {heroPrimary}
            {!isAuthenticated ? (
              <Button variant="outline" onClick={() => onOpenAuth('signup')}>
                Create account
              </Button>
            ) : !profile ? (
              <Button variant="outline" onClick={() => onNavigate('discover')}>
                Explore rooms
              </Button>
            ) : !preferences ? (
              <Button variant="outline" onClick={() => onNavigate('discover')}>
                Explore rooms
              </Button>
            ) : null}
          </div>
        </div>

        <section
          aria-label="Profile readiness"
          className="flex flex-col rounded-inset bg-inset p-4 sm:p-5"
        >
          {!isAuthenticated ? (
            <>
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-primary-text">
                  <UserRound className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-5 text-muted-foreground">
                    Profile readiness
                  </p>
                  <p className="mt-0.5 font-display text-base font-semibold leading-6 text-foreground">
                    Sign in to track your setup
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-[1.55] text-muted-foreground">
                Create a profile, save your budget and search area, then see flatmates who fit
                how you live.
              </p>
              <div className="mt-auto pt-4">
                <Button
                  className="min-h-[44px] px-0 text-sm"
                  onClick={() => onOpenAuth('login')}
                  variant="link"
                >
                  Sign in now
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-5 text-muted-foreground">
                    Profile readiness
                  </p>
                  <p className="mt-0.5 font-display text-base font-semibold leading-6 text-foreground">
                    {completedCount === readinessSteps.length
                      ? 'Ready for matching'
                      : `${completedCount} of ${readinessSteps.length} steps complete`}
                  </p>
                </div>
                <span className="shrink-0 font-display text-xl font-bold leading-7 tabular-nums text-primary-text">
                  {completeness}%
                </span>
              </div>

              <div
                aria-label={`Profile readiness ${completeness} percent`}
                className="mt-4 h-2 overflow-hidden rounded-full bg-border/70"
                role="img"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${completeness}%` }}
                />
              </div>

              <ul className="mt-4 space-y-2.5">
                {readinessSteps.map((step) => (
                  <li key={step.key} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      {step.done ? (
                        <CheckCircle2
                          className="size-4 shrink-0 text-success-foreground"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={cn(
                          'truncate text-sm',
                          step.done ? 'font-medium text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {step.label}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'shrink-0 text-sm font-medium',
                        step.done ? 'text-success-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {step.done ? 'Done' : 'Not done'}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {isAuthenticated ? (
        <section>
          <SectionHeading title="Your next steps" />
          <Surface className="divide-y divide-line p-0">
            {nextSteps.length > 0 ? (
              nextSteps.map((step) => {
                const StepIcon =
                  step.key === 'profile'
                    ? UserRound
                    : step.key === 'lifestyle'
                      ? SlidersHorizontal
                      : step.key === 'searchArea'
                        ? MapPin
                        : step.key === 'photo'
                          ? Camera
                          : step.key === 'about'
                            ? FileText
                            : Navigation;
                return (
                  <div
                    key={step.key}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-inset text-primary-text">
                        <StepIcon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-[1.45] text-foreground">
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-sm leading-[1.55] text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </div>
                    <Button
                      className="min-h-[44px] w-full shrink-0 sm:w-auto"
                      onClick={() => onNavigate(step.target)}
                      variant="outline"
                    >
                      {step.actionLabel}
                    </Button>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-success/60 text-success-foreground">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-[1.45] text-foreground">
                      Everything is ready
                    </p>
                    <p className="mt-0.5 text-sm leading-[1.55] text-muted-foreground">
                      Your profile, preferences and search area are up to date. Explore rooms or
                      review your saved preferences anytime.
                    </p>
                  </div>
                </div>
                <Button
                  className="min-h-[44px] w-full shrink-0 sm:w-auto"
                  onClick={() => onNavigate('lifestyle')}
                  variant="outline"
                >
                  Review preferences
                </Button>
              </div>
            )}
          </Surface>
        </section>
      ) : null}

      <section>
        <SectionHeading
          title="Recommended flatmates"
          action={
            isAuthenticated && profile && preferences ? (
              <Button
                className="min-h-[44px] px-0 text-sm"
                onClick={() => onNavigate('matches')}
                variant="link"
              >
                {matchesCount != null && matchesCount > 0
                  ? `All ${matchesCount} ${matchesCount === 1 ? 'match' : 'matches'}`
                  : 'See all matches'}{' '}
                <ArrowRight aria-hidden="true" />
              </Button>
            ) : null
          }
        />

        {!isAuthenticated ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-inset text-primary-text">
                <Users className="size-4" aria-hidden="true" />
              </span>
              <p className="max-w-[56ch] text-sm leading-[1.6] text-muted-foreground">
                Sign in to see flatmates ranked by your routine, habits and monthly budget.
              </p>
            </div>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => onOpenAuth('login')}
              variant="outline"
            >
              Sign in
            </Button>
          </Surface>
        ) : !profile ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <p className="max-w-[56ch] text-sm leading-[1.6] text-muted-foreground">
              Complete your profile first to unlock compatibility matching.
            </p>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => onNavigate('profile')}
              variant="outline"
            >
              Complete profile
            </Button>
          </Surface>
        ) : !preferences ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <p className="max-w-[56ch] text-sm leading-[1.6] text-muted-foreground">
              Set your lifestyle and budget to see flatmates who match your routine and monthly
              budget.
            </p>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => onNavigate('lifestyle')}
              variant="outline"
            >
              Set lifestyle &amp; budget
            </Button>
          </Surface>
        ) : matchesLoading ? (
          <div className="grid gap-4 xl:grid-cols-2" aria-busy="true">
            <span className="sr-only">Loading recommended flatmates…</span>
            {[1, 2].map((n) => (
              <Surface key={n} className="h-48 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : matchesError ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <span className="flex min-w-0 items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{matchesError}</span>
            </span>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={onRetryMatches}
              variant="outline"
            >
              <RefreshCw aria-hidden="true" /> Retry
            </Button>
          </Surface>
        ) : overviewMatches.length > 0 ? (
          <div
            className={cn(
              'match-grid grid grid-cols-1 gap-4 sm:gap-6',
              overviewMatches.length > 1 && 'xl:grid-cols-2'
            )}
          >
            {overviewMatches.slice(0, 2).map((match) => (
              <MatchCard
                key={match.userId}
                match={match}
                onViewRoom={onViewRoom}
                onOpenMatch={onOpenMatch}
                wide={overviewMatches.length === 1}
              />
            ))}
          </div>
        ) : (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <p className="max-w-[56ch] text-sm leading-[1.6] text-muted-foreground">
              No matches yet. Try widening your monthly budget or reducing your must-haves so
              more compatible people can appear.
            </p>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => onNavigate('lifestyle')}
              variant="outline"
            >
              Adjust preferences
            </Button>
          </Surface>
        )}
      </section>

      <section>
        <SectionHeading
          title={roomsTitle}
          action={
            <Button
              className="min-h-[44px] px-0 text-sm"
              onClick={() => onNavigate('discover')}
              variant="link"
            >
              See all rooms <ArrowRight aria-hidden="true" />
            </Button>
          }
        />
        <p className="mb-4 max-w-[62ch] text-sm leading-[1.55] text-muted-foreground">
          {roomsContext}
        </p>

        {listingsError ? (
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <span className="flex min-w-0 items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{listingsError}</span>
            </span>
            <Button
              className="min-h-[44px] w-full sm:w-auto"
              onClick={onRetryListings}
              variant="outline"
            >
              <RefreshCw aria-hidden="true" /> Retry
            </Button>
          </Surface>
        ) : listingsLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3" aria-busy="true">
            <span className="sr-only">Loading recommended rooms…</span>
            {[1, 2, 3].map((n) => (
              <Surface key={n} className="h-80 animate-pulse bg-muted/40" />
            ))}
          </div>
        ) : overviewListings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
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
          <Surface className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
            <p className="max-w-[56ch] text-sm leading-[1.6] text-muted-foreground">
              {isAuthenticated && (locationConfigured || hasBudget)
                ? 'No rooms match your saved search area and budget yet. Try widening your budget or search radius, or explore every room.'
                : 'No rooms listed yet. Explore every room or check back soon.'}
            </p>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Button
                className="min-h-[44px] flex-1 sm:flex-none"
                onClick={() => onNavigate('discover')}
                variant="outline"
              >
                Explore all rooms
              </Button>
              {isAuthenticated ? (
                <Button
                  className="min-h-[44px] flex-1 px-0 sm:flex-none"
                  onClick={() => onNavigate('lifestyle')}
                  variant="link"
                >
                  Update preferences
                </Button>
              ) : null}
            </div>
          </Surface>
        )}
      </section>
    </div>
  );
}
