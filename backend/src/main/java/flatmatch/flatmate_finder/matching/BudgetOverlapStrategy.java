package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import org.springframework.stereotype.Component;

@Component
public class BudgetOverlapStrategy extends AbstractScoringStrategy {

    public BudgetOverlapStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "budget"; }
    @Override public String label() { return "Budget"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        if (me.getBudgetMin() == null || me.getBudgetMax() == null
                || other.getBudgetMin() == null || other.getBudgetMax() == null) {
            return skipped();
        }

        int overlap = Math.min(me.getBudgetMax(), other.getBudgetMax())
                - Math.max(me.getBudgetMin(), other.getBudgetMin());
        if (overlap < 0) {
            return result(0.0, FactorTone.WARNING, "Your budgets don't overlap");
        }

        int narrower = Math.min(me.getBudgetMax() - me.getBudgetMin(),
                other.getBudgetMax() - other.getBudgetMin());
        // a fixed budget (width 0) that sits inside the other range counts as a full fit
        double score = narrower == 0 ? 1.0 : Math.min(1.0, (double) overlap / narrower);
        int percent = (int) Math.round(score * 100);

        if (score >= 1.0) return result(score, "Your budgets fit together");
        if (percent == 0) return result(score, "Your budgets only just touch");
        return result(score, "Budget ranges overlap by " + percent + "%");
    }
}