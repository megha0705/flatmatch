package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import org.springframework.stereotype.Component;

import java.time.temporal.ChronoUnit;

@Component
public class MoveInDateScoringStrategy extends AbstractScoringStrategy {

    public MoveInDateScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "moveInDate"; }
    @Override public String label() { return "Move-in date"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        if (me.getMoveInDate() == null || other.getMoveInDate() == null) return skipped();

        long days = Math.abs(ChronoUnit.DAYS.between(me.getMoveInDate(), other.getMoveInDate()));

        double score;
        if (days <= 7) score = 1.0;
        else if (days <= 14) score = 0.8;
        else if (days <= 30) score = 0.5;
        else if (days <= 60) score = 0.2;
        else score = 0.0;

        if (days <= 7) return result(score, "Similar move-in dates");
        if (days <= 60) return result(score, "Move-in dates are " + days + " days apart");
        return result(score, "Move-in dates are far apart");
    }
}