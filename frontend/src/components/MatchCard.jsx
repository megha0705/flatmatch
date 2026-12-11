import React, { useState } from 'react';
import {
  Sparkles,
  ThumbsUp,
  Compass,
  Check,
  CheckCircle2,
  MinusCircle,
  AlertTriangle,
  MapPin,
  Calendar,
  Home,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  ArrowRight,
  User,
  Info,
  Loader2,
} from 'lucide-react';
import EmailVerifiedBadge from './EmailVerifiedBadge';
import {
  formatOccupation,
  formatIndianPrice,
  formatRoomType,
  formatDate,
  formatSpots,
  formatMatchBand,
  formatFactorTone,
} from '../utils/formatters';

const BAND_CONFIG = {
  GREAT: {
    container: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    iconColor: 'text-emerald-700',
    Icon: Sparkles,
  },
  GOOD: {
    container: 'bg-sky-50 text-sky-900 border-sky-200',
    iconColor: 'text-sky-700',
    Icon: ThumbsUp,
  },
  POSSIBLE: {
    container: 'bg-amber-50 text-amber-900 border-amber-200',
    iconColor: 'text-amber-700',
    Icon: Compass,
  },
};

const TONE_CONFIG = {
  GOOD: {
    badge: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    bar: 'bg-emerald-600',
    iconColor: 'text-emerald-700',
    Icon: CheckCircle2,
  },
  NEUTRAL: {
    badge: 'bg-stone-100 text-stone-800 border-stone-200',
    bar: 'bg-stone-500',
    iconColor: 'text-stone-600',
    Icon: MinusCircle,
  },
  WARNING: {
    badge: 'bg-amber-50 text-amber-900 border-amber-200',
    bar: 'bg-amber-500',
    iconColor: 'text-amber-700',
    Icon: AlertTriangle,
  },
};

