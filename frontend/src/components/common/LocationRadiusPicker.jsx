import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Crosshair, MapPin, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import LeafletMap from './LeafletMap';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { reverseGeocode, searchGeocoding } from '../../api/geocoding';
import {
  CITY_COORDS,
  DEFAULT_CITY,
  DEFAULT_RADIUS_KM,
  RADIUS_PRESETS_KM,
  getCityCoords,
  roundCoord5,
} from '../../utils/geo';

const QUICK_CITIES = Object.keys(CITY_COORDS).filter((c) => c !== 'Bangalore');

/**
 * Pick a friendly base city from a free-form geocoder address, falling back to
 * the current city when no known city is mentioned.
 */
function inferCityFromAddress(address, fallbackCity) {
  const text = String(address || '').toLowerCase();
  if (!text) return fallbackCity || DEFAULT_CITY;
  if (text.includes('bangalore') || text.includes('bengaluru')) return 'Bengaluru';
  if (text.includes('delhi') || text.includes('noida') || text.includes('gurugram') || text.includes('gurgaon')) {
    return 'Delhi NCR';
  }
  const match = Object.keys(CITY_COORDS).find(
    (key) => key !== 'Bangalore' && text.includes(key.toLowerCase())
  );
  return match || fallbackCity || DEFAULT_CITY;
}

/**
 * Reusable location picker shared across onboarding, discovery, profile and listing pin forms.
 * Hosts get an interactive street-level pin picker with readable reverse-geocoded addresses.
 * Seekers and generic commute anchors use search plus a preview map.
 */
