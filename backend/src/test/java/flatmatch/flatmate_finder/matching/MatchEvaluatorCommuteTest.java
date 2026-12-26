package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.Gender;
import flatmatch.flatmate_finder.entity.enums.GenderPreference;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MatchEvaluatorCommuteTest {

    @Test
    void commuteFactorIsIncludedAndChangesScoreWhenContextIsAvailable() {
        MatchingProperties props = new MatchingProperties();
        ScoringStrategy fixedSleep = new AbstractScoringStrategy(props) {
            @Override public String key() { return "sleepSchedule"; }
            @Override public String label() { return "Sleep schedule"; }
            @Override public FactorResult score(Preferences me, Preferences other) {
                return result(1.0, "Same sleep schedule");
            }
        };
        MatchEvaluator evaluator = new MatchEvaluator(
                List.of(fixedSleep, new CommuteScoringStrategy(props)), props);

        Preferences a = prefs();
        Preferences b = prefs();

        // Without commute context: commute is skipped, existing score stays 100.
        MatchResult withoutCommute = evaluator.evaluate(a, Gender.FEMALE, b, Gender.FEMALE);
        assertTrue(withoutCommute.isEligible());
        assertEquals(100, withoutCommute.getScore());
        assertEquals(1, withoutCommute.getFactors().size());
        assertEquals("sleepSchedule", withoutCommute.getFactors().get(0).getKey());

        // With commute: 0 km and 7.5 km => combined 0.625; weights 20 and 15.
        MatchResult withCommute = evaluator.evaluate(
                a, Gender.FEMALE, b, Gender.FEMALE, new MatchContext(0.0, 7.5));
        assertTrue(withCommute.isEligible());
        int expected = (int) Math.round((20 * 1.0 + 15 * 0.625) / 35.0 * 100);
        assertEquals(expected, withCommute.getScore());
        FactorResult commute = withCommute.getFactors().stream()
                .filter(f -> "commute".equals(f.getKey()))
                .findFirst().orElseThrow();
        assertEquals(0.625, commute.getScore(), 1e-9);

        // Very far commutes lower the score further.
        MatchResult farCommute = evaluator.evaluate(
                a, Gender.FEMALE, b, Gender.FEMALE, new MatchContext(30.0, 30.0));
        int expectedFar = (int) Math.round((20 * 1.0 + 15 * 0.0) / 35.0 * 100);
        assertEquals(expectedFar, farCommute.getScore());
        assertTrue(farCommute.getScore() < withoutCommute.getScore());
    }

    @Test
    void missingOneCommuteLocationSkipsFactorAndPreservesExistingScore() {
        MatchingProperties props = new MatchingProperties();
        ScoringStrategy fixedSleep = new AbstractScoringStrategy(props) {
            @Override public String key() { return "sleepSchedule"; }
            @Override public String label() { return "Sleep schedule"; }
            @Override public FactorResult score(Preferences me, Preferences other) {
                return result(0.8, "Similar sleep schedule");
            }
        };
        MatchEvaluator evaluator = new MatchEvaluator(
                List.of(fixedSleep, new CommuteScoringStrategy(props)), props);

        MatchResult baseline = evaluator.evaluate(prefs(), Gender.FEMALE, prefs(), Gender.MALE);
        MatchResult oneMissing = evaluator.evaluate(
                prefs(), Gender.FEMALE, prefs(), Gender.MALE, new MatchContext(2.0, null));
        MatchResult bothMissing = evaluator.evaluate(
                prefs(), Gender.FEMALE, prefs(), Gender.MALE, new MatchContext(null, null));

        assertEquals(80, baseline.getScore());
        assertEquals(baseline.getScore(), oneMissing.getScore());
        assertEquals(baseline.getScore(), bothMissing.getScore());
        assertTrue(oneMissing.getFactors().stream().noneMatch(f -> "commute".equals(f.getKey())));
        assertTrue(bothMissing.getFactors().stream().noneMatch(f -> "commute".equals(f.getKey())));
    }

    private static Preferences prefs() {
        return Preferences.builder()
                .genderPreference(GenderPreference.ANY)
                .dealBreakers(List.of())
                .build();
    }
}