export default function MatchCard({
  match,
  onViewRoom,
  onExpandMatch,
  refreshingMatch = false,
  matchRefreshNotice = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const [hostPhotoError, setHostPhotoError] = useState(false);
  const [roomPhotoError, setRoomPhotoError] = useState(false);

  const listings = Array.isArray(match.listings) ? match.listings : [];
  const primaryListing = listings[0] || null;
  const extraListings = listings.slice(1);

  const bandStyle = BAND_CONFIG[match.band] || BAND_CONFIG.POSSIBLE;
  const BandIcon = bandStyle.Icon;

  const friendlyOccupation = formatOccupation(match.occupation);
  const occupationLine = match.organization
    ? `${friendlyOccupation} at ${match.organization}`
    : friendlyOccupation;

  const highlights = Array.isArray(match.highlights) ? match.highlights.slice(0, 3) : [];
  const warnings = Array.isArray(match.warnings) ? match.warnings : [];
  const factors = Array.isArray(match.factors) ? match.factors : [];

  const handleToggleExpand = () => {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);
    if (nextExpanded && onExpandMatch) {
      onExpandMatch(match.userId);
    }
  };

  return (
    <article className="bg-white rounded-3xl overflow-hidden border border-[#ECE4DB] shadow-sm hover:shadow-xl transition-all flex flex-col">
      {/* Host Header */}
      <div className="p-5 sm:p-6 pb-4 border-b border-stone-100 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {match.photoUrl && !hostPhotoError ? (
              <img
                src={match.photoUrl}
                alt={match.name || 'Host profile photo'}
                loading="lazy"
                onError={() => setHostPhotoError(true)}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#ECE4DB] shrink-0 bg-stone-100"
              />
            ) : (
              <div
                aria-hidden="true"
                className="w-14 h-14 rounded-full bg-[#FDF1EC] border-2 border-[#F5C4B5] text-[#DE5737] font-extrabold text-xl flex items-center justify-center shrink-0 uppercase"
              >
                {match.name ? match.name.trim()[0] : <User className="w-6 h-6" />}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-[#211B17] leading-snug break-words">
                  {match.name}
                  {match.age != null ? `, ${match.age}` : ''}
                </h3>
              </div>
              {occupationLine && (
                <p className="text-xs sm:text-sm text-stone-700 font-medium mt-0.5 break-words">
                  {occupationLine}
                </p>
              )}
              {match.emailVerified && (
                <div className="mt-1.5">
                  <EmailVerifiedBadge />
                </div>
              )}
            </div>
          </div>

          {/* Score + Band Pill (color + text + icon) */}
          <div
            className={`shrink-0 inline-flex flex-col items-end px-3 py-1.5 rounded-2xl border ${bandStyle.container}`}
          >
            <div className="flex items-center gap-1.5">
              <BandIcon className={`w-4 h-4 shrink-0 ${bandStyle.iconColor}`} aria-hidden="true" />
              <span className="text-base font-black leading-none">{match.score}%</span>
            </div>
            <span className="text-[11px] font-bold mt-1 whitespace-nowrap">
              {formatMatchBand(match.band)}
            </span>
          </div>
        </div>

        {/* Highlights (up to 3) & Warnings */}
        {(highlights.length > 0 || warnings.length > 0) && (
          <div className="flex flex-wrap gap-1.5" aria-label="Compatibility highlights and warnings">
            {highlights.map((item, idx) => (
              <span
                key={`hl-${idx}`}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200"
              >
                <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </span>
            ))}
            {warnings.map((warn, idx) => (
              <span
                key={`warn-${idx}`}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                <span>{warn}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Primary (Cheapest) Room Listing Preview */}
      <div className="flex-1 flex flex-col justify-between">
        {primaryListing ? (
          <div>
            <div className="relative h-48 bg-stone-100 overflow-hidden">
              {primaryListing.photoUrl && !roomPhotoError ? (
                <img
                  src={primaryListing.photoUrl}
                  alt={primaryListing.title}
                  loading="lazy"
                  onError={() => setRoomPhotoError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#FAF7F2] text-stone-600 gap-2">
                  <Home className="w-10 h-10 text-stone-400" aria-hidden="true" />
                  <span className="text-xs font-semibold">No room photo added</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

              {/* Room Type Pill */}
              <div className="absolute top-3 left-3 bg-white/95 backdrop-blur px-3 py-1 rounded-full shadow-sm text-xs font-bold text-stone-900 border border-white">
                {formatRoomType(primaryListing.roomType)}
              </div>

              {/* Extra Rooms Pill */}
              {extraListings.length > 0 && (
                <div className="absolute top-3 right-3 bg-[#211B17]/90 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-sm">
                  +{extraListings.length} more {extraListings.length === 1 ? 'room' : 'rooms'}
                </div>
              )}

              {/* Rent & Spots Overlay */}
              <div className="absolute bottom-3 left-4 right-4 text-white flex items-end justify-between gap-2">
                <div>
                  <span className="text-xl font-extrabold tracking-tight">
                    {formatIndianPrice(primaryListing.rentPerPerson)}
                  </span>
                  <span className="text-xs text-stone-200"> /month</span>
                </div>
                {primaryListing.spotsAvailable != null && (
                  <span className="text-xs font-bold bg-emerald-700 text-white px-2.5 py-0.5 rounded-full shadow-xs">
                    {formatSpots(primaryListing.spotsAvailable)}
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-stone-600 font-semibold mb-1">
                  <MapPin className="w-3.5 h-3.5 text-[#DE5737] shrink-0" aria-hidden="true" />
                  <span className="truncate">{primaryListing.locality}</span>
                </div>

                <h4 className="text-sm sm:text-base font-bold text-stone-900 leading-snug line-clamp-2">
                  {primaryListing.title}
                </h4>

                {primaryListing.availableFrom && (
                  <div className="flex items-center gap-1.5 text-xs text-stone-700 font-medium mt-1.5">
                    <Calendar className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
                    <span>Available from {formatDate(primaryListing.availableFrom)}</span>
                  </div>
                )}
              </div>

              {/* Additional rooms from the same host */}
              {extraListings.length > 0 && (
                <div className="pt-2 border-t border-stone-100">
                  <p className="text-xs font-bold text-stone-700 mb-1.5">
                    Other rooms from {match.name?.split(' ')[0] || 'this host'}
                  </p>
                  <div className="space-y-1.5">
                    {extraListings.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => onViewRoom && onViewRoom(room.id)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#FDF1EC] border border-[#ECE4DB] hover:border-[#DE5737]/50 text-left flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
                      >
                        <span className="text-xs font-semibold text-stone-800 truncate">
                          {room.title}
                        </span>
                        <span className="text-xs font-extrabold text-[#B83E21] shrink-0">
                          {formatIndianPrice(room.rentPerPerson)}/mo
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 text-xs text-stone-600">
            No active room details available.
          </div>
        )}

        {/* Actions Footer */}
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 border-t border-stone-100 space-y-2.5">
          <div className={`grid gap-2.5 ${primaryListing ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={handleToggleExpand}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 hover:border-stone-500 bg-white hover:bg-stone-50 text-xs font-bold text-stone-800 transition-colors flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
            >
              <span>See why</span>
              {expanded ? (
                <ChevronUp className="w-4 h-4 text-stone-600" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-stone-600" aria-hidden="true" />
              )}
            </button>

            {primaryListing && (
              <button
                type="button"
                onClick={() => onViewRoom && onViewRoom(primaryListing.id)}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#DE5737] hover:bg-[#CA4929] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DE5737] focus-visible:ring-offset-2"
              >
                <span>View room</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Disabled Connect action (no messaging/request backend APIs exist) */}
          <div className="space-y-1">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 text-stone-600 border border-stone-200 text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed opacity-85"
            >
              <MessageSquare className="w-4 h-4 text-stone-500" aria-hidden="true" />
              <span>Connect (coming soon)</span>
            </button>
            <p className="text-[11px] text-stone-600 text-center">
              Room requests and host messaging are coming soon.
            </p>
          </div>
        </div>
      </div>

      {/* Expandable "See why" Factor Breakdown */}
      {expanded && (
        <div className="px-5 sm:px-6 pb-6 pt-4 bg-[#FAF7F2] border-t border-[#ECE4DB] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-stone-800">
              Compatibility breakdown
            </h4>
            {refreshingMatch && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-600">
                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                <span>Refreshing...</span>
              </span>
            )}
          </div>

          {matchRefreshNotice && (
            <div
              role="status"
              className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{matchRefreshNotice}</span>
            </div>
          )}

          {factors.length > 0 ? (
            <div className="space-y-3">
              {factors.map((factor, idx) => {
                const tone = TONE_CONFIG[factor.tone] || TONE_CONFIG.NEUTRAL;
                const ToneIcon = tone.Icon;
                const clampedPercent = Math.max(0, Math.min(100, Number(factor.percent) || 0));

                return (
                  <div
                    key={`${factor.label}-${idx}`}
                    className="p-3.5 rounded-2xl bg-white border border-[#ECE4DB] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-extrabold text-stone-900">
                        {factor.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${tone.badge}`}
                      >
                        <ToneIcon className={`w-3.5 h-3.5 shrink-0 ${tone.iconColor}`} aria-hidden="true" />
                        <span>{formatFactorTone(factor.tone)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{clampedPercent}%</span>
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-valuenow={clampedPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${factor.label} compatibility score`}
                      className="w-full h-2 rounded-full bg-stone-200 overflow-hidden"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
                        style={{ width: `${clampedPercent}%` }}
                      />
                    </div>

                    <p className="text-xs text-stone-700 leading-relaxed">
                      {factor.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-stone-600">
              No shared factor details available for this match yet.
            </p>
          )}

          <div className="p-3 rounded-xl bg-white/80 border border-[#ECE4DB] flex items-start gap-2 text-xs text-stone-700">
            <Info className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Scores compare the habits you both shared. Deal-breakers and gender preferences are applied before ranking.
            </span>
          </div>
        </div>
      )}
    </article>
  );
}
