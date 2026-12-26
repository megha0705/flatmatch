import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Home,
  Info,
  MapPin,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  formatDate,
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

function RoomThumb({ listing }) {
  const [photoError, setPhotoError] = React.useState(false);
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
  workLocation = null,
  onViewRoom,
  onOpenMatch,
  wide = false,
}) {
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
  const bandLabel = formatMatchBand(match.band);
  const bandVariant = BAND_BADGE_VARIANT[match.band] || 'muted';
  const BandIcon =
    match.band === 'GREAT' ? CheckCircle2 : match.band === 'GOOD' ? Check : Info;
  const factorCountLabel = `${factors.length} shared ${
    factors.length === 1 ? 'factor' : 'factors'
  }`;
  const commuteFactor = factors.find((factor) => factor?.key === 'commute');
  const commutePercentRaw = commuteFactor ? Number(commuteFactor.percent) : NaN;
  const commutePercent =
    commuteFactor &&
    commuteFactor.percent !== null &&
    commuteFactor.percent !== undefined &&
    Number.isFinite(commutePercentRaw)
      ? Math.round(commutePercentRaw)
      : null;
  const primaryDistanceKm =
    primaryListing?.distanceKm != null && Number.isFinite(Number(primaryListing.distanceKm))
      ? Number(primaryListing.distanceKm)
      : null;
  const primaryDistanceOrigin = workLocation?.label
    ? `from ${workLocation.label}`
    : 'from your search area';

  return (
    <Surface className="flex min-w-0 flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 ease-out hover:border-line-strong hover:shadow-elevation-hover">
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
                    <span className="text-sm text-muted-foreground">{factorCountLabel}</span>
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
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-success-foreground">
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
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-warning-foreground">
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

            {commuteFactor ? (
              <div className="mt-2.5 rounded-inset border border-line bg-card p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <MapPin className="size-3.5 shrink-0 text-primary-text" aria-hidden="true" />
                    Commute
                  </p>
                  {commutePercent !== null ? (
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {commutePercent}%
                    </span>
                  ) : null}
                </div>
                {commuteFactor.reason ? (
                  <p className="mt-1 text-sm leading-[1.5] text-muted-foreground">
                    {commuteFactor.reason}
                  </p>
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
                    <span className="text-sm text-muted-foreground">
                      {listings.length} rooms fit your budget
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex gap-3">
                  <RoomThumb listing={primaryListing} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <MapPin
                          className="size-3.5 shrink-0 text-primary-text"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">{primaryListing.locality}</span>
                      </span>
                      {primaryListing.roomType ? (
                        <span>{formatRoomType(primaryListing.roomType)}</span>
                      ) : null}
                    </div>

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
                        <span className="text-sm text-muted-foreground">
                          /month per person
                        </span>
                      ) : null}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                      <span>
                        {primaryListing.availableFrom
                          ? `Available ${formatDate(primaryListing.availableFrom)}`
                          : 'Availability not set'}
                      </span>
                      {primaryListing.spotsAvailable != null ? (
                        <span>{formatSpots(primaryListing.spotsAvailable)}</span>
                      ) : null}
                      {primaryDistanceKm !== null ? (
                        <span>
                          {formatDistanceKm(primaryDistanceKm)} straight-line{' '}
                          {primaryDistanceOrigin}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {extraListings.length > 0 ? (
                  <div className="mt-3 border-t border-line pt-2">
                    <p className="pt-1 text-sm font-medium text-muted-foreground">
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
                            <span className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-muted-foreground">
                              {room.roomType ? (
                                <span>{formatRoomType(room.roomType)}</span>
                              ) : null}
                              {room.rentPerPerson != null ? (
                                <span>{formatIndianPrice(room.rentPerPerson)}/mo</span>
                              ) : null}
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
              className="min-h-[44px] w-full sm:w-auto"
              onClick={() => onOpenMatch && onOpenMatch(match.userId)}
            >
              See details
            </Button>

            {primaryListing ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full sm:w-auto"
                onClick={() => onViewRoom && onViewRoom(primaryListing.id)}
              >
                View room
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Surface>
  );
}
