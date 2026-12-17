import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Check,
  MapPin,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  addListingPhotos,
  createListing,
  deleteListingPhoto,
  updateListing,
} from '../api/listings';
import LeafletMap from '../components/common/LeafletMap';
import { ChoiceGroup, PageHeading, SectionHeading } from '../components/common/SharedUI';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { getCityCoords } from '../utils/geo';

const COMMON_AMENITIES = [
  'High-Speed Wi-Fi',
  'Air Conditioning',
  'Attached Washroom',
  'Washing Machine',
  'Power Backup',
  'Cook & Maid Available',
  'Modular Kitchen',
  'Balcony',
  'Gated Security',
  'Gym & Fitness',
  'Car Parking',
  'Bike Parking',
  'Elevator / Lift',
  'Pet Friendly',
];

const ROOM_TYPE_OPTIONS = [
  { value: 'PRIVATE_ROOM', label: 'Private room' },
  { value: 'SHARED_ROOM', label: 'Shared room' },
  { value: 'ENTIRE_FLAT', label: 'Entire flat' },
];

const FURNISHING_OPTIONS = [
  { value: 'FURNISHED', label: 'Furnished' },
  { value: 'SEMI_FURNISHED', label: 'Semi-furnished' },
  { value: 'UNFURNISHED', label: 'Unfurnished' },
];

const GENDER_ALLOWED_OPTIONS = [
  { value: 'ANY', label: 'Anyone' },
  { value: 'MALE', label: 'Men only' },
  { value: 'FEMALE', label: 'Women only' },
];

