import React, { useState } from 'react';
import {
  Armchair,
  ArrowLeft,
  BadgeCheck,
  BedDouble,
  CalendarDays,
  Check,
  Home,
  MapPin,
  Navigation,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { cn } from '../../utils/cn';
import {
  formatCity,
  formatDate,
  formatFurnishing,
  formatIndianPrice,
  formatRoomType,
  formatSpots,
} from '../../utils/formatters';
import { formatDistanceKm, haversineDistanceKm } from '../../utils/geo';

export function EmailVerifiedPill({ className = '' }) {
  return (
    <Badge
      variant="success"
      className={className}
      title="This person has confirmed they own this email address."
    >
      <BadgeCheck aria-hidden="true" />
      Email verified
    </Badge>
  );
}

export function InitialAvatar({ name = '', photoUrl = null, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const sizeClass =
    size === 'xl'
      ? 'size-20 text-2xl sm:size-24 sm:text-3xl'
      : size === 'lg'
        ? 'size-16 text-xl'
        : size === 'sm'
          ? 'size-9 text-sm'
          : 'size-12 text-base';
  const initial = (name?.trim()?.[0] || 'U').toUpperCase();

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name || 'Profile avatar'}
        loading="lazy"
        decoding="async"
        onError={() => setImgError(true)}
        className={cn(
          'shrink-0 rounded-full border border-line bg-inset object-cover',
          sizeClass
        )}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full border border-primary-tint-strong bg-primary-tint font-display font-semibold text-primary-text',
        sizeClass
      )}
    >
      {initial}
    </div>
  );
}

export function ScoreRing({ score, compact = false, large = false }) {
  const numeric = Number(score);
  const hasScore = score !== null && score !== undefined && Number.isFinite(numeric);
  const display = hasScore ? Math.round(numeric) : null;
  const clamped = hasScore ? Math.max(0, Math.min(numeric, 100)) : 0;
  return (
    <div
      aria-label={hasScore ? `${display}% compatible` : 'Compatibility score unavailable'}
      className={cn(
        'match-ring',
        compact && 'match-ring-compact',
        large && 'match-ring-large',
        !hasScore && 'match-ring-empty'
      )}
      role="img"
      style={{ '--score-angle': `${clamped * 3.6}deg` }}
    >
      <span className="font-display font-bold tabular-nums text-foreground">
        {hasScore ? display : '—'}
      </span>
      <span className="text-[10px] font-medium text-muted-foreground">
        {hasScore ? 'match' : 'no score'}
      </span>
    </div>
  );
}

export function BackButton({ label = 'Back', onClick, className = '' }) {
  return (
    <Button
      className={cn(
        '-ml-2 min-h-[44px] gap-1.5 px-2 text-sm font-semibold',
        className
      )}
      onClick={onClick}
      type="button"
      variant="ghost"
    >
      <ArrowLeft aria-hidden="true" />
      {label}
    </Button>
  );
}

export function PageHeading({ title, description, action }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:mb-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <div className="min-w-0">
        <h1 className="type-page-title break-words">{title}</h1>
        {description ? (
          <p className="type-lead mt-2 max-w-[58ch] text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0 sm:pb-0.5">{action}</div> : null}
    </div>
  );
}

