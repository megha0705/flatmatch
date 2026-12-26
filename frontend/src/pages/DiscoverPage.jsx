import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { searchListings } from '../api/listings';
import { searchListingsNatural } from '../api/naturalSearch';
import { saveLocationSetup } from '../api/location';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import LeafletMap from '../components/common/LeafletMap';
import LocationRadiusPicker from '../components/common/LocationRadiusPicker';
import NaturalLanguageSearchBar from '../components/listings/NaturalLanguageSearchBar';
import {
  CITY_COORDS,
  DEFAULT_CITY,
  DEFAULT_RADIUS_KM,
  RADIUS_PRESETS_KM,
  getCityCoords,
  haversineDistanceKm,
} from '../utils/geo';
import { ListingCard, PageHeading, Surface } from '../components/common/SharedUI';
import {
  GENDER_LABELS,
  formatCity,
  formatDate,
  formatFurnishing,
  formatGenderAllowed,
  formatIndianPrice,
  formatOccupation,
  formatPreferenceLabel,
  formatRoomType,
} from '../utils/formatters';
import { cn } from '../utils/cn';

const PAGE_SIZE = 9;

const CITY_OPTIONS = ['Bengaluru', 'Mumbai', 'Pune', 'Delhi NCR', 'Kolkata', 'Hyderabad', 'Chennai'];
const CITY_KEYS = Object.keys(CITY_COORDS);

const ROOM_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Any room' },
  { value: 'PRIVATE_ROOM', label: 'Private room' },
  { value: 'SHARED_ROOM', label: 'Shared room' },
  { value: 'ENTIRE_FLAT', label: 'Entire flat' },
];

const FURNISHING_OPTIONS = [
  { value: 'ALL', label: 'All furnishings' },
  { value: 'FURNISHED', label: 'Furnished' },
  { value: 'SEMI_FURNISHED', label: 'Semi-furnished' },
  { value: 'UNFURNISHED', label: 'Unfurnished' },
];

const GENDER_OPTIONS = [
  { value: 'ALL', label: 'Anyone' },
  { value: 'ANY', label: 'Open to anyone' },
  { value: 'MALE', label: 'Men only' },
  { value: 'FEMALE', label: 'Women only' },
];

const SORT_OPTIONS = [
  { value: 'newest_desc', label: 'Newest first', sort: 'newest', direction: 'desc' },
  { value: 'distance_asc', label: 'Closest first', sort: 'distance', direction: 'asc' },
  { value: 'rent_asc', label: 'Rent: Low to high', sort: 'rent', direction: 'asc' },
  { value: 'rent_desc', label: 'Rent: High to low', sort: 'rent', direction: 'desc' },
  { value: 'available_asc', label: 'Available soonest', sort: 'available', direction: 'asc' },
];

const CHIP_SELECTED =
  'border-primary bg-primary-tint text-primary-text shadow-none hover:border-primary hover:bg-primary-tint active:bg-primary-tint-strong';
const CHIP_IDLE =
  'border-line-strong bg-card text-muted-foreground hover:border-[#C9B9AA] hover:bg-inset hover:text-foreground';

function findCityCoords(name) {
  const normalized = String(name || '').trim().toLowerCase();
  if (!normalized) return null;
  const match = CITY_KEYS.find((key) => key.toLowerCase() === normalized);
  return match ? CITY_COORDS[match] : null;
}

function isKnownCityName(name) {
  const normalized = String(name || '').trim().toLowerCase();
  return Boolean(normalized) && CITY_OPTIONS.some((option) => option.toLowerCase() === normalized);
}

function findNearestCityName(lat, lng) {
  if (lat == null || lng == null) return null;
  let best = null;
  CITY_OPTIONS.forEach((option) => {
    const coords = findCityCoords(option);
    if (!coords) return;
    const distance = haversineDistanceKm(lat, lng, coords.lat, coords.lng);
    if (distance === null || !Number.isFinite(distance)) return;
    if (!best || distance < best.distance) {
      best = { option, distance };
    }
  });
  return best && best.distance <= 120 ? best.option : null;
}

function FilterChip({ selected, onClick, children, className = '' }) {
  return (
    <Button
      aria-pressed={selected}
      className={cn(
        'min-h-[44px] rounded-full px-3.5 text-sm',
        selected ? CHIP_SELECTED : CHIP_IDLE,
        className
      )}
      onClick={onClick}
      size="sm"
      type="button"
      variant="outline"
    >
      {selected ? <Check aria-hidden="true" /> : null}
      {children}
    </Button>
  );
}

function getPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index);
  }
  const pages = new Set([0, totalPages - 1, currentPage, currentPage - 1, currentPage + 1]);
  if (currentPage <= 2) {
    pages.add(2);
    pages.add(3);
  }
  if (currentPage >= totalPages - 3) {
    pages.add(totalPages - 2);
    pages.add(totalPages - 3);
    pages.add(totalPages - 4);
  }
  const sorted = [...pages].filter((p) => p >= 0 && p < totalPages).sort((a, b) => a - b);
  const items = [];
  let previous = -1;
  sorted.forEach((p) => {
    if (previous !== -1 && p - previous > 1) items.push(`gap-${previous}`);
    items.push(p);
    previous = p;
  });
  return items;
}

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
  const fallbackCity = defaultCity || (isSeeker ? DEFAULT_CITY : 'All');
  const initialCity = hasSavedGeo ? locationSetup.city || DEFAULT_CITY : fallbackCity;

  const [city, setCity] = useState(initialCity);
  const [placeLabel, setPlaceLabel] = useState(() =>
    hasSavedGeo
      ? locationSetup.city || DEFAULT_CITY
      : defaultCity || (isSeeker ? DEFAULT_CITY : '')
  );
  const [searchCoords, setSearchCoords] = useState(() =>
    hasSavedGeo
      ? { lat: Number(locationSetup.latitude), lng: Number(locationSetup.longitude) }
      : getCityCoords(defaultCity || DEFAULT_CITY)
  );
  const [radiusKm, setRadiusKm] = useState(() =>
    hasSavedGeo ? (locationSetup.radiusKm ?? DEFAULT_RADIUS_KM) : DEFAULT_RADIUS_KM
  );
  const [scope, setScope] = useState(isSeeker ? 'radius' : 'city');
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
  const [hostFilters, setHostFilters] = useState({});
  const [searchMode, setSearchMode] = useState('manual');
  const [nlQuery, setNlQuery] = useState('');
  const [nlLoading, setNlLoading] = useState(false);
  const [nlError, setNlError] = useState('');
  const [nlNotice, setNlNotice] = useState('');
  const [nlIgnoredPrefs, setNlIgnoredPrefs] = useState([]);
  const [nlLastQuery, setNlLastQuery] = useState('');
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

  const resultsRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  const usingRadius =
    isSeeker &&
    scope === 'radius' &&
    searchCoords?.lat != null &&
    searchCoords?.lng != null;
  const hasCommuteAnchor =
    workLocation?.lat != null &&
    workLocation?.lng != null &&
    Number.isFinite(Number(workLocation.lat)) &&
    Number.isFinite(Number(workLocation.lng));
  const canSortByDistance = usingRadius || hasCommuteAnchor;

  const radiusIsPreset = RADIUS_PRESETS_KM.includes(Number(radiusKm));
  const areaName =
    placeLabel?.trim() ||
    (city && city !== 'All' ? city : '') ||
    (usingRadius ? 'your search pin' : DEFAULT_CITY);

  useEffect(() => {
    if (
      !hasEditedArea &&
      isSeeker &&
      locationSetup?.latitude != null &&
      locationSetup?.longitude != null
    ) {
      const nextCity = locationSetup.city || DEFAULT_CITY;
      setCity(nextCity);
      setPlaceLabel(nextCity);
      setSearchCoords({
        lat: Number(locationSetup.latitude),
        lng: Number(locationSetup.longitude),
      });
      setRadiusKm(locationSetup.radiusKm ?? DEFAULT_RADIUS_KM);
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

  useEffect(() => {
    if (!canSortByDistance && sortOption === 'distance_asc') {
      setSortOption('newest_desc');
    }
  }, [canSortByDistance, sortOption]);

  const activeSort = useMemo(() => {
    const selected = SORT_OPTIONS.find((opt) => opt.value === sortOption) || SORT_OPTIONS[0];
    if (!canSortByDistance && selected.sort === 'distance') return SORT_OPTIONS[0];
    return selected;
  }, [sortOption, canSortByDistance]);

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return undefined;
    }
    let active = true;
    const load = async () => {
      if (minRent !== '' && maxRent !== '' && Number(minRent) > Number(maxRent)) {
        setError('Minimum rent cannot be greater than maximum rent.');
        setListings([]);
        setTotalElements(0);
        setTotalPages(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const criteria = {
          locality: locality.trim() || undefined,
          minRent: minRent !== '' ? Number(minRent) : undefined,
          maxRent: maxRent !== '' ? Number(maxRent) : undefined,
          roomType,
          furnishing,
          genderAllowed,
          availableBy: availableBy || undefined,
          ...hostFilters,
        };

        if (usingRadius) {
          criteria.lat = Number(searchCoords.lat);
          criteria.lng = Number(searchCoords.lng);
          criteria.radiusKm = Number(radiusKm);
          criteria.useMyLocation = true;
        } else {
          criteria.city = city && city !== 'All' && city.trim() ? city.trim() : undefined;
          criteria.useMyLocation = false;
        }

        const res = await searchListings(
          criteria,
          page,
          PAGE_SIZE,
          activeSort.sort,
          activeSort.direction
        );
        if (!active) return;
        setListings(Array.isArray(res.content) ? res.content : []);
        setTotalElements(Number(res.totalElements) || 0);
        setTotalPages(Number(res.totalPages) || 0);
      } catch (err) {
        if (!active) return;
        setError(err?.message || 'Unable to load rooms right now.');
        setListings([]);
        setTotalElements(0);
        setTotalPages(0);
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
    usingRadius,
    city,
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
    hostFilters,
    activeSort,
    page,
    reloadTick,
  ]);

  useEffect(() => {
    if (!loading && totalPages > 0 && page >= totalPages) {
      setPage(totalPages - 1);
    }
  }, [loading, page, totalPages]);

  const handleCityChange = (rawValue) => {
    const nextValue = rawValue || (isSeeker && scope === 'radius' ? '' : 'All');
    setHasEditedArea(true);
    setAreaSavedNotice('');

    if (isSeeker && scope === 'radius') {
      setCity(nextValue);
      if (nextValue && nextValue !== 'All') {
        setPlaceLabel(nextValue);
        const coords = findCityCoords(nextValue);
        if (coords) setSearchCoords({ lat: coords.lat, lng: coords.lng });
      } else {
        setPlaceLabel('');
      }
    } else {
      const resolved = nextValue || 'All';
      setCity(resolved);
      if (isSeeker && resolved !== 'All') {
        const coords = findCityCoords(resolved);
        if (coords) {
          setSearchCoords({ lat: coords.lat, lng: coords.lng });
          setPlaceLabel(resolved);
        }
      }
    }
    setPage(0);
  };

  const handleScopeChange = (nextScope) => {
    if (nextScope === scope) return;
    setHasEditedArea(true);
    setAreaSavedNotice('');
    setShowAreaPicker(false);

    if (nextScope === 'radius') {
      setScope('radius');
      const nextCityName =
        placeLabel?.trim() ||
        (isKnownCityName(city) ? city : '') ||
        (isKnownCityName(defaultCity) ? defaultCity : DEFAULT_CITY);
      setCity(nextCityName);
      if (!placeLabel?.trim()) setPlaceLabel(nextCityName);
      if (!searchCoords?.lat || !searchCoords?.lng) {
        const coords = findCityCoords(nextCityName) || getCityCoords(defaultCity || DEFAULT_CITY);
        setSearchCoords({ lat: coords.lat, lng: coords.lng });
      }
    } else {
      setScope('city');
      const nextCity =
        (isKnownCityName(city) ? city : null) ||
        findNearestCityName(searchCoords?.lat, searchCoords?.lng) ||
        (isKnownCityName(defaultCity) ? defaultCity : 'All');
      setCity(nextCity);
      if (sortOption === 'distance_asc' && !hasCommuteAnchor) setSortOption('newest_desc');
    }
    setPage(0);
  };

  const handleRadiusChange = (km) => {
    setHasEditedArea(true);
    setAreaSavedNotice('');
    setRadiusKm(km);
    setPage(0);
  };

  const handleAreaChange = (next) => {
    setHasEditedArea(true);
    setAreaSavedNotice('');
    if (next.city) {
      setCity(next.city);
      setPlaceLabel(next.label || next.city);
    } else if (next.label) {
      setPlaceLabel(next.label);
    }
    if (next.latitude != null && next.longitude != null) {
      setSearchCoords({ lat: Number(next.latitude), lng: Number(next.longitude) });
    }
    if (next.radiusKm != null) {
      setRadiusKm(next.radiusKm);
    }
    setPage(0);
  };

  const resetFilters = () => {
    setAreaSavedNotice('');
    setShowAreaPicker(false);

    if (isSeeker) {
      if (scope === 'city') {
        setCity('All');
      } else if (!searchCoords?.lat || !searchCoords?.lng) {
        const nextCity = locationSetup?.city || defaultCity || DEFAULT_CITY;
        setCity(nextCity);
        setPlaceLabel(nextCity);
        if (locationSetup?.latitude != null && locationSetup?.longitude != null) {
          setSearchCoords({
            lat: Number(locationSetup.latitude),
            lng: Number(locationSetup.longitude),
          });
        } else {
          setSearchCoords(getCityCoords(nextCity));
        }
      }
    } else {
      setCity('All');
      setPlaceLabel('');
    }

    setLocality('');
    setMinRent('');
    setMaxRent('');
    setRoomType('ALL');
    setFurnishing('ALL');
    setGenderAllowed('ALL');
    setAvailableBy('');
    setHostFilters({});
    setNlError('');
    setNlNotice('');
    setNlIgnoredPrefs([]);
    setNlLastQuery('');
    setSortOption('newest_desc');
    setPage(0);
  };

  const handleNaturalSearch = async (rawQuery) => {
    const queryText = String(rawQuery || '').trim();
    if (queryText.length < 3) {
      setNlError('Please type at least 3 characters describing your ideal room or flatmate.');
      return;
    }

    setNlLoading(true);
    setNlError('');
    setNlNotice('');
    setNlIgnoredPrefs([]);
    setError('');

    try {
      const response = await searchListingsNatural(queryText, {
        page: 0,
        size: PAGE_SIZE,
        sort: activeSort.sort === 'distance' ? 'newest' : activeSort.sort,
        direction: activeSort.sort === 'distance' ? 'desc' : activeSort.direction,
      });

      const extracted = response?.extractedFilters || {};
      const nextHostFilters = {};
      if (extracted.diet) nextHostFilters.diet = extracted.diet;
      if (extracted.smoking) nextHostFilters.smoking = extracted.smoking;
      if (extracted.drinking) nextHostFilters.drinking = extracted.drinking;
      if (extracted.sleepSchedule) nextHostFilters.sleepSchedule = extracted.sleepSchedule;
      if (extracted.minCleanliness != null) nextHostFilters.minCleanliness = extracted.minCleanliness;
      if (extracted.maxNoiseLevel != null) nextHostFilters.maxNoiseLevel = extracted.maxNoiseLevel;
      if (extracted.guests) nextHostFilters.guests = extracted.guests;
      if (extracted.workMode) nextHostFilters.workMode = extracted.workMode;
      if (extracted.occupation) nextHostFilters.occupation = extracted.occupation;
      if (extracted.hostGender) nextHostFilters.hostGender = extracted.hostGender;

      // Avoid a duplicate GET /api/listings call when we already have fresh results from the AI endpoint
      if (response?.results) {
        skipNextFetchRef.current = true;
      }

      setHasEditedArea(true);
      setScope('city');
      setShowAreaPicker(false);
      setCity(extracted.city || 'All');
      setPlaceLabel(extracted.city || '');
      setLocality(extracted.locality || '');
      setMinRent(extracted.minRent != null ? String(extracted.minRent) : '');
      setMaxRent(extracted.maxRent != null ? String(extracted.maxRent) : '');
      setRoomType(extracted.roomType || 'ALL');
      setFurnishing(extracted.furnishing || 'ALL');
      setGenderAllowed(extracted.genderAllowed || 'ALL');
      setAvailableBy(extracted.availableBy || '');
      setHostFilters(nextHostFilters);
      if (sortOption === 'distance_asc') setSortOption('newest_desc');
      setPage(0);

      setNlLastQuery(response?.query || queryText);
      setNlIgnoredPrefs(Array.isArray(response?.ignoredPreferences) ? response.ignoredPreferences : []);
      setNlNotice(response?.message || '');

      if (response?.results) {
        setListings(Array.isArray(response.results.content) ? response.results.content : []);
        setTotalElements(Number(response.results.totalElements) || 0);
        setTotalPages(Number(response.results.totalPages) || 0);
        setLoading(false);
      }
    } catch (err) {
      setNlError(
        err?.message ||
          'AI search is temporarily unavailable. You can continue using the manual filters.'
      );
    } finally {
      setNlLoading(false);
    }
  };

  const removeHostFilter = (key) => {
    setHostFilters((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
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
        city: city && city !== 'All' ? city : areaName || DEFAULT_CITY,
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

  const goToPage = (nextPage) => {
    const bounded = Math.max(0, Math.min(nextPage, Math.max(totalPages - 1, 0)));
    if (bounded === page) return;
    setPage(bounded);
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };

  const mapCenter = useMemo(() => {
    if (usingRadius && searchCoords) {
      return [Number(searchCoords.lat), Number(searchCoords.lng)];
    }
    const cityCoords = findCityCoords(city);
    if (cityCoords) return [cityCoords.lat, cityCoords.lng];
    if (workLocation?.lat != null && workLocation?.lng != null) {
      return [Number(workLocation.lat), Number(workLocation.lng)];
    }
    const coords = getCityCoords(city && city !== 'All' ? city : DEFAULT_CITY);
    return [coords.lat, coords.lng];
  }, [usingRadius, searchCoords, city, workLocation]);

  const searchArea = useMemo(() => {
    if (!usingRadius) return null;
    return {
      lat: Number(searchCoords.lat),
      lng: Number(searchCoords.lng),
      radiusKm: Number(radiusKm),
      label: areaName,
    };
  }, [usingRadius, searchCoords, radiusKm, areaName]);

  const activeFilters = [];
  if (locality.trim()) {
    activeFilters.push({
      key: 'locality',
      label: `Locality: ${locality.trim()}`,
      onRemove: () => {
        setLocality('');
        setPage(0);
      },
    });
  }
  if (!usingRadius && city && city !== 'All') {
    activeFilters.push({
      key: 'city',
      label: `City: ${formatCity(city)}`,
      onRemove: () => handleCityChange('All'),
    });
  }
  if (maxRent !== '') {
    const numericMax = Number(maxRent);
    activeFilters.push({
      key: 'maxRent',
      label: Number.isFinite(numericMax)
        ? `Up to ${formatIndianPrice(numericMax)}/month`
        : `Max rent: ${maxRent}`,
      onRemove: () => {
        setMaxRent('');
        setPage(0);
      },
    });
  }
  if (minRent !== '') {
    const numericMin = Number(minRent);
    activeFilters.push({
      key: 'minRent',
      label: Number.isFinite(numericMin)
        ? `From ${formatIndianPrice(numericMin)}/month`
        : `Min rent: ${minRent}`,
      onRemove: () => {
        setMinRent('');
        setPage(0);
      },
    });
  }
  if (roomType !== 'ALL') {
    activeFilters.push({
      key: 'roomType',
      label: formatRoomType(roomType),
      onRemove: () => {
        setRoomType('ALL');
        setPage(0);
      },
    });
  }
  if (furnishing !== 'ALL') {
    activeFilters.push({
      key: 'furnishing',
      label: formatFurnishing(furnishing),
      onRemove: () => {
        setFurnishing('ALL');
        setPage(0);
      },
    });
  }
  if (genderAllowed !== 'ALL') {
    activeFilters.push({
      key: 'genderAllowed',
      label: `Gender: ${formatGenderAllowed(genderAllowed)}`,
      onRemove: () => {
        setGenderAllowed('ALL');
        setPage(0);
      },
    });
  }
  if (availableBy) {
    activeFilters.push({
      key: 'availableBy',
      label: `Move-in by ${formatDate(availableBy)}`,
      onRemove: () => {
        setAvailableBy('');
        setPage(0);
      },
    });
  }
  if (hostFilters.diet) {
    activeFilters.push({
      key: 'diet',
      label: `Diet: ${formatPreferenceLabel('diet', hostFilters.diet)}`,
      onRemove: () => removeHostFilter('diet'),
    });
  }
  if (hostFilters.smoking) {
    activeFilters.push({
      key: 'smoking',
      label: formatPreferenceLabel('smoking', hostFilters.smoking),
      onRemove: () => removeHostFilter('smoking'),
    });
  }
  if (hostFilters.drinking) {
    activeFilters.push({
      key: 'drinking',
      label: formatPreferenceLabel('drinking', hostFilters.drinking),
      onRemove: () => removeHostFilter('drinking'),
    });
  }
  if (hostFilters.sleepSchedule) {
    activeFilters.push({
      key: 'sleepSchedule',
      label: formatPreferenceLabel('sleepSchedule', hostFilters.sleepSchedule),
      onRemove: () => removeHostFilter('sleepSchedule'),
    });
  }
  if (hostFilters.minCleanliness != null) {
    activeFilters.push({
      key: 'minCleanliness',
      label: `Cleanliness: ${hostFilters.minCleanliness}/5+`,
      onRemove: () => removeHostFilter('minCleanliness'),
    });
  }
  if (hostFilters.maxNoiseLevel != null) {
    activeFilters.push({
      key: 'maxNoiseLevel',
      label: `Noise: up to ${hostFilters.maxNoiseLevel}/5`,
      onRemove: () => removeHostFilter('maxNoiseLevel'),
    });
  }
  if (hostFilters.guests) {
    activeFilters.push({
      key: 'guests',
      label: `Guests: ${formatPreferenceLabel('guests', hostFilters.guests)}`,
      onRemove: () => removeHostFilter('guests'),
    });
  }
  if (hostFilters.workMode) {
    activeFilters.push({
      key: 'workMode',
      label: formatPreferenceLabel('workMode', hostFilters.workMode),
      onRemove: () => removeHostFilter('workMode'),
    });
  }
  if (hostFilters.occupation) {
    activeFilters.push({
      key: 'occupation',
      label: `Flatmate: ${formatOccupation(hostFilters.occupation)}`,
      onRemove: () => removeHostFilter('occupation'),
    });
  }
  if (hostFilters.hostGender) {
    activeFilters.push({
      key: 'hostGender',
      label: `Flatmate gender: ${GENDER_LABELS[hostFilters.hostGender] || hostFilters.hostGender}`,
      onRemove: () => removeHostFilter('hostGender'),
    });
  }

  const advancedFilterCount =
    (minRent !== '' ? 1 : 0) +
    (furnishing !== 'ALL' ? 1 : 0) +
    (genderAllowed !== 'ALL' ? 1 : 0) +
    (availableBy ? 1 : 0);

  const customCity =
    city &&
    city !== 'All' &&
    !CITY_OPTIONS.some((option) => option.toLowerCase() === city.toLowerCase())
      ? city
      : null;
  const cityChoices = customCity ? [customCity, ...CITY_OPTIONS] : CITY_OPTIONS;
  const selectedSortValue =
    !canSortByDistance && sortOption === 'distance_asc' ? 'newest_desc' : sortOption;
  const sortChoices = SORT_OPTIONS.filter((opt) => opt.sort !== 'distance' || canSortByDistance);

  const scopeSummary = usingRadius
    ? `Within ${radiusKm} km of ${areaName}`
    : city && city !== 'All'
      ? `In ${formatCity(city)}`
      : 'Across all cities';

  const pageItems = getPageItems(page, totalPages);
  const resultStart = totalElements === 0 ? 0 : page * PAGE_SIZE + 1;
  const resultEnd = Math.min((page + 1) * PAGE_SIZE, totalElements);
  const hasAnyFilter = activeFilters.length > 0;

  const emptyAction = (() => {
    if (hasAnyFilter) {
      return {
        label: 'Clear all filters',
        onClick: resetFilters,
      };
    }
    if (isSeeker && scope === 'radius') {
      return {
        label: 'Search the whole city',
        onClick: () => handleScopeChange('city'),
      };
    }
    if (city && city !== 'All') {
      return {
        label: 'Search all cities',
        onClick: () => handleCityChange('All'),
      };
    }
    return null;
  })();

  return (
    <div>
      <PageHeading
        title="Find a room that fits."
        description="Browse real rooms with clear monthly prices and locations."
      />

      <Surface className="mb-6 p-4 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            aria-label="Search mode"
            className="flex flex-wrap gap-2"
            role="group"
          >
            <FilterChip
              onClick={() => setSearchMode('manual')}
              selected={searchMode === 'manual'}
            >
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Manual filters
            </FilterChip>
            <FilterChip
              onClick={() => {
                setNlError('');
                setSearchMode('natural');
              }}
              selected={searchMode === 'natural'}
            >
              <Sparkles aria-hidden="true" className="size-4" />
              Natural language
            </FilterChip>
          </div>

          <div
            aria-label="Results view"
            className="flex items-center gap-2"
            role="group"
          >
            <Button
              aria-pressed={!mapView}
              className={cn(
                'min-h-[44px] rounded-control px-4',
                !mapView ? CHIP_SELECTED : CHIP_IDLE
              )}
              onClick={() => setMapView(false)}
              type="button"
              variant="outline"
            >
              <List aria-hidden="true" />
              List
            </Button>
            <Button
              aria-pressed={mapView}
              className={cn(
                'min-h-[44px] rounded-control px-4',
                mapView ? CHIP_SELECTED : CHIP_IDLE
              )}
              onClick={() => setMapView(true)}
              type="button"
              variant="outline"
            >
              <MapPin aria-hidden="true" />
              Map
            </Button>
          </div>
        </div>

        {searchMode === 'natural' ? (
          <NaturalLanguageSearchBar
            error={nlError}
            ignoredPreferences={nlIgnoredPrefs}
            lastExtractedQuery={nlLastQuery}
            loading={nlLoading}
            notice={nlNotice}
            onClear={() => {
              setNlQuery('');
              setNlError('');
              setNlNotice('');
              setNlIgnoredPrefs([]);
            }}
            onEditExtractedFilters={() => {
              setSearchMode('manual');
              setShowMoreFilters(true);
            }}
            onQueryChange={(val) => {
              setNlQuery(val);
              if (nlError) setNlError('');
            }}
            onSearch={handleNaturalSearch}
            onSwitchToManual={() => setSearchMode('manual')}
            query={nlQuery}
          />
        ) : null}

        {searchMode === 'manual' ? (
          <>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] lg:items-end">
          <label
            className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
            htmlFor="discover-locality"
          >
            Locality or neighbourhood
            <span className="relative block">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="discover-locality"
                className="h-11 pl-10"
                onChange={(e) => {
                  setLocality(e.target.value);
                  setPage(0);
                }}
                placeholder="e.g. Koramangala"
                type="search"
                value={locality}
              />
            </span>
          </label>

          <label
            className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
            htmlFor="discover-city"
          >
            {isSeeker && scope === 'radius' ? 'Search around' : 'City'}
            <Select
              id="discover-city"
              className="h-11"
              onChange={(e) => handleCityChange(e.target.value)}
              value={isSeeker && scope === 'radius' ? city || '' : city || 'All'}
            >
              {!(isSeeker && scope === 'radius') ? (
                <option value="All">All cities</option>
              ) : null}
              {cityChoices.map((option) => (
                <option key={option} value={option}>
                  {formatCity(option)}
                </option>
              ))}
            </Select>
          </label>

          <label
            className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
            htmlFor="discover-max-rent"
          >
            Monthly budget up to
            <span className="relative block">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground"
              >
                ₹
              </span>
              <Input
                id="discover-max-rent"
                className="h-11 pl-8 tabular-nums"
                inputMode="numeric"
                min="0"
                onChange={(e) => {
                  setMaxRent(e.target.value);
                  setPage(0);
                }}
                placeholder="30,000"
                type="number"
                value={maxRent}
              />
            </span>
          </label>
        </div>

        {isSeeker ? (
          <div className="mt-4 border-t border-line pt-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
              <span className="text-sm font-semibold text-foreground">Search area</span>
              <div
                aria-label="Search area mode"
                className="flex flex-wrap gap-2"
                role="group"
              >
                <FilterChip
                  onClick={() => handleScopeChange('radius')}
                  selected={scope === 'radius'}
                >
                  Near an area
                </FilterChip>
                <FilterChip
                  onClick={() => handleScopeChange('city')}
                  selected={scope === 'city'}
                >
                  Whole city
                </FilterChip>
              </div>

              {scope === 'radius' ? (
                <>
                  <div
                    aria-label="Search radius"
                    className="flex flex-wrap items-center gap-2"
                    role="group"
                  >
                    {RADIUS_PRESETS_KM.map((km) => (
                      <FilterChip
                        key={km}
                        onClick={() => handleRadiusChange(km)}
                        selected={radiusIsPreset && Number(radiusKm) === km}
                      >
                        {km} km
                      </FilterChip>
                    ))}
                    {!radiusIsPreset ? (
                      <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary bg-primary-tint px-3.5 text-sm font-medium text-primary-text">
                        <Check aria-hidden="true" className="size-4" />
                        Saved {radiusKm} km
                      </span>
                    ) : null}
                  </div>

                  <Button
                    className="min-h-[44px] rounded-full px-3.5 text-sm"
                    onClick={() => {
                      setAreaSavedNotice('');
                      setShowAreaPicker((value) => !value);
                    }}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    <MapPin aria-hidden="true" />
                    {showAreaPicker ? 'Hide area picker' : 'Change area'}
                  </Button>
                </>
              ) : null}
            </div>

            <p className="mt-2.5 flex items-start gap-1.5 text-sm leading-[1.55] text-muted-foreground">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
              <span>
                {scope === 'radius'
                  ? `Showing rooms within ${radiusKm} km of ${areaName}.`
                  : 'Showing rooms across the selected city without a distance limit.'}
              </span>
            </p>
          </div>
        ) : null}

        {isSeeker && scope === 'radius' && showAreaPicker ? (
          <div className="mt-4 rounded-inset border border-line bg-inset p-4">
            <LocationRadiusPicker
              city={city && city !== 'All' ? city : areaName || DEFAULT_CITY}
              latitude={searchCoords?.lat}
              longitude={searchCoords?.lng}
              mapHeightClass="h-[280px] sm:h-[340px]"
              mode={savedMode}
              onChange={handleAreaChange}
              radiusKm={radiusKm}
            />
            {isAuthenticated ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <span className="text-sm text-muted-foreground" role="status">
                  {areaSavedNotice}
                </span>
                <Button
                  disabled={savingDefaultArea}
                  loading={savingDefaultArea}
                  loadingText="Saving…"
                  onClick={handleSaveAsDefaultArea}
                  size="sm"
                  type="button"
                  variant="outline"
                  className="min-h-[44px] rounded-full px-4 text-sm"
                >
                  <Check aria-hidden="true" />
                  Save as default area
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-4">
          <span className="text-sm font-semibold text-foreground">Room type</span>
          <div
            aria-label="Room type"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {ROOM_TYPE_OPTIONS.map((opt) => (
              <FilterChip
                key={opt.value}
                onClick={() => {
                  setRoomType(opt.value);
                  setPage(0);
                }}
                selected={roomType === opt.value}
              >
                {opt.label}
              </FilterChip>
            ))}
          </div>

          <Button
            aria-controls="advanced-filters"
            aria-expanded={showMoreFilters}
            className="min-h-[44px] rounded-full px-3.5 text-sm sm:ml-auto"
            onClick={() => setShowMoreFilters((value) => !value)}
            size="sm"
            type="button"
            variant="outline"
          >
            <SlidersHorizontal aria-hidden="true" />
            Advanced filters
            {advancedFilterCount > 0 ? (
              <span className="grid size-5 place-items-center rounded-full bg-primary-tint text-xs font-semibold text-primary-text">
                {advancedFilterCount}
              </span>
            ) : null}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'transition-transform duration-150 ease-out',
                showMoreFilters && 'rotate-180'
              )}
            />
          </Button>
        </div>

        {showMoreFilters ? (
          <div
            className="mt-4 rounded-inset bg-inset p-4"
            id="advanced-filters"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <label
                className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
                htmlFor="filter-min-rent"
              >
                Min rent (₹)
                <Input
                  id="filter-min-rent"
                  className="h-11 tabular-nums"
                  min="0"
                  onChange={(e) => {
                    setMinRent(e.target.value);
                    setPage(0);
                  }}
                  placeholder="0"
                  type="number"
                  value={minRent}
                />
              </label>

              <label
                className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
                htmlFor="filter-furnishing"
              >
                Furnishing
                <Select
                  id="filter-furnishing"
                  className="h-11"
                  onChange={(e) => {
                    setFurnishing(e.target.value);
                    setPage(0);
                  }}
                  value={furnishing}
                >
                  {FURNISHING_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </label>

              <label
                className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
                htmlFor="filter-gender"
              >
                Gender allowed
                <Select
                  id="filter-gender"
                  className="h-11"
                  onChange={(e) => {
                    setGenderAllowed(e.target.value);
                    setPage(0);
                  }}
                  value={genderAllowed}
                >
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </label>

              <label
                className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
                htmlFor="filter-available-by"
              >
                Move-in by
                <Input
                  id="filter-available-by"
                  className="h-11"
                  onChange={(e) => {
                    setAvailableBy(e.target.value);
                    setPage(0);
                  }}
                  type="date"
                  value={availableBy}
                />
              </label>

              <label
                className="grid min-w-0 gap-1.5 text-sm font-semibold text-foreground"
                htmlFor="filter-sort"
              >
                Sort by
                <Select
                  id="filter-sort"
                  className="h-11"
                  onChange={(e) => {
                    setSortOption(e.target.value);
                    setPage(0);
                  }}
                  value={selectedSortValue}
                >
                  {sortChoices.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          </div>
        ) : null}
          </>
        ) : null}

        {activeFilters.length > 0 ? (
          <div
            aria-label="Active filters"
            className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4"
          >
            <span className="text-sm font-semibold text-foreground">Active filters</span>
            {activeFilters.map((filter) => (
              <button
                aria-label={`Remove filter ${filter.label}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary-tint-strong bg-primary-tint px-3 text-sm font-medium text-primary-text transition-colors duration-150 hover:bg-primary-tint-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                key={filter.key}
                onClick={filter.onRemove}
                type="button"
              >
                <span>{filter.label}</span>
                <X aria-hidden="true" className="size-3.5" />
              </button>
            ))}
            <Button
              className="min-h-[44px] px-2 text-sm"
              onClick={resetFilters}
              type="button"
              variant="link"
            >
              Clear all
            </Button>
          </div>
        ) : null}
      </Surface>

      <div ref={resultsRef} className="scroll-mt-28">
        {!error ? (
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4">
            <p
              aria-live="polite"
              className="text-sm font-medium text-foreground"
              role="status"
            >
              {loading
                ? 'Searching rooms…'
                : `${totalElements} ${totalElements === 1 ? 'room' : 'rooms'} found`}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span>{scopeSummary}</span>
              {!loading && totalElements > 0 ? (
                <span>Sorted by {activeSort.label.toLowerCase()}</span>
              ) : null}
            </div>
          </div>
        ) : null}

        {error ? (
          <Surface className="p-8 text-center sm:p-10">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-destructive-soft text-destructive">
              <AlertCircle aria-hidden="true" className="size-6" />
            </div>
            <h2 className="type-card-title mt-3">Unable to load rooms</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-[1.55] text-muted-foreground">
              {error}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button onClick={() => setReloadTick((tick) => tick + 1)} type="button">
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
              <Button onClick={resetFilters} type="button" variant="outline">
                Reset filters
              </Button>
            </div>
          </Surface>
        ) : loading ? (
          <div
            aria-busy="true"
            aria-label="Loading rooms"
            className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3"
          >
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <Surface className="animate-pulse overflow-hidden" key={item}>
                <div className="aspect-[4/3] bg-muted" />
                <div className="space-y-3 p-4 sm:p-6">
                  <div className="h-4 w-36 rounded bg-muted" />
                  <div className="h-5 w-3/4 rounded bg-muted" />
                  <div className="h-4 w-1/2 rounded bg-muted" />
                  <div className="h-11 w-full rounded bg-muted" />
                </div>
              </Surface>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <Surface className="px-4 py-12 text-center sm:py-16">
            <div className="mx-auto grid size-12 place-items-center rounded-full bg-inset text-muted-foreground">
              <Search aria-hidden="true" className="size-6" />
            </div>
            <h2 className="mt-3 font-display text-xl font-semibold leading-snug text-foreground">
              {hasAnyFilter ? 'No rooms match those filters yet' : 'No rooms listed here yet'}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-[1.55] text-muted-foreground">
              {hasAnyFilter
                ? 'Try another neighbourhood, raise your monthly budget, or clear a filter to see more rooms.'
                : 'There are no open rooms in this search area right now. Try a wider area or another city.'}
            </p>
            {emptyAction ? (
              <Button
                className="mt-4"
                onClick={emptyAction.onClick}
                type="button"
                variant="outline"
              >
                {emptyAction.label}
              </Button>
            ) : null}
          </Surface>
        ) : mapView ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] xl:gap-6">
            <div className="xl:sticky xl:top-24 xl:self-start">
              <LeafletMap
                center={mapCenter}
                heightClass="h-[360px] sm:h-[440px] xl:h-[600px]"
                listings={listings}
                onSelectListing={(item) => onViewListing && onViewListing(item.id)}
                searchArea={searchArea}
                workLocation={workLocation}
                zoom={12}
              />
            </div>
            <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-1">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  distanceContext={
                    usingRadius ? 'from your search area' : 'from your saved search location'
                  }
                  listing={listing}
                  onViewListing={onViewListing}
                  workLocation={workLocation}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                distanceContext={
                  usingRadius ? 'from your search area' : 'from your saved search location'
                }
                listing={listing}
                onViewListing={onViewListing}
                workLocation={workLocation}
              />
            ))}
          </div>
        )}
      </div>

      {!error && !loading && totalPages > 1 ? (
        <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground tabular-nums">
            Showing {resultStart}–{resultEnd} of {totalElements}{' '}
            {totalElements === 1 ? 'room' : 'rooms'}
          </p>
          <nav
            aria-label="Room results pages"
            className="flex items-center justify-between gap-2 sm:justify-end"
          >
            <Button
              className="min-h-[44px]"
              disabled={page <= 0 || loading}
              onClick={() => goToPage(page - 1)}
              size="sm"
              type="button"
              variant="outline"
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <div className="hidden items-center gap-1 sm:flex">
              {pageItems.map((item) =>
                typeof item === 'number' ? (
                  <button
                    aria-current={item === page ? 'page' : undefined}
                    aria-label={`Page ${item + 1}`}
                    className={cn(
                      'grid min-h-[44px] min-w-[44px] place-items-center rounded-control border px-2 text-sm font-medium tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                      item === page
                        ? 'border-primary bg-primary-tint text-primary-text'
                        : 'border-line-strong bg-card text-muted-foreground hover:bg-inset hover:text-foreground'
                    )}
                    key={item}
                    onClick={() => goToPage(item)}
                    type="button"
                  >
                    {item + 1}
                  </button>
                ) : (
                  <span
                    aria-hidden="true"
                    className="px-1 text-sm text-muted-foreground"
                    key={item}
                  >
                    …
                  </span>
                )
              )}
            </div>
            <span className="text-sm text-muted-foreground sm:hidden">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              className="min-h-[44px]"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => goToPage(page + 1)}
              size="sm"
              type="button"
              variant="outline"
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
