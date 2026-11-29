package flatmatch.flatmate_finder.matching;

import lombok.Getter;

/** The outcome of scoring one factor (for example sleep schedule) for a pair of people. */
@Getter
public class FactorResult {

    private final String key;
    private final String label;
    /** 0.0 (clash) to 1.0 (perfect fit). */
    private final double score;
    private final double weight;
    private final FactorTone tone;
    private final String reason;
    /** False when there was not enough data to score this factor. */
    private final boolean applicable;

    private FactorResult(String key, String label, double score, double weight,
                         FactorTone tone, String reason, boolean applicable) {
        this.key = key;
        this.label = label;
        this.score = score;
        this.weight = weight;
        this.tone = tone;
        this.reason = reason;
        this.applicable = applicable;
    }

    public static FactorResult of(String key, String label, double score, double weight,
                                  FactorTone tone, String reason) {
        double clamped = Math.max(0.0, Math.min(1.0, score));
        return new FactorResult(key, label, clamped, weight, tone, reason, true);
    }

    public static FactorResult skipped(String key, String label, double weight) {
        return new FactorResult(key, label, 0.0, weight, FactorTone.NEUTRAL, null, false);
    }
}