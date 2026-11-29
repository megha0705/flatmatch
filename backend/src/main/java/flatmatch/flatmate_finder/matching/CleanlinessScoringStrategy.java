package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import org.springframework.stereotype.Component;

@Component
public class CleanlinessScoringStrategy extends AbstractScoringStrategy {

    public CleanlinessScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "cleanliness"; }
    @Override public String label() { return "Cleanliness"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        if (me.getCleanliness() == null || other.getCleanliness() == null) return skipped();

        int a = me.getCleanliness();
        int b = other.getCleanliness();
        int gap = Math.abs(a - b);
        double score = 1.0 - gap / 4.0;

        if (gap == 0) return result(score, "You have the same cleanliness standard");
        if (gap == 1) return result(score, "Similar cleanliness standards");
        return result(score, a > b ? "You're tidier than they are" : "They're tidier than you are");
    }
}