import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  LogIn,
  MapPin,
  MessageSquare,
  Navigation,
  RefreshCw,
  Send,
} from 'lucide-react';
import { reverseGeocode } from '../api/geocoding';
import { getListingById } from '../api/listings';
import { getOutgoingRequests, sendRequest } from '../api/requests';
import LeafletMap from '../components/common/LeafletMap';
import { InlineNotice } from '../components/common/Feedback';
import {
  BackButton,
  EmailVerifiedPill,
  InitialAvatar,
  ListingStatusBadge,
  Surface,
} from '../components/common/SharedUI';
import RequestStatusBadge from '../components/requests/RequestStatusBadge';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { cn } from '../utils/cn';
import {
  formatCity,
  formatDate,
  formatFlatmates,
  formatFurnishing,
  formatGenderAllowed,
  formatIndianPrice,
  formatRoomType,
  formatSpots,
} from '../utils/formatters';
import { formatDistanceKm, haversineDistanceKm } from '../utils/geo';

const GALLERY_BUTTON_CLASS =
  'absolute top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-card/95 text-foreground shadow-elevation backdrop-blur-sm transition-colors duration-150 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function DetailFact({ label, value }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-medium leading-[1.5] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold leading-[1.55] text-foreground">
        {value}
      </dd>
    </div>
  );
}

