package flatmatch.flatmate_finder.util;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class GeoUtilsTest {

    @Test
    void haversineComputesAccurateDistanceInKm() {
        // Bengaluru MG Road (12.9756, 77.6066) -> Indiranagar 100ft Rd (12.9784, 77.6408)
        double dist = GeoUtils.haversineKm(12.9756, 77.6066, 12.9784, 77.6408);
        assertTrue(dist > 3.4 && dist < 4.0, "Expected ~3.7 km, got " + dist);
    }

    @Test
    void boundingBoxCoversPointsWithinRadius() {
        double centerLat = 12.9716;
        double centerLng = 77.5946;
        double radiusKm = 5.0;

        GeoUtils.BoundingBox box = GeoUtils.boundingBox(centerLat, centerLng, radiusKm);

        // Point ~4.8 km due east
        double eastLat = centerLat;
        double eastLng = centerLng + 0.044;
        assertTrue(GeoUtils.haversineKm(centerLat, centerLng, eastLat, eastLng) <= radiusKm);
        assertTrue(eastLat >= box.minLat() && eastLat <= box.maxLat());
        assertTrue(eastLng >= box.minLng() && eastLng <= box.maxLng());

        // Corner of bounding box is inside box but outside 5 km Haversine circle!
        double cornerDist = GeoUtils.haversineKm(centerLat, centerLng, box.maxLat(), box.maxLng());
        assertTrue(cornerDist > radiusKm, "Bounding-box corner should exceed circle radius: " + cornerDist);
    }

    @Test
    void approximateGridCellIsStableAndSharedByNearbyPins() {
        double exactLat = 12.93524;
        double exactLng = 77.62448;

        double[] first = GeoUtils.approximateGridCell(exactLat, exactLng);
        double[] second = GeoUtils.approximateGridCell(exactLat, exactLng);
        assertArrayEquals(first, second);

        double[] nearby = GeoUtils.approximateGridCell(12.93431, 77.62502);
        assertArrayEquals(first, nearby, "Nearby pins in the same cell share one public area");

        assertTrue(first[0] != exactLat || first[1] != exactLng);
        double offsetKm = GeoUtils.haversineKm(exactLat, exactLng, first[0], first[1]);
        assertTrue(offsetKm > 0 && offsetKm <= 0.35,
                "Expected a nearby approximate cell, got " + offsetKm + " km");
    }

    @Test
    void approximateGridCellNeverEchoesPinAtCellCentre() {
        double exactLat = 12.986;
        double exactLng = 77.602;

        double[] approx = GeoUtils.approximateGridCell(exactLat, exactLng);

        assertTrue(approx[0] != exactLat || approx[1] != exactLng);
    }
}
