package flatmatch.flatmate_finder.matching;

import flatmatch.flatmate_finder.entity.Preferences;
import org.springframework.stereotype.Component;

@Component
public class NoiseScoringStrategy extends AbstractScoringStrategy {

    public NoiseScoringStrategy(MatchingProperties props) {
        super(props);
    }

    @Override public String key() { return "noiseLevel"; }
    @Override public String label() { return "Noise level"; }

    @Override
    public FactorResult score(Preferences me, Preferences other) {
        if (me.getNoiseLevel() == null || other.getNoiseLevel() == null) return skipped();

        int a = me.getNoiseLevel();
        int b = other.getNoiseLevel();
        int gap = Math.abs(a - b);
        double score = 1.0 - gap / 4.0;

        if (gap == 0) return result(score, "You like the same noise level at home");
        if (gap == 1) return result(score, "Similar noise preferences");
        return result(score, a > b ? "You like it livelier than they do" : "They like it livelier than you do");
    }
}