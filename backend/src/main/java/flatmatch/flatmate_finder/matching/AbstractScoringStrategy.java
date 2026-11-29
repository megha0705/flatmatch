package flatmatch.flatmate_finder.matching;

/** Shared helpers so each strategy only contains its own scoring rule. */
public abstract class AbstractScoringStrategy implements ScoringStrategy {

    protected final MatchingProperties props;

    protected AbstractScoringStrategy(MatchingProperties props) {
        this.props = props;
    }

    @Override
    public double weight() {
        return props.weightOf(key());
    }

    protected FactorResult result(double score, String reason) {
        return FactorResult.of(key(), label(), score, weight(), toneFor(score), reason);
    }

    protected FactorResult result(double score, FactorTone tone, String reason) {
        return FactorResult.of(key(), label(), score, weight(), tone, reason);
    }

    protected FactorResult skipped() {
        return FactorResult.skipped(key(), label(), weight());
    }

    protected static FactorTone toneFor(double score) {
        if (score >= 0.75) return FactorTone.GOOD;
        if (score >= 0.5) return FactorTone.NEUTRAL;
        return FactorTone.WARNING;
    }
}