export default function RoomDetailsPage({
  listingId,
  workLocation = null,
  isAuthenticated = false,
  mode = null,
  onRequestSent,
  onBack,
  backLabel = 'Back',
  onRequireLogin,
}) {
  const [listing, setListing] = useState(null);
  const [loadState, setLoadState] = useState('loading');
  const [error, setError] = useState('');
  const [errorStatus, setErrorStatus] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState({});
  const [reverseAddress, setReverseAddress] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [myRequest, setMyRequest] = useState(null);
  const [requestStatusLoading, setRequestStatusLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadState('loading');
    setListing(null);
    setError('');
    setErrorStatus(null);
    setActivePhotoIdx(0);
    setFailedPhotoUrls({});
    setReverseAddress('');
    setRequestMessage('');
    setSendingRequest(false);
    setRequestError('');
    setMyRequest(null);
    setRequestStatusLoading(false);

    if (!listingId) {
      setLoadState('error');
      setError('No room listing was selected.');
      setErrorStatus(404);
      return undefined;
    }

    getListingById(listingId)
      .then((data) => {
        if (!active) return;
        setListing(data);
        setLoadState('ready');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load room details.');
        setErrorStatus(err?.status || null);
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [listingId, reloadTick, isAuthenticated]);

  useEffect(() => {
    if (
      loadState !== 'ready' ||
      !listing ||
      listing.lat == null ||
      listing.lng == null ||
      !Number.isFinite(Number(listing.lat)) ||
      !Number.isFinite(Number(listing.lng))
    ) {
      setReverseAddress('');
      return undefined;
    }

    let active = true;
    setReverseAddress('');
    reverseGeocode(Number(listing.lat), Number(listing.lng))
      .then((data) => {
        if (!active) return;
        const address = String(data?.displayName || '').trim();
        if (address) setReverseAddress(address);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [loadState, listing]);

  useEffect(() => {
    if (
      loadState !== 'ready' ||
      !listing ||
      !isAuthenticated ||
      mode !== 'NEED_ROOM' ||
      listing.ownedByMe
    ) {
      setMyRequest(null);
      setRequestStatusLoading(false);
      return undefined;
    }

    let active = true;
    setRequestStatusLoading(true);
    getOutgoingRequests(0, 50)
      .then((data) => {
        if (!active) return;
        const content = Array.isArray(data.content) ? data.content : [];
        const existing = content.find(
          (request) => request && request.listingId === listing.id
        );
        setMyRequest(existing || null);
      })
      .catch(() => {
        if (active) setMyRequest(null);
      })
      .finally(() => {
        if (active) setRequestStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadState, listing, isAuthenticated, mode]);

  const handleSendRequest = async (event) => {
    event.preventDefault();
    if (!listing || sendingRequest) return;
    setSendingRequest(true);
    setRequestError('');
    try {
      const created = await sendRequest(listing.id, requestMessage);
      setMyRequest(created);
      setRequestMessage('');
      if (onRequestSent) onRequestSent(created);
    } catch (err) {
      setRequestError(err?.message || 'Could not send your request.');
      if (err?.status === 409) {
        try {
          const data = await getOutgoingRequests(0, 50);
          const content = Array.isArray(data.content) ? data.content : [];
          const existing = content.find(
            (request) =>
              request && request.listingId === listing.id && request.status === 'PENDING'
          );
          if (existing) {
            setMyRequest(existing);
            setRequestError('');
          }
        } catch {
          // keep the original error visible
        }
      }
    } finally {
      setSendingRequest(false);
    }
  };

  const backAction = <BackButton label={backLabel} onClick={onBack} />;

  if (loadState === 'loading') {
    return (
      <div className="min-w-0">
        {backAction}
        <div aria-busy="true" className="mt-4">
          <span className="sr-only">Loading room details…</span>
          <Surface className="overflow-hidden p-0">
            <div className="h-64 animate-pulse bg-muted sm:h-[360px] lg:h-[460px]" />
            <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:p-8">
              <div className="space-y-5">
                <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                <div className="h-24 animate-pulse rounded-inset bg-muted" />
                <div className="h-32 animate-pulse rounded-inset bg-muted" />
              </div>
              <div className="space-y-4">
                <div className="h-44 animate-pulse rounded-inset bg-muted" />
                <div className="h-24 animate-pulse rounded-inset bg-muted" />
              </div>
            </div>
          </Surface>
        </div>
      </div>
    );
  }

  if (loadState === 'error' || !listing) {
    const isAuthErr =
      errorStatus === 401 ||
      errorStatus === 403 ||
      /sign in|expired/i.test(String(error || ''));
    const isUnavailable = errorStatus === 404;
    const isExpiredSession = /expired|sign in again/i.test(String(error || ''));
    const title = isAuthErr
      ? isExpiredSession
        ? 'Please sign in again'
        : 'Sign in to view room details'
      : isUnavailable
        ? 'This room is no longer available'
        : 'Unable to load room';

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
            {error || 'This room listing could not be loaded.'}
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

  const photos = Array.isArray(listing.photos)
    ? listing.photos.map((photo) => photo?.url).filter(Boolean)
    : [];
  const activeIdx = photos.length > 0 ? Math.min(activePhotoIdx, photos.length - 1) : 0;
  const activePhotoUrl = photos[activeIdx] || null;
  const activePhotoFailed = activePhotoUrl ? Boolean(failedPhotoUrls[activePhotoUrl]) : true;

  const nextPhoto = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const owner = listing.owner || null;
  const ownerName = owner?.name || '';
  const ownerPhotoUrl = owner?.photoUrl || null;
  const isOwnerVerified = Boolean(owner?.emailVerified || owner?.verified);

  const rentText =
    listing.rentPerPerson !== null && listing.rentPerPerson !== undefined
      ? formatIndianPrice(listing.rentPerPerson)
      : '';
  const depositText =
    listing.deposit !== null && listing.deposit !== undefined
      ? formatIndianPrice(listing.deposit)
      : 'Not specified';
  const roomTypeLabel = formatRoomType(listing.roomType) || 'Room';
  const furnishingText = formatFurnishing(listing.furnishing) || 'Not specified';
  const availabilityText = formatDate(listing.availableFrom) || 'Not specified';
  const spotsText =
    listing.spotsAvailable !== null && listing.spotsAvailable !== undefined
      ? formatSpots(listing.spotsAvailable)
      : 'Not specified';
  const flatmatesText =
    listing.currentFlatmates !== null && listing.currentFlatmates !== undefined
      ? formatFlatmates(listing.currentFlatmates)
      : 'Not specified';
  const genderText = formatGenderAllowed(listing.genderAllowed) || 'Not specified';
  const description = typeof listing.description === 'string' ? listing.description.trim() : '';
  const amenities = Array.isArray(listing.amenities)
    ? listing.amenities.filter((item) => typeof item === 'string' && item.trim())
    : [];

  const hasCoords =
    listing.lat != null &&
    listing.lng != null &&
    Number.isFinite(Number(listing.lat)) &&
    Number.isFinite(Number(listing.lng));
  const commuteDistanceKm =
    listing.commuteDistanceKm != null && Number.isFinite(Number(listing.commuteDistanceKm))
      ? Number(listing.commuteDistanceKm)
      : null;
  const hasWorkAnchor =
    workLocation?.lat != null &&
    workLocation?.lng != null &&
    Number.isFinite(Number(workLocation.lat)) &&
    Number.isFinite(Number(workLocation.lng));
  const computedCommuteKm =
    commuteDistanceKm == null &&
    hasWorkAnchor &&
    hasCoords &&
    Number.isFinite(Number(listing.lat)) &&
    Number.isFinite(Number(listing.lng))
      ? haversineDistanceKm(
          listing.lat,
          listing.lng,
          Number(workLocation.lat),
          Number(workLocation.lng)
        )
      : null;
  const resolvedCommuteKm =
    commuteDistanceKm != null
      ? commuteDistanceKm
      : computedCommuteKm != null && Number.isFinite(Number(computedCommuteKm))
        ? Number(computedCommuteKm)
        : null;
  const searchDistanceKm =
    !hasWorkAnchor &&
    listing.distanceKm != null &&
    Number.isFinite(Number(listing.distanceKm))
      ? Number(listing.distanceKm)
      : null;
  const distKm = resolvedCommuteKm != null ? resolvedCommuteKm : searchDistanceKm;
  const distLabel =
    distKm !== null && distKm !== undefined && Number.isFinite(Number(distKm))
      ? formatDistanceKm(distKm)
      : '';
  const distOrigin =
    resolvedCommuteKm != null
      ? workLocation?.label
        ? `from ${workLocation.label}`
        : 'from your commute location'
      : 'from your search area';
  const exactMapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${listing.lat},${listing.lng}`
    : '';
  const fallbackAddress = [listing.addressHint, listing.locality, formatCity(listing.city)]
    .filter(Boolean)
    .join(', ');
  const addressText =
    reverseAddress || fallbackAddress || (hasCoords ? 'Location shown on the map' : 'Location not specified');
  const locationLine = [listing.locality, formatCity(listing.city)].filter(Boolean).join(', ');
  const title = listing.title || 'Room details';
  const showStatusBadge = listing.status && listing.status !== 'ACTIVE';
  const isOwnListing = Boolean(listing.ownedByMe);
  const isSeeker = mode === 'NEED_ROOM';
  const isRequestable =
    listing.status === 'ACTIVE' &&
    listing.spotsAvailable !== null &&
    listing.spotsAvailable !== undefined &&
    Number(listing.spotsAvailable) > 0;
  const lockedRequest =
    myRequest &&
    (myRequest.status === 'PENDING' || myRequest.status === 'ACCEPTED');
  const previousDeclined = myRequest?.status === 'DECLINED';

  return (
    <div className="min-w-0">
      {backAction}

      <Surface className="mt-4 p-0">
        <div className="overflow-hidden rounded-t-card bg-inset">
          <div className="relative h-64 w-full overflow-hidden bg-inset sm:h-[360px] lg:h-[460px] xl:h-[500px]">
            {activePhotoUrl && !activePhotoFailed ? (
              <img
                alt={
                  photos.length > 1
                    ? `${title} — photo ${activeIdx + 1} of ${photos.length}`
                    : title
                }
                className="h-full w-full object-cover"
                decoding="async"
                loading="lazy"
                onError={() =>
                  setFailedPhotoUrls((prev) => ({ ...prev, [activePhotoUrl]: true }))
                }
                src={activePhotoUrl}
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-inset text-muted-foreground">
                <Home aria-hidden="true" className="size-12 opacity-60" />
                <span className="text-sm font-medium">No photos added</span>
              </div>
            )}

            <Badge
              className="absolute left-4 top-4 z-10 border-line bg-card/95 text-foreground shadow-elevation"
              variant="outline"
            >
              {roomTypeLabel}
            </Badge>

            {photos.length > 1 ? (
              <>
                <button
                  aria-label="Previous photo"
                  className={cn(GALLERY_BUTTON_CLASS, 'left-3')}
                  onClick={prevPhoto}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  aria-label="Next photo"
                  className={cn(GALLERY_BUTTON_CLASS, 'right-3')}
                  onClick={nextPhoto}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </>
            ) : null}

            {photos.length > 0 ? (
              <span className="absolute bottom-4 left-4 z-10 inline-flex min-h-[28px] items-center rounded-full border border-line bg-card/95 px-3 text-xs font-medium tabular-nums text-foreground shadow-elevation">
                {activeIdx + 1} / {photos.length}
              </span>
            ) : null}
          </div>

          {photos.length > 1 ? (
            <div className="border-t border-line bg-card px-4 py-3 sm:px-6">
              <div aria-label="Room photo gallery" className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((url, index) => {
                  const failed = Boolean(failedPhotoUrls[url]);
                  const selected = index === activeIdx;
                  return (
                    <button
                      aria-current={selected ? 'true' : undefined}
                      aria-label={`Show photo ${index + 1} of ${photos.length}`}
                      className={cn(
                        'relative h-16 w-24 shrink-0 overflow-hidden rounded-control border-2 bg-inset transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                        selected
                          ? 'border-primary'
                          : 'border-transparent hover:border-line-strong'
                      )}
                      key={`${url}-${index}`}
                      onClick={() => setActivePhotoIdx(index)}
                      type="button"
                    >
                      {failed ? (
                        <span className="grid h-full w-full place-items-center text-muted-foreground">
                          <Home aria-hidden="true" className="size-4" />
                        </span>
                      ) : (
                        <img
                          alt=""
                          className="h-full w-full object-cover"
                          decoding="async"
                          loading="lazy"
                          onError={() =>
                            setFailedPhotoUrls((prev) => ({ ...prev, [url]: true }))
                          }
                          src={url}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:p-8">
          <div className="min-w-0 space-y-6 lg:space-y-8">
            <header>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{roomTypeLabel}</Badge>
                {showStatusBadge ? (
                  <ListingStatusBadge status={listing.status} />
                ) : (
                  <Badge variant="success">{spotsText}</Badge>
                )}
              </div>
              <h1 className="type-page-title mt-3 break-words">{title}</h1>
              <p className="mt-2 flex items-start gap-2 text-sm leading-[1.55] text-muted-foreground">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-primary-text"
                />
                <span>
                  {locationLine || 'Location not specified'}
                  {listing.addressHint ? ` — ${listing.addressHint}` : ''}
                </span>
              </p>
              {distLabel ? (
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Navigation
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary-text"
                  />
                  <span>
                    ~{distLabel} from {distOrigin}
                  </span>
                </p>
              ) : null}

              <div className="mt-4 rounded-inset bg-inset p-4 lg:hidden">
                <p className="flex flex-wrap items-baseline gap-x-1.5">
                  <span className="type-price text-2xl leading-8 text-foreground">
                    {rentText || 'Rent not set'}
                  </span>
                  {rentText ? (
                    <span className="text-sm text-muted-foreground">per month</span>
                  ) : null}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Deposit</dt>
                    <dd className="font-medium text-foreground">{depositText}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Available from</dt>
                    <dd className="font-medium text-foreground">{availabilityText}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Available spots</dt>
                    <dd className="font-medium text-foreground">{spotsText}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Current flatmates</dt>
                    <dd className="font-medium text-foreground">{flatmatesText}</dd>
                  </div>
                </dl>
              </div>
            </header>

            <section>
              <h2 className="type-section-title">About this room</h2>
              <p className="mt-2 max-w-[65ch] whitespace-pre-line break-words text-base leading-[1.625] text-muted-foreground">
                {description || 'No description has been added for this room.'}
              </p>
            </section>

            <section aria-labelledby="room-details-heading">
              <h2 className="type-section-title" id="room-details-heading">
                Room details
              </h2>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 rounded-inset bg-inset p-4 sm:grid-cols-3 xl:grid-cols-4">
                <DetailFact
                  label="Rent"
                  value={rentText ? `${rentText} per month` : 'Not specified'}
                />
                <DetailFact label="Deposit" value={depositText} />
                <DetailFact label="Furnishing" value={furnishingText} />
                <DetailFact label="Available from" value={availabilityText} />
                <DetailFact label="Room type" value={roomTypeLabel} />
                <DetailFact label="Available spots" value={spotsText} />
                <DetailFact label="Current flatmates" value={flatmatesText} />
                <DetailFact label="Gender allowed" value={genderText} />
              </dl>
            </section>

            <section>
              <h2 className="type-section-title">Amenities</h2>
              {amenities.length > 0 ? (
                <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
                  {amenities.map((amenity, index) => (
                    <li
                      className="flex items-start gap-2 text-sm leading-[1.55] text-foreground"
                      key={`${amenity}-${index}`}
                    >
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-primary-text"
                      />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No amenities listed.</p>
              )}
            </section>

            <section aria-labelledby="location-heading">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 className="type-section-title" id="location-heading">
                  Flat location
                </h2>
                {distLabel ? (
                  <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Navigation
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-primary-text"
                    />
                    <span>
                      {distLabel} straight-line {distOrigin}
                    </span>
                  </p>
                ) : null}
              </div>

              {hasCoords ? (
                <>
                  <div className="mt-3">
                    <LeafletMap
                      heightClass="h-64 sm:h-80"
                      listings={[listing]}
                      showExactPin
                      workLocation={workLocation}
                      zoom={16}
                    />
                  </div>
                  <div className="mt-3 flex flex-col gap-3 rounded-inset bg-inset p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <p className="flex items-start gap-2 text-sm leading-6 text-foreground">
                      <MapPin
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-primary-text"
                      />
                      <span>{addressText}</span>
                    </p>
                    <a
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-control border border-line-strong bg-card px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      href={exactMapsUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <Navigation aria-hidden="true" className="size-4" />
                      Get directions
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-3 rounded-inset bg-inset p-4 text-sm leading-6 text-muted-foreground">
                  Map location is not available for this listing
                  {addressText && addressText !== 'Location not specified' ? ` — ${addressText}` : '.'}
                </p>
              )}
            </section>
          </div>

          <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="hidden rounded-inset bg-inset p-4 lg:block">
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="type-price text-[2rem] leading-10 text-foreground">
                  {rentText || 'Rent not set'}
                </span>
                {rentText ? (
                  <span className="text-sm text-muted-foreground">per month</span>
                ) : null}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Deposit: <span className="font-medium text-foreground">{depositText}</span>
              </p>

              <div className="my-4 border-t border-line" />

              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Available from</dt>
                  <dd className="text-right font-medium text-foreground">
                    {availabilityText}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Available spots</dt>
                  <dd className="text-right font-medium text-foreground">{spotsText}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Current flatmates</dt>
                  <dd className="text-right font-medium text-foreground">
                    {flatmatesText}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-line pt-4">
                {isOwnListing ? (
                  <p className="rounded-inset bg-inset p-3 text-sm leading-[1.55] text-muted-foreground">
                    This is your listing. Incoming requests appear in your host room requests
                    page.
                  </p>
                ) : mode === 'HAVE_ROOM' ? (
                  <p className="rounded-inset bg-inset p-3 text-sm leading-[1.55] text-muted-foreground">
                    Requests are sent by people looking for a room. Switch to seeking a room to
                    request a stay here.
                  </p>
                ) : !isAuthenticated ? (
                  <Button className="w-full" onClick={onRequireLogin} type="button">
                    <LogIn aria-hidden="true" /> Sign in to request
                  </Button>
                ) : isSeeker ? (
                  requestStatusLoading && !myRequest ? (
                    <div aria-busy="true" className="rounded-inset bg-inset p-4">
                      <span className="sr-only">Checking your request status…</span>
                      <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                      <div className="mt-2 h-4 w-full animate-pulse rounded bg-muted" />
                    </div>
                  ) : lockedRequest ? (
                    <div className="rounded-inset border border-line bg-inset p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-display text-base font-semibold leading-6 text-foreground">
                          {myRequest.status === 'PENDING'
                            ? 'Request pending'
                            : 'Request accepted'}
                        </p>
                        <RequestStatusBadge status={myRequest.status} />
                      </div>
                      <p className="mt-2 text-sm leading-[1.55] text-muted-foreground">
                        {myRequest.status === 'PENDING'
                          ? `Sent ${formatDate(myRequest.createdAt)}. The host has not responded yet.`
                          : `Accepted${myRequest.respondedAt ? ` on ${formatDate(myRequest.respondedAt)}` : ''}. Chat unlocks when messaging is available.`}
                      </p>
                      {myRequest.status === 'ACCEPTED' ? (
                        <Button className="mt-3 w-full" disabled type="button" variant="outline">
                          <MessageSquare aria-hidden="true" /> Chat (coming soon)
                        </Button>
                      ) : null}
                    </div>
                  ) : (
                    <form className="space-y-3" onSubmit={handleSendRequest}>
                      <div>
                        <h3 className="font-display text-base font-semibold leading-6 text-foreground">
                          {previousDeclined ? 'Send a new request' : 'Request to stay'}
                        </h3>
                        <p className="mt-1 text-sm leading-[1.55] text-muted-foreground">
                          Ask the host about this room. Only the host can accept or decline your
                          request.
                        </p>
                      </div>
                      {previousDeclined ? (
                        <InlineNotice tone="warning">
                          Your previous request was declined. You can send a new request if the
                          room still suits you.
                        </InlineNotice>
                      ) : null}
                      {!isRequestable ? (
                        <InlineNotice tone="warning">
                          This room is not accepting new requests right now.
                        </InlineNotice>
                      ) : null}
                      <div>
                        <label
                          className="type-label text-foreground"
                          htmlFor="room-request-message"
                        >
                          Message to host (optional)
                        </label>
                        <Textarea
                          className="mt-1.5 min-h-[104px]"
                          disabled={sendingRequest || !isRequestable}
                          id="room-request-message"
                          maxLength={1000}
                          onChange={(event) => setRequestMessage(event.target.value)}
                          placeholder="Introduce yourself and share anything the host should know."
                          value={requestMessage}
                        />
                        <p className="mt-1 text-right text-xs text-muted-foreground">
                          {requestMessage.length}/1000
                        </p>
                      </div>
                      {requestError ? (
                        <InlineNotice tone="danger">{requestError}</InlineNotice>
                      ) : null}
                      <Button
                        className="w-full"
                        disabled={!isRequestable}
                        loading={sendingRequest}
                        loadingText="Sending request…"
                        type="submit"
                      >
                        <Send aria-hidden="true" /> Send request
                      </Button>
                      <p className="text-center text-xs leading-5 text-muted-foreground">
                        Your request goes to the listing host.
                      </p>
                    </form>
                  )
                ) : (
                  <p className="rounded-inset bg-inset p-3 text-sm leading-[1.55] text-muted-foreground">
                    Choose “Looking for a room” in Lifestyle &amp; budget to send room requests.
                  </p>
                )}
              </div>
            </div>

            <div className="pt-1 lg:border-t lg:border-line lg:pt-5">
              <h2 className="font-display text-lg font-semibold leading-6 text-foreground">
                Hosted by
              </h2>
              {owner ? (
                <div className="mt-3 flex items-center gap-3">
                  <InitialAvatar name={ownerName} photoUrl={ownerPhotoUrl} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words font-display text-base font-semibold leading-6 text-foreground">
                        {ownerName || 'Flatmate host'}
                      </p>
                      {isOwnerVerified ? <EmailVerifiedPill /> : null}
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Listing owner on roomie
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Host information is unavailable.
                </p>
              )}
            </div>
          </aside>
        </div>
      </Surface>
    </div>
  );
}
