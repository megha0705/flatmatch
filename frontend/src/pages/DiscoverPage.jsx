import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { searchListings } from '../api/listings';
import { saveLocationSetup } from '../api/location';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import LeafletMap from '../components/common/LeafletMap';
import LocationRadiusPicker from '../components/common/LocationRadiusPicker';
import {
  DEFAULT_CITY,
  RADIUS_PRESETS_KM,
  getCityCoords,
} from '../utils/geo';
import { ListingCard, PageHeading, Surface } from '../components/common/SharedUI';

const PAGE_SIZE = 9;

const POPULAR_CITIES = ['All', 'Bengaluru', 'Bangalore', 'Mumbai', 'Pune', 'Delhi NCR', 'Kolkata', 'Hyderabad', 'Chennai'];

const SORT_OPTIONS = [
  { value: 'newest_desc', label: 'Newest first', sort: 'newest', direction: 'desc' },
  { value: 'distance_asc', label: 'Closest first', sort: 'distance', direction: 'asc' },
  { value: 'rent_asc', label: 'Rent: Low to high', sort: 'rent', direction: 'asc' },
  { value: 'rent_desc', label: 'Rent: High to low', sort: 'rent', direction: 'desc' },
  { value: 'available_asc', label: 'Available soonest', sort: 'available', direction: 'asc' },
];

