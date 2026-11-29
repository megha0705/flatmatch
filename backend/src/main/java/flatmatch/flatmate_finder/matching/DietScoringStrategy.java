package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.Diet;
import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.Set;

@Component
public class DietScoringStrategy extends AbstractScoringStrategy {

    public DietScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "diet"; }
    @Override public String label() { return "Food habits"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        Diet a = me.getDiet();
        Diet b = other.getDiet();
        if (a == null || b == null) return skipped();

        double score = closeness(a, b);

        if (a == Diet.NO_PREFERENCE || b == Diet.NO_PREFERENCE) {
            return result(score, "Flexible about food");
        }
        if (a == b) return result(score, "You're both " + adjective(a));
        if (score >= 0.5) return result(score, "Close food habits (" + adjective(a) + " and " + adjective(b) + ")");
        return result(score, "Different food habits: you're " + adjective(a) + ", they're " + adjective(b));
    }

    private static double closeness(Diet a, Diet b) {
        if (a == Diet.NO_PREFERENCE || b == Diet.NO_PREFERENCE || a == b) return 1.0;
        Set<Diet> pair = EnumSet.of(a, b);
        if (pair.equals(EnumSet.of(Diet.VEG, Diet.EGG))) return 0.7;
        if (pair.equals(EnumSet.of(Diet.EGG, Diet.NON_VEG))) return 0.7;
        return 0.2; // vegetarian with non-vegetarian
    }

    private static String adjective(Diet d) {
        return switch (d) {
            case VEG -> "vegetarian";
            case EGG -> "eggetarian";
            case NON_VEG -> "non-vegetarian";
            case NO_PREFERENCE -> "flexible";
        };
    }
}