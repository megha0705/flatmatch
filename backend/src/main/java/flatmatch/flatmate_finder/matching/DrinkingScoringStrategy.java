package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import flatmatch.flatmate_finder.entity.enums.SubstanceUse;
import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.Set;

@Component
public class DrinkingScoringStrategy extends AbstractScoringStrategy {

    public DrinkingScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "drinking"; }
    @Override public String label() { return "Drinking"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        SubstanceUse a = me.getDrinking();
        SubstanceUse b = other.getDrinking();
        if (a == null || b == null) return skipped();

        double score = pairScore(a, b);

        if (a == b) {
            return result(score, switch (a) {
                case NO -> "Neither of you drinks";
                case YES -> "You both drink";
                case OCCASIONAL -> "You both drink occasionally";
            });
        }
        if (a == SubstanceUse.NO && b == SubstanceUse.YES) return result(score, "They drink and you don't");
        if (a == SubstanceUse.YES && b == SubstanceUse.NO) return result(score, "You drink and they don't");
        return result(score, "Slightly different drinking habits");
    }

    private static double pairScore(SubstanceUse a, SubstanceUse b) {
        if (a == b) return 1.0;
        Set<SubstanceUse> pair = EnumSet.of(a, b);
        if (pair.contains(SubstanceUse.NO) && pair.contains(SubstanceUse.YES)) return 0.3;
        if (pair.contains(SubstanceUse.NO)) return 0.7;
        return 0.8;
    }
}