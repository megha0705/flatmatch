/**
 * Geographic utilities for roomie.:
 * - Haversine great-circle distance calculation
 * - Human-friendly distance formatting
 * - City center coordinate defaults for map centering & initial pins
 */

export const CITY_COORDS = {
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Bangalore: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  'Delhi NCR': { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
};

export function getCityCoords(city) {
  if (!city) return CITY_COORDS.Bangalore;
  const trimmed = String(city).trim().toLowerCase();
  const match = Object.entries(CITY_COORDS).find(
    ([key]) => key.toLowerCase() === trimmed
  );
  return match ? match[1] : CITY_COORDS.Bangalore;
}

/**
 * Compute great-circle distance in kilometers between two lat/lng coordinates
 * using the Haversine formula. Returns null if any coordinate is missing/invalid.
 */
export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lng1 === null ||
    lng1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lng2 === null ||
    lng2 === undefined
  ) {
    return null;
  }

  const nLat1 = Number(lat1);
  const nLng1 = Number(lng1);
  const nLat2 = Number(lat2);
  const nLng2 = Number(lng2);

  if (
    Number.isNaN(nLat1) ||
    Number.isNaN(nLng1) ||
    Number.isNaN(nLat2) ||
    Number.isNaN(nLng2)
  ) {
    return null;
  }

  const R = 6371; // Earth radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(nLat2 - nLat1);
  const dLng = toRad(nLng2 - nLng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(nLat1)) *
      Math.cos(toRad(nLat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Format distance in km for UI display (e.g. "650 m" or "3.4 km")
 */
export function formatDistanceKm(km) {
  if (km === null || km === undefined || Number.isNaN(Number(km))) {
    return '';
  }
  const value = Number(km);
  if (value < 1) {
    const meters = Math.max(50, Math.round((value * 1000) / 50) * 50);
    return `${meters} m`;
  }
  if (value < 10) {
    return `${value.toFixed(1)} km`;
  }
  return `${Math.round(value)} km`;
}

/**
 * Round coordinate to 3 decimal places (~100m privacy, matching backend)
 */
export function roundCoord(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Math.round(Number(value) * 1000) / 1000;
}
