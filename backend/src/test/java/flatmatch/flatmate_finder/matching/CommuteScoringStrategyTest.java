package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.util.CommuteUtils;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class CommuteScoringStrategyTest {

    private final CommuteScoringStrategy strategy =
            new CommuteScoringStrategy(new MatchingProperties());

    @Test
    void scoresCombinedFormulaWhenBothCommuteLocationsAreAvailable() {
        // 0 km => person score 1.0; 7.5 km => 0.5; combined => 0.625
        FactorResult result = strategy.score(
                prefs(), prefs(), new MatchContext(0.0, 7.5));

        assertTrue(result.isApplicable());
        assertEquals("commute", result.getKey());
        assertEquals("Commute", result.getLabel());
        assertEquals(0.625, result.getScore(), 1e-9);
        assertEquals(FactorTone.NEUTRAL, result.getTone());
        assertTrue(result.getReason().contains("reasonably close"));
        assertTrue(result.getReason().contains("straight-line"));
        assertTrue(result.getReason().contains("0.0 km and 7.5 km"));
        assertFalse(result.getReason().contains("average"));
        assertFalse(result.getReason().contains("combined"));
        assertFalse(result.getReason().contains("0.5"));
    }

    @Test
    void boundaryDistancesScoreOneAtZeroAndZeroAtFifteenOrMore() {
        FactorResult same = strategy.score(prefs(), prefs(), new MatchContext(0.0, 0.0));
        assertEquals(1.0, same.getScore(), 1e-9);
        assertEquals(FactorTone.GOOD, same.getTone());

        FactorResult exactlyFifteen = strategy.score(prefs(), prefs(), new MatchContext(15.0, 15.0));
        assertEquals(0.0, exactlyFifteen.getScore(), 1e-9);
        assertEquals(FactorTone.WARNING, exactlyFifteen.getTone());

        FactorResult beyondFifteen = strategy.score(prefs(), prefs(), new MatchContext(25.0, 15.0));
        assertEquals(0.0, beyondFifteen.getScore(), 1e-9);
    }

    @Test
    void skipsWhenEitherOrBothCommuteLocationsAreMissing() {
        assertFalse(strategy.score(prefs(), prefs(), new MatchContext(null, 4.0)).isApplicable());
        assertFalse(strategy.score(prefs(), prefs(), new MatchContext(4.0, null)).isApplicable());
        assertFalse(strategy.score(prefs(), prefs(), new MatchContext(null, null)).isApplicable());
        assertFalse(strategy.score(prefs(), prefs(), null).isApplicable());
        assertFalse(strategy.score(prefs(), prefs()).isApplicable());
    }

    @Test
    void sameCommuteDistanceForBothPeopleUsesThatScoreDirectly() {
        double distance = 3.0;
        double expected = CommuteUtils.personScore(distance);
        FactorResult result = strategy.score(
                prefs(), prefs(), new MatchContext(distance, distance));
        assertEquals(expected, result.getScore(), 1e-9);
        assertEquals(FactorTone.GOOD, result.getTone());
    }

    private static Preferences prefs() {
        return Preferences.builder().build();
    }
}
