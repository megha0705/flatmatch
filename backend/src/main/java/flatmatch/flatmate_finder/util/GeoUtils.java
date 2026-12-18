package flatmatch.flatmate_finder.util;

import java.util.UUID;

/**
 * Geographic helpers for bounding-box pre-filtering, exact Haversine distance,
 * and deterministic privacy obfuscation for public listing display.
 */
public final class GeoUtils {

    public static final double EARTH_RADIUS_KM = 6371.0;

    public static final String DEFAULT_CITY = "Bengaluru";
    public static final double DEFAULT_LAT = 12.9716;
    public static final double DEFAULT_LNG = 77.5946;
    public static final int DEFAULT_RADIUS_KM = 10;

    /**
     * Cell width for public display coordinates (~440 m in latitude).
     * Every listing in the same cell gets the same stable approximate pin.
     */
    public static final double PRIVACY_GRID_DEGREES = 0.004;

    private GeoUtils() {
    }

    public record BoundingBox(
            double minLat,
            double maxLat,
            double minLng,
            double maxLng,
            boolean fullLongitudeRange,
            boolean wrapsAntimeridian) {
    }

    /**
     * Computes a conservative lat/lng bounding box around (centerLat, centerLng)
     * covering at least radiusKm in all directions.
     */
    public static BoundingBox boundingBox(double centerLat, double centerLng, double radiusKm) {
        double safeRadius = Math.max(0.0, radiusKm) + 0.05; // slight epsilon so edge points aren't clipped
        double angularRadius = safeRadius / EARTH_RADIUS_KM;

        double latDelta = Math.toDegrees(angularRadius);
        double minLat = Math.max(-90.0, centerLat - latDelta);
        double maxLat = Math.min(90.0, centerLat + latDelta);

        if (minLat <= -90.0 || maxLat >= 90.0) {
            return new BoundingBox(minLat, maxLat, -180.0, 180.0, true, false);
        }

        double cosLat = Math.cos(Math.toRadians(centerLat));
        if (cosLat < 1e-6) {
            return new BoundingBox(minLat, maxLat, -180.0, 180.0, true, false);
        }

        double sinRatio = Math.sin(angularRadius) / cosLat;
        if (sinRatio >= 1.0) {
            return new BoundingBox(minLat, maxLat, -180.0, 180.0, true, false);
        }

        double lngDelta = Math.toDegrees(Math.asin(sinRatio));
        double minLng = centerLng - lngDelta;
        double maxLng = centerLng + lngDelta;

        if (lngDelta >= 180.0) {
            return new BoundingBox(minLat, maxLat, -180.0, 180.0, true, false);
        }
        if (minLng < -180.0) {
            return new BoundingBox(minLat, maxLat, minLng + 360.0, maxLng, false, true);
        }
        if (maxLng > 180.0) {
            return new BoundingBox(minLat, maxLat, minLng, maxLng - 360.0, false, true);
        }
        return new BoundingBox(minLat, maxLat, minLng, maxLng, false, false);
    }

    /**
     * Exact great-circle distance in kilometers using the Haversine formula.
     */
    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double rLat1 = Math.toRadians(lat1);
        double rLat2 = Math.toRadians(lat2);

        double sinLat = Math.sin(dLat / 2.0);
        double sinLng = Math.sin(dLng / 2.0);

        double a = sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLng * sinLng;
        double clampedA = Math.min(1.0, Math.max(0.0, a));
        return 2.0 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(clampedA));
    }

    /**
     * Maps exact coordinates to the stable centre of their display grid cell.
     * The result depends only on the coordinates, so repeated requests always
     * return the same approximate neighbourhood without random noise.
     */
    public static double[] approximateGridCell(double lat, double lng) {
        double cellLat = Math.floor(lat / PRIVACY_GRID_DEGREES) * PRIVACY_GRID_DEGREES
                + PRIVACY_GRID_DEGREES / 2.0;
        double cellLng = Math.floor(lng / PRIVACY_GRID_DEGREES) * PRIVACY_GRID_DEGREES
                + PRIVACY_GRID_DEGREES / 2.0;

        double approxLat = round5(Math.max(-90.0, Math.min(90.0, cellLat)));
        double approxLng = round5(normalizeLng(cellLng));
        if (approxLat == -0.0) approxLat = 0.0;
        if (approxLng == -0.0) approxLng = 0.0;

        // Even a pin that lands exactly on a cell centre must not be echoed back.
        if (Double.compare(approxLat, round5(lat)) == 0
                && Double.compare(approxLng, round5(lng)) == 0) {
            approxLat = round5(Math.max(-90.0,
                    Math.min(90.0, cellLat + PRIVACY_GRID_DEGREES / 4.0)));
            if (Double.compare(approxLat, round5(lat)) == 0) {
                approxLng = round5(normalizeLng(cellLng + PRIVACY_GRID_DEGREES / 4.0));
            }
        }
        return new double[] { approxLat, approxLng };
    }

    /**
     * @deprecated use {@link #approximateGridCell(double, double)} for display.
     */
    @Deprecated
    public static double[] obfuscateForDisplay(UUID id, Double lat, Double lng) {
        if (lat == null || lng == null) {
            return new double[] { 0, 0 };
        }
        return approximateGridCell(lat, lng);
    }

    public static Double round5(Double v) {
        return v == null ? null : Math.round(v * 100000.0) / 100000.0;
    }

    public static Double round3(Double v) {
        return v == null ? null : Math.round(v * 1000.0) / 1000.0;
    }

    private static double normalizeLng(double lng) {
        double wrapped = ((lng + 180.0) % 360.0 + 360.0) % 360.0 - 180.0;
        return wrapped == -180.0 && lng > 0 ? 180.0 : wrapped;
    }
}