export default function LocationRadiusPicker({
  mode = null,
  city = DEFAULT_CITY,
  latitude,
  longitude,
  radiusKm = DEFAULT_RADIUS_KM,
  pinConfigured = false,
  mapHeightClass = 'h-64 sm:h-80',
  onChange,
}) {
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedPlaceLabel, setSelectedPlaceLabel] = useState('');
  const [hasPin, setHasPin] = useState(Boolean(pinConfigured));
  const [pinAddress, setPinAddress] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState('');
  const [pinFocus, setPinFocus] = useState(null);
  const searchInputId = useId();
  const reverseSeqRef = useRef(0);
  const lookupStartedKeyRef = useRef('');
  const placeLabelSeqRef = useRef(0);

  const isHost = mode === 'HAVE_ROOM';
  const isSeeker = mode === 'NEED_ROOM';

  const fallback = getCityCoords(city);
  const parsedLat = latitude != null ? Number(latitude) : NaN;
  const parsedLng = longitude != null ? Number(longitude) : NaN;
  const activeLat = Number.isFinite(parsedLat) ? parsedLat : fallback.lat;
  const activeLng = Number.isFinite(parsedLng) ? parsedLng : fallback.lng;
  const hasLegacyRadius =
    isSeeker && radiusKm != null && !RADIUS_PRESETS_KM.includes(Number(radiusKm));
  const parsedRadiusKm = Number(radiusKm);
  const seekerRadiusKm =
    Number.isFinite(parsedRadiusKm) && parsedRadiusKm > 0
      ? parsedRadiusKm
      : DEFAULT_RADIUS_KM;

  const emit = (patch) => {
    if (!onChange) return;
    onChange({
      city,
      latitude: activeLat,
      longitude: activeLng,
      radiusKm,
      ...patch,
    });
  };

  const clearSearchFeedback = () => {
    setSearchMessage('');
    setSearchFailed(false);
    setSearchResults([]);
  };

  useEffect(() => {
    if (isHost && pinConfigured) {
      setHasPin(true);
    }
  }, [isHost, pinConfigured]);

  const lookupAddress = async (lat, lng, { fallbackAddress = '', force = false } = {}) => {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return;

    const key = `${latNum.toFixed(5)},${lngNum.toFixed(5)}`;
    if (!force && lookupStartedKeyRef.current === key) {
      return;
    }
    lookupStartedKeyRef.current = key;
    const seq = ++reverseSeqRef.current;

    setAddressError('');
    setAddressLoading(true);
    setPinAddress(fallbackAddress);
    try {
      const data = await reverseGeocode(latNum, lngNum);
      if (seq !== reverseSeqRef.current) return;
      const address = String(data?.displayName || '').trim() || fallbackAddress;
      if (address) {
        setPinAddress(address);
      } else {
        setPinAddress('');
        setAddressError('No readable address found for this pin. Move the pin or try again.');
      }
    } catch (err) {
      if (seq !== reverseSeqRef.current) return;
      if (fallbackAddress) {
        setPinAddress(fallbackAddress);
      } else {
        setPinAddress('');
        setAddressError(err?.message || 'Could not look up an address for this pin.');
      }
    } finally {
      if (seq === reverseSeqRef.current) {
        setAddressLoading(false);
      }
    }
  };

  const applyHostPin = (
    lat,
    lng,
    { nextCity, label = '', fallbackAddress = '', focus = false, zoom = 17 } = {}
  ) => {
    const latNum = roundCoord5(lat);
    const lngNum = roundCoord5(lng);
    if (!Number.isFinite(Number(latNum)) || !Number.isFinite(Number(lngNum))) return;

    const resolvedCity = (nextCity || city || DEFAULT_CITY).trim() || DEFAULT_CITY;
    setHasPin(true);
    setGeoError('');
    setSelectedPlaceLabel(label);
    setAddressError('');
    if (!label) {
      setSearchTerm('');
    }
    clearSearchFeedback();
    emit({
      city: resolvedCity,
      latitude: latNum,
      longitude: lngNum,
      label: label || undefined,
    });
    if (focus) {
      setPinFocus({
        lat: latNum,
        lng: lngNum,
        zoom,
        nonce: Date.now(),
      });
    }
    lookupAddress(latNum, lngNum, { fallbackAddress, force: true });
  };

  useEffect(() => {
    if (!isHost || !hasPin) return;
    if (!Number.isFinite(activeLat) || !Number.isFinite(activeLng)) return;
    lookupAddress(activeLat, activeLng);
    // lookupAddress reads refs for duplicate guarding; run only when the pin changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, hasPin, activeLat, activeLng]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is not available. Search for an area instead.');
      return;
    }
    setGeoError('');
    clearSearchFeedback();
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false);
        const nextLat = roundCoord5(pos.coords.latitude);
        const nextLng = roundCoord5(pos.coords.longitude);
        if (isHost) {
          applyHostPin(nextLat, nextLng, { focus: true, zoom: 17 });
        } else {
          emit({
            latitude: nextLat,
            longitude: nextLng,
          });
          if (isSeeker) {
            const seq = ++placeLabelSeqRef.current;
            setSelectedPlaceLabel('Current location');
            setSearchTerm('');
            reverseGeocode(nextLat, nextLng)
              .then((data) => {
                if (seq !== placeLabelSeqRef.current) return;
                const place = String(data?.displayName || '').trim();
                if (!place) return;
                setSelectedPlaceLabel(place);
                const inferredCity = inferCityFromAddress(place, city);
                if (inferredCity.toLowerCase() !== String(city || '').toLowerCase()) {
                  emit({
                    city: inferredCity,
                    latitude: nextLat,
                    longitude: nextLng,
                  });
                }
              })
              .catch(() => {});
          }
        }
      },
      () => {
        setGeoBusy(false);
        setGeoError('Could not access your current location. Search for an area or try again.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSearch = async (e) => {
    e?.preventDefault?.();
    const query = searchTerm.trim();
    setSearchResults([]);
    setSearchFailed(false);
    setSearchMessage('');

    if (query.length < 2) {
      setSearchFailed(true);
      setSearchMessage('Enter at least 2 characters, such as a city or area name.');
      return;
    }

    setSearching(true);
    try {
      const results = await searchGeocoding(query);
      const limited = Array.isArray(results) ? results.slice(0, 5) : [];
      setSearchResults(limited);
      if (limited.length === 0) {
        setSearchMessage(`No places found for “${query}”. Try a nearby city or area name.`);
      }
    } catch (err) {
      setSearchFailed(true);
      setSearchMessage(err?.message || 'Could not search places right now. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      handleSearch();
    }
  };

  const chooseResult = (result) => {
    const resultLat = Number(result.lat);
    const resultLng = Number(result.lng);
    if (!Number.isFinite(resultLat) || !Number.isFinite(resultLng)) return;
    const label = String(result.name || result.displayName || '').trim();
    const displayName = String(result.displayName || result.name || '').trim();
    setGeoError('');
    if (isHost) {
      setSearchTerm(label);
      applyHostPin(resultLat, resultLng, {
        nextCity: String(result.name || city || DEFAULT_CITY).trim() || city,
        label,
        fallbackAddress: displayName,
        focus: true,
        zoom: 17,
      });
      return;
    }
    emit({
      city: inferCityFromAddress(displayName, result.name || city),
      latitude: roundCoord5(resultLat),
      longitude: roundCoord5(resultLng),
      label,
    });
    placeLabelSeqRef.current += 1;
    setSelectedPlaceLabel(label);
    setSearchTerm(label);
    clearSearchFeedback();
  };

  const handleMapPick = (coords) => {
    if (!coords) return;
    applyHostPin(coords.lat, coords.lng, { focus: false });
  };

  if (isHost) {
    return (
      <div className="w-full space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm leading-[1.55] text-muted-foreground">
            Search for an address, click the map, or drag the pin to fine-tune it.
          </p>
          <span
            role="status"
            className={`inline-flex min-h-[28px] items-center rounded-full px-3 py-1 text-xs font-semibold ${
              hasPin
                ? 'border border-primary-tint-strong bg-primary-tint text-primary-text'
                : 'border border-line bg-inset text-muted-foreground'
            }`}
          >
            {hasPin ? 'Pin set' : 'Pin not set'}
          </span>
        </div>

        <div role="search" className="flex flex-col gap-2 lg:flex-row lg:items-end">
          <label
            className="grid min-w-0 flex-1 gap-2 text-[0.9375rem] font-semibold leading-5 text-foreground"
            htmlFor={searchInputId}
          >
            Search for your flat’s address or area
            <Input
              id={searchInputId}
              type="search"
              value={searchTerm}
              maxLength={200}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={city ? `e.g. Indiranagar, ${city}` : 'e.g. Indiranagar, Bengaluru'}
              className="h-12 w-full rounded-control text-base"
              autoComplete="off"
            />
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              disabled={searching}
              onClick={handleSearch}
              className="min-h-[48px] w-full sm:w-auto"
            >
              <Search aria-hidden="true" />
              {searching ? 'Searching...' : 'Search places'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={geoBusy}
              onClick={handleUseCurrentLocation}
              className="min-h-[48px] w-full sm:w-auto"
            >
              <Crosshair aria-hidden="true" />
              {geoBusy ? 'Locating...' : 'Use current location'}
            </Button>
          </div>
        </div>

        {searchMessage ? (
          <p
            role={searchFailed ? 'alert' : 'status'}
            className={`text-sm font-medium ${searchFailed ? 'text-destructive' : 'text-muted-foreground'}`}
          >
            {searchMessage}
          </p>
        ) : null}

        {searchResults.length > 0 ? (
          <ul
            aria-label="Place search results"
            className="max-h-64 w-full space-y-1 overflow-y-auto rounded-inset border border-line bg-card p-1 shadow-elevation"
          >
            {searchResults.map((result, index) => (
              <li key={`${result.lat}-${result.lng}-${index}`}>
                <button
                  type="button"
                  onClick={() => chooseResult(result)}
                  className="flex min-h-[44px] w-full items-start gap-2 rounded-control px-3 py-2 text-left transition-colors duration-150 hover:bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">
                      {result.name || result.displayName}
                    </span>
                    {result.displayName && result.displayName !== result.name ? (
                      <span className="mt-0.5 line-clamp-2 block text-sm leading-5 text-muted-foreground">
                        {result.displayName}
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {geoError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {geoError}
          </p>
        ) : null}

        <LeafletMap
          pickerMode
          pickedLocation={hasPin ? { lat: activeLat, lng: activeLng } : null}
          onPickLocation={handleMapPick}
          pickerFocus={pinFocus}
          center={[activeLat, activeLng]}
          zoom={hasPin ? 16 : 13}
          heightClass={mapHeightClass}
          className="min-w-0"
        />

        <div
          className="rounded-inset border border-line bg-inset px-4 py-3"
          aria-live="polite"
        >
          <p className="text-sm font-medium text-muted-foreground">Address</p>
          {!hasPin ? (
            <p className="mt-1 text-sm text-muted-foreground">
              No pin placed yet. Search for a place, click the map, or use your current
              location.
            </p>
          ) : addressLoading ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
              Finding address...
            </p>
          ) : addressError ? (
            <div role="alert" className="mt-1 space-y-2">
              <p className="text-sm text-destructive">{addressError}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => lookupAddress(activeLat, activeLng, { force: true })}
                className="min-h-[44px]"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Try again
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-sm font-medium text-foreground">
              {pinAddress || selectedPlaceLabel || 'Address unavailable'}
            </p>
          )}
        </div>

        <p className="flex items-start gap-1.5 text-sm leading-[1.55] text-muted-foreground">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>Seekers will see this exact spot on your listing.</span>
        </p>
      </div>
    );
  }

  if (isSeeker) {
    const placeName = selectedPlaceLabel?.trim() || city?.trim() || DEFAULT_CITY;
    return (
      <div className="min-w-0 space-y-6">
        <section className="min-w-0 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold leading-5 text-foreground">
              1. Search a place or use current location
            </h3>
            <p className="text-sm leading-5 text-muted-foreground">
              Search a city, neighbourhood or landmark to set your search center.
            </p>
          </div>

          <div className="space-y-2">
            <label
              className="block text-sm font-semibold leading-5 text-foreground"
              htmlFor={searchInputId}
            >
              Search city or area
            </label>
            <div role="search" className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
              <Input
                id={searchInputId}
                type="search"
                value={searchTerm}
                maxLength={200}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={
                  city ? `e.g. ${city} or a neighbourhood` : 'e.g. Indiranagar, Bengaluru'
                }
                className="h-12 min-w-0 flex-1 rounded-control text-base"
                autoComplete="off"
              />
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  disabled={searching}
                  onClick={handleSearch}
                  className="min-h-[48px] w-full sm:w-auto"
                >
                  <Search aria-hidden="true" />
                  {searching ? 'Searching...' : 'Search places'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={geoBusy}
                  onClick={handleUseCurrentLocation}
                  className="min-h-[48px] w-full sm:w-auto"
                >
                  <Crosshair aria-hidden="true" />
                  {geoBusy ? 'Locating...' : 'Use current location'}
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium leading-5 text-muted-foreground">Popular cities</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick city choices">
              {QUICK_CITIES.map((c) => {
                const active =
                  (selectedPlaceLabel || city)?.trim().toLowerCase() === c.toLowerCase();
                return (
                  <Button
                    key={c}
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'outline'}
                    aria-pressed={active}
                    onClick={() => {
                      const coords = getCityCoords(c);
                      placeLabelSeqRef.current += 1;
                      setSelectedPlaceLabel(c);
                      setSearchTerm(c);
                      emit({
                        city: c,
                        latitude: coords.lat,
                        longitude: coords.lng,
                      });
                      setGeoError('');
                      clearSearchFeedback();
                    }}
                    className="min-h-[44px] rounded-full px-4 text-sm"
                  >
                    {active ? <Check aria-hidden="true" /> : null}
                    {c}
                  </Button>
                );
              })}
            </div>
          </div>

          {geoError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {geoError}
            </p>
          ) : null}

          {searchMessage ? (
            <p
              role={searchFailed ? 'alert' : 'status'}
              className={`text-sm font-medium ${searchFailed ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {searchMessage}
            </p>
          ) : null}

          {searchResults.length > 0 ? (
            <ul
              aria-label="Place search results"
              className="max-h-56 w-full space-y-1 overflow-y-auto rounded-inset border border-line bg-card p-1 shadow-elevation"
            >
              {searchResults.map((result, index) => (
                <li key={`${result.lat}-${result.lng}-${index}`}>
                  <button
                    type="button"
                    onClick={() => chooseResult(result)}
                    className="flex min-h-[44px] w-full items-start gap-2 rounded-control px-3 py-2 text-left transition-colors duration-150 hover:bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">
                        {result.name || result.displayName}
                      </span>
                      {result.displayName && result.displayName !== result.name ? (
                        <span className="mt-0.5 line-clamp-2 block text-sm leading-5 text-muted-foreground">
                          {result.displayName}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="min-w-0 space-y-3 border-t border-line pt-5">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold leading-5 text-foreground">
              2. Choose your search radius
            </h3>
            <p className="text-sm leading-5 text-muted-foreground">
              Rooms are recommended within this distance of your search center.
            </p>
          </div>
          <div
            className="grid grid-cols-3 gap-2"
            role="group"
            aria-label="Search radius"
          >
            {RADIUS_PRESETS_KM.map((km) => {
              const selected = Number(radiusKm) === km;
              return (
                <Button
                  key={km}
                  type="button"
                  size="sm"
                  aria-pressed={selected}
                  variant={selected ? 'secondary' : 'outline'}
                  onClick={() => emit({ radiusKm: km })}
                  className="min-h-[48px] w-full rounded-full px-3 text-sm tabular-nums"
                >
                  {km} km
                </Button>
              );
            })}
          </div>
          {hasLegacyRadius ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[28px] items-center rounded-full border border-primary-tint-strong bg-primary-tint px-3 py-1 text-xs font-medium text-primary-text">
                Saved: {radiusKm} km
              </span>
              <span className="text-sm text-muted-foreground">
                Your saved {radiusKm} km radius stays until you choose a preset.
              </span>
            </div>
          ) : null}
        </section>

        <section className="min-w-0 space-y-3 border-t border-line pt-5">
          <h3 className="text-sm font-semibold leading-5 text-foreground">
            3. Check your search area
          </h3>
          <div
            className="grid gap-4 rounded-inset bg-inset p-4 sm:grid-cols-2"
            aria-live="polite"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Search center</p>
              <p className="mt-1 flex items-start gap-1.5 break-words text-sm font-semibold leading-5 text-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
                <span>{placeName}</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">Search radius</p>
              <p className="mt-1 text-sm font-semibold tabular-nums leading-5 text-foreground">
                {seekerRadiusKm} km
              </p>
            </div>
          </div>
          <LeafletMap
            searchArea={{
              lat: activeLat,
              lng: activeLng,
              radiusKm: seekerRadiusKm,
              label: placeName,
            }}
            center={[activeLat, activeLng]}
            heightClass={mapHeightClass}
            className="min-w-0"
            zoom={12}
          />
          <p className="flex items-start gap-1.5 text-sm leading-5 text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span>Your search center is private and never shown to other users.</span>
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm leading-[1.55] text-muted-foreground">
          Search for a commute area or use your current location.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={geoBusy}
          onClick={handleUseCurrentLocation}
          className="min-h-[44px]"
        >
          <Crosshair className="size-3.5" aria-hidden="true" />
          {geoBusy ? 'Locating...' : 'Use current location'}
        </Button>
      </div>

      <div className="space-y-2">
        <label
          className="block text-sm font-semibold leading-5 text-foreground"
          htmlFor={searchInputId}
        >
          Search city or area
        </label>
        <div role="search" className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <Input
            id={searchInputId}
            type="search"
            value={searchTerm}
            maxLength={200}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={city ? `e.g. ${city} or a neighbourhood` : 'e.g. Indiranagar, Bengaluru'}
            className="h-12 min-w-0 flex-1 rounded-control text-base"
            autoComplete="off"
          />
          <Button
            type="button"
            disabled={searching}
            onClick={handleSearch}
            className="min-h-[48px] w-full sm:w-auto"
          >
            <Search aria-hidden="true" />
            {searching ? 'Searching...' : 'Search places'}
          </Button>
        </div>
      </div>

      {searchMessage ? (
        <p
          role={searchFailed ? 'alert' : 'status'}
          className={`text-sm font-medium ${searchFailed ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {searchMessage}
        </p>
      ) : null}

      {searchResults.length > 0 ? (
        <ul
          aria-label="Place search results"
          className="max-h-56 space-y-1 overflow-y-auto rounded-inset border border-line bg-card p-1 shadow-elevation"
        >
          {searchResults.map((result, index) => (
            <li key={`${result.lat}-${result.lng}-${index}`}>
              <button
                type="button"
                onClick={() => chooseResult(result)}
                className="flex min-h-[44px] w-full items-start gap-2 rounded-control px-3 py-2 text-left transition-colors duration-150 hover:bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {result.name || result.displayName}
                  </span>
                  {result.displayName && result.displayName !== result.name ? (
                    <span className="mt-0.5 line-clamp-2 block text-sm leading-5 text-muted-foreground">
                      {result.displayName}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {geoError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {geoError}
        </p>
      ) : null}

      <div className="rounded-inset bg-inset p-4">
        <p className="text-xs font-medium text-muted-foreground">Selected commute anchor</p>
        <p className="mt-1 flex items-start gap-1.5 break-words text-sm font-semibold leading-5 text-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
          <span>{selectedPlaceLabel || city || DEFAULT_CITY}</span>
        </p>
      </div>

      <LeafletMap
        previewLocation={{ lat: activeLat, lng: activeLng }}
        center={[activeLat, activeLng]}
        heightClass={mapHeightClass}
        className="min-w-0"
        zoom={13}
      />

      <p className="flex items-center gap-1.5 text-sm leading-[1.55] text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>This commute anchor is only used to show distances to you.</span>
      </p>
    </div>
  );
}
