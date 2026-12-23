import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building,
  Camera,
  Check,
  FileText,
  Home,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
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
import {
  capitalizeWords,
  formatBudgetRange,
  formatDate,
  formatOccupation,
  GENDER_LABELS,
} from '../utils/formatters';
import {
  CLEANLINESS_SCALE,
  ELIGIBLE_DEAL_BREAKERS,
  NOISE_LEVEL_SCALE,
  formatPreferenceLabel,
} from '../utils/preferencesConstants';
import { DEFAULT_CITY, DEFAULT_RADIUS_KM, RADIUS_PRESETS_KM, getCityCoords } from '../utils/geo';
import { getProfileReadiness } from '../utils/profileReadiness';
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

function scaleShortLabel(scale, value) {
  const label = scale?.labels?.[value];
  return label ? label.split('(')[0].trim() : '';
}

function verificationMessage(profile, userEmail) {
  if (profile?.emailVerified) {
    return 'Email ownership is confirmed for this account. The Email verified badge only reflects email ownership.';
  }
  if (profile) {
    return `Email not verified yet for ${userEmail || 'this account'}. The Email verified badge appears only after email ownership is confirmed.`;
  }
  return 'No profile saved yet. Email verification status appears here once your account and profile are set up.';
}

export default function RoomieProfileView({
  isAuthenticated,
  userEmail,
  profile,
  preferences = null,
  mode = null,
  locationSetup,
  loading,
  onNavigate,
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
          description="Sign in to create your profile, confirm email ownership, and share your workplace or campus."
        />
        <Surface className="mx-auto max-w-xl space-y-4 p-8 text-center">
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
        <Surface className="animate-pulse space-y-4 p-8">
          <div className="flex items-center gap-4">
            <div className="size-20 rounded-full bg-muted sm:size-24" />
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
  const isSearchMode = locationMode === 'NEED_ROOM';
  const isHostMode = locationMode === 'HAVE_ROOM';
  const savedAreaCity = capitalizeWords(locationSetup?.city || DEFAULT_CITY);
  const savedRadiusKm = Number(locationSetup?.radiusKm) || DEFAULT_RADIUS_KM;
  const areaConfigured = Boolean(locationSetup?.locationConfigured);

  const searchLocationValue = !locationMode
    ? 'Not set yet'
    : areaConfigured
      ? isSearchMode
        ? `Within ${savedRadiusKm} km of ${savedAreaCity}`
        : `Flat in ${savedAreaCity}`
      : 'Not saved yet';
  const searchLocationHint = !locationMode
    ? 'Choose your role in Lifestyle & budget to set this.'
    : isSearchMode
      ? 'Where you want to live and how far you will search.'
      : 'The area where your flat is located.';

  const commuteAnchorValue = profile?.workLabel
    ? profile.workLabel
    : profile?.workLat != null && profile?.workLng != null
      ? 'Pinned on map'
      : 'Not pinned yet';
  const commuteAnchorHint = 'Workplace or campus used for distance estimates only.';

  const dealBreakerLabels = (preferences?.dealBreakers || [])
    .map((key) => ELIGIBLE_DEAL_BREAKERS.find((item) => item.key === key)?.label || key)
    .filter(Boolean);

  const hasSavedBudget =
    preferences?.budgetMin != null && preferences?.budgetMax != null;

  const lifestyleHighlights = preferences
    ? [
        {
          label: 'Looking for',
          value: formatPreferenceLabel('lookingFor', preferences.lookingFor) || 'Not set',
        },
        {
          label: 'Monthly budget',
          value: hasSavedBudget
            ? formatBudgetRange(preferences.budgetMin, preferences.budgetMax)
            : 'Not set',
        },
        {
          label: 'Move-in date',
          value: preferences.moveInDate ? formatDate(preferences.moveInDate) : 'Flexible',
        },
        {
          label: 'Sleep schedule',
          value: formatPreferenceLabel('sleepSchedule', preferences.sleepSchedule) || 'Not set',
        },
        {
          label: 'Work mode',
          value: formatPreferenceLabel('workMode', preferences.workMode) || 'Not set',
        },
        {
          label: 'Cleanliness',
          value: `${preferences.cleanliness ?? '—'}/5${
            preferences.cleanliness != null
              ? ` (${scaleShortLabel(CLEANLINESS_SCALE, preferences.cleanliness)})`
              : ''
          }`,
        },
        {
          label: 'Noise tolerance',
          value: `${preferences.noiseLevel ?? '—'}/5${
            preferences.noiseLevel != null
              ? ` (${scaleShortLabel(NOISE_LEVEL_SCALE, preferences.noiseLevel)})`
              : ''
          }`,
        },
        {
          label: 'Food at home',
          value: formatPreferenceLabel('diet', preferences.diet) || 'Not set',
        },
        {
          label: 'Smoking',
          value: formatPreferenceLabel('smoking', preferences.smoking) || 'Not set',
        },
        {
          label: 'Drinking',
          value: formatPreferenceLabel('drinking', preferences.drinking) || 'Not set',
        },
        {
          label: 'Guests at home',
          value: formatPreferenceLabel('guests', preferences.guests) || 'Not set',
        },
        {
          label: 'Flatmate preference',
          value:
            formatPreferenceLabel('genderPreference', preferences.genderPreference) ||
            'Any gender',
        },
        {
          label: 'Must-haves',
          value: dealBreakerLabels.length > 0 ? dealBreakerLabels.join(', ') : 'None selected',
        },
      ]
    : [];

  const locationTitle = isHostMode
    ? 'Your flat location'
    : isSearchMode
      ? 'Search location'
      : 'Location settings';
  const locationDescription = isHostMode
    ? areaConfigured
      ? `Your flat is listed in ${savedAreaCity}.`
      : 'Pin where your flat is located so renters can judge the commute.'
    : isSearchMode
      ? areaConfigured
        ? `Rooms are recommended within ${savedRadiusKm} km of ${savedAreaCity}.`
        : 'Pin your search center and choose a 2, 5 or 10 km radius.'
      : 'Choose whether you are looking for a room or hosting one in Lifestyle & budget to set your location.';

  const readiness = getProfileReadiness({
    isAuthenticated,
    profile,
    preferences,
    locationSetup,
  });

  return (
    <div className="max-w-[1120px]">
      <PageHeading
        eyebrow="Your roomie profile"
        title={needsSetup ? 'Set up your profile' : 'Your roomie profile'}
        description="A little about you helps the right people find you."
      />

      {needsSetup ? (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-primary/25 bg-primary-tint px-4 py-3 text-sm text-foreground">
          <UserRound className="mt-0.5 size-4 shrink-0 text-primary-text" aria-hidden="true" />
          <span>
            Complete your basic details below so you can publish listings and see compatible
            flatmate matches.
          </span>
        </div>
      ) : null}

      <Surface className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
            <InitialAvatar name={displayName} photoUrl={photoPreview} size="xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="break-words font-display text-2xl font-semibold leading-8 text-foreground">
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
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span>{profile.age} years old</span>
                  <span>{GENDER_LABELS[profile.gender] || profile.gender}</span>
                  <span>{formatOccupation(profile.occupation)}</span>
                  {profile.organization ? <span>at {profile.organization}</span> : null}
                  <span>{capitalizeWords(profile.city)}</span>
                </div>
              ) : (
                <p className="mt-2 break-words text-sm text-muted-foreground">
                  Signed in as {userEmail}. Fill out your profile below.
                </p>
              )}
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-64 sm:self-start lg:w-60">
            <div className="grid gap-2">
              {profile ? (
                <Button
                  type="button"
                  className="min-h-[44px] w-full rounded-control"
                  onClick={() => {
                    setError('');
                    setEditing((v) => !v);
                  }}
                  variant="outline"
                >
                  <UserRound aria-hidden="true" /> {editing ? 'Cancel edit' : 'Edit profile'}
                </Button>
              ) : null}
              <Button
                type="button"
                className="min-h-[44px] w-full rounded-control"
                onClick={() => onNavigate?.('lifestyle')}
                variant="outline"
              >
                <SlidersHorizontal aria-hidden="true" />
                {preferences ? 'Edit preferences' : 'Set lifestyle & budget'}
              </Button>
            </div>
            <div className="rounded-inset bg-inset p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Profile readiness</p>
                <span className="font-display text-sm font-bold tabular-nums text-primary-text">
                  {readiness.completeness}%
                </span>
              </div>
              <div
                role="img"
                aria-label={`Profile readiness ${readiness.completeness} percent`}
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/70"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${readiness.completeness}%` }}
                />
              </div>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">
                {readiness.missingSteps.length === 0
                  ? 'All setup steps complete'
                  : `${readiness.completedCount} of ${readiness.totalCount} steps complete`}
              </p>
            </div>
          </div>
        </div>

        {editing ? (
          <form className="mt-6 grid gap-6 border-t border-border pt-6" onSubmit={handleSave}>
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-inset p-4">
              <InitialAvatar name={name || displayName} photoUrl={photoPreview} size="lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-semibold text-foreground">Profile photo</p>
                <p className="text-sm leading-5 text-muted-foreground">JPG, PNG, or WebP up to 5 MB.</p>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-inset">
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
                      className="min-h-[44px] rounded-lg text-destructive hover:text-destructive"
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
                Profile city *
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

            <p className="-mt-2 text-sm leading-5 text-muted-foreground">
              Your profile city is shown on your profile. Search area and commute anchor are managed
              separately below.
            </p>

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

            <div className="space-y-3 rounded-lg border border-border bg-inset p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Commute anchor (optional)
                  </p>
                  <p className="text-sm leading-5 text-muted-foreground">
                    Pin your approximate workplace or campus to see distances on rooms.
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
                      className="min-h-[44px] text-sm text-destructive"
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
                    className="min-h-[44px] rounded-lg text-sm"
                  >
                    <MapPin aria-hidden="true" />
                    {showWorkMap ? 'Hide location search' : 'Search or pin location'}
                  </Button>
                </div>
              </div>

              <label
                className="grid gap-1.5 text-sm font-medium text-muted-foreground"
                htmlFor="profile-work-label"
              >
                Area label
                <Input
                  id="profile-work-label"
                  maxLength={120}
                  value={workLabel}
                  onChange={(e) => setWorkLabel(e.target.value)}
                  placeholder="e.g. Indiranagar, Whitefield, BKC"
                  className="h-11 rounded-lg text-sm text-foreground"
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
                  mapHeightClass="h-56 sm:h-64"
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
                <span>About me (optional)</span>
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
            <div className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
              <ProfileFact
                icon={MapPin}
                label="Profile city"
                value={capitalizeWords(profile.city)}
                hint="The city shown on your profile."
              />
              <ProfileFact
                icon={isHostMode ? Home : Navigation}
                label={isHostMode ? 'Flat location' : 'Search location'}
                value={searchLocationValue}
                hint={searchLocationHint}
              />
              <ProfileFact
                icon={Building}
                label="Commute anchor"
                value={commuteAnchorValue}
                hint={commuteAnchorHint}
              />
            </div>

            <div className="mt-6 border-t border-border pt-6">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-primary-text" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold leading-6 text-foreground">
                  About me
                </h3>
              </div>
              {profile.bio ? (
                <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[15px] leading-6 text-foreground">
                  {profile.bio}
                </p>
              ) : (
                <p className="mt-2 max-w-[65ch] text-sm leading-6 text-muted-foreground">
                  No intro added yet. Share a little about your routine, hobbies or the kind of
                  home you enjoy so flatmates can get to know you.
                </p>
              )}
            </div>
          </>
        ) : null}
      </Surface>

      <Surface className="mt-6 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-xl font-semibold leading-7 text-foreground">
            Lifestyle highlights
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">
            A quick look at the habits and budget you have saved.
          </p>
        </div>

        {preferences ? (
          <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-3">
            {lifestyleHighlights.map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 break-words text-sm font-semibold leading-5 text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="mt-5 rounded-inset bg-inset p-4 text-sm leading-6 text-muted-foreground">
            No lifestyle preferences saved yet. Add your budget, routine and habits so matching
            reflects how you live.
          </div>
        )}
      </Surface>

      <Surface className="mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold leading-7 text-foreground">
              {locationTitle}
            </h2>
            <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">
              {locationDescription}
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

        {locationMode && !editingLocation ? (
          <div className="mt-5 grid gap-3 rounded-inset bg-inset p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                {isSearchMode ? 'Search center' : 'Flat area'}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {areaConfigured ? savedAreaCity : 'Not saved yet'}
              </p>
            </div>
            {isSearchMode ? (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Search radius</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{savedRadiusKm} km</p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Profile city</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {profile?.city ? capitalizeWords(profile.city) : 'Not set'}
                </p>
              </div>
            )}
          </div>
        ) : null}

        {editingLocation && locationMode ? (
          <form
            onSubmit={handleSaveLocationSettings}
            className="mt-6 space-y-5 border-t border-border pt-6"
          >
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
              mapHeightClass="h-64 sm:h-80"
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
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Mail className="size-4 shrink-0 text-primary-text" aria-hidden="true" />
            <span className="break-all">{userEmail}</span>
          </p>
          <p className="mt-1 max-w-[65ch] text-sm leading-5 text-muted-foreground">
            {verificationMessage(profile, userEmail)}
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

function ProfileFact({ icon: Icon, label, value, hint }) {
  return (
    <div className="min-w-0 border-l-2 border-border pl-4">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
        {label}
      </p>
      <p className="mt-1.5 break-words text-sm font-semibold text-foreground">{value}</p>
      {hint ? <p className="mt-1 text-sm leading-5 text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
