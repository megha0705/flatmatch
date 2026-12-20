import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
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

const BAND_BADGE_CLASS = {
  GREAT: 'border-success-foreground/25 bg-success/40 text-success-foreground',
  GOOD: 'border-primary/25 bg-primary/10 text-primary',
  POSSIBLE: 'border-border bg-accent/60 text-accent-foreground',
};

const FACTOR_TONE_STYLE = {
  GOOD: {
    badge: 'border-success-foreground/25 bg-success/40 text-success-foreground',
    bar: 'bg-success-foreground',
    Icon: CheckCircle2,
  },
  NEUTRAL: {
    badge: 'border-border bg-muted text-muted-foreground',
    bar: 'bg-muted-foreground',
    Icon: MinusCircle,
  },
  WARNING: {
    badge: 'border-amber-500/30 bg-amber-500/10 text-amber-800',
    bar: 'bg-amber-600',
    Icon: AlertTriangle,
  },
};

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
  const highlights = Array.isArray(match.highlights) ? match.highlights.slice(0, 3) : [];
  const warnings = Array.isArray(match.warnings) ? match.warnings : [];
  const factors = Array.isArray(match.factors) ? match.factors : [];

  const occupationText = formatOccupation(match.occupation);
  const subtitle = match.organization
    ? `${occupationText} at ${match.organization}`
    : occupationText;

  const handleToggleExpand = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && onExpandMatch) {
      onExpandMatch(match.userId);
    }
  };

  return (
    <Surface className="flex flex-col overflow-hidden">
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div
          className={cn(
            'pb-5',
            wide && 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-start lg:gap-8'
          )}
        >
          <div className="min-w-0">
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
              <InitialAvatar name={match.name} photoUrl={match.photoUrl} size="md" />
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h3 className="max-w-full truncate text-base font-semibold text-foreground">
                    {match.name}
                    {match.age != null ? `, ${match.age}` : ''}
                  </h3>
                  {match.emailVerified ? <EmailVerifiedPill /> : null}
                </div>
                {subtitle ? (
                  <p className="mt-1 truncate text-sm text-muted-foreground">{subtitle}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className={BAND_BADGE_CLASS[match.band] || BAND_BADGE_CLASS.POSSIBLE}
                  >
                    {formatMatchBand(match.band)}
                  </Badge>
                  {primaryListing ? (
                    <span className="text-xs text-muted-foreground">
                      From {formatIndianPrice(primaryListing.rentPerPerson)}/mo
                    </span>
                  ) : null}
                </div>
              </div>
              <ScoreRing score={match.score} compact />
            </div>

            {(highlights.length > 0 || warnings.length > 0) ? (
              <div
                className="mt-4 flex flex-wrap gap-2"
                aria-label="Compatibility highlights and warnings"
              >
                {highlights.map((reason) => (
                  <Badge
                    key={reason}
                    variant="outline"
                    className="border-success-foreground/25 bg-success/35 text-success-foreground"
                  >
                    <Check aria-hidden="true" />
                    {reason}
                  </Badge>
                ))}
                {warnings.map((warning) => (
                  <Badge
                    key={warning}
                    variant="outline"
                    className="border-amber-500/30 bg-amber-500/10 text-amber-900"
                  >
                    <AlertTriangle aria-hidden="true" />
                    {warning}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          {primaryListing ? (
            <div
              className={cn(
                'mt-5 rounded-lg border border-border bg-background/70 p-3.5',
                wide && 'lg:mt-0'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0 text-primary-text" aria-hidden="true" />
                    <span className="truncate">{primaryListing.locality}</span>
                    <span>·</span>
                    <span>{formatRoomType(primaryListing.roomType)}</span>
                  </p>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-foreground">
                    {primaryListing.title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatIndianPrice(primaryListing.rentPerPerson)}/mo
                    {primaryListing.distanceKm != null
                      ? ` · ~${formatDistanceKm(primaryListing.distanceKm)} away`
                      : ''}
                    {primaryListing.availableFrom
                      ? ` · Available ${formatDate(primaryListing.availableFrom)}`
                      : ''}
                    {primaryListing.spotsAvailable != null
                      ? ` · ${formatSpots(primaryListing.spotsAvailable)}`
                      : ''}
                  </p>
                </div>
                {primaryListing.photoUrl ? (
                  <img
                    src={primaryListing.photoUrl}
                    alt={primaryListing.title}
                    loading="lazy"
                    className="size-14 shrink-0 rounded-md object-cover border border-border"
                  />
                ) : null}
              </div>

              {extraListings.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-2.5">
                  {extraListings.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => onViewRoom && onViewRoom(room.id)}
                      className="min-h-[36px] rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary/50"
                    >
                      {room.title} · {formatIndianPrice(room.rentPerPerson)}/mo
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={expanded}
            onClick={handleToggleExpand}
            className="min-h-[44px] rounded-lg"
          >
            <span>See why</span>
            {expanded ? (
              <ChevronUp aria-hidden="true" className="size-4" />
            ) : (
              <ChevronDown aria-hidden="true" className="size-4" />
            )}
          </Button>

          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-start">
            {primaryListing ? (
              <Button
                type="button"
                size="sm"
                className="min-h-[44px] rounded-lg"
                onClick={() => onViewRoom && onViewRoom(primaryListing.id)}
              >
                View room <ArrowRight aria-hidden="true" />
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled
              aria-disabled="true"
              aria-label="Connect (coming soon)"
              title="Room requests and messaging are coming soon"
              className="min-h-[44px] rounded-lg opacity-75"
            >
              <MessageCircle aria-hidden="true" />
              Connect (soon)
            </Button>
          </div>
        </div>
      </div>

      {expanded ? (
        <div className="border-t border-border bg-muted/40 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Compatibility breakdown
            </h4>
            {refreshingMatch ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Refreshing...
              </span>
            ) : null}
          </div>

          {matchRefreshNotice ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{matchRefreshNotice}</span>
            </div>
          ) : null}

          {factors.length > 0 ? (
            <div className="grid gap-3">
              {factors.map((factor, idx) => {
                const tone = FACTOR_TONE_STYLE[factor.tone] || FACTOR_TONE_STYLE.NEUTRAL;
                const ToneIcon = tone.Icon;
                const pct = Math.max(0, Math.min(100, Number(factor.percent) || 0));

                return (
                  <div
                    key={`${factor.label}-${idx}`}
                    className="rounded-lg border border-border bg-card p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{factor.label}</span>
                      <Badge variant="outline" className={tone.badge}>
                        <ToneIcon aria-hidden="true" />
                        <span>{formatFactorTone(factor.tone)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pct}%</span>
                      </Badge>
                    </div>
                    <div
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${factor.label} compatibility score`}
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-xs leading-5 text-muted-foreground">{factor.reason}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              No shared factor details available for this match yet.
            </p>
          )}

          <p className="flex items-start gap-2 rounded-lg border border-border bg-card/80 p-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Scores compare the habits you both shared. Deal-breakers and gender preferences are applied by the server before ranking.
            </span>
          </p>
        </div>
      ) : null}
    </Surface>
  );
}
