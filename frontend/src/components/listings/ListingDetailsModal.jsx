import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Check,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Home,
  AlertCircle,
  RefreshCw,
  LogIn,
  Navigation,
} from 'lucide-react';
import LeafletMap from '../common/LeafletMap';
import { reverseGeocode } from '../../api/geocoding';
import { formatDistanceKm, haversineDistanceKm } from '../../utils/geo';
import {
  formatRoomType,
  formatFurnishing,
  formatGenderAllowed,
  formatIndianPrice,
  formatDate,
  formatSpots,
  formatFlatmates,
  capitalizeWords,
} from '../../utils/formatters';
import EmailVerifiedBadge from '../common/EmailVerifiedBadge';

export default function ListingDetailsModal({
  listing,
  workLocation = null,
  isOpen,
  onClose,
  loading = false,
  error = '',
  errorStatus = null,
  onRetry,
  onRequireLogin,
}) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [failedPhotoUrls, setFailedPhotoUrls] = useState({});
  const [ownerPhotoError, setOwnerPhotoError] = useState(false);
  const [reverseAddress, setReverseAddress] = useState('');

  useEffect(() => {
    setActivePhotoIdx(0);
    setFailedPhotoUrls({});
    setOwnerPhotoError(false);
  }, [listing?.id, isOpen]);

  useEffect(() => {
    if (!isOpen || listing?.lat == null || listing?.lng == null) {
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
  }, [isOpen, listing?.id, listing?.lat, listing?.lng]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  if (loading) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Loading room details"
      >
        <div
          className="bg-white rounded-3xl w-full max-w-3xl my-8 overflow-hidden shadow-2xl border border-stone-100 relative p-8 space-y-6 animate-pulse"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room details"
            className="absolute top-4 right-4 z-20 min-w-[44px] min-h-[44px] rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="h-64 rounded-2xl bg-stone-200" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="h-16 rounded-2xl bg-stone-200" />
            <div className="h-16 rounded-2xl bg-stone-200" />
            <div className="h-16 rounded-2xl bg-stone-200" />
            <div className="h-16 rounded-2xl bg-stone-200" />
          </div>
          <div className="h-20 rounded-2xl bg-stone-200" />
        </div>
      </div>
    );
  }

  if (error || !listing) {
    const isAuthErr = errorStatus === 401 || errorStatus === 403;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Room details error"
      >
        <div
          className="bg-white rounded-3xl w-full max-w-md my-8 p-8 shadow-2xl border border-stone-100 relative text-center space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room details"
            className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              {isAuthErr ? 'Please log in again' : 'Unable to load room'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 mt-1">
              {error || 'This room listing could not be loaded.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {isAuthErr && onRequireLogin ? (
              <button
                type="button"
                onClick={onRequireLogin}
                className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Log In Again</span>
              </button>
            ) : (
              onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[44px] bg-[#DE5737] hover:bg-[#CA4929] text-white font-bold px-6 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const photos =
    listing.photos && listing.photos.length > 0
      ? listing.photos.map((p) => p.url).filter(Boolean)
      : [];

  const activePhotoUrl = photos[activePhotoIdx] || null;
  const activePhotoFailed = activePhotoUrl ? Boolean(failedPhotoUrls[activePhotoUrl]) : true;

  const nextPhoto = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev + 1) % photos.length);
  };

  const prevPhoto = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const isOwnerVerified = Boolean(listing.owner?.emailVerified || listing.owner?.verified);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-modal-title"
    >
      <div
        className="bg-white rounded-3xl w-full max-w-3xl my-8 overflow-hidden shadow-2xl border border-stone-100 relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close room details"
          className="absolute top-3 right-3 z-20 min-w-[44px] min-h-[44px] rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Media Banner */}
        <div className="relative h-72 sm:h-80 bg-stone-900 shrink-0">
          {activePhotoUrl && !activePhotoFailed ? (
            <img
              src={activePhotoUrl}
              alt={listing.title}
              loading="lazy"
              onError={() =>
                setFailedPhotoUrls((prev) => ({ ...prev, [activePhotoUrl]: true }))
              }
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-stone-800 text-stone-300 gap-2">
              <Home className="w-12 h-12 text-stone-400" aria-hidden="true" />
              <span className="text-xs font-semibold">No room photo available</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          {/* Carousel Arrows */}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full bg-white/85 hover:bg-white text-stone-900 flex items-center justify-center shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full bg-white/85 hover:bg-white text-stone-900 flex items-center justify-center shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737]"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Photo Counter */}
          {photos.length > 0 && (
            <div className="absolute top-4 left-4 bg-black/65 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-semibold">
              {activePhotoIdx + 1} / {photos.length} Photos
            </div>
          )}

          {/* Title & Location Overlay */}
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <span className="inline-block bg-[#DE5737] text-white px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider mb-2">
              {formatRoomType(listing.roomType)}
            </span>
            <h2
              id="listing-modal-title"
              className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight"
            >
              {listing.title}
            </h2>
            <div className="flex items-center gap-2 text-xs text-stone-200 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#DE5737] shrink-0" aria-hidden="true" />
              <span>
                {listing.locality}, {capitalizeWords(listing.city)}{' '}
                {listing.addressHint && `(${listing.addressHint})`}
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Details Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Key Facts Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FAF7F2] p-4 rounded-2xl border border-[#ECE4DB]">
            <div>
              <span className="text-[11px] text-stone-600 font-bold uppercase tracking-wider block">
                Rent
              </span>
              <span className="text-lg font-black text-[#C44224]">
                {formatIndianPrice(listing.rentPerPerson)}
                <span className="text-xs text-stone-600 font-normal">/mo</span>
              </span>
            </div>
            <div>
              <span className="text-[11px] text-stone-600 font-bold uppercase tracking-wider block">
                Deposit
              </span>
              <span className="text-base font-bold text-stone-900">
                {listing.deposit ? formatIndianPrice(listing.deposit) : 'N/A'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-stone-600 font-bold uppercase tracking-wider block">
                Furnishing
              </span>
              <span className="text-sm font-bold text-stone-900">
                {formatFurnishing(listing.furnishing)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-stone-600 font-bold uppercase tracking-wider block">
                Available From
              </span>
              <span className="text-sm font-bold text-stone-900">
                {formatDate(listing.availableFrom) || 'Immediately'}
              </span>
            </div>
          </div>

          {/* Description */}
          {listing.description && (
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 mb-2">
                About this Home
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
            </div>
          )}

          {/* Additional Info Badges with Proper Pluralisation and Friendly Enums */}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-800 font-medium">
              {formatFlatmates(listing.currentFlatmates)}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200">
              {formatSpots(listing.spotsAvailable)}
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-900 font-medium border border-amber-200">
              Gender allowed: {formatGenderAllowed(listing.genderAllowed)}
            </span>
          </div>

          {/* Amenities */}
          {listing.amenities && listing.amenities.length > 0 && (
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900 mb-3">
                Amenities &amp; Perks
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {listing.amenities.map((amenity, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs font-semibold text-stone-800 bg-stone-50 p-2.5 rounded-xl border border-stone-200/80"
                  >
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Location Map & Haversine Distance */}
          {listing.lat != null && listing.lng != null && (() => {
            const distKm =
              listing.distanceKm != null
                ? Number(listing.distanceKm)
                : workLocation
                  ? haversineDistanceKm(listing.lat, listing.lng, workLocation.lat, workLocation.lng)
                  : null;
            const distLabel = distKm !== null ? formatDistanceKm(distKm) : '';
            const distOrigin =
              listing.distanceKm != null
                ? 'your saved area'
                : workLocation?.label || 'your anchor';
            const exactMapsUrl = `https://www.google.com/maps/search/?api=1&query=${listing.lat},${listing.lng}`;
            const fallbackAddress = [
              listing.addressHint,
              listing.locality,
              capitalizeWords(listing.city),
            ]
              .filter(Boolean)
              .join(', ');
            const addressText = reverseAddress || fallbackAddress;
            return (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-stone-900">
                    Flat location
                  </h3>
                  {distLabel && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>~{distLabel} from {distOrigin}</span>
                    </span>
                  )}
                </div>
                <LeafletMap
                  listings={[listing]}
                  workLocation={workLocation}
                  showExactPin
                  heightClass="h-64 sm:h-72"
                  zoom={16}
                />
                <div className="mt-3 flex flex-col gap-3 rounded-xl border border-stone-200 bg-[#FAF7F2] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-sm leading-5 text-stone-700">
                    <MapPin
                      className="mt-0.5 w-4 h-4 shrink-0 text-[#DE5737]"
                      aria-hidden="true"
                    />
                    <span>{addressText}</span>
                  </p>
                  <a
                    href={exactMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#DE5737] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#C44224] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
                  >
                    <Navigation className="w-4 h-4" aria-hidden="true" />
                    Get directions
                  </a>
                </div>
              </div>
            );
          })()}

          {/* Host Card with Owner Name, Email Verified Badge, and Disabled Contact (coming soon) */}
          <div className="bg-[#FAF7F2] p-4 sm:p-5 rounded-2xl border border-[#ECE4DB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {listing.owner?.photoUrl && !ownerPhotoError ? (
                <img
                  src={listing.owner.photoUrl}
                  alt={listing.owner.name || 'Flatmate Host'}
                  loading="lazy"
                  onError={() => setOwnerPhotoError(true)}
                  className="w-12 h-12 rounded-full object-cover border border-stone-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#DE5737] text-white font-extrabold text-lg flex items-center justify-center uppercase shrink-0">
                  {listing.owner?.name ? listing.owner.name[0] : 'H'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold text-stone-900">
                    {listing.owner?.name || 'Flatmate Host'}
                  </h4>
                  {isOwnerVerified && <EmailVerifiedBadge />}
                </div>
                <p className="text-xs text-stone-600 mt-0.5">Listing Owner on roomie</p>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-1">
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="min-h-[44px] bg-stone-200/80 text-stone-600 font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm flex items-center gap-2 cursor-not-allowed opacity-85 shadow-none border border-stone-300/80"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Contact (coming soon)</span>
              </button>
              <p className="text-[11px] text-stone-600">
                Direct owner messaging is under development.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
