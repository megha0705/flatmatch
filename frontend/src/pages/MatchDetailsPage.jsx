import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Home,
  Info,
  LogIn,
  MapPin,
  MinusCircle,
  RefreshCw,
} from 'lucide-react';
import { getMatchByUserId } from '../api/matches';
import {
  BackButton,
  EmailVerifiedPill,
  InitialAvatar,
  ScoreRing,
  Surface,
} from '../components/common/SharedUI';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { cn } from '../utils/cn';
import {
  formatDate,
  formatFactorTone,
  formatIndianPrice,
  formatMatchBand,
  formatOccupation,
  formatRoomType,
  formatSpots,
} from '../utils/formatters';
import { formatDistanceKm } from '../utils/geo';

const BAND_BADGE_VARIANT = {
  GREAT: 'success',
  GOOD: 'secondary',
  POSSIBLE: 'muted',
};

const FACTOR_TONE_STYLE = {
  GOOD: {
    bar: 'bg-success-foreground',
    text: 'text-success-foreground',
    Icon: CheckCircle2,
  },
  NEUTRAL: {
    bar: 'bg-muted-foreground/60',
    text: 'text-muted-foreground',
    Icon: MinusCircle,
  },
  WARNING: {
    bar: 'bg-warning-foreground',
    text: 'text-warning-foreground',
    Icon: AlertTriangle,
  },
};

function RoomThumb({ listing }) {
  const [photoError, setPhotoError] = useState(false);
  const className = 'size-20 shrink-0 rounded-inset border border-line object-cover sm:size-24';

  if (!listing?.photoUrl || photoError) {
    return (
      <div
        aria-hidden="true"
        className="grid size-20 shrink-0 place-items-center rounded-inset border border-line bg-card text-muted-foreground sm:size-24"
      >
        <Home className="size-6 opacity-70" />
      </div>
    );
  }

  return (
    <img
      alt={listing.title ? `Photo of ${listing.title}` : 'Room photo'}
      className={className}
      decoding="async"
      loading="lazy"
      onError={() => setPhotoError(true)}
      src={listing.photoUrl}
    />
  );
}

