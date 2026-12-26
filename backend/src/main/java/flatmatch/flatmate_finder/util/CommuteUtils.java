package flatmatch.flatmate_finder.util;

/**
 * Straight-line commute calculations built on the existing {@link GeoUtils} Haversine helper.
 * All methods return {@code null} when data is missing or invalid; missing commute data is
 * never treated as zero distance.
 */
public final class CommuteUtils {

    /** Commutes at or above this distance score 0. Commutes of 0 km score 1. */
    public static final double MAX_COMMUTE_DISTANCE_KM = 15.0;

    private CommuteUtils() {
    }

    public static boolean hasValidCoordinates(Double lat, Double lng) {
        return lat != null
                && lng != null
                && Double.isFinite(lat)
                && Double.isFinite(lng)
                && lat >= -90.0
                && lat <= 90.0
                && lng >= -180.0
                && lng <= 180.0;
    }

    /**
     * Haversine distance in kilometres between two coordinate pairs, or {@code null} if either
     * pair is missing or invalid.
     */
    public static Double straightLineDistanceKm(Double lat1, Double lng1, Double lat2, Double lng2) {
        if (!hasValidCoordinates(lat1, lng1) || !hasValidCoordinates(lat2, lng2)) {
            return null;
        }
        double distance = GeoUtils.haversineKm(lat1, lng1, lat2, lng2);
        return Double.isFinite(distance) ? distance : null;
    }

    /**
     * Person score = max(0, 1 - distanceKm / 15).
     * Returns 1 at 0 km, 0 at 15 km or more, and {@code null} for missing/invalid distance.
     */
    public static Double personScore(Double distanceKm) {
        if (distanceKm == null || !Double.isFinite(distanceKm) || distanceKm < 0.0) {
            return null;
        }
        return Math.max(0.0, Math.min(1.0, 1.0 - distanceKm / MAX_COMMUTE_DISTANCE_KM));
    }

    /**
     * Combined score = (average score * 0.5) + (lower score * 0.5).
     * Returns {@code null} unless both person scores are available.
     */
    public static Double combinedScore(Double scoreA, Double scoreB) {
        if (scoreA == null || scoreB == null
                || !Double.isFinite(scoreA) || !Double.isFinite(scoreB)) {
            return null;
        }
        double a = Math.max(0.0, Math.min(1.0, scoreA));
        double b = Math.max(0.0, Math.min(1.0, scoreB));
        double average = (a + b) / 2.0;
        double lower = Math.min(a, b);
        return average * 0.5 + lower * 0.5;
    }

    /**
     * Convenience helper for combining two straight-line commute distances using the
     * person and combined score formulas. Returns {@code null} if either distance is missing.
     */
    public static Double combinedScoreFromDistances(Double distanceA, Double distanceB) {
        return combinedScore(personScore(distanceA), personScore(distanceB));
    }
}
