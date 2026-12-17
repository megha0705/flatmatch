import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Check,
  Home,
  MapPin,
  Navigation,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import {
  capitalizeWords,
  formatDate,
  formatFurnishing,
  formatIndianPrice,
  formatRoomType,
  formatSpots,
} from '../../utils/formatters';
import { formatDistanceKm, haversineDistanceKm } from '../../utils/geo';

export function EmailVerifiedPill() {
  return (
    <Badge
      variant="outline"
      className="border-success-foreground/25 bg-success/40 text-success-foreground"
    >
      <BadgeCheck aria-hidden="true" />
      Email verified
    </Badge>
  );
}

export function InitialAvatar({ name = '', photoUrl = null, size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const sizeClass =
    size === 'lg'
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
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-full object-cover border border-border bg-muted ${sizeClass}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary uppercase ${sizeClass}`}
    >
      {initial}
    </div>
  );
}

export function ScoreRing({ score, compact = false }) {
  const clamped = Math.max(0, Math.min(Number(score) || 0, 100));
  return (
    <div
      aria-label={`${clamped}% compatible`}
      className={`match-ring ${compact ? 'match-ring-compact' : ''}`}
      role="img"
      style={{ '--score-angle': `${clamped * 3.6}deg` }}
    >
      <span className="font-bold text-foreground">{clamped}</span>
      <span className="text-[10px] font-medium text-muted-foreground">match</span>
    </div>
  );
}

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 grid grid-cols-1 gap-4 sm:mb-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="break-words font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SectionHeading({ title, action }) {
  return (
    <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="min-w-0 text-lg font-semibold text-foreground sm:text-xl">{title}</h2>
      {action}
    </div>
  );
}

export function Surface({ children, className = '' }) {
  return (
    <Card className={`rounded-lg border-border/80 bg-card shadow-sm ${className}`}>
      {children}
    </Card>
  );
}

export function StatBlock({ value, label, icon: Icon }) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-l-2 border-primary/30 pl-4">
      <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
        <Icon aria-hidden="true" className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold text-foreground">{value}</p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export function ListingStatusBadge({ status }) {
  if (status === 'ACTIVE') {
    return (
      <Badge
        variant="outline"
        className="border-success-foreground/25 bg-success/40 text-success-foreground"
      >
        Open
      </Badge>
    );
  }
  if (status === 'FILLED') {
    return (
      <Badge variant="outline" className="bg-muted text-muted-foreground">
        Filled
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="bg-accent/50 text-accent-foreground">
      Paused
    </Badge>
  );
}

export function ListingCard({ listing, workLocation = null, onViewListing }) {
  const [photoError, setPhotoError] = useState(false);
  const firstPhoto = listing.photos?.[0]?.url || null;
  const isOwnerVerified = Boolean(listing.owner?.emailVerified);
  const distKm =
    listing.distanceKm != null
      ? Number(listing.distanceKm)
      : workLocation && listing.lat != null && listing.lng != null
        ? haversineDistanceKm(listing.lat, listing.lng, workLocation.lat, workLocation.lng)
        : null;
  const distLabel = distKm !== null ? formatDistanceKm(distKm) : '';
  const distContext =
    listing.distanceKm != null
      ? 'from your search location'
      : workLocation
        ? `from ${workLocation.label}`
        : '';

  return (
    <Surface className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-muted">
        {firstPhoto && !photoError ? (
          <img
            alt={listing.title || `${formatRoomType(listing.roomType)} in ${listing.locality}`}
            className="h-full w-full object-cover"
            loading="lazy"
            src={firstPhoto}
            onError={() => setPhotoError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-muted/70 text-muted-foreground">
            <Home className="size-8 opacity-60" aria-hidden="true" />
            <span className="text-xs font-medium">No photo added</span>
          </div>
        )}
        <Badge
          className="absolute left-3 top-3 border-0 bg-background/95 text-foreground shadow-sm"
          variant="outline"
        >
          <BedDouble aria-hidden="true" />
          {formatRoomType(listing.roomType)}
        </Badge>
        {listing.spotsAvailable != null && (
          <Badge
            className="absolute right-3 top-3 border-0 bg-card/95 text-success-foreground shadow-sm"
            variant="outline"
          >
            {formatSpots(listing.spotsAvailable)}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {listing.locality}, {capitalizeWords(listing.city)}
          </span>
          {isOwnerVerified ? <EmailVerifiedPill /> : null}
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-base font-semibold leading-snug text-foreground sm:text-lg">
          {listing.title}
        </h3>

        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
          {listing.availableFrom ? `Available ${formatDate(listing.availableFrom)}` : 'Available now'}
          {listing.furnishing ? ` · ${formatFurnishing(listing.furnishing)}` : ''}
        </p>

        {distLabel ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-success-foreground">
            <Navigation className="size-3" aria-hidden="true" />
            <span>
              ~{distLabel} {distContext}
            </span>
          </p>
        ) : null}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4 mt-4">
          <p className="min-w-0 text-xl font-bold text-foreground">
            {formatIndianPrice(listing.rentPerPerson)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">/ month</span>
          </p>
          <Button
            className="min-h-[44px] shrink-0 rounded-lg"
            onClick={() => onViewListing && onViewListing(listing.id)}
            size="sm"
            variant="outline"
          >
            View room <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </div>
    </Surface>
  );
}

export function ChoiceGroup({ label, value, options, onChange, headerAction = null }) {
  return (
    <fieldset className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-semibold text-foreground">{label}</legend>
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
              className={`min-h-[44px] rounded-full px-3.5 text-xs sm:text-sm ${
                selected ? 'border-primary/40 ring-1 ring-primary/30' : ''
              }`}
              onClick={() => onChange(optValue)}
              type="button"
              variant={selected ? 'secondary' : 'outline'}
            >
              {selected ? <Check aria-hidden="true" className="size-3.5" /> : null}
              {optLabel}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}