export default function ListingFormPage({
  initialListing = null,
  locationSetup = null,
  defaultCity = 'Bengaluru',
  onCancel,
  onSaved,
  onNotice,
}) {
  const isEditing = Boolean(initialListing?.id);
  const todayStr = new Date().toISOString().split('T')[0];

  const resolvedDefaultCity = initialListing?.city || locationSetup?.city || defaultCity || 'Bengaluru';

  const [title, setTitle] = useState(initialListing?.title || '');
  const [city, setCity] = useState(resolvedDefaultCity);
  const [locality, setLocality] = useState(initialListing?.locality || '');
  const [addressHint, setAddressHint] = useState(initialListing?.addressHint || '');
  const [rentPerPerson, setRentPerPerson] = useState(
    initialListing?.rentPerPerson != null ? String(initialListing.rentPerPerson) : ''
  );
  const [deposit, setDeposit] = useState(
    initialListing?.deposit != null ? String(initialListing.deposit) : ''
  );
  const [roomType, setRoomType] = useState(initialListing?.roomType || 'PRIVATE_ROOM');
  const [furnishing, setFurnishing] = useState(initialListing?.furnishing || 'FURNISHED');
  const [genderAllowed, setGenderAllowed] = useState(initialListing?.genderAllowed || 'ANY');
  const [currentFlatmates, setCurrentFlatmates] = useState(
    initialListing?.currentFlatmates != null ? String(initialListing.currentFlatmates) : '1'
  );
  const [spotsAvailable, setSpotsAvailable] = useState(
    initialListing?.spotsAvailable != null ? String(initialListing.spotsAvailable) : '1'
  );
  const [availableFrom, setAvailableFrom] = useState(
    initialListing?.availableFrom || todayStr
  );
  const [amenities, setAmenities] = useState(
    Array.isArray(initialListing?.amenities)
      ? initialListing.amenities
      : ['High-Speed Wi-Fi', 'Washing Machine', 'Power Backup']
  );
  const [description, setDescription] = useState(initialListing?.description || '');

  const [coords, setCoords] = useState(() => {
    if (initialListing?.lat != null && initialListing?.lng != null) {
      return { lat: Number(initialListing.lat), lng: Number(initialListing.lng) };
    }
    if (locationSetup?.latitude != null && locationSetup?.longitude != null) {
      return { lat: Number(locationSetup.latitude), lng: Number(locationSetup.longitude) };
    }
    return getCityCoords(resolvedDefaultCity);
  });
  const [hasCustomPin, setHasCustomPin] = useState(
    Boolean(
      (initialListing?.lat != null && initialListing?.lng != null) ||
      (locationSetup?.latitude != null && locationSetup?.longitude != null)
    )
  );
  const [showLocationPicker, setShowLocationPicker] = useState(true);

  const [existingPhotos, setExistingPhotos] = useState(initialListing?.photos || []);
  const [photoFiles, setPhotoFiles] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleAmenity = (item) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const totalCount = existingPhotos.length + photoFiles.length + files.length;
    if (totalCount > 10) {
      setError('You can have at most 10 photos per listing.');
      return;
    }

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Each photo must be 5 MB or smaller.');
        return;
      }
    }

    setError('');
    setPhotoFiles((prev) => [...prev, ...files]);
    setPhotoPreviews((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  };

  const handleRemoveExistingPhoto = async (photoId) => {
    if (!initialListing?.id) return;
    setError('');
    try {
      const updated = await deleteListingPhoto(initialListing.id, photoId);
      setExistingPhotos(updated.photos || []);
      onNotice('Photo removed from listing.');
    } catch (err) {
      setError(err?.message || 'Failed to remove photo.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const rentNum = Number(rentPerPerson);
    if (!title.trim() || !city.trim() || !locality.trim()) {
      setError('Title, city, and neighbourhood are required.');
      return;
    }
    if (!Number.isFinite(rentNum) || rentNum < 1 || rentNum > 1000000) {
      setError('Monthly rent must be between ₹1 and ₹10,00,000.');
      return;
    }
    if (!isEditing && availableFrom < todayStr) {
      setError('Available from date cannot be in the past.');
      return;
    }

    const finalCoords = hasCustomPin ? coords : getCityCoords(city);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      city: city.trim(),
      locality: locality.trim(),
      addressHint: addressHint.trim() || null,
      lat: finalCoords.lat,
      lng: finalCoords.lng,
      rentPerPerson: rentNum,
      deposit: deposit !== '' ? Number(deposit) : 0,
      roomType,
      furnishing,
      genderAllowed,
      currentFlatmates: Number(currentFlatmates) || 0,
      spotsAvailable: Math.max(1, Number(spotsAvailable) || 1),
      amenities,
      availableFrom,
    };

    setSaving(true);
    try {
      let saved;
      if (isEditing) {
        const res = await updateListing(initialListing.id, payload);
        saved = res.data;
        if (photoFiles.length > 0) {
          saved = await addListingPhotos(initialListing.id, photoFiles);
        }
        onNotice('Your listing has been updated.');
      } else {
        const res = await createListing(payload, photoFiles);
        saved = res.data;
        onNotice('Your new listing is live!');
      }
      onSaved(saved, isEditing);
    } catch (err) {
      setError(err?.message || 'Failed to save listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading
        eyebrow="A good home, shared well"
        title={isEditing ? 'Edit room listing' : 'Create a room listing'}
        description="Set clear expectations so the right people know what to expect."
      />

      <form className="grid gap-7" onSubmit={handleSubmit}>
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <section>
          <SectionHeading title="The room" />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium sm:col-span-2" htmlFor="listing-title">
              Listing title *
              <Input
                className="h-11 rounded-lg"
                id="listing-title"
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A bright private room near the metro"
                required
                value={title}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="listing-city">
              City *
              <Input
                className="h-11 rounded-lg"
                id="listing-city"
                maxLength={80}
                onChange={(e) => {
                  const next = e.target.value;
                  setCity(next);
                  if (!hasCustomPin) setCoords(getCityCoords(next));
                }}
                required
                value={city}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="listing-locality">
              Neighbourhood / Locality *
              <Input
                className="h-11 rounded-lg"
                id="listing-locality"
                maxLength={120}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Indiranagar 12th Main"
                required
                value={locality}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium sm:col-span-2" htmlFor="listing-hint">
              Landmark or transit hint (optional)
              <Input
                className="h-11 rounded-lg"
                id="listing-hint"
                maxLength={200}
                onChange={(e) => setAddressHint(e.target.value)}
                placeholder="e.g. 5 min walk from metro station"
                value={addressHint}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="listing-rent">
              Monthly rent per person (₹) *
              <Input
                className="h-11 rounded-lg"
                id="listing-rent"
                min="1"
                max="1000000"
                onChange={(e) => setRentPerPerson(e.target.value)}
                placeholder="18000"
                required
                type="number"
                value={rentPerPerson}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="listing-deposit">
              Security deposit (₹)
              <Input
                className="h-11 rounded-lg"
                id="listing-deposit"
                min="0"
                max="10000000"
                onChange={(e) => setDeposit(e.target.value)}
                placeholder="36000"
                type="number"
                value={deposit}
              />
            </label>

            <label className="grid gap-2 text-sm font-medium" htmlFor="listing-movein">
              Available from *
              <Input
                className="h-11 rounded-lg"
                id="listing-movein"
                type="date"
                min={isEditing ? undefined : todayStr}
                required
                onChange={(e) => setAvailableFrom(e.target.value)}
                value={availableFrom}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-2 text-sm font-medium" htmlFor="listing-flatmates">
                Current flatmates
                <Input
                  id="listing-flatmates"
                  type="number"
                  min="0"
                  max="20"
                  value={currentFlatmates}
                  onChange={(e) => setCurrentFlatmates(e.target.value)}
                  className="h-11 rounded-lg"
                />
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="listing-spots">
                Spots open *
                <Input
                  id="listing-spots"
                  type="number"
                  min="1"
                  max="20"
                  required
                  value={spotsAvailable}
                  onChange={(e) => setSpotsAvailable(e.target.value)}
                  className="h-11 rounded-lg"
                />
              </label>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-border bg-muted/30 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                <span className="font-semibold text-foreground">Map pin</span>
                <span className="text-muted-foreground">
                  ({coords.lat.toFixed(3)}, {coords.lng.toFixed(3)})
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowLocationPicker((v) => !v)}
                className="min-h-[36px] rounded-lg text-xs"
              >
                {showLocationPicker ? 'Hide map' : 'Adjust pin on map'}
              </Button>
            </div>
            {showLocationPicker ? (
              <div className="space-y-1.5">
                <LeafletMap
                  pickerMode
                  pickedLocation={coords}
                  onPickLocation={(picked) => {
                    setCoords(picked);
                    setHasCustomPin(true);
                  }}
                  heightClass="h-52"
                  zoom={12}
                />
                <p className="text-xs text-muted-foreground">
                  Click or drag the pin to mark where the flat is. We never show your exact pin to other users — only an approximate neighborhood area.
                </p>
              </div>
            ) : null}
          </div>
        </section>

        <section className="grid gap-6 border-t border-border pt-6 sm:grid-cols-3">
          <ChoiceGroup
            label="Room type"
            value={roomType}
            options={ROOM_TYPE_OPTIONS}
            onChange={setRoomType}
          />
          <ChoiceGroup
            label="Furnishing"
            value={furnishing}
            options={FURNISHING_OPTIONS}
            onChange={setFurnishing}
          />
          <ChoiceGroup
            label="Gender allowed"
            value={genderAllowed}
            options={GENDER_ALLOWED_OPTIONS}
            onChange={setGenderAllowed}
          />
        </section>

        <section className="border-t border-border pt-6 space-y-5">
          <div>
            <p className="mb-3 text-sm font-semibold text-foreground">Amenities</p>
            <div className="flex flex-wrap gap-2">
              {COMMON_AMENITIES.map((item) => {
                const selected = amenities.includes(item);
                return (
                  <Button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAmenity(item)}
                    variant={selected ? 'secondary' : 'outline'}
                    className="min-h-[38px] rounded-full px-3 text-xs"
                  >
                    {selected ? <Check aria-hidden="true" className="size-3.5" /> : null}
                    {item}
                  </Button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">
              Photos (up to 10 · JPEG, PNG, WebP · max 5 MB each)
            </p>
            <div className="rounded-lg border border-dashed border-border p-4 text-center">
              <input
                type="file"
                id="roomie-listing-photos"
                multiple
                accept="image/png, image/jpeg, image/webp"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <label
                htmlFor="roomie-listing-photos"
                className="inline-flex cursor-pointer flex-col items-center gap-2 py-2"
              >
                <div className="grid size-10 place-items-center rounded-full bg-primary/10 text-primary">
                  <Upload className="size-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-foreground">
                  Click to add room photos
                </span>
              </label>

              {(existingPhotos.length > 0 || photoPreviews.length > 0) ? (
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-4">
                  {existingPhotos.map((photo) => (
                    <div
                      key={photo.id}
                      className="relative aspect-video overflow-hidden rounded-lg bg-muted"
                    >
                      <img src={photo.url} alt="Listing photo" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemoveExistingPhoto(photo.id)}
                        aria-label="Remove existing photo"
                        className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/70 text-white hover:bg-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                  {photoPreviews.map((url, idx) => (
                    <div
                      key={url}
                      className="relative aspect-video overflow-hidden rounded-lg bg-muted"
                    >
                      <img src={url} alt={`New photo ${idx + 1}`} className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFiles((prev) => prev.filter((_, i) => i !== idx));
                          setPhotoPreviews((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        aria-label="Remove pending photo"
                        className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/70 text-white hover:bg-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <label className="grid gap-2 text-sm font-medium" htmlFor="listing-description">
            House notes &amp; description (optional)
            <Textarea
              id="listing-description"
              maxLength={2000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share what makes the home work well, flatmate vibes, or neighbourhood details..."
              className="rounded-lg"
            />
          </label>
        </section>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="min-h-[44px] rounded-lg"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="min-h-[44px] rounded-lg">
            {saving ? (
              <>
                <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                {isEditing ? 'Saving changes...' : 'Publishing...'}
              </>
            ) : (
              <>
                <BedDouble aria-hidden="true" />
                {isEditing ? 'Save changes' : 'Publish listing'}
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