export default function MatchDetailsPage({
  userId,
  isAuthenticated = false,
  workLocation = null,
  onBack,
  backLabel = 'Back',
  onViewRoom,
  onRequireLogin,
}) {
  const [match, setMatch] = useState(null);
  const [loadState, setLoadState] = useState('loading');
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadState('loading');
    setMatch(null);
    setError('');
    setErrorStatus(null);

    if (!userId) {
      setLoadState('error');
      setError('No match was selected.');
      setErrorStatus(404);
      return undefined;
    }

    getMatchByUserId(userId)
      .then((data) => {
        if (!active) return;
        setMatch(data);
        setLoadState('ready');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load this match.');
        setErrorStatus(err?.status || null);
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [userId, reloadTick, isAuthenticated]);

  const backAction = <BackButton label={backLabel} onClick={onBack} />;

  if (loadState === 'loading') {
    return (
      <div className="min-w-0">
        {backAction}
        <div aria-busy="true" className="mt-4">
          <span className="sr-only">Loading match details…</span>
          <Surface className="animate-pulse p-5 sm:p-6 lg:p-8">
            <div className="flex items-start gap-4">
              <div className="size-16 shrink-0 rounded-full bg-muted" />
              <div className="flex-1 space-y-2.5">
                <div className="h-8 w-56 max-w-full rounded bg-muted" />
                <div className="h-4 w-40 max-w-full rounded bg-muted" />
                <div className="h-5 w-28 rounded-full bg-muted" />
              </div>
              <div className="size-20 shrink-0 rounded-full bg-muted sm:size-28" />
            </div>
          </Surface>
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
            <Surface className="space-y-4 p-4 sm:p-6">
              <div className="h-7 w-52 rounded bg-muted" />
              <div className="h-20 rounded-inset bg-muted" />
              <div className="h-16 rounded bg-muted" />
              <div className="h-16 rounded bg-muted" />
              <div className="h-16 rounded bg-muted" />
            </Surface>
            <div className="space-y-6">
              <Surface className="h-44 p-4 sm:p-6" />
              <Surface className="h-56 p-4 sm:p-6" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadState === 'error' || !match) {
    const isAuthErr =
      errorStatus === 401 ||
      errorStatus === 403 ||
      /sign in|expired/i.test(String(error || ''));
    const isUnavailable = errorStatus === 404;
    const isExpiredSession = /expired|sign in again/i.test(String(error || ''));
    const title = isAuthErr
      ? isExpiredSession
        ? 'Please sign in again'
        : 'Sign in to view this match'
      : isUnavailable
        ? 'This match is no longer available'
        : 'Unable to load this match';

    return (
      <div className="min-w-0">
        {backAction}
        <Surface className="mx-auto mt-4 max-w-xl p-6 text-center sm:p-8">
          <div
            className={cn(
              'mx-auto grid size-12 place-items-center rounded-full',
              isAuthErr
                ? 'bg-primary-tint text-primary-text'
                : 'bg-destructive-soft text-destructive'
            )}
          >
            {isAuthErr ? (
              <LogIn aria-hidden="true" className="size-5" />
            ) : (
              <AlertCircle aria-hidden="true" className="size-5" />
            )}
          </div>
          <h1 className="type-page-title mt-3">
            {title}
          </h1>
          <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-6 text-muted-foreground">
            {error || 'This match could not be loaded.'}
          </p>
          <div className="mt-5 flex flex-col-reverse justify-center gap-2 sm:flex-row">
            {isAuthErr && onRequireLogin ? (
              <Button onClick={onRequireLogin} type="button">
                <LogIn aria-hidden="true" />
                {isExpiredSession ? 'Sign in again' : 'Sign in'}
              </Button>
            ) : !isUnavailable ? (
              <Button onClick={() => setReloadTick((tick) => tick + 1)} type="button">
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            ) : null}
          </div>
        </Surface>
      </div>
    );
  }

  const listings = Array.isArray(match.listings) ? match.listings.filter(Boolean) : [];
  const highlights = Array.isArray(match.highlights)
    ? match.highlights.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const warnings = Array.isArray(match.warnings)
    ? match.warnings.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const factors = Array.isArray(match.factors) ? match.factors.filter(Boolean) : [];

  const occupationText = formatOccupation(match.occupation);
  const subtitle = match.organization
    ? occupationText
      ? `${occupationText} at ${match.organization}`
      : match.organization
    : occupationText;

  const rawScore = Number(match.score);
  const hasScore =
    match.score !== null && match.score !== undefined && Number.isFinite(rawScore);
  const scoreDisplay = hasScore ? Math.round(rawScore) : null;
  const bandLabel = formatMatchBand(match.band);
  const bandVariant = BAND_BADGE_VARIANT[match.band] || 'muted';
  const BandIcon =
    match.band === 'GREAT' ? CheckCircle2 : match.band === 'GOOD' ? Check : Info;
  const factorCountLabel = `${factors.length} shared ${
    factors.length === 1 ? 'factor' : 'factors'
  }`;
  const strongCount = factors.filter((factor) => factor.tone === 'GOOD').length;
  const warningCount = factors.filter((factor) => factor.tone === 'WARNING').length;
  const neutralCount = factors.length - strongCount - warningCount;
  const name = match.name || 'Flatmate match';

  return (
    <div className="min-w-0">
      {backAction}

      <Surface className="mt-4 p-5 sm:p-6 lg:p-8">
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-full sm:ring-4 sm:ring-primary-tint/70">
            <InitialAvatar name={match.name} photoUrl={match.photoUrl} size="lg" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <h1 className="type-page-title break-words">
                {name}
                {match.age != null ? `, ${match.age}` : ''}
              </h1>
              {match.emailVerified ? <EmailVerifiedPill /> : null}
            </div>

            {subtitle ? (
              <p className="mt-1.5 break-words text-base leading-6 text-muted-foreground">
                {subtitle}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              {bandLabel ? (
                <Badge variant={bandVariant}>
                  <BandIcon aria-hidden="true" />
                  {bandLabel}
                </Badge>
              ) : null}
              {factors.length > 0 ? (
                <span className="text-sm text-muted-foreground">{factorCountLabel}</span>
              ) : null}
            </div>
          </div>

          <div className="shrink-0">
            <ScoreRing large score={hasScore ? rawScore : null} />
          </div>
        </div>
      </Surface>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)] lg:items-start">
        <Surface className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="type-section-title">Compatibility breakdown</h2>
              <p className="mt-1 text-sm leading-[1.55] text-muted-foreground">
                {scoreDisplay !== null
                  ? factors.length > 0
                    ? `${scoreDisplay}% overall compatibility across ${factorCountLabel}.`
                    : `${scoreDisplay}% overall compatibility.`
                  : 'Compatibility score unavailable.'}
              </p>
            </div>
          </div>

          {factors.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
              {strongCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-success-foreground">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {strongCount} strong {strongCount === 1 ? 'fit' : 'fits'}
                </span>
              ) : null}
              {neutralCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <MinusCircle className="size-4" aria-hidden="true" />
                  {neutralCount} neutral
                </span>
              ) : null}
              {warningCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-warning-foreground">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                  {warningCount} worth discussing
                </span>
              ) : null}
            </div>
          ) : null}

          {factors.length > 0 ? (
            <div className="mt-4 divide-y divide-line">
              {factors.map((factor, idx) => {
                const tone = FACTOR_TONE_STYLE[factor.tone] || FACTOR_TONE_STYLE.NEUTRAL;
                const ToneIcon = tone.Icon;
                const rawPct = Number(factor.percent);
                const hasPct =
                  factor.percent !== null &&
                  factor.percent !== undefined &&
                  Number.isFinite(rawPct);
                const displayPct = hasPct ? Math.round(rawPct) : null;
                const barPct = hasPct ? Math.max(0, Math.min(rawPct, 100)) : 0;
                const toneLabel = formatFactorTone(factor.tone);
                const factorLabel = factor.label || 'Shared factor';

                return (
                  <div
                    className="py-3.5 first:pt-0 last:pb-0"
                    key={`${factorLabel}-${idx}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="flex min-w-0 items-center gap-2 text-[0.9375rem] font-semibold text-foreground">
                        <ToneIcon
                          className={cn('size-4 shrink-0', tone.text)}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">{factorLabel}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        {toneLabel ? (
                          <span className={cn('text-sm font-medium', tone.text)}>
                            {toneLabel}
                          </span>
                        ) : null}
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {displayPct !== null ? `${displayPct}%` : '—'}
                        </span>
                      </span>
                    </div>

                    <div
                      aria-label={`${factorLabel} compatibility score`}
                      aria-valuemax={100}
                      aria-valuemin={0}
                      aria-valuenow={Math.round(barPct)}
                      aria-valuetext={
                        displayPct !== null
                          ? `${displayPct}%${toneLabel ? ` — ${toneLabel}` : ''}`
                          : 'Compatibility score unavailable'
                      }
                      className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line/70"
                      role="progressbar"
                    >
                      <div
                        className={cn(
                          'match-factor-bar h-full rounded-full transition-[width] duration-300',
                          tone.bar
                        )}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>

                    {factor.reason ? (
                      <p className="mt-1.5 text-sm leading-[1.55] text-muted-foreground">
                        {factor.reason}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 rounded-inset bg-inset p-4 text-sm leading-[1.55] text-muted-foreground">
              No shared factor details are available for this match yet.
            </p>
          )}

          <p className="mt-4 flex items-start gap-2 rounded-inset bg-inset p-3 text-sm leading-[1.55] text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Scores use the habits you both shared. Deal-breakers and gender preferences are
              applied before ranking. Commute compatibility uses straight-line distances when
              both people save a college or workplace location and is skipped otherwise.
            </span>
          </p>
        </Surface>

        <div className="min-w-0 space-y-6">
          <Surface className="p-4 sm:p-6">
            <h2 className="type-section-title">What stands out</h2>

            {highlights.length > 0 || warnings.length > 0 ? (
              <div className="mt-4 space-y-3">
                {highlights.length > 0 ? (
                  <div className="rounded-inset border-l-[3px] border-success-foreground/50 bg-success/35 p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-success-foreground">
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Why you fit
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {highlights.map((reason, index) => (
                        <li
                          className="flex gap-2 text-sm leading-[1.55] text-foreground"
                          key={`${reason}-${index}`}
                        >
                          <CheckCircle2
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-success-foreground"
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {warnings.length > 0 ? (
                  <div className="rounded-inset border-l-[3px] border-warning-foreground/60 bg-warning/60 p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-warning-foreground">
                      <AlertTriangle className="size-4" aria-hidden="true" />
                      Worth discussing
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {warnings.map((warning, index) => (
                        <li
                          className="flex gap-2 text-sm leading-[1.55] text-foreground"
                          key={`${warning}-${index}`}
                        >
                          <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-warning-foreground"
                          />
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 rounded-inset bg-inset p-4 text-sm leading-[1.55] text-muted-foreground">
                No highlights or warnings were included for this match.
              </p>
            )}
          </Surface>

          <Surface className="p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="type-section-title">Rooms from this host</h2>
              {listings.length > 1 ? (
                <span className="text-sm text-muted-foreground">
                  {listings.length} rooms fit your budget
                </span>
              ) : null}
            </div>

            {listings.length > 0 ? (
              <div className="mt-3 divide-y divide-line rounded-inset bg-inset px-3.5 sm:px-4">
                {listings.map((listing, index) => {
                  const rentText =
                    listing.rentPerPerson !== null && listing.rentPerPerson !== undefined
                      ? formatIndianPrice(listing.rentPerPerson)
                      : '';
                  const availability = listing.availableFrom
                    ? `Available ${formatDate(listing.availableFrom)}`
                    : 'Availability not set';
                  const listingDistanceKm =
                    listing.distanceKm != null && Number.isFinite(Number(listing.distanceKm))
                      ? Number(listing.distanceKm)
                      : null;
                  const distanceOrigin = workLocation?.label
                    ? `from ${workLocation.label}`
                    : 'from your search area';
                  const places = [
                    availability,
                    listing.spotsAvailable != null
                      ? formatSpots(listing.spotsAvailable)
                      : null,
                    listingDistanceKm !== null
                      ? `${formatDistanceKm(listingDistanceKm)} straight-line ${distanceOrigin}`
                      : null,
                  ].filter(Boolean);

                  return (
                    <div
                      className="py-3.5 first:pt-4 last:pb-4"
                      key={listing.id || `${listing.title}-${index}`}
                    >
                      <div className="flex gap-3">
                        <RoomThumb listing={listing} />
                        <div className="min-w-0 flex-1">
                          {listing.locality || listing.roomType ? (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                              {listing.locality ? (
                                <span className="flex min-w-0 items-center gap-1.5">
                                  <MapPin
                                    aria-hidden="true"
                                    className="size-3.5 shrink-0 text-primary-text"
                                  />
                                  <span className="min-w-0 break-words">{listing.locality}</span>
                                </span>
                              ) : null}
                              {listing.roomType ? (
                                <span>{formatRoomType(listing.roomType)}</span>
                              ) : null}
                            </div>
                          ) : null}

                          <p className="mt-1 break-words text-sm font-semibold leading-[1.45] text-foreground">
                            {listing.title || 'Room from this host'}
                          </p>

                          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1">
                            <span className="type-price text-lg leading-6 text-foreground">
                              {rentText || 'Rent not set'}
                            </span>
                            {rentText ? (
                              <span className="text-sm text-muted-foreground">
                                /month per person
                              </span>
                            ) : null}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm leading-[1.5] text-muted-foreground">
                            {places.map((place) => (
                              <span key={place}>{place}</span>
                            ))}
                          </div>

                          {listing.id && onViewRoom ? (
                            <Button
                              className="mt-3 min-h-[44px] w-full sm:w-auto"
                              onClick={() => onViewRoom(listing.id)}
                              type="button"
                              variant="outline"
                            >
                              View room <ArrowRight aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 rounded-inset bg-inset p-4 text-sm leading-[1.55] text-muted-foreground">
                No rooms from this host are available for your budget right now.
              </p>
            )}
          </Surface>
        </div>
      </div>
    </div>
  );
}
