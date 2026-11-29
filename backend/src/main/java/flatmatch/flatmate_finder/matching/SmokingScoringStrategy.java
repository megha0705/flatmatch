package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.SubstanceUse;
import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.Set;

@Component
public class SmokingScoringStrategy extends AbstractScoringStrategy {

    public SmokingScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "smoking"; }
    @Override public String label() { return "Smoking"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        SubstanceUse a = me.getSmoking();
        SubstanceUse b = other.getSmoking();
        if (a == null || b == null) return skipped();

        double score = pairScore(a, b);

        if (a == b) {
            return result(score, switch (a) {
                case NO -> "Neither of you smokes";
                case YES -> "You both smoke";
                case OCCASIONAL -> "You both smoke occasionally";
            });
        }
        if (a == SubstanceUse.NO) {
            return result(score, b == SubstanceUse.YES
                    ? "They smoke and you don't"
                    : "They smoke occasionally and you don't");
        }
        if (b == SubstanceUse.NO) {
            return result(score, a == SubstanceUse.YES
                    ? "You smoke and they don't"
                    : "You smoke occasionally and they don't");
        }
        return result(score, a == SubstanceUse.YES
                ? "You smoke more often than they do"
                : "They smoke more often than you do");
    }

    private static double pairScore(SubstanceUse a, SubstanceUse b) {
        if (a == b) return 1.0;
        Set<SubstanceUse> pair = EnumSet.of(a, b);
        if (pair.contains(SubstanceUse.NO) && pair.contains(SubstanceUse.YES)) return 0.0;
        if (pair.contains(SubstanceUse.NO)) return 0.3;   // non-smoker with an occasional smoker
        return 0.6;                                       // smoker with an occasional smoker
    }
}