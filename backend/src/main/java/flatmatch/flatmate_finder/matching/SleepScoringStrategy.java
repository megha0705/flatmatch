package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.SleepSchedule;
import org.springframework.stereotype.Component;

@Component
public class SleepScoringStrategy extends AbstractScoringStrategy {

    public SleepScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "sleepSchedule"; }
    @Override public String label() { return "Sleep schedule"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        SleepSchedule a = me.getSleepSchedule();
        SleepSchedule b = other.getSleepSchedule();
        if (a == null || b == null) return skipped();

        // the enum order is the scale: EARLY_BIRD, NORMAL, NIGHT_OWL
        int gap = Math.abs(a.ordinal() - b.ordinal());
        double score = 1.0 - gap / 2.0;

        if (gap == 0) return result(score, "You both keep " + hours(a));
        if (gap == 1) return result(score, "Slightly different sleep schedules");
        return result(score, "You keep " + hours(a) + ", they keep " + hours(b));
    }

    private static String hours(SleepSchedule s) {
        return switch (s) {
            case EARLY_BIRD -> "early hours";
            case NORMAL -> "regular hours";
            case NIGHT_OWL -> "late hours";
        };
    }
}