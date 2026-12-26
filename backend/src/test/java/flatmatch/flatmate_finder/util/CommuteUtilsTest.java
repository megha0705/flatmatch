package flatmatch.flatmate_finder.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CommuteUtilsTest {

    @Test
    void straightLineDistanceReusesHaversineAndHandlesMissingOrInvalidCoordinates() {
        double lat1 = 12.9716;
        double lng1 = 77.5946;
        double lat2 = 12.9800;
        double lng2 = 77.6050;

        Double distance = CommuteUtils.straightLineDistanceKm(lat1, lng1, lat2, lng2);
        assertNotNull(distance);
        assertEquals(GeoUtils.haversineKm(lat1, lng1, lat2, lng2), distance, 1e-9);

        assertNull(CommuteUtils.straightLineDistanceKm(null, lng1, lat2, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(lat1, null, lat2, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(lat1, lng1, null, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(lat1, lng1, lat2, null));
        assertNull(CommuteUtils.straightLineDistanceKm(91.0, lng1, lat2, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(lat1, 181.0, lat2, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(Double.NaN, lng1, lat2, lng2));
        assertNull(CommuteUtils.straightLineDistanceKm(lat1, lng1, Double.POSITIVE_INFINITY, lng2));
    }

    @Test
    void personScoreClampsAtZeroAndFifteenKilometres() {
        assertEquals(1.0, CommuteUtils.personScore(0.0), 1e-9);
        assertEquals(0.5, CommuteUtils.personScore(7.5), 1e-9);
        assertEquals(0.0, CommuteUtils.personScore(15.0), 1e-9);
        assertEquals(0.0, CommuteUtils.personScore(20.0), 1e-9);
        assertNull(CommuteUtils.personScore(null));
        assertNull(CommuteUtils.personScore(-1.0));
        assertNull(CommuteUtils.personScore(Double.NaN));
    }

    @Test
    void combinedScoreUsesAverageAndLowerScoreFormula() {
        // average(1.0, 0.5) = 0.75; lower = 0.5; 0.75 * 0.5 + 0.5 * 0.5 = 0.625
        assertEquals(0.625, CommuteUtils.combinedScore(1.0, 0.5), 1e-9);
        // average(0.6, 0.6) = 0.6; lower = 0.6 -> 0.6
        assertEquals(0.6, CommuteUtils.combinedScore(0.6, 0.6), 1e-9);
        // Symmetric
        assertEquals(CommuteUtils.combinedScore(0.8, 0.2),
                CommuteUtils.combinedScore(0.2, 0.8), 1e-9);
        // average(1,0)=0.5, lower=0 -> 0.25
        assertEquals(0.25, CommuteUtils.combinedScore(1.0, 0.0), 1e-9);
        assertEquals(1.0, CommuteUtils.combinedScore(1.0, 1.0), 1e-9);
        assertEquals(0.0, CommuteUtils.combinedScore(0.0, 0.0), 1e-9);
        assertNull(CommuteUtils.combinedScore(null, 0.5));
        assertNull(CommuteUtils.combinedScore(1.0, null));
    }

    @Test
    void combinedScoreFromDistancesMatchesFormulaAndSkipsMissingDistances() {
        double scoreA = CommuteUtils.personScore(3.0);
        double scoreB = CommuteUtils.personScore(12.0);
        assertEquals(CommuteUtils.combinedScore(scoreA, scoreB),
                CommuteUtils.combinedScoreFromDistances(3.0, 12.0), 1e-9);
        assertNull(CommuteUtils.combinedScoreFromDistances(3.0, null));
        assertNull(CommuteUtils.combinedScoreFromDistances(null, 12.0));
        assertNull(CommuteUtils.combinedScoreFromDistances(null, null));
    }
}