export function SectionHeading({ title, action }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:mb-4">
      <h2 className="type-section-title min-w-0">{title}</h2>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Surface({ children, className = '', ...props }) {
  return (
    <Card className={cn('min-w-0', className)} {...props}>
      {children}
    </Card>
  );
}

export function StatBlock({ value, label, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-inset bg-inset text-primary-text">
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="type-price text-2xl leading-7 text-foreground">{value}</p>
        <p className="truncate text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export function ListingStatusBadge({ status }) {
  if (status === 'ACTIVE') {
    return <Badge variant="success">Open</Badge>;
  }
  if (status === 'FILLED') {
    return <Badge variant="muted">Filled</Badge>;
  }
  return <Badge variant="warning">Paused</Badge>;
}

export function ListingCard({
  listing,
  workLocation = null,
  onViewListing,
  distanceContext = null,
  className = '',
}) {
  const [photoError, setPhotoError] = useState(false);
  const photos = Array.isArray(listing.photos) ? listing.photos.filter(Boolean) : [];
  const firstPhoto = photos[0]?.url || null;
  const isOwnerVerified = Boolean(listing.owner?.emailVerified);
  const roomTypeLabel = formatRoomType(listing.roomType);
  const furnishingLabel = listing.furnishing ? formatFurnishing(listing.furnishing) : '';
  const availableLabel = listing.availableFrom ? formatDate(listing.availableFrom) : '';
  const rentLabel =
    listing.rentPerPerson !== null && listing.rentPerPerson !== undefined
      ? formatIndianPrice(listing.rentPerPerson)
      : '';
  const amenities = Array.isArray(listing.amenities)
    ? listing.amenities.filter((item) => typeof item === 'string' && item.trim())
    : [];
  const shownAmenities = amenities.slice(0, 3);
  const remainingAmenities = amenities.length - shownAmenities.length;

  const hasWorkAnchor =
    workLocation?.lat != null &&
    workLocation?.lng != null &&
    Number.isFinite(Number(workLocation.lat)) &&
    Number.isFinite(Number(workLocation.lng));
  const listingCommuteKm =
    listing.commuteDistanceKm != null && Number.isFinite(Number(listing.commuteDistanceKm))
      ? Number(listing.commuteDistanceKm)
      : null;
  const computedCommuteKm =
    listingCommuteKm == null &&
    hasWorkAnchor &&
    listing.lat != null &&
    listing.lng != null
      ? haversineDistanceKm(
          listing.lat,
          listing.lng,
          Number(workLocation.lat),
          Number(workLocation.lng)
        )
      : null;
  const commuteKm =
    listingCommuteKm != null
      ? listingCommuteKm
      : computedCommuteKm != null && Number.isFinite(Number(computedCommuteKm))
        ? Number(computedCommuteKm)
        : null;
  const searchDistanceKm =
    !hasWorkAnchor &&
    listing.distanceKm != null &&
    Number.isFinite(Number(listing.distanceKm))
      ? Number(listing.distanceKm)
      : null;
  const distKm = commuteKm != null ? commuteKm : searchDistanceKm;
  const distLabel = distKm !== null && Number.isFinite(distKm) ? formatDistanceKm(distKm) : '';
  const distContext =
    commuteKm != null
      ? workLocation?.label
        ? `from ${workLocation.label}`
        : 'from your commute location'
      : distanceContext || 'from your search area';

  return (
    <Surface
      className={cn(
        'flex min-w-0 flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 ease-out hover:border-line-strong hover:shadow-elevation-hover',
        className
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-inset">
        {firstPhoto && !photoError ? (
          <img
            alt={listing.title || `${roomTypeLabel || 'Room'} in ${listing.locality || ''}`}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
            src={firstPhoto}
            onError={() => setPhotoError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-inset text-muted-foreground">
            <Home className="size-9 opacity-60" aria-hidden="true" />
            <span className="text-sm font-medium">No photo added</span>
          </div>
        )}
        {roomTypeLabel ? (
          <Badge
            variant="outline"
            className="absolute left-3 top-3 border-line bg-card/95 text-foreground shadow-elevation"
          >
            <BedDouble aria-hidden="true" />
            {roomTypeLabel}
          </Badge>
        ) : null}
        {listing.spotsAvailable != null ? (
          <Badge variant="success" className="absolute right-3 top-3 shadow-elevation">
            {formatSpots(listing.spotsAvailable)}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground">
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
          <span className="min-w-0 break-words">
            {[listing.locality, formatCity(listing.city)].filter(Boolean).join(', ')}
          </span>
          {isOwnerVerified ? <EmailVerifiedPill /> : null}
        </div>

        {distLabel ? (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Navigation aria-hidden="true" className="size-3.5 shrink-0 text-primary-text" />
            <span className="min-w-0 truncate">
              {distLabel} straight-line {distContext}
            </span>
          </p>
        ) : null}

        <h3 className="type-card-title mt-2.5 line-clamp-2 break-words text-foreground">
          {listing.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
          {furnishingLabel ? (
            <p className="flex min-w-0 items-center gap-1.5">
              <Armchair aria-hidden="true" className="size-4 shrink-0" />
              <span>{furnishingLabel}</span>
            </p>
          ) : null}
          <p className="flex min-w-0 items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
            <span>
              {availableLabel ? `Available ${availableLabel}` : 'Availability not set'}
            </span>
          </p>
        </div>

        {shownAmenities.length > 0 ? (
          <p className="mt-2.5 line-clamp-2 text-sm leading-[1.55] text-muted-foreground">
            {shownAmenities.join(', ')}
            {remainingAmenities > 0 ? ` +${remainingAmenities} more` : ''}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-line pt-4">
            <p className="min-w-0">
              <span className="type-price block text-[1.375rem] leading-7 text-foreground sm:text-2xl">
                {rentLabel || 'Rent not set'}
              </span>
              <span className="mt-0.5 block text-sm font-medium text-muted-foreground">
                {rentLabel ? 'per month' : 'Monthly rent'}
              </span>
            </p>
            <Button
              className="shrink-0"
              onClick={() => onViewListing && onViewListing(listing.id)}
              variant="outline"
            >
              View room
            </Button>
          </div>
        </div>
      </div>
    </Surface>
  );
}

export function ChoiceGroup({ label, value, options, onChange, headerAction = null }) {
  return (
    <fieldset className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-[0.9375rem] font-semibold leading-5 text-foreground">
          {label}
        </legend>
        {headerAction}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const optValue = typeof option === 'object' ? option.value : option;
          const optLabel = typeof option === 'object' ? option.label : option;
          const selected = value === optValue;

          return (
            <Button
              key={optValue}
              aria-pressed={selected}
              className={cn(
                'min-h-[44px] rounded-full px-3.5 text-sm',
                selected
                  ? 'border-primary bg-primary-tint text-primary-text shadow-none hover:border-primary hover:bg-primary-tint active:bg-primary-tint-strong'
                  : 'border-line-strong bg-card text-muted-foreground hover:border-[#C9B9AA] hover:bg-inset hover:text-foreground'
              )}
              onClick={() => onChange(optValue)}
              type="button"
              variant="outline"
            >
              {selected ? <Check aria-hidden="true" className="size-4" /> : null}
              {optLabel}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}
