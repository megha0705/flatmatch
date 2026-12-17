import React, { useState } from 'react';
import { Crosshair, MapPin, ShieldCheck } from 'lucide-react';
import LeafletMap from './LeafletMap';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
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
 * Reusable location pin & radius picker shared across onboarding, discovery, and profile settings.
 */
export default function LocationRadiusPicker({
  role = 'NEED_ROOM',
  city = DEFAULT_CITY,
  latitude,
  longitude,
  radiusKm = DEFAULT_RADIUS_KM,
  showRadius = true,
  allowAnyDistance = false,
  mapHeightClass = 'h-60',
  onChange,
}) {
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState('');

  const fallback = getCityCoords(city);
  const activeLat = latitude != null ? Number(latitude) : fallback.lat;
  const activeLng = longitude != null ? Number(longitude) : fallback.lng;
  const isSeeker = role === 'NEED_ROOM';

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

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is not available. Please click on the map to pin a location.');
      return;
    }
    setGeoError('');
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
        setGeoError('Could not access your current location. Click or drag the pin on the map.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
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
                }}
                className="min-h-[34px] rounded-full px-3 text-xs"
              >
                {c}
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={geoBusy}
          onClick={handleUseCurrentLocation}
          className="min-h-[36px] rounded-lg text-xs"
        >
          <Crosshair className="size-3.5" aria-hidden="true" />
          {geoBusy ? 'Locating...' : 'Use current location'}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
          City name
          <Input
            value={city || ''}
            maxLength={100}
            onChange={(e) => {
              const nextCity = e.target.value;
              const matched = Object.keys(CITY_COORDS).find(
                (k) => k.toLowerCase() === nextCity.trim().toLowerCase()
              );
              if (matched) {
                const coords = getCityCoords(matched);
                emit({ city: nextCity, latitude: coords.lat, longitude: coords.lng });
              } else {
                emit({ city: nextCity });
              }
            }}
            placeholder="e.g. Bengaluru"
            className="h-10 rounded-lg text-sm text-foreground"
          />
        </label>

        {showRadius && isSeeker ? (
          <div className="grid gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Search radius</span>
            <div className="flex flex-wrap gap-2">
              {RADIUS_PRESETS_KM.map((km) => (
                <Button
                  key={km}
                  type="button"
                  size="sm"
                  aria-pressed={Number(radiusKm) === km}
                  variant={Number(radiusKm) === km ? 'default' : 'outline'}
                  onClick={() => emit({ radiusKm: km })}
                  className="min-h-[40px] rounded-lg px-3.5 text-xs font-semibold"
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
                  className="min-h-[40px] rounded-lg px-3.5 text-xs font-semibold"
                >
                  Any distance
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex items-end">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Selected pin: {activeLat.toFixed(4)}, {activeLng.toFixed(4)}
            </p>
          </div>
        )}
      </div>

      {geoError ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {geoError}
        </p>
      ) : null}

      <LeafletMap
        pickerMode
        pickedLocation={{ lat: activeLat, lng: activeLng }}
        pickerRadiusKm={showRadius && isSeeker && radiusKm != null ? Number(radiusKm) : null}
        onPickLocation={(picked) => {
          emit({
            latitude: picked.lat,
            longitude: picked.lng,
          });
        }}
        heightClass={mapHeightClass}
        zoom={12}
      />

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-success-foreground" aria-hidden="true" />
        <span>
          {isSeeker
            ? 'Click or drag the pin to set your search center. Your location is private and never shown to other users.'
            : 'Click or drag the pin to mark where your flat is. Other users only see an approximate neighborhood area — never your exact pin.'}
        </span>
      </p>
    </div>
  );
}
