import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  Info,
  Loader2,
  MapPin,
  MinusCircle,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  formatDate,
  formatFactorTone,
  formatIndianPrice,
  formatMatchBand,
  formatOccupation,
  formatRoomType,
  formatSpots,
} from '../../utils/formatters';
import { EmailVerifiedPill, InitialAvatar, ScoreRing, Surface } from '../common/SharedUI';
import { formatDistanceKm } from '../../utils/geo';
import { cn } from '../../utils/cn';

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
  const className =
    'size-20 shrink-0 rounded-inset border border-line object-cover sm:size-24';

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
      src={listing.photoUrl}
      alt={listing.title ? `Photo of ${listing.title}` : 'Room photo'}
      loading="lazy"
      decoding="async"
      onError={() => setPhotoError(true)}
      className={className}
    />
  );
}

export default function RoomieMatchCard({
  match,
  onViewRoom,
  onExpandMatch,
  refreshingMatch = false,
  matchRefreshNotice = '',
  wide = false,
}) {
  const [expanded, setExpanded] = useState(false);

  const listings = Array.isArray(match.listings) ? match.listings : [];
  const primaryListing = listings[0] || null;
  const extraListings = listings.slice(1);
  const highlights = Array.isArray(match.highlights) ? match.highlights : [];
  const warnings = Array.isArray(match.warnings) ? match.warnings : [];
  const factors = Array.isArray(match.factors) ? match.factors : [];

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
  const panelId = `match-why-${match.userId || 'match'}`;

  const handleToggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && onExpandMatch) {
      onExpandMatch(match.userId);
    }
  };

  return (
    <Surface
      data-match-expanded={expanded ? 'true' : 'false'}
      className="flex min-w-0 flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 ease-out hover:border-line-strong hover:shadow-elevation-hover"
    >
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div
          className={cn(
            wide && 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-start lg:gap-8'
          )}
        >
          <div className="min-w-0">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="shrink-0 rounded-full sm:ring-4 sm:ring-primary-tint/70">
                <InitialAvatar name={match.name} photoUrl={match.photoUrl} size="lg" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="type-card-title break-words text-foreground">
                    {match.name}
                    {match.age != null ? `, ${match.age}` : ''}
                  </h3>
                  {match.emailVerified ? <EmailVerifiedPill /> : null}
                </div>

                {subtitle ? (
                  <p className="mt-1 break-words text-sm leading-[1.5] text-muted-foreground">
                    {subtitle}
                  </p>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
                  {bandLabel ? (
                    <Badge variant={bandVariant}>
                      <BandIcon aria-hidden="true" />
                      {bandLabel}
                    </Badge>
                  ) : null}
                  {factors.length > 0 ? (
                    <span className="text-xs text-muted-foreground">{factorCountLabel}</span>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0">
                <ScoreRing score={hasScore ? rawScore : null} />
              </div>
            </div>

            {highlights.length > 0 || warnings.length > 0 ? (
              <div className="mt-4 space-y-2.5">
                {highlights.length > 0 ? (
                  <div className="rounded-inset border-l-[3px] border-success-foreground/50 bg-success/35 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-success-foreground">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Why you fit
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {highlights.map((reason) => (
                        <li
                          key={reason}
                          className="flex gap-2 text-sm leading-[1.5] text-foreground"
                        >
                          <CheckCircle2
                            className="mt-0.5 size-4 shrink-0 text-success-foreground"
                            aria-hidden="true"
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {warnings.length > 0 ? (
                  <div className="rounded-inset border-l-[3px] border-warning-foreground/60 bg-warning/60 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-warning-foreground">
                      <AlertTriangle className="size-3.5" aria-hidden="true" />
                      Worth discussing
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {warnings.map((warning) => (
                        <li
                          key={warning}
                          className="flex gap-2 text-sm leading-[1.5] text-foreground"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-warning-foreground"
                          />
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className={cn('mt-5', wide && 'lg:mt-0')}>
            {primaryListing ? (
              <div className="rounded-inset bg-inset p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Home className="size-4 text-primary-text" aria-hidden="true" />
                    Room from this host
                  </p>
                  {listings.length > 1 ? (
                    <span className="text-xs text-muted-foreground">
                      {listings.length} rooms fit your budget
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex gap-3">
                  <RoomThumb listing={primaryListing} />

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                      <MapPin
                        className="size-3.5 shrink-0 text-primary-text"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">{primaryListing.locality}</span>
                      {primaryListing.roomType ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatRoomType(primaryListing.roomType)}</span>
                        </>
                      ) : null}
                    </p>

                    <p className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-foreground">
                      {primaryListing.title}
                    </p>

                    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1">
                      <span className="type-price text-lg text-foreground">
                        {primaryListing.rentPerPerson != null
                          ? formatIndianPrice(primaryListing.rentPerPerson)
                          : 'Rent not set'}
                      </span>
                      {primaryListing.rentPerPerson != null ? (
                        <span className="text-xs text-muted-foreground">
                          /month per person
                        </span>
                      ) : null}
                    </p>

                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                      <span>
                        {primaryListing.availableFrom
                          ? `Available ${formatDate(primaryListing.availableFrom)}`
                          : 'Availability not set'}
                      </span>
                      {primaryListing.spotsAvailable != null ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatSpots(primaryListing.spotsAvailable)}</span>
                        </>
                      ) : null}
                      {primaryListing.distanceKm != null ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>~{formatDistanceKm(primaryListing.distanceKm)} away</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </div>

                {extraListings.length > 0 ? (
                  <div className="mt-3 border-t border-line pt-2">
                    <p className="pt-1 text-xs font-medium text-muted-foreground">
                      More rooms from this host
                    </p>
                    <div className="mt-1 divide-y divide-line">
                      {extraListings.map((room) => (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => onViewRoom && onViewRoom(room.id)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-3 py-2 text-left transition-colors duration-150 hover:text-primary-text"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {room.title}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {[
                                formatRoomType(room.roomType),
                                room.rentPerPerson != null
                                  ? `${formatIndianPrice(room.rentPerPerson)}/mo`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </span>
                          <ArrowRight
                            className="size-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-inset bg-inset p-3.5 text-sm text-muted-foreground sm:p-4">
                No room details are available for this match right now.
              </div>
            )}
          </div>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={handleToggleExpand}
              className="min-h-[44px] w-full sm:w-auto"
            >
              {expanded ? 'Hide why' : 'See why they fit'}
              {expanded ? (
                <ChevronUp aria-hidden="true" />
              ) : (
                <ChevronDown aria-hidden="true" />
              )}
            </Button>

            {primaryListing ? (
              <Button
                type="button"
                className="min-h-[44px] w-full sm:w-auto"
                onClick={() => onViewRoom && onViewRoom(primaryListing.id)}
              >
                View room <ArrowRight aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {expanded ? (
        <div
          id={panelId}
          className="animate-fade-in border-t border-line bg-muted/30 p-4 motion-reduce:animate-none sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="type-card-title text-base">Why you match</h4>
              <p className="mt-0.5 text-sm leading-[1.45] text-muted-foreground">
                {scoreDisplay !== null
                  ? factors.length > 0
                    ? `${scoreDisplay}% overall compatibility across ${factorCountLabel}.`
                    : `${scoreDisplay}% overall compatibility.`
                  : 'Compatibility score unavailable.'}
              </p>
            </div>

            {refreshingMatch ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Refreshing details…
              </span>
            ) : null}
          </div>

          {factors.length > 0 ? (
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {strongCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-success-foreground">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {strongCount} strong {strongCount === 1 ? 'fit' : 'fits'}
                </span>
              ) : null}
              {neutralCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MinusCircle className="size-3.5" aria-hidden="true" />
                  {neutralCount} neutral
                </span>
              ) : null}
              {warningCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-warning-foreground">
                  <AlertTriangle className="size-3.5" aria-hidden="true" />
                  {warningCount} worth discussing
                </span>
              ) : null}
            </div>
          ) : null}

          {matchRefreshNotice ? (
            <div
              role="status"
              className="mt-2.5 flex items-start gap-2 rounded-inset bg-warning/60 p-2.5 text-sm text-warning-foreground"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{matchRefreshNotice}</span>
            </div>
          ) : null}

          {factors.length > 0 ? (
            <div className="mt-3 divide-y divide-line">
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

                return (
                  <div
                    key={`${factor.label}-${idx}`}
                    className="py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
                        <ToneIcon
                          className={cn('size-4 shrink-0', tone.text)}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">{factor.label}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        {toneLabel ? (
                          <span className={cn('text-xs font-medium', tone.text)}>
                            {toneLabel}
                          </span>
                        ) : null}
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          {displayPct !== null ? `${displayPct}%` : '—'}
                        </span>
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={Math.round(barPct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuetext={
                        displayPct !== null
                          ? `${displayPct}%${toneLabel ? ` — ${toneLabel}` : ''}`
                          : 'Compatibility score unavailable'
                      }
                      aria-label={`${factor.label} compatibility score`}
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line/70"
                    >
                      <div
                        className={cn(
                          'match-factor-bar h-full rounded-full transition-[width] duration-300',
                          tone.bar
                        )}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>

                    <p className="mt-1 text-sm leading-[1.45] text-muted-foreground">
                      {factor.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 rounded-inset bg-card/70 p-2.5 text-sm text-muted-foreground">
              No shared factor details are available for this match yet.
            </p>
          )}

          <p className="mt-3 flex items-start gap-2 rounded-inset bg-card/70 p-2.5 text-xs leading-[1.45] text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Scores use the habits you both shared. Deal-breakers and gender preferences are
              applied before ranking.
            </span>
          </p>
        </div>
      ) : null}
    </Surface>
  );
}
