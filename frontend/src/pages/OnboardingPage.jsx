import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Home, MapPin, RefreshCw, Search, SkipForward } from 'lucide-react';
import { saveLocationSetup, skipLocationSetup } from '../api/location';
import LocationRadiusPicker from '../components/common/LocationRadiusPicker';
import { PageHeading, Surface } from '../components/common/SharedUI';
import { Button } from '../components/ui/button';
import { DEFAULT_CITY, DEFAULT_RADIUS_KM, getCityCoords } from '../utils/geo';

export default function OnboardingPage({
  initialLocation = null,
  onCompleted,
  onNotice,
}) {
  const initialRole = initialLocation?.lookingFor || null;
  const [step, setStep] = useState(initialRole ? 'location' : 'role');
  const [role, setRole] = useState(initialRole || 'NEED_ROOM');

  const defaultCoords = getCityCoords(initialLocation?.city || DEFAULT_CITY);
  const [locationState, setLocationState] = useState({
    city: initialLocation?.city || DEFAULT_CITY,
    latitude: initialLocation?.latitude ?? defaultCoords.lat,
    longitude: initialLocation?.longitude ?? defaultCoords.lng,
    radiusKm: initialLocation?.radiusKm ?? DEFAULT_RADIUS_KM,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChooseRole = (chosenRole) => {
    setRole(chosenRole);
    setError('');
    setStep('location');
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const saved = await saveLocationSetup({
        lookingFor: role,
        city: locationState.city?.trim() || DEFAULT_CITY,
        latitude: Number(locationState.latitude),
        longitude: Number(locationState.longitude),
        radiusKm: role === 'NEED_ROOM' ? Number(locationState.radiusKm || DEFAULT_RADIUS_KM) : null,
      });
      onNotice?.(
        role === 'NEED_ROOM'
          ? `Search area saved (${saved.radiusKm} km around ${saved.city}).`
          : `Flat location saved for ${saved.city}.`
      );
      onCompleted?.(saved);
    } catch (err) {
      setError(err?.message || 'Could not save your location setup.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async (chosenRole = null) => {
    setError('');
    setSaving(true);
    try {
      const saved = await skipLocationSetup(chosenRole || (step === 'location' ? role : null));
      onNotice?.(`Using default city (${saved.city}). You can change your location anytime.`);
      onCompleted?.(saved);
    } catch (err) {
      setError(err?.message || 'Could not skip location setup.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Welcome to roomie"
        title={
          step === 'role'
            ? 'Are you looking for a room, or do you have one?'
            : role === 'NEED_ROOM'
              ? 'Where are you looking for a room?'
              : 'Pin where your flat is'
        }
        description={
          step === 'role'
            ? 'Tell us what brings you here so we can set up your search area or listing pin. You can change this anytime.'
            : role === 'NEED_ROOM'
              ? 'Pick a location on the map and choose how far you are willing to live from there.'
              : 'Pin your flat’s approximate location so seekers nearby can discover it. We never show your exact pin to other users.'
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {step === 'role' ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Surface className="flex flex-col justify-between space-y-5 p-6">
              <div>
                <div className="mb-4 grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Search aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  I&apos;m looking for a room (Seeker)
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Pick your preferred area and search radius (2, 5, or 10 km) to see matching rooms and compatible flatmates.
                </p>
              </div>
              <Button
                type="button"
                disabled={saving}
                onClick={() => handleChooseRole('NEED_ROOM')}
                className="min-h-[44px] w-fit rounded-lg"
              >
                Looking for a room <ArrowRight aria-hidden="true" />
              </Button>
            </Surface>

            <Surface className="flex flex-col justify-between space-y-5 p-6">
              <div>
                <div className="mb-4 grid size-11 place-items-center rounded-lg bg-secondary text-secondary-foreground">
                  <Home aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-foreground">
                  I have a room to share (Host)
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Pin where your flat is, create room listings with photos, and connect with compatible flatmates nearby.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => handleChooseRole('HAVE_ROOM')}
                className="min-h-[44px] w-fit rounded-lg"
              >
                I have a room <ArrowRight aria-hidden="true" />
              </Button>
            </Surface>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              disabled={saving}
              onClick={() => handleSkip('NEED_ROOM')}
              className="min-h-[44px] rounded-lg text-muted-foreground"
            >
              <SkipForward className="size-4" aria-hidden="true" />
              Skip with default city ({DEFAULT_CITY})
            </Button>
          </div>
        </div>
      ) : (
        <Surface className="p-5 sm:p-7">
          <form onSubmit={handleSaveLocation} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                <span>
                  {role === 'NEED_ROOM'
                    ? 'Seeker search location & radius'
                    : 'Host flat pin'}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setStep('role')}
                className="min-h-[36px] text-xs"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" /> Change role
              </Button>
            </div>

            <LocationRadiusPicker
              role={role}
              city={locationState.city}
              latitude={locationState.latitude}
              longitude={locationState.longitude}
              radiusKm={locationState.radiusKm}
              showRadius={role === 'NEED_ROOM'}
              mapHeightClass="h-64 sm:h-72"
              onChange={(next) => setLocationState(next)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={() => handleSkip(role)}
                className="min-h-[44px] rounded-lg text-muted-foreground"
              >
                <SkipForward className="size-4" aria-hidden="true" />
                Skip with default city ({DEFAULT_CITY})
              </Button>

              <Button type="submit" disabled={saving} className="min-h-[44px] rounded-lg">
                {saving ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    {role === 'NEED_ROOM' ? 'Save & find rooms' : 'Save flat location'}
                    <Check aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </Surface>
      )}
    </div>
  );
}
