import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building,
  Camera,
  Check,
  FileText,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import { deleteProfilePhoto, saveProfile, uploadProfilePhoto } from '../api/profile';
import { saveLocationSetup } from '../api/location';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import LocationRadiusPicker from '../components/common/LocationRadiusPicker';
import { capitalizeWords, formatOccupation, GENDER_LABELS } from '../utils/formatters';
import { DEFAULT_CITY, DEFAULT_RADIUS_KM, RADIUS_PRESETS_KM, getCityCoords } from '../utils/geo';
import {
  ChoiceGroup,
  EmailVerifiedPill,
  InitialAvatar,
  PageHeading,
  Surface,
} from '../components/common/SharedUI';

const GENDER_OPTIONS = [
  { value: 'FEMALE', label: 'Female' },
  { value: 'MALE', label: 'Male' },
  { value: 'NON_BINARY', label: 'Non-binary' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

const OCCUPATION_OPTIONS = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'INTERN', label: 'Intern' },
  { value: 'WORKING', label: 'Working professional' },
  { value: 'OTHER', label: 'Other' },
];

export default function RoomieProfileView({
  isAuthenticated,
  userEmail,
  profile,
  mode = null,
  locationSetup,
  loading,
  onProfileUpdated,
  onLocationUpdated,
  onOpenAuth,
  onLogout,
  onNotice,
}) {
  const needsSetup = isAuthenticated && !loading && !profile;
  const [editing, setEditing] = useState(needsSetup);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('FEMALE');
  const [city, setCity] = useState('Bengaluru');
  const [occupation, setOccupation] = useState('STUDENT');
  const [organization, setOrganization] = useState('');
  const [bio, setBio] = useState('');
  const [workLabel, setWorkLabel] = useState('');
  const [workLat, setWorkLat] = useState('');
  const [workLng, setWorkLng] = useState('');
  const [showWorkMap, setShowWorkMap] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');

  const [editingLocation, setEditingLocation] = useState(false);
  const [locCity, setLocCity] = useState(locationSetup?.city || DEFAULT_CITY);
  const [locLat, setLocLat] = useState(
    locationSetup?.latitude ?? getCityCoords(locationSetup?.city || DEFAULT_CITY).lat
  );
  const [locLng, setLocLng] = useState(
    locationSetup?.longitude ?? getCityCoords(locationSetup?.city || DEFAULT_CITY).lng
  );
  const [locRadiusKm, setLocRadiusKm] = useState(locationSetup?.radiusKm ?? DEFAULT_RADIUS_KM);
  const [locSaving, setLocSaving] = useState(false);
  const [locError, setLocError] = useState('');

  useEffect(() => {
    if (locationSetup) {
      const fallback = getCityCoords(locationSetup.city || DEFAULT_CITY);
      setLocCity(locationSetup.city || DEFAULT_CITY);
      setLocLat(locationSetup.latitude ?? fallback.lat);
      setLocLng(locationSetup.longitude ?? fallback.lng);
      setLocRadiusKm(locationSetup.radiusKm ?? DEFAULT_RADIUS_KM);
    }
  }, [locationSetup]);

  useEffect(() => {
    if (needsSetup) {
      setEditing(true);
    }
  }, [needsSetup]);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setAge(profile.age != null ? String(profile.age) : '');
      setGender(profile.gender || 'FEMALE');
      setCity(profile.city || 'Bengaluru');
      setOccupation(profile.occupation || 'STUDENT');
      setOrganization(profile.organization || '');
      setBio(profile.bio || '');
      setWorkLabel(profile.workLabel || '');
      setWorkLat(profile.workLat != null ? String(profile.workLat) : '');
      setWorkLng(profile.workLng != null ? String(profile.workLng) : '');
      setPhotoPreview(profile.photoUrl || null);
      setPhotoFile(null);
    } else {
      setName(userEmail ? userEmail.split('@')[0] : '');
      setAge('');
      setGender('FEMALE');
      setCity('Bengaluru');
      setOccupation('STUDENT');
      setOrganization('');
      setBio('');
      setWorkLabel('');
      setWorkLat('');
      setWorkLng('');
      setPhotoPreview(null);
      setPhotoFile(null);
    }
  }, [profile, userEmail]);

  const locationMode = locationSetup?.lookingFor || mode || null;

  if (!isAuthenticated) {
    return (
      <div>
        <PageHeading
          eyebrow="Your roomie profile"
          title="A good first impression."
          description="Sign in to create your profile, verify email ownership, and share your workplace or campus."
        />
        <Surface className="mx-auto max-w-xl p-8 text-center space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Sign in to manage your profile</h2>
          <p className="text-sm text-muted-foreground">
            Your profile helps hosts and flatmates get to know your routine and neighbourhood.
          </p>
          <Button onClick={onOpenAuth} className="min-h-[44px] rounded-lg">
            <LogIn aria-hidden="true" /> Sign in or sign up
          </Button>
        </Surface>
      </div>
    );
  }

  if (loading) {
    return (
      <div>
        <PageHeading
          eyebrow="Your roomie profile"
          title="A good first impression."
          description="Loading your profile details..."
        />
        <Surface className="p-8 animate-pulse space-y-4">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-full bg-muted" />
            <div className="space-y-2">
              <div className="h-5 w-44 rounded bg-muted" />
              <div className="h-4 w-56 rounded bg-muted" />
            </div>
          </div>
          <div className="h-24 rounded-lg bg-muted" />
        </Surface>
      </div>
    );
  }

  const handlePhotoPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo size must be under 5 MB.');
      return;
    }

    setError('');
    if (profile) {
      setPhotoBusy(true);
      try {
        const res = await uploadProfilePhoto(file);
        onProfileUpdated(res.profile);
        onNotice('Your profile photo has been updated.');
      } catch (err) {
        setError(err?.message || 'Failed to upload profile photo.');
      } finally {
        setPhotoBusy(false);
      }
    } else {
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleDeletePhoto = async () => {
    if (!profile) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    setPhotoBusy(true);
    setError('');
    try {
      const res = await deleteProfilePhoto();
      onProfileUpdated(res.profile);
      onNotice('Profile photo removed.');
    } catch (err) {
      setError(err?.message || 'Failed to remove profile photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    const ageNum = Number(age);
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!Number.isInteger(ageNum) || ageNum < 18 || ageNum > 100) {
      setError('Age must be a whole number between 18 and 100.');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your city.');
      return;
    }

    setSaving(true);
    try {
      const res = await saveProfile({
        name: name.trim(),
        age: ageNum,
        gender,
        city: city.trim(),
        occupation,
        organization: organization.trim() || null,
        bio: bio.trim() || null,
        workLabel: workLabel.trim() || null,
        workLat: workLat !== '' ? Number(workLat) : null,
        workLng: workLng !== '' ? Number(workLng) : null,
      });
      let updated = res.profile;

      if (!profile && photoFile) {
        try {
          const photoRes = await uploadProfilePhoto(photoFile);
          updated = photoRes.profile;
        } catch (photoErr) {
          onNotice(`Profile saved, but photo upload failed: ${photoErr.message}`);
        }
      }

      onProfileUpdated(updated);
      setEditing(false);
      setPhotoFile(null);
      onNotice(profile ? 'Your profile has been updated.' : 'Your profile is live!');
    } catch (err) {
      setError(err?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLocationSettings = async (e) => {
    e.preventDefault();
    setLocError('');
    if (!locationMode) {
      setLocError('Choose whether you are looking for a room or hosting one in Lifestyle & budget first.');
      return;
    }
    if (locationMode === 'NEED_ROOM' && !RADIUS_PRESETS_KM.includes(Number(locRadiusKm))) {
      setLocError('Choose a search radius of 2, 5, or 10 km to save your location.');
      return;
    }

    setLocSaving(true);
    try {
      const payload = {
        city: locCity?.trim() || DEFAULT_CITY,
        latitude: Number(locLat),
        longitude: Number(locLng),
      };
      if (locationMode === 'NEED_ROOM') {
        payload.radiusKm = Number(locRadiusKm);
      }
      const saved = await saveLocationSetup(payload);
      onLocationUpdated?.(saved);
      setEditingLocation(false);
      onNotice?.(
        locationMode === 'NEED_ROOM'
          ? 'Your search location has been updated.'
          : 'Your flat location has been updated.'
      );
    } catch (err) {
      setLocError(err?.message || 'Failed to update location settings.');
    } finally {
      setLocSaving(false);
    }
  };

  const displayName = profile?.name || userEmail?.split('@')[0] || 'Your profile';

  return (
    <div>
      <PageHeading
        eyebrow="Your roomie profile"
        title={needsSetup ? 'Set up your profile first.' : 'A good first impression.'}
        description="A little about you helps the right people find you."
      />

      {needsSetup ? (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-primary/25 bg-primary/10 px-4 py-3 text-sm text-foreground">
          <UserRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Complete your basic details below so you can publish listings and see compatible flatmate matches.
          </span>
        </div>
      ) : null}

      <Surface className="p-5 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
          <InitialAvatar name={displayName} photoUrl={photoPreview} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words font-display text-2xl font-semibold text-foreground">
                {displayName}
              </h2>
              {profile?.emailVerified ? (
                <EmailVerifiedPill />
              ) : profile ? (
                <Badge variant="outline">Email not verified</Badge>
              ) : (
                <Badge variant="outline">Profile setup needed</Badge>
              )}
            </div>
            {profile ? (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span>{profile.age} years old</span>
                <span aria-hidden="true">·</span>
                <span>{GENDER_LABELS[profile.gender] || profile.gender}</span>
                <span aria-hidden="true">·</span>
                <span>{formatOccupation(profile.occupation)}</span>
                <span aria-hidden="true">·</span>
                <span>{capitalizeWords(profile.city)}</span>
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Signed in as {userEmail}. Fill out your profile below.
              </p>
            )}
          </div>
          {profile ? (
            <Button
              type="button"
              className="min-h-[44px] w-fit rounded-lg"
              onClick={() => {
                setError('');
                setEditing((v) => !v);
              }}
              variant="outline"
            >
              <UserRound aria-hidden="true" /> {editing ? 'Cancel edit' : 'Edit profile'}
            </Button>
          ) : null}
        </div>

        {editing ? (
          <form className="mt-7 grid gap-6 border-t border-border pt-6" onSubmit={handleSave}>
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-muted/40 p-4">
              <InitialAvatar name={name || displayName} photoUrl={photoPreview} size="lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-semibold text-foreground">Profile photo</p>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG, or WebP up to 5 MB.
                </p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                    <Camera className="size-3.5" aria-hidden="true" />
                    {photoBusy ? 'Uploading...' : photoPreview ? 'Change photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handlePhotoPick}
                      disabled={photoBusy}
                      className="hidden"
                    />
                  </label>
                  {photoPreview ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={photoBusy}
                      onClick={handleDeletePhoto}
                      className="min-h-[40px] rounded-lg text-destructive hover:text-destructive"
                    >
                      <Trash2 aria-hidden="true" /> Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium" htmlFor="profile-name">
                Full name *
                <Input
                  id="profile-name"
                  maxLength={80}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Mehta"
                  className="h-11 rounded-lg"
                />
              </label>

              <label className="grid gap-2 text-sm font-medium" htmlFor="profile-age">
                Age (18–100) *
                <Input
                  id="profile-age"
                  type="number"
                  min={18}
                  max={100}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 23"
                  className="h-11 rounded-lg"
                />
              </label>

              <label className="grid gap-2 text-sm font-medium" htmlFor="profile-city">
                City *
                <Input
                  id="profile-city"
                  maxLength={80}
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className="h-11 rounded-lg"
                />
              </label>

              <label className="grid gap-2 text-sm font-medium" htmlFor="profile-org">
                College or company (optional)
                <Input
                  id="profile-org"
                  maxLength={120}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. IISc, Flipkart, IIIT"
                  className="h-11 rounded-lg"
                />
              </label>
            </div>

            <ChoiceGroup
              label="Gender *"
              value={gender}
              options={GENDER_OPTIONS}
              onChange={setGender}
            />

            <ChoiceGroup
              label="What you do *"
              value={occupation}
              options={OCCUPATION_OPTIONS}
              onChange={setOccupation}
            />

            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Workplace or campus area (optional)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Pin your approximate commute anchor to see distances on rooms.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {workLat !== '' && workLng !== '' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setWorkLat('');
                        setWorkLng('');
                      }}
                      className="min-h-[36px] text-xs text-destructive"
                    >
                      Clear pin
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (!showWorkMap && (workLat === '' || workLng === '')) {
                        const coords = getCityCoords(city);
                        setWorkLat(String(coords.lat));
                        setWorkLng(String(coords.lng));
                      }
                      setShowWorkMap((v) => !v);
                    }}
                    className="min-h-[36px] rounded-lg text-xs"
                  >
                    <MapPin aria-hidden="true" />
                    {showWorkMap ? 'Hide location search' : 'Search or pin location'}
                  </Button>
                </div>
              </div>

              <label className="grid gap-1.5 text-xs font-medium text-muted-foreground" htmlFor="profile-work-label">
                Area label
                <Input
                  id="profile-work-label"
                  maxLength={120}
                  value={workLabel}
                  onChange={(e) => setWorkLabel(e.target.value)}
                  placeholder="e.g. Indiranagar, Whitefield, BKC"
                  className="h-10 rounded-lg text-sm text-foreground"
                />
              </label>

              {showWorkMap ? (
                <LocationRadiusPicker
                  mode={null}
                  city={city}
                  latitude={
                    workLat !== '' && workLng !== ''
                      ? Number(workLat)
                      : getCityCoords(city).lat
                  }
                  longitude={
                    workLat !== '' && workLng !== ''
                      ? Number(workLng)
                      : getCityCoords(city).lng
                  }
                  radiusKm={null}
                  mapHeightClass="h-40"
                  onChange={(next) => {
                    setWorkLat(String(next.latitude));
                    setWorkLng(String(next.longitude));
                    if (next.label) setWorkLabel(next.label);
                  }}
                />
              ) : null}
            </div>

            <label className="grid gap-2 text-sm font-medium" htmlFor="profile-bio">
              <div className="flex items-center justify-between">
                <span>About you (optional)</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {bio.length}/1000
                </span>
              </div>
              <Textarea
                id="profile-bio"
                rows={3}
                maxLength={1000}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a bit about your daily routine, hobbies, or what kind of flatmate vibe you enjoy."
                className="rounded-lg"
              />
            </label>

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              {profile ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                  className="min-h-[44px] rounded-lg"
                >
                  Cancel
                </Button>
              ) : null}
              <Button type="submit" disabled={saving} className="min-h-[44px] rounded-lg">
                {saving ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    Save profile <Check aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : profile ? (
          <>
            <div className="mt-7 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
              <ProfileFact
                icon={FileText}
                label="Work / study"
                value={
                  profile.organization
                    ? `${formatOccupation(profile.occupation)} at ${profile.organization}`
                    : formatOccupation(profile.occupation)
                }
              />
              <ProfileFact
                icon={MapPin}
                label="City"
                value={capitalizeWords(profile.city)}
              />
              <ProfileFact
                icon={Building}
                label="Commute anchor"
                value={profile.workLabel || 'Not pinned yet'}
              />
            </div>

            {profile.bio ? (
              <div className="mt-7 border-t border-border pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  About me
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-foreground">
                  {profile.bio}
                </p>
              </div>
            ) : null}
          </>
        ) : null}
      </Surface>

      <Surface className="mt-6 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              {locationMode === 'HAVE_ROOM'
                ? 'Pin your flat'
                : locationMode === 'NEED_ROOM'
                  ? 'Location & Search Radius'
                  : 'Location'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {locationMode === 'HAVE_ROOM'
                ? `Hosting in ${capitalizeWords(locationSetup?.city || DEFAULT_CITY)}.`
                : locationMode === 'NEED_ROOM'
                  ? `Searching within ${locationSetup?.radiusKm || DEFAULT_RADIUS_KM} km of ${capitalizeWords(locationSetup?.city || DEFAULT_CITY)}.`
                  : 'Choose whether you are looking for a room or hosting one in Lifestyle & budget to set your location.'}
            </p>
          </div>
          {locationMode ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLocError('');
                setEditingLocation((v) => !v);
              }}
              className="min-h-[44px] rounded-lg"
            >
              <MapPin aria-hidden="true" />
              {editingLocation ? 'Cancel' : 'Change location'}
            </Button>
          ) : null}
        </div>

        {editingLocation && locationMode ? (
          <form onSubmit={handleSaveLocationSettings} className="mt-6 space-y-5 border-t border-border pt-6">
            {locError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{locError}</span>
              </div>
            ) : null}

            <LocationRadiusPicker
              mode={locationMode}
              city={locCity}
              latitude={locLat}
              longitude={locLng}
              radiusKm={locRadiusKm}
              pinConfigured={Boolean(locationSetup?.locationConfigured)}
              mapHeightClass="h-56"
              onChange={(next) => {
                setLocCity(next.city);
                setLocLat(next.latitude);
                setLocLng(next.longitude);
                if (next.radiusKm != null) setLocRadiusKm(next.radiusKm);
              }}
            />

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditingLocation(false)}
                className="min-h-[44px] rounded-lg"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={locSaving} className="min-h-[44px] rounded-lg">
                {locSaving ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    Save location <Check aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </form>
        ) : null}
      </Surface>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div>
          <p className="flex items-center gap-2 font-semibold text-foreground">
            <Mail className="size-4 text-primary" aria-hidden="true" />
            {userEmail}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Email ownership verified during sign-up.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onLogout}
          className="min-h-[44px] rounded-lg"
        >
          <LogOut aria-hidden="true" /> Sign out
        </Button>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-secondary/40 p-4">
        <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-success-foreground" />
        <p className="text-sm leading-5 text-muted-foreground">
          Your email address is never shown to other users on listings or matches.
        </p>
      </div>
    </div>
  );
}

function ProfileFact({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0 border-l-2 border-border pl-4">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 text-primary" />
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}
