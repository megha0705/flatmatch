import React, { useId, useState } from 'react';
import { Crosshair, MapPin, Search, ShieldCheck } from 'lucide-react';
import LeafletMap from './LeafletMap';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { searchGeocoding } from '../../api/geocoding';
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
 * Reusable location picker shared across onboarding, discovery, profile and listing pin forms.
 * Search calls the backend geocoding proxy on submit only; the preview map is read-only.
 */
export default function LocationRadiusPicker({
  mode = null,
  city = DEFAULT_CITY,
  latitude,
  longitude,
  radiusKm = DEFAULT_RADIUS_KM,
  allowAnyDistance = false,
  mapHeightClass = 'h-44',
  onChange,
}) {
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState('');
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const searchInputId = useId();

  const fallback = getCityCoords(city);
  const activeLat = latitude != null ? Number(latitude) : fallback.lat;
  const activeLng = longitude != null ? Number(longitude) : fallback.lng;
  const isSeeker = mode === 'NEED_ROOM';
  const hasLegacyRadius =
    isSeeker && radiusKm != null && !RADIUS_PRESETS_KM.includes(Number(radiusKm));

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
        emit({
          latitude: roundCoord5(pos.coords.latitude),
          longitude: roundCoord5(pos.coords.longitude),
        });
      },
      () => {
        setGeoBusy(false);
        setGeoError('Could not access your current location. Search for an area or try again.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSearch = async (e) => {
    e.preventDefault();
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
      setSearchResults(results);
      if (results.length === 0) {
        setSearchMessage(`No places found for “${query}”. Try a nearby city or area name.`);
      }
    } catch (err) {
      setSearchFailed(true);
      setSearchMessage(err?.message || 'Could not search places right now. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const chooseResult = (result) => {
    const resultLat = Number(result.lat);
    const resultLng = Number(result.lng);
    if (!Number.isFinite(resultLat) || !Number.isFinite(resultLng)) return;
    const label = result.name || result.displayName || '';
    emit({
      city: result.name || city,
      latitude: roundCoord5(resultLat),
      longitude: roundCoord5(resultLng),
      label,
    });
    setSearchTerm(label);
    setGeoError('');
    clearSearchFeedback();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {isSeeker ? (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick city choices">
            {QUICK_CITIES.map((c) => {
              const active = city?.trim().toLowerCase() === c.toLowerCase();
              return (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={active ? 'secondary' : 'outline'}
                  onClick={() => {
                    const coords = getCityCoords(c);
                    emit({
                      city: c,
                      latitude: coords.lat,
                      longitude: coords.lng,
                    });
                    setGeoError('');
                    clearSearchFeedback();
                  }}
                  className="min-h-[36px] rounded-full px-3 text-xs"
                >
                  {c}
                </Button>
              );
            })}
          </div>
        ) : null}

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={geoBusy}
          onClick={handleUseCurrentLocation}
          className="min-h-[44px] rounded-lg text-xs"
        >
          <Crosshair className="size-3.5" aria-hidden="true" />
          {geoBusy ? 'Locating...' : 'Use current location'}
        </Button>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label
          className="grid flex-1 gap-1.5 text-xs font-semibold text-muted-foreground"
          htmlFor={searchInputId}
        >
          Search city or area
          <Input
            id={searchInputId}
            type="search"
            value={searchTerm}
            maxLength={200}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={city ? `e.g. ${city} or a neighbourhood` : 'e.g. Indiranagar, Bengaluru'}
            className="h-11 rounded-lg text-sm text-foreground"
            autoComplete="off"
          />
        </label>
        <Button
          type="submit"
          disabled={searching}
          className="min-h-[44px] rounded-lg sm:w-auto"
        >
          <Search aria-hidden="true" />
          {searching ? 'Searching...' : 'Search places'}
        </Button>
      </form>

      {searchMessage ? (
        <p
          role={searchFailed ? 'alert' : 'status'}
          className={`text-xs font-medium ${searchFailed ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {searchMessage}
        </p>
      ) : null}

      {searchResults.length > 0 ? (
        <ul
          aria-label="Place search results"
          className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-border bg-card p-1"
        >
          {searchResults.map((result, index) => (
            <li key={`${result.lat}-${result.lng}-${index}`}>
              <button
                type="button"
                onClick={() => chooseResult(result)}
                className="flex min-h-[44px] w-full items-start gap-2 rounded-md px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {result.name || result.displayName}
                  </span>
                  {result.displayName && result.displayName !== result.name ? (
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                      {result.displayName}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {isSeeker ? (
        <div className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">Search radius</span>
          <div className="flex flex-wrap items-center gap-2">
            {RADIUS_PRESETS_KM.map((km) => (
              <Button
                key={km}
                type="button"
                size="sm"
                aria-pressed={Number(radiusKm) === km}
                variant={Number(radiusKm) === km ? 'default' : 'outline'}
                onClick={() => emit({ radiusKm: km })}
                className="min-h-[44px] rounded-lg px-3.5 text-xs font-semibold"
              >
                {km} km
              </Button>
            ))}
            {allowAnyDistance ? (
              <Button
                type="button"
                size="sm"
                aria-pressed={radiusKm == null}
                variant={radiusKm == null ? 'default' : 'outline'}
                onClick={() => emit({ radiusKm: null })}
                className="min-h-[44px] rounded-lg px-3.5 text-xs font-semibold"
              >
                Any distance
              </Button>
            ) : null}
            {hasLegacyRadius ? (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                Saved: {radiusKm} km
              </span>
            ) : null}
          </div>
          {hasLegacyRadius ? (
            <span className="text-[11px] text-muted-foreground">
              Your saved {radiusKm} km radius stays until you choose a preset.
            </span>
          ) : null}
        </div>
      ) : null}

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          {isSeeker ? 'Search center' : 'Flat location'}
          {city ? ` · ${city}` : ''}: {activeLat.toFixed(4)}, {activeLng.toFixed(4)}
        </span>
      </p>

      {geoError ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {geoError}
        </p>
      ) : null}

      <LeafletMap
        previewLocation={{ lat: activeLat, lng: activeLng }}
        center={[activeLat, activeLng]}
        heightClass={mapHeightClass}
        zoom={13}
      />

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-success-foreground" aria-hidden="true" />
        <span>
          {isSeeker
            ? 'Your search center is private and never shown to other users.'
            : 'Other users only see an approximate neighborhood area — never your exact pin.'}
        </span>
      </p>
    </div>
  );
}