export default function RoomieDiscoverView({
  isAuthenticated = false,
  mode = null,
  locationSetup = null,
  onLocationUpdated = null,
  workLocation = null,
  defaultCity = '',
  onViewListing,
}) {
  const savedMode = mode || locationSetup?.lookingFor || null;
  const isSeeker = savedMode === 'NEED_ROOM';
  const hasSavedGeo =
    isSeeker && locationSetup?.latitude != null && locationSetup?.longitude != null;

  const [city, setCity] = useState(
    hasSavedGeo ? (locationSetup.city || DEFAULT_CITY) : (defaultCity || 'All')
  );
  const [searchCoords, setSearchCoords] = useState(() =>
    hasSavedGeo
      ? { lat: Number(locationSetup.latitude), lng: Number(locationSetup.longitude) }
      : getCityCoords(defaultCity || DEFAULT_CITY)
  );
  const [radiusKm, setRadiusKm] = useState(() =>
    hasSavedGeo ? (locationSetup.radiusKm ?? 10) : null
  );
  const [showAreaPicker, setShowAreaPicker] = useState(false);
  const [savingDefaultArea, setSavingDefaultArea] = useState(false);
  const [areaSavedNotice, setAreaSavedNotice] = useState('');
  const [hasEditedArea, setHasEditedArea] = useState(false);

  const [locality, setLocality] = useState('');
  const [minRent, setMinRent] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [roomType, setRoomType] = useState('ALL');
  const [furnishing, setFurnishing] = useState('ALL');
  const [genderAllowed, setGenderAllowed] = useState('ALL');
  const [availableBy, setAvailableBy] = useState('');
  const [sortOption, setSortOption] = useState('newest_desc');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [mapView, setMapView] = useState(false);

  const [listings, setListings] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!hasEditedArea && locationSetup?.latitude != null && locationSetup?.longitude != null) {
      setCity(locationSetup.city || DEFAULT_CITY);
      setSearchCoords({
        lat: Number(locationSetup.latitude),
        lng: Number(locationSetup.longitude),
      });
      setRadiusKm(locationSetup.radiusKm ?? 10);
      setPage(0);
    }
  }, [
    hasEditedArea,
    isSeeker,
    locationSetup?.city,
    locationSetup?.latitude,
    locationSetup?.longitude,
    locationSetup?.radiusKm,
  ]);

  const activeSort = useMemo(
    () => SORT_OPTIONS.find((opt) => opt.value === sortOption) || SORT_OPTIONS[0],
    [sortOption]
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (minRent !== '' && maxRent !== '' && Number(minRent) > Number(maxRent)) {
        setError('Minimum rent cannot be greater than maximum rent.');
        setListings([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const usingRadius = isSeeker && radiusKm != null && searchCoords?.lat != null && searchCoords?.lng != null;
        const effectiveSort =
          !usingRadius && activeSort.sort === 'distance' ? SORT_OPTIONS[0] : activeSort;

        const res = await searchListings(
          {
            city: !usingRadius && city !== 'All' && city.trim() ? city.trim() : undefined,
            locality: locality.trim() || undefined,
            minRent: minRent !== '' ? Number(minRent) : undefined,
            maxRent: maxRent !== '' ? Number(maxRent) : undefined,
            roomType,
            furnishing,
            genderAllowed,
            availableBy: availableBy || undefined,
            lat: usingRadius ? searchCoords.lat : undefined,
            lng: usingRadius ? searchCoords.lng : undefined,
            radiusKm: usingRadius ? Number(radiusKm) : undefined,
            useMyLocation: usingRadius ? true : false,
          },
          page,
          PAGE_SIZE,
          effectiveSort.sort,
          effectiveSort.direction
        );
        if (!active) return;
        setListings(Array.isArray(res.content) ? res.content : []);
        setTotalElements(Number(res.totalElements) || 0);
        setTotalPages(Number(res.totalPages) || 0);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load rooms right now.');
        setListings([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(load, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    city,
    isSeeker,
    searchCoords?.lat,
    searchCoords?.lng,
    radiusKm,
    locality,
    minRent,
    maxRent,
    roomType,
    furnishing,
    genderAllowed,
    availableBy,
    activeSort,
    page,
    reloadTick,
  ]);

  const resetFilters = () => {
    setHasEditedArea(false);
    if (isSeeker && locationSetup?.latitude != null && locationSetup?.longitude != null) {
      setCity(locationSetup.city || DEFAULT_CITY);
      setSearchCoords({
        lat: Number(locationSetup.latitude),
        lng: Number(locationSetup.longitude),
      });
      setRadiusKm(locationSetup.radiusKm ?? 10);
    } else {
      setCity('All');
      setSearchCoords(getCityCoords(defaultCity || DEFAULT_CITY));
      setRadiusKm(null);
    }
    setLocality('');
    setMinRent('');
    setMaxRent('');
    setRoomType('ALL');
    setFurnishing('ALL');
    setGenderAllowed('ALL');
    setAvailableBy('');
    setSortOption('newest_desc');
    setPage(0);
  };

  const handleSaveAsDefaultArea = async () => {
    if (!isAuthenticated || !isSeeker || !searchCoords) return;
    const selectedRadius = Number(radiusKm);
    if (!RADIUS_PRESETS_KM.includes(selectedRadius)) {
      setAreaSavedNotice('Choose a 2, 5, or 10 km radius to save a new default area.');
      return;
    }
    setSavingDefaultArea(true);
    setAreaSavedNotice('');
    try {
      const saved = await saveLocationSetup({
        city: city && city !== 'All' ? city : DEFAULT_CITY,
        latitude: Number(searchCoords.lat),
        longitude: Number(searchCoords.lng),
        radiusKm: selectedRadius,
      });
      onLocationUpdated?.(saved);
      setAreaSavedNotice('Saved as your default search area.');
    } catch (err) {
      setAreaSavedNotice(err?.message || 'Could not save default search area.');
    } finally {
      setSavingDefaultArea(false);
    }
  };

  const mapCenter = useMemo(() => {
    if (isSeeker && radiusKm != null && searchCoords?.lat != null && searchCoords?.lng != null) {
      return [searchCoords.lat, searchCoords.lng];
    }
    if (workLocation?.lat != null && workLocation?.lng != null) {
      return [workLocation.lat, workLocation.lng];
    }
    const coords = getCityCoords(city !== 'All' ? city : DEFAULT_CITY);
    return [coords.lat, coords.lng];
  }, [isSeeker, radiusKm, searchCoords, workLocation, city]);

  const searchArea = useMemo(() => {
    if (isSeeker && radiusKm != null && searchCoords?.lat != null && searchCoords?.lng != null) {
      return {
        lat: searchCoords.lat,
        lng: searchCoords.lng,
        radiusKm: Number(radiusKm),
        label: city && city !== 'All' ? city : 'Search pin',
      };
    }
    return null;
  }, [isSeeker, radiusKm, searchCoords, city]);

  return (
    <div>
      <PageHeading
        eyebrow="Your next move"
        title="Find a room that fits."
        description="Browse real rooms from verified accounts, with clear monthly prices and locations."
      />

      <Surface className="mb-6 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
          <label className="relative min-w-0" htmlFor="discover-locality">
            <span className="sr-only">Search locality or neighbourhood</span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="discover-locality"
              className="h-11 rounded-lg pl-10"
              onChange={(e) => {
                setLocality(e.target.value);
                setPage(0);
              }}
              placeholder="Locality or neighbourhood (e.g. Koramangala)"
              value={locality}
            />
          </label>

          <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="discover-city">
            City
            <Input
              id="discover-city"
              list="roomie-city-list"
              className="h-11 rounded-lg text-sm text-foreground"
              onChange={(e) => {
                const nextCity = e.target.value || 'All';
                setHasEditedArea(true);
                setCity(nextCity);
                if (nextCity !== 'All') {
                  const coords = getCityCoords(nextCity);
                  setSearchCoords(coords);
                }
                setPage(0);
              }}
              placeholder="All cities"
              value={city === 'All' ? '' : city}
            />
            <datalist id="roomie-city-list">
              {POPULAR_CITIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>

          <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="discover-max-rent">
            Monthly budget up to
            <Input
              id="discover-max-rent"
              className="h-11 rounded-lg text-sm text-foreground"
              min="0"
              onChange={(e) => {
                setMaxRent(e.target.value);
                setPage(0);
              }}
              placeholder="₹30,000"
              type="number"
              value={maxRent}
            />
          </label>

          <div className="flex items-end gap-2">
            <Button
              className="h-11 rounded-lg"
              onClick={() => setMapView(false)}
              variant={!mapView ? 'default' : 'outline'}
            >
              <List aria-hidden="true" /> List
            </Button>
            <Button
              className="h-11 rounded-lg"
              onClick={() => setMapView(true)}
              variant={mapView ? 'default' : 'outline'}
            >
              <MapPin aria-hidden="true" /> Map
            </Button>
          </div>
        </div>

        {isSeeker ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">Radius</span>
            {RADIUS_PRESETS_KM.map((km) => (
              <Button
                key={km}
                type="button"
                className="min-h-[36px] rounded-full px-3 text-xs"
                onClick={() => {
                  setHasEditedArea(true);
                  if (!searchCoords?.lat || !searchCoords?.lng) {
                    setSearchCoords(getCityCoords(city !== 'All' ? city : DEFAULT_CITY));
                  }
                  setRadiusKm(km);
                  setPage(0);
                }}
                variant={Number(radiusKm) === km ? 'default' : 'outline'}
              >
                {km} km
              </Button>
            ))}
            <Button
              type="button"
              className="min-h-[36px] rounded-full px-3 text-xs"
              onClick={() => {
                setHasEditedArea(true);
                setRadiusKm(null);
                setPage(0);
              }}
              variant={radiusKm == null ? 'default' : 'outline'}
            >
              Any distance
            </Button>
            {radiusKm != null && !RADIUS_PRESETS_KM.includes(Number(radiusKm)) ? (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                Saved: {radiusKm} km
              </span>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setAreaSavedNotice('');
                setShowAreaPicker((v) => !v);
              }}
              className="min-h-[36px] rounded-full px-3 text-xs text-primary"
            >
              <MapPin aria-hidden="true" className="size-3.5" />
              {showAreaPicker ? 'Hide area pin' : 'Change search pin'}
            </Button>
          </div>
        ) : null}

        {isSeeker && showAreaPicker ? (
          <div className="mt-4 space-y-3 rounded-lg border border-border bg-muted/25 p-4">
            <LocationRadiusPicker
              mode={savedMode}
              city={city === 'All' ? DEFAULT_CITY : city}
              latitude={searchCoords?.lat}
              longitude={searchCoords?.lng}
              radiusKm={radiusKm}
              allowAnyDistance
              mapHeightClass="h-52"
              onChange={(next) => {
                setHasEditedArea(true);
                setAreaSavedNotice('');
                setCity(next.city || 'All');
                setSearchCoords({ lat: next.latitude, lng: next.longitude });
                setRadiusKm(next.radiusKm);
                setPage(0);
              }}
            />
            {isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-muted-foreground">{areaSavedNotice}</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={savingDefaultArea}
                  onClick={handleSaveAsDefaultArea}
                  className="min-h-[36px] rounded-lg text-xs"
                >
                  <Check aria-hidden="true" className="size-3.5" />
                  {savingDefaultArea ? 'Saving...' : 'Save as my default location'}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <span className="mr-1 text-xs font-semibold text-muted-foreground">Room type</span>
          {[
            { value: 'ALL', label: 'Any room' },
            { value: 'PRIVATE_ROOM', label: 'Private room' },
            { value: 'SHARED_ROOM', label: 'Shared room' },
            { value: 'ENTIRE_FLAT', label: 'Entire flat' },
          ].map((opt) => (
            <Button
              key={opt.value}
              className="min-h-[36px] rounded-full px-3 text-xs"
              onClick={() => {
                setRoomType(opt.value);
                setPage(0);
              }}
              variant={roomType === opt.value ? 'secondary' : 'ghost'}
            >
              {opt.label}
            </Button>
          ))}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowMoreFilters((v) => !v)}
              className="min-h-[36px] rounded-full text-xs"
            >
              <SlidersHorizontal aria-hidden="true" />
              {showMoreFilters ? 'Less filters' : 'More filters'}
            </Button>
            <span className="text-xs font-medium text-muted-foreground">
              {loading ? 'Searching...' : `${totalElements} ${totalElements === 1 ? 'room' : 'rooms'}`}
            </span>
          </div>
        </div>

        {showMoreFilters ? (
          <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="filter-min-rent">
              Min rent (₹)
              <Input
                id="filter-min-rent"
                type="number"
                min="0"
                value={minRent}
                onChange={(e) => {
                  setMinRent(e.target.value);
                  setPage(0);
                }}
                placeholder="0"
                className="h-10 rounded-lg text-sm text-foreground"
              />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="filter-furnishing">
              Furnishing
              <select
                id="filter-furnishing"
                value={furnishing}
                onChange={(e) => {
                  setFurnishing(e.target.value);
                  setPage(0);
                }}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="ALL">All furnishings</option>
                <option value="FURNISHED">Furnished</option>
                <option value="SEMI_FURNISHED">Semi-furnished</option>
                <option value="UNFURNISHED">Unfurnished</option>
              </select>
            </label>

            <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="filter-gender">
              Gender allowed
              <select
                id="filter-gender"
                value={genderAllowed}
                onChange={(e) => {
                  setGenderAllowed(e.target.value);
                  setPage(0);
                }}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="ALL">Anyone</option>
                <option value="ANY">Open to anyone</option>
                <option value="MALE">Men only</option>
                <option value="FEMALE">Women only</option>
              </select>
            </label>

            <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="filter-available-by">
              Move-in by
              <Input
                id="filter-available-by"
                type="date"
                value={availableBy}
                onChange={(e) => {
                  setAvailableBy(e.target.value);
                  setPage(0);
                }}
                className="h-10 rounded-lg text-sm text-foreground"
              />
            </label>

            <label className="grid gap-1 text-xs font-semibold text-muted-foreground" htmlFor="filter-sort">
              Sort by
              <select
                id="filter-sort"
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  setPage(0);
                }}
                className="h-10 rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : null}
      </Surface>

      {error ? (
        <Surface className="p-8 text-center">
          <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
          <h2 className="mt-3 font-semibold text-foreground">Unable to load rooms</h2>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={() => setReloadTick((t) => t + 1)} className="min-h-[44px] rounded-lg">
              <RefreshCw aria-hidden="true" /> Retry
            </Button>
            <Button onClick={resetFilters} variant="outline" className="min-h-[44px] rounded-lg">
              Reset filters
            </Button>
          </div>
        </Surface>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Surface key={n} className="overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-muted" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-32 rounded bg-muted" />
                <div className="h-5 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="h-9 w-full rounded bg-muted" />
              </div>
            </Surface>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Surface className="p-8 text-center">
          <Search aria-hidden="true" className="mx-auto size-7 text-muted-foreground" />
          <h2 className="mt-3 font-semibold text-foreground">No rooms match those filters yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Try another neighbourhood, raise your monthly budget, or clear filters.
          </p>
          <Button onClick={resetFilters} variant="outline" className="mt-4 min-h-[44px] rounded-lg">
            Reset all filters
          </Button>
        </Surface>
      ) : mapView ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
          <div className="xl:sticky xl:top-24 xl:self-start">
            <LeafletMap
              listings={listings}
              workLocation={workLocation}
              searchArea={searchArea}
              center={mapCenter}
              zoom={12}
              heightClass="h-[360px] xl:h-[540px]"
              onSelectListing={(item) => onViewListing && onViewListing(item.id)}
            />
          </div>
          <div className="grid content-start gap-4">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                workLocation={workLocation}
                onViewListing={onViewListing}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              workLocation={workLocation}
              onViewListing={onViewListing}
            />
          ))}
        </div>
      )}

      {!loading && !error && totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-[44px] rounded-lg"
            >
              <ChevronLeft aria-hidden="true" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[44px] rounded-lg"
            >
              Next <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